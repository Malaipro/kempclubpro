-- Separate KEMP referral release. Apply only after reviewing the report.
BEGIN;
SET LOCAL lock_timeout = '4s';

DO $$
BEGIN
  IF (SELECT bonus_amount FROM public.referral_settings ORDER BY updated_at DESC,id LIMIT 1)
    IS DISTINCT FROM 5000 THEN
    RAISE EXCEPTION 'Verify the approved initial referral amount in referral_settings before release';
  END IF;
END;
$$;

-- Check the installed KEMP interface, including the trigger binding and
-- the uniqueness constraint used for backfilling codes.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT FROM pg_proc p JOIN pg_trigger t ON t.tgfoid = p.oid
    WHERE p.oid = to_regprocedure('public.generate_referral_code()')
      AND p.prokind = 'f' AND p.prorettype = 'trigger'::regtype AND NOT p.proretset
      AND t.tgrelid = 'public.profiles'::regclass AND t.tgname = 'auto_referral_code'
      AND t.tgtype = 7 AND t.tgnargs = 0 AND NOT t.tgisinternal
      AND t.tgenabled IN ('O','A') AND t.tgqual IS NULL
  ) THEN
    RAISE EXCEPTION 'Expected generate_referral_code() RETURNS trigger bound to profiles.auto_referral_code BEFORE INSERT';
  END IF;

  IF NOT EXISTS (
    SELECT FROM pg_constraint c JOIN pg_attribute a ON a.attrelid = c.conrelid
    WHERE c.conrelid = 'public.profiles'::regclass AND c.contype = 'u'
      AND c.conname = 'profiles_referral_code_key' AND NOT c.condeferrable
      AND a.attname = 'referral_code' AND NOT a.attisdropped AND c.conkey = ARRAY[a.attnum]
  ) THEN
    RAISE EXCEPTION 'Expected immediate profiles_referral_code_key uniqueness on profiles.referral_code';
  END IF;

  IF NOT EXISTS (
    SELECT FROM pg_proc p WHERE p.oid = to_regprocedure('public.ensure_referral_code(uuid)')
      AND p.prokind = 'f' AND p.prorettype = 'text'::regtype AND NOT p.proretset
      AND p.proargnames = ARRAY['_user_id']::text[]
  ) THEN RAISE EXCEPTION 'Expected ensure_referral_code(_user_id uuid) RETURNS text'; END IF;
END;
$$;

CREATE SCHEMA resident_referral_private;
REVOKE ALL ON SCHEMA resident_referral_private FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.referral_leads ADD COLUMN participant_user_id uuid;
CREATE UNIQUE INDEX referral_leads_participant_uidx ON public.referral_leads(participant_user_id)
  WHERE participant_user_id IS NOT NULL;

CREATE TABLE resident_referral_private.payments (
  participant_user_id uuid PRIMARY KEY,
  lead_id uuid NOT NULL UNIQUE REFERENCES public.referral_leads(id),
  referrer_user_id uuid NOT NULL,
  phone_key text UNIQUE,
  amount integer NOT NULL CHECK (amount > 0),
  confirmed_by uuid NOT NULL,
  confirmed_at timestamptz NOT NULL DEFAULT now(),
  credit_id uuid NOT NULL UNIQUE REFERENCES public.coin_transactions(id) DEFERRABLE INITIALLY DEFERRED,
  reversal_id uuid UNIQUE REFERENCES public.coin_transactions(id) DEFERRABLE INITIALLY DEFERRED,
  reversed_by uuid,
  reversed_at timestamptz,
  reversal_reason text
);

CREATE TABLE resident_referral_private.prior_functions (
  signature text PRIMARY KEY,
  definition text NOT NULL
);

-- Keep the installed role checks, non-referral behavior, owner and ACL.
INSERT INTO resident_referral_private.prior_functions
SELECT signature, pg_get_functiondef(signature::regprocedure)
FROM unnest(ARRAY[
  'public.confirm_referral_lead(uuid)',
  'public.admin_confirm_referral(uuid)',
  'public.link_telegram_lead_to_profile(uuid,uuid)',
  'public.enroll_application(uuid,uuid,uuid,public.participant_status_type)'
]) AS f(signature);

CREATE FUNCTION resident_referral_private.guard_ledger()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF TG_OP IN ('UPDATE','DELETE') AND (
    OLD.source_type IN ('referral','invite_participant','referral_lead','telegram_lead','referral_intensive_paid','referral_intensive_reversal')
    OR EXISTS (SELECT FROM public.coin_rules r WHERE r.id = OLD.rule_id
               AND r.code IN ('invite_participant','referral_confirmed','referral_telegram_signup'))
  ) THEN RAISE EXCEPTION 'referral_ledger_is_append_only'; END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;

  IF NEW.source_type IN ('referral','invite_participant','referral_lead','telegram_lead')
     OR EXISTS (SELECT FROM public.coin_rules r WHERE r.id = NEW.rule_id
                AND r.code IN ('invite_participant','referral_confirmed','referral_telegram_signup')) THEN
    -- Historical rows remain readable and retain their original wallet value.
    RAISE EXCEPTION 'paid_intensive_confirmation_required';
  END IF;

  IF NEW.source_type IN ('referral_intensive_paid','referral_intensive_reversal') AND (
    TG_OP <> 'INSERT' OR NEW.rule_id IS NOT NULL OR NOT EXISTS (
      SELECT FROM resident_referral_private.payments p
      WHERE p.participant_user_id = NEW.source_id AND p.referrer_user_id = NEW.user_id
        AND ((NEW.source_type = 'referral_intensive_paid' AND p.credit_id = NEW.id
          AND p.amount = NEW.amount AND p.confirmed_by = NEW.created_by)
          OR (NEW.source_type = 'referral_intensive_reversal' AND p.reversal_id = NEW.id
          AND -p.amount = NEW.amount AND p.reversed_by = NEW.created_by))
    )
  ) THEN RAISE EXCEPTION 'paid_intensive_confirmation_required'; END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_resident_referral_guard_ledger
BEFORE INSERT OR UPDATE OR DELETE ON public.coin_transactions
FOR EACH ROW EXECUTE FUNCTION resident_referral_private.guard_ledger();

CREATE FUNCTION resident_referral_private.capture_lead(p_participant uuid, p_code text, p_phone text, p_name text)
RETURNS uuid LANGUAGE plpgsql SET search_path = ''
AS $$
DECLARE
  v_referrer uuid;
  v_lead uuid;
  v_phone text := public.normalize_phone(p_phone);
BEGIN
  IF NULLIF(trim(p_code), '') IS NULL THEN RETURN NULL; END IF;
  -- The canonical payout takes the same participant lock before locking a lead.
  PERFORM pg_advisory_xact_lock(hashtextextended(p_participant::text, 3126));
  IF EXISTS (SELECT FROM public.referral_leads WHERE participant_user_id = p_participant) THEN
    RETURN (SELECT referrer_user_id FROM public.referral_leads WHERE participant_user_id = p_participant);
  END IF;

  SELECT p.user_id INTO v_referrer FROM public.profiles p
  WHERE p.referral_code = upper(trim(p_code)) AND p.user_id <> p_participant
    AND p.participant_status = 'club_resident' AND p.approved;
  IF NOT FOUND THEN RETURN NULL; END IF;

  SELECT l.id INTO v_lead FROM public.referral_leads l
  WHERE l.referrer_user_id = v_referrer AND l.participant_user_id IS NULL
    AND v_phone IS NOT NULL AND public.normalize_phone(l.phone) = v_phone
    AND l.status <> 'rejected'
  ORDER BY l.created_at, l.id LIMIT 1 FOR UPDATE;

  IF FOUND THEN
    UPDATE public.referral_leads SET participant_user_id = p_participant WHERE id = v_lead;
  ELSE
    INSERT INTO public.referral_leads (referrer_user_id, referral_code, name, phone, status, participant_user_id)
    VALUES (v_referrer, upper(trim(p_code)), COALESCE(NULLIF(trim(p_name), ''), 'Приглашённый участник'),
            p_phone, 'in_progress', p_participant);
  END IF;
  RETURN v_referrer;
END;
$$;

-- Enrollment and Telegram linking retain attribution only. Any unreviewed shape stops installation.
DO $$
DECLARE
  v_definition text;
  v_begin integer;
  v_end integer;
BEGIN
  SELECT definition INTO v_definition FROM resident_referral_private.prior_functions
  WHERE signature = 'public.enroll_application(uuid,uuid,uuid,public.participant_status_type)';
  v_begin := strpos(v_definition, '  if v_sub.referral_code is not null and length(trim(v_sub.referral_code)) > 0 then');
  v_end := strpos(v_definition, E'  return json_build_object(\n    ''ok'', true,');
  IF v_begin = 0 OR v_end <= v_begin OR strpos(substring(v_definition, v_begin, v_end-v_begin), 'v_ref_award := true') = 0 THEN
    RAISE EXCEPTION 'Unexpected enroll_application baseline';
  END IF;
  EXECUTE overlay(v_definition placing
    E'  PERFORM resident_referral_private.capture_lead(v_user_id, COALESCE(NULLIF(trim(v_sub.referral_code), ''''), v_sub.ref_code), v_sub.phone, v_sub.name);\n'
    FROM v_begin FOR v_end-v_begin);

  SELECT definition INTO v_definition FROM resident_referral_private.prior_functions
  WHERE signature = 'public.link_telegram_lead_to_profile(uuid,uuid)';
  v_begin := strpos(v_definition, '  IF v_lead.referral_code IS NOT NULL THEN');
  v_end := strpos(v_definition, E'  RETURN jsonb_build_object(\n    ''linked''');
  IF v_begin = 0 OR v_end <= v_begin OR strpos(substring(v_definition, v_begin, v_end-v_begin), 'referral_telegram_signup') = 0 THEN
    RAISE EXCEPTION 'Unexpected link_telegram_lead_to_profile baseline';
  END IF;
  EXECUTE overlay(v_definition placing
    E'  v_referrer_id := resident_referral_private.capture_lead(p_profile_id, v_lead.referral_code, v_lead.phone,\n    concat_ws('' '', v_lead.telegram_first_name, v_lead.telegram_last_name));\n'
    FROM v_begin FOR v_end-v_begin);
END;
$$;

-- Old screens must require explicit payment verification, including during a UI-only rollback.
CREATE OR REPLACE FUNCTION public.confirm_referral_lead(_lead_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$ BEGIN RAISE EXCEPTION 'paid_intensive_confirmation_required' USING ERRCODE = '42501'; END; $$;

CREATE OR REPLACE FUNCTION public.admin_confirm_referral(p_lead_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$ BEGIN RAISE EXCEPTION 'paid_intensive_confirmation_required' USING ERRCODE = '42501'; END; $$;

CREATE FUNCTION public.submit_resident_referral(p_code text, p_name text, p_phone text, p_telegram text, p_comment text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE v_referrer uuid;
BEGIN
  IF length(trim(COALESCE(p_name,''))) NOT BETWEEN 2 AND 100
     OR length(trim(COALESCE(p_phone,''))) NOT BETWEEN 5 AND 30
     OR length(COALESCE(p_telegram,'')) > 100 OR length(COALESCE(p_comment,'')) > 1000
     OR public.normalize_phone(p_phone) IS NULL THEN
    RAISE EXCEPTION 'invalid_referral_contact' USING ERRCODE = '22023';
  END IF;
  IF NOT COALESCE((SELECT enabled FROM public.referral_settings ORDER BY updated_at DESC, id LIMIT 1), false) THEN
    RAISE EXCEPTION 'referral_program_disabled';
  END IF;
  SELECT p.user_id INTO v_referrer FROM public.profiles p
  WHERE p.referral_code = upper(trim(p_code)) AND p.participant_status = 'club_resident' AND p.approved;
  IF NOT FOUND THEN RAISE EXCEPTION 'invalid_referral_code'; END IF;
  IF auth.uid() = v_referrer THEN RAISE EXCEPTION 'self_referral'; END IF;
  INSERT INTO public.referral_leads (referrer_user_id, referral_code, name, phone, telegram, comment)
  VALUES (v_referrer, upper(trim(p_code)), trim(p_name), trim(p_phone), NULLIF(trim(p_telegram),''), NULLIF(trim(p_comment),''));
END;
$$;

CREATE FUNCTION resident_referral_private.payment_candidate(p_lead public.referral_leads)
RETURNS TABLE (user_id uuid, display_name text, stream_name text)
LANGUAGE sql STABLE SET search_path = ''
AS $$
  SELECT p.user_id, COALESCE(NULLIF(p.display_name,''), NULLIF(trim(concat_ws(' ',p.first_name,p.last_name)),''), 'Участник'),
         s.name
  FROM public.profiles p
  JOIN public.intensive_streams s ON s.id = p.current_stream_id
  WHERE p.participant_status IN ('intensive_active','intensive_completed')
    AND p.user_id <> p_lead.referrer_user_id
    AND (p.user_id = p_lead.participant_user_id OR (
      p_lead.participant_user_id IS NULL AND public.normalize_phone(p.phone) = public.normalize_phone(p_lead.phone)
    ))
$$;

CREATE FUNCTION public.admin_get_paid_intensive_referral_candidate(p_lead_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_lead public.referral_leads%ROWTYPE;
  v_candidates jsonb;
BEGIN
  IF NOT COALESCE(public.is_admin(auth.uid()), false) THEN RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501'; END IF;
  SELECT * INTO STRICT v_lead FROM public.referral_leads WHERE id = p_lead_id;
  SELECT COALESCE(jsonb_agg(to_jsonb(c)), '[]'::jsonb) INTO v_candidates
  FROM resident_referral_private.payment_candidate(v_lead) c;
  RETURN jsonb_build_object(
    'candidates', v_candidates,
    'reversed', EXISTS (SELECT FROM resident_referral_private.payments WHERE lead_id = p_lead_id AND reversal_id IS NOT NULL),
    'can_reverse', EXISTS (SELECT FROM resident_referral_private.payments WHERE lead_id = p_lead_id AND reversal_id IS NULL)
  );
END;
$$;

CREATE FUNCTION public.admin_confirm_paid_intensive_referral(p_lead_id uuid, p_participant_user_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_admin uuid := auth.uid();
  v_lead public.referral_leads%ROWTYPE;
  v_payment resident_referral_private.payments%ROWTYPE;
  v_profile record;
  v_bonus integer;
  v_tx uuid := gen_random_uuid();
  v_phone text;
  v_profile_phone text;
  v_phone_key text;
BEGIN
  IF NOT COALESCE(public.is_admin(v_admin), false) THEN RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501'; END IF;
  IF p_participant_user_id IS NULL THEN RAISE EXCEPTION 'referral_participant_required'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(p_participant_user_id::text, 3126));
  SELECT * INTO STRICT v_lead FROM public.referral_leads WHERE id = p_lead_id FOR UPDATE;

  SELECT * INTO v_payment FROM resident_referral_private.payments
  WHERE participant_user_id = p_participant_user_id OR lead_id = p_lead_id
  ORDER BY (lead_id = p_lead_id) DESC LIMIT 1;
  IF FOUND THEN
    IF v_payment.lead_id = p_lead_id AND v_payment.participant_user_id = p_participant_user_id THEN
      RETURN jsonb_build_object('awarded', false, 'duplicate', true, 'reversed', v_payment.reversal_id IS NOT NULL);
    END IF;
    RAISE EXCEPTION 'referral_participant_already_rewarded';
  END IF;
  IF v_lead.status = 'rejected' THEN RAISE EXCEPTION 'referral_lead_rejected'; END IF;
  IF v_lead.bonus_awarded OR v_lead.reward_issued THEN RAISE EXCEPTION 'legacy_referral_requires_review'; END IF;
  IF NOT EXISTS (SELECT FROM public.profiles p WHERE p.user_id = v_lead.referrer_user_id
                 AND p.participant_status = 'club_resident' AND p.approved)
  THEN RAISE EXCEPTION 'referrer_not_eligible'; END IF;

  SELECT * INTO STRICT v_profile FROM resident_referral_private.payment_candidate(v_lead);
  IF v_profile.user_id IS DISTINCT FROM p_participant_user_id THEN RAISE EXCEPTION 'referral_participant_mismatch'; END IF;
  IF EXISTS (SELECT FROM public.referral_leads WHERE participant_user_id = p_participant_user_id AND id <> p_lead_id) THEN
    RAISE EXCEPTION 'referral_participant_already_linked';
  END IF;
  v_phone := public.normalize_phone(v_lead.phone);
  SELECT public.normalize_phone(phone) INTO v_profile_phone FROM public.profiles WHERE user_id = p_participant_user_id;
  IF v_phone IS NOT NULL AND v_profile_phone IS NOT NULL AND v_phone <> v_profile_phone THEN
    RAISE EXCEPTION 'referral_participant_mismatch';
  END IF;
  v_phone := COALESCE(v_profile_phone, v_phone);
  v_phone_key := encode(sha256(convert_to(v_phone, 'UTF8')), 'hex');
  IF EXISTS (SELECT FROM resident_referral_private.payments WHERE phone_key = v_phone_key) THEN
    RAISE EXCEPTION 'referral_participant_already_rewarded';
  END IF;
  IF EXISTS (
    SELECT FROM public.coin_transactions tx LEFT JOIN public.coin_rules r ON r.id = tx.rule_id
    WHERE tx.amount > 0 AND (
      ((tx.source_type IN ('referral','invite_participant','referral_lead')
        OR r.code IN ('invite_participant','referral_confirmed')) AND (
        tx.source_id = p_participant_user_id OR EXISTS (SELECT FROM public.referral_leads old
        WHERE old.id = tx.source_id AND (old.id = p_lead_id OR old.participant_user_id = p_participant_user_id
          OR (v_phone IS NOT NULL AND public.normalize_phone(old.phone) = v_phone)))))
      OR ((tx.source_type = 'telegram_lead' OR r.code = 'referral_telegram_signup') AND EXISTS (
        SELECT FROM public.telegram_leads t JOIN public.profiles p ON p.user_id = p_participant_user_id
        WHERE t.id = tx.source_id AND (t.telegram_id = p.telegram_id OR (v_phone IS NOT NULL AND t.normalized_phone = v_phone))
      ))
    )
  ) THEN RAISE EXCEPTION 'legacy_referral_requires_review'; END IF;

  SELECT bonus_amount INTO v_bonus FROM (
    SELECT enabled, bonus_amount FROM public.referral_settings ORDER BY updated_at DESC, id LIMIT 1
  ) cfg WHERE enabled AND bonus_amount > 0;
  IF NOT FOUND THEN RAISE EXCEPTION 'referral_program_disabled_or_invalid_amount'; END IF;

  INSERT INTO resident_referral_private.payments (participant_user_id, lead_id, referrer_user_id, phone_key, amount, confirmed_by, credit_id)
  VALUES (p_participant_user_id, p_lead_id, v_lead.referrer_user_id, v_phone_key, v_bonus, v_admin, v_tx);
  INSERT INTO public.coin_transactions (id,user_id,amount,reason,source_type,source_id,created_by)
  VALUES (v_tx,v_lead.referrer_user_id,v_bonus,'Подтверждённая оплата 60-дневного интенсива','referral_intensive_paid',p_participant_user_id,v_admin);

  UPDATE public.referral_leads
  SET participant_user_id = p_participant_user_id, status = 'rewarded', bonus_awarded = true,
      reward_issued = true, bonus_amount = v_bonus, confirmed_at = now(), processed_by = v_admin
  WHERE id = p_lead_id;
  RETURN jsonb_build_object('awarded', true, 'amount', v_bonus, 'transaction_id', v_tx);
END;
$$;

CREATE FUNCTION public.admin_reverse_paid_intensive_referral(p_lead_id uuid, p_reason text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_admin uuid := auth.uid();
  v_payment resident_referral_private.payments%ROWTYPE;
  v_tx uuid := gen_random_uuid();
BEGIN
  IF NOT COALESCE(public.is_admin(v_admin), false) THEN RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501'; END IF;
  IF length(trim(COALESCE(p_reason,''))) NOT BETWEEN 3 AND 500 THEN RAISE EXCEPTION 'referral_reversal_reason_required'; END IF;
  -- Same row order as confirmation. Payment row remains as the durable idempotency key.
  PERFORM 1 FROM public.referral_leads WHERE id = p_lead_id FOR UPDATE;
  SELECT * INTO STRICT v_payment FROM resident_referral_private.payments WHERE lead_id = p_lead_id FOR UPDATE;
  IF v_payment.reversal_id IS NOT NULL THEN RETURN jsonb_build_object('reversed', false, 'duplicate', true); END IF;

  UPDATE resident_referral_private.payments
  SET reversal_id = v_tx, reversed_by = v_admin, reversed_at = now(), reversal_reason = trim(p_reason)
  WHERE lead_id = p_lead_id;
  INSERT INTO public.coin_transactions (id,user_id,amount,reason,source_type,source_id,created_by)
  VALUES (v_tx,v_payment.referrer_user_id,-v_payment.amount,'Сторно ошибочного подтверждения реферальной оплаты',
          'referral_intensive_reversal',v_payment.participant_user_id,v_admin);
  UPDATE public.referral_leads SET status = 'in_progress', bonus_awarded = false, reward_issued = false,
    bonus_amount = NULL, confirmed_at = NULL, processed_by = v_admin WHERE id = p_lead_id;
  RETURN jsonb_build_object('reversed', true, 'amount', -v_payment.amount, 'transaction_id', v_tx);
END;
$$;

CREATE FUNCTION public.get_resident_referral_summary_web()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_code text;
  v_enabled boolean;
  v_invite_text text;
  v_bonus integer;
BEGIN
  SELECT p.referral_code INTO v_code FROM public.profiles p
  WHERE p.user_id = v_uid AND p.participant_status = 'club_resident' AND p.approved;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','not_resident'); END IF;
  SELECT enabled, default_invite_text, bonus_amount INTO v_enabled, v_invite_text, v_bonus
  FROM public.referral_settings ORDER BY updated_at DESC,id LIMIT 1;

  IF v_enabled AND NULLIF(v_code, '') IS NULL THEN
    v_code := public.ensure_referral_code(v_uid);
  END IF;

  RETURN (
    WITH classified AS (
      SELECT tx.amount, CASE WHEN tx.source_type IN ('resident_week_full','training_attendance')
        OR r.code IN ('resident_week_full','training_attendance') THEN 'training'
        WHEN tx.source_type IN ('referral','invite_participant','referral_lead','telegram_lead','referral_intensive_paid','referral_intensive_reversal')
          OR r.code IN ('invite_participant','referral_confirmed','referral_telegram_signup') THEN 'referral'
        ELSE 'other' END AS category
      FROM public.coin_transactions tx LEFT JOIN public.coin_rules r ON r.id = tx.rule_id
      WHERE tx.user_id = v_uid
    )
    SELECT jsonb_build_object(
      'ok',true,'balance',public.get_user_coin_balance(v_uid),'code',v_code,
      'invite_text',v_invite_text,'bonus_amount',v_bonus,
      'enabled',COALESCE(v_enabled,false),
      'total',(SELECT count(*) FROM public.referral_leads WHERE referrer_user_id = v_uid),
      'confirmed',(SELECT count(*) FROM resident_referral_private.payments WHERE referrer_user_id = v_uid AND reversal_id IS NULL),
      'in_progress',(SELECT count(*) FROM public.referral_leads l WHERE l.referrer_user_id = v_uid
          AND l.status IN ('new','in_progress','contacted','paid') AND NOT l.bonus_awarded
          AND NOT EXISTS (SELECT FROM resident_referral_private.payments p WHERE p.lead_id = l.id)),
      'training',COALESCE(sum(amount) FILTER (WHERE category='training' AND amount>0),0),
      'referral',COALESCE(sum(amount) FILTER (WHERE category='referral' AND amount>0),0),
      'referral_net',COALESCE(sum(amount) FILTER (WHERE category='referral'),0),
      'other',COALESCE(sum(amount) FILTER (WHERE category='other' AND amount>0),0),
      'training_debits',-COALESCE(sum(amount) FILTER (WHERE category='training' AND amount<0),0),
      'referral_debits',-COALESCE(sum(amount) FILTER (WHERE category='referral' AND amount<0),0),
      'other_debits',-COALESCE(sum(amount) FILTER (WHERE category='other' AND amount<0),0),
      'spent',-COALESCE(sum(amount) FILTER (WHERE amount<0),0)
    ) FROM classified
  );
END;
$$;

REVOKE ALL ON FUNCTION public.submit_resident_referral(text,text,text,text,text),
  public.get_resident_referral_summary_web(),
  public.admin_get_paid_intensive_referral_candidate(uuid),
  public.admin_confirm_paid_intensive_referral(uuid,uuid),
  public.admin_reverse_paid_intensive_referral(uuid,text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.submit_resident_referral(text,text,text,text,text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_resident_referral_summary_web(),
  public.admin_get_paid_intensive_referral_candidate(uuid), public.admin_confirm_paid_intensive_referral(uuid,uuid),
  public.admin_reverse_paid_intensive_referral(uuid,text) TO authenticated;

-- Keep the identity guard independent of the referral ledger's empty-only rollback.
CREATE SCHEMA IF NOT EXISTS resident_referral_access;
REVOKE ALL ON SCHEMA resident_referral_access FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION resident_referral_access.guard_profile()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  v_client boolean := current_user IN ('anon','authenticated');
  v_request_role text := current_setting('role', true);
BEGIN
  -- SET ROLE identifies the Data API caller even inside older SECURITY DEFINER functions.
  IF NOT v_client AND v_request_role NOT IN ('anon','authenticated') THEN RETURN NEW; END IF;
  IF auth.uid() IS NOT NULL AND public.is_admin(auth.uid()) THEN RETURN NEW; END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.user_id IS DISTINCT FROM auth.uid()
       OR NEW.approved IS TRUE OR COALESCE(NEW.participant_status::text, 'intensive_active') <> 'intensive_active'
       OR NEW.current_stream_id IS NOT NULL OR NULLIF(NEW.referral_code,'') IS NOT NULL THEN
      RAISE EXCEPTION 'protected_referral_profile_fields' USING ERRCODE = '42501';
    END IF;
  ELSIF NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.participant_status IS DISTINCT FROM OLD.participant_status
     OR NEW.approved IS DISTINCT FROM OLD.approved
     OR NEW.current_stream_id IS DISTINCT FROM OLD.current_stream_id
     OR (NEW.referral_code IS DISTINCT FROM OLD.referral_code AND (
       v_client OR OLD.user_id IS DISTINCT FROM auth.uid()
       OR OLD.approved IS DISTINCT FROM true OR OLD.participant_status::text IS DISTINCT FROM 'club_resident'
       OR NULLIF(OLD.referral_code,'') IS NOT NULL
       OR NOT COALESCE(NEW.referral_code ~ '^[A-F0-9]{8}$', false)
     )) THEN
    RAISE EXCEPTION 'protected_referral_profile_fields' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_referral_profile ON public.profiles;
-- PostgreSQL runs comparable triggers alphabetically. Validate client input
-- before auto_referral_code assigns a server-generated value to NEW.
DROP TRIGGER IF EXISTS a_guard_referral_profile_insert ON public.profiles;
CREATE TRIGGER a_guard_referral_profile_insert BEFORE INSERT ON public.profiles
FOR EACH ROW EXECUTE FUNCTION resident_referral_access.guard_profile();
CREATE TRIGGER trg_guard_referral_profile BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION resident_referral_access.guard_profile();

CREATE OR REPLACE FUNCTION public.ensure_referral_code(_user_id uuid)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_code text;
  v_constraint text;
BEGIN
  IF auth.uid() IS NULL OR _user_id IS NULL
     OR (auth.uid() <> _user_id AND NOT COALESCE(public.is_admin(auth.uid()), false)) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  SELECT p.referral_code INTO v_code FROM public.profiles p
  WHERE p.user_id = _user_id AND p.participant_status = 'club_resident' AND p.approved
  FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  IF NULLIF(v_code,'') IS NOT NULL THEN RETURN v_code; END IF;

  -- Keep the existing INSERT trigger for new profiles. Allocate only for
  -- already existing residents, under the profile row lock above.
  FOR attempt IN 1..8 LOOP
    BEGIN
      UPDATE public.profiles SET referral_code = upper(substr(gen_random_uuid()::text,1,8))
      WHERE user_id = _user_id RETURNING referral_code INTO v_code;
      RETURN v_code;
    EXCEPTION WHEN unique_violation THEN
      GET STACKED DIAGNOSTICS v_constraint = CONSTRAINT_NAME;
      IF v_constraint IS DISTINCT FROM 'profiles_referral_code_key' OR attempt = 8 THEN RAISE; END IF;
    END;
  END LOOP;
  RAISE EXCEPTION 'could_not_allocate_referral_code';
END;
$$;
REVOKE ALL ON FUNCTION public.ensure_referral_code(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ensure_referral_code(uuid) TO authenticated;

-- Do not let the old table endpoint write a row. It accepts only the old form's
-- columns, runs the canonical RPC, and discards the original INSERT.
CREATE FUNCTION resident_referral_private.bridge_legacy_submit()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF current_user NOT IN ('anon','authenticated') THEN RETURN NEW; END IF;
  IF NEW.status IS DISTINCT FROM 'new' OR NEW.bonus_awarded IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'invalid_legacy_referral_submission' USING ERRCODE = '42501';
  END IF;
  PERFORM public.submit_resident_referral(NEW.referral_code, NEW.name, NEW.phone, NEW.telegram, NEW.comment);
  RETURN NULL;
END;
$$;

CREATE FUNCTION resident_referral_private.guard_lead_update()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF current_user IN ('anon','authenticated') AND (
    NOT COALESCE(public.is_admin(auth.uid()), false)
    OR (to_jsonb(NEW) - 'status') IS DISTINCT FROM (to_jsonb(OLD) - 'status')
    OR NEW.status NOT IN ('in_progress','rejected','contacted')
  ) THEN
    RAISE EXCEPTION 'protected_referral_lead_fields' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

DROP POLICY IF EXISTS "Anyone can submit referral lead with valid code" ON public.referral_leads;
REVOKE INSERT ON public.referral_leads FROM PUBLIC, anon, authenticated;
DO $$
DECLARE v_columns text;
BEGIN
  SELECT string_agg(quote_ident(attname), ',') INTO v_columns FROM pg_attribute
  WHERE attrelid = 'public.referral_leads'::regclass AND attnum > 0 AND NOT attisdropped;
  EXECUTE format('REVOKE INSERT (%s) ON public.referral_leads FROM PUBLIC, anon, authenticated', v_columns);
END;
$$;

GRANT INSERT (referrer_user_id,referral_code,name,phone,telegram,comment,status,bonus_awarded)
ON public.referral_leads TO anon, authenticated;
CREATE TRIGGER trg_bridge_legacy_referral_submit BEFORE INSERT ON public.referral_leads
FOR EACH ROW EXECUTE FUNCTION resident_referral_private.bridge_legacy_submit();
CREATE TRIGGER trg_guard_referral_lead_update BEFORE UPDATE ON public.referral_leads
FOR EACH ROW EXECUTE FUNCTION resident_referral_private.guard_lead_update();

DO $$
BEGIN
  IF EXISTS (
    SELECT FROM pg_attribute a CROSS JOIN (VALUES ('anon'),('authenticated')) AS r(name)
    WHERE a.attrelid = 'public.referral_leads'::regclass AND a.attnum > 0 AND NOT a.attisdropped
      AND a.attname NOT IN ('referrer_user_id','referral_code','name','phone','telegram','comment','status','bonus_awarded')
      AND has_column_privilege(r.name, a.attrelid, a.attnum, 'INSERT')
  ) THEN RAISE EXCEPTION 'Unexpected inherited referral INSERT privileges'; END IF;
END;
$$;

COMMIT;
