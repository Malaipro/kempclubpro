-- Apply after resident rewards, its NULL guard, and KEMP-RESIDENT-UX-02.
BEGIN;
SET LOCAL lock_timeout = '4s';
SET LOCAL search_path = pg_catalog, public;

-- Preserve the installed bodies and record the applied versions so an
-- empty rollback cannot overwrite edits from a subsequent migration.
CREATE TABLE public.resident_club_event_rollback_defs (
  object_name text PRIMARY KEY,
  prior_definition text NOT NULL,
  installed_definition text
);
ALTER TABLE public.resident_club_event_rollback_defs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.resident_club_event_rollback_defs FROM PUBLIC,anon,authenticated,service_role;
INSERT INTO public.resident_club_event_rollback_defs(object_name,prior_definition)
SELECT signature,pg_get_functiondef(signature::regprocedure)
FROM unnest(ARRAY['public.founder_confirm_attendance(uuid,jsonb)',
  'public._resident_protect_confirmed_event()','public.get_resident_activity_dashboard_web()',
  'public.validate_schedule_club_kind()']) f(signature)
UNION ALL
SELECT 'activity_awards_view',pg_get_viewdef('public._resident_activity_awards'::regclass)
UNION ALL
SELECT 'award_kind_check',pg_get_constraintdef(oid) FROM pg_constraint
WHERE conrelid='public.resident_reward_awards'::regclass AND conname='resident_reward_awards_award_kind_check';

-- Extend only the installed validation list. Keep the same signature,
-- trigger bindings, owner, ACL and unrelated validation rules.
DO $validator$
DECLARE
  v_oid regprocedure := 'public.validate_schedule_club_kind()'::regprocedure;
  v_definition text;
  v_list text;
  v_count int;
  v_literal_list constant text := $pattern$[[(][[:space:]]*'[a-z_0-9]+'(?:[[:space:]]*::[[:space:]]*text)?(?:[[:space:]]*,[[:space:]]*'[a-z_0-9]+'(?:[[:space:]]*::[[:space:]]*text)?)+[[:space:]]*[])]$pattern$;
BEGIN
  IF NOT EXISTS (
    SELECT FROM pg_proc p JOIN pg_trigger t ON t.tgfoid=p.oid
    WHERE p.oid=v_oid AND p.prorettype='trigger'::regtype
      AND t.tgrelid='public.schedules'::regclass AND NOT t.tgisinternal AND t.tgenabled IN ('O','A')
  ) THEN RAISE EXCEPTION 'Expected enabled validate_schedule_club_kind() trigger on schedules'; END IF;

  v_definition := pg_get_functiondef(v_oid);
  SELECT count(*),min(parts[1]) INTO v_count,v_list
  FROM regexp_matches(v_definition,'('||v_literal_list||')','g') AS matches(parts)
  WHERE strpos(parts[1],quote_literal('training_bjj'))>0
    AND strpos(parts[1],quote_literal('training_ofp'))>0
    AND strpos(parts[1],quote_literal('training_kick'))>0
    AND strpos(parts[1],quote_literal('other'))>0;
  IF v_count<>1 OR strpos(v_definition,quote_literal('club_meeting'))>0 THEN
    RAISE EXCEPTION 'Unexpected validate_schedule_club_kind() allowlist; review the installed definition';
  END IF;

  EXECUTE replace(v_definition,v_list,left(v_list,-1)||', '||quote_literal('club_meeting')||right(v_list,1));
END;
$validator$;

ALTER TABLE public.resident_reward_awards
  DROP CONSTRAINT resident_reward_awards_award_kind_check,
  ADD CONSTRAINT resident_reward_awards_award_kind_check
    CHECK (award_kind IN ('training','week_full','club_event'));
CREATE UNIQUE INDEX uq_resident_reward_club_event
  ON public.resident_reward_awards(user_id,schedule_id) WHERE award_kind='club_event';

-- Explicit founder classifications only. Legacy generic coin_rules serve
-- other flows and are deliberately not changed or called by this ledger.
CREATE FUNCTION public._resident_club_event_rate(p_kind text)
RETURNS TABLE (points integer, coins integer)
LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT rate.points, rate.coins FROM (VALUES
    ('club_meeting',10,15), ('banya',10,15), ('sport',10,15),
    ('excursion',10,15), ('lecture',10,0), ('mastermind',5,0)
  ) rate(kind,points,coins) WHERE rate.kind=p_kind
$$;

-- An explicitly reviewed historical schedule can be classified without
-- modifying schedules.club_kind after a founder has confirmed attendance.
CREATE TABLE public.resident_club_event_reviewed_kinds (
  schedule_id uuid PRIMARY KEY REFERENCES public.schedules(id),
  club_kind text NOT NULL CHECK (club_kind IN ('club_meeting','banya','sport','excursion','lecture','mastermind')),
  review_note text NOT NULL CHECK (length(trim(review_note)) BETWEEN 3 AND 500),
  reviewed_by text NOT NULL DEFAULT current_user,
  reviewed_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.resident_club_event_reviewed_kinds ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.resident_club_event_reviewed_kinds FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION public._resident_validate_reviewed_event_kind()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF TG_OP <> 'INSERT' THEN
    RAISE EXCEPTION 'historical_club_event_classification_is_append_only' USING ERRCODE='23514';
  END IF;
  PERFORM 1 FROM public.schedules s
  WHERE s.id=NEW.schedule_id AND s.schedule_type='club' AND s.is_active
    AND (s.club_kind IS NULL OR s.club_kind='other')
    AND s.start_time>=public._resident_activity_start() AND s.start_time<=now()
  FOR UPDATE;
  IF NOT FOUND OR NOT EXISTS (
    SELECT FROM public.schedule_participants sp
    WHERE sp.schedule_id=NEW.schedule_id AND sp.attended AND sp.attended_marked_at IS NOT NULL
      AND public.is_kemp_founder(sp.attended_marked_by)
  ) THEN RAISE EXCEPTION 'historical_club_event_not_eligible_for_classification' USING ERRCODE='23514'; END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_resident_validate_reviewed_event_kind BEFORE INSERT OR UPDATE OR DELETE
ON public.resident_club_event_reviewed_kinds
FOR EACH ROW EXECUTE FUNCTION public._resident_validate_reviewed_event_kind();

CREATE FUNCTION public._resident_effective_club_event_kind(p_schedule_id uuid,p_kind text)
RETURNS text LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT CASE WHEN p_kind IS NULL OR p_kind='other' THEN (
    SELECT k.club_kind FROM public.resident_club_event_reviewed_kinds k WHERE k.schedule_id=p_schedule_id
  ) ELSE p_kind END
$$;

CREATE FUNCTION public._resident_apply_club_event_award(p_schedule_id uuid,p_user_id uuid,p_attended boolean,p_actor uuid,
  p_origin text DEFAULT 'attendance')
RETURNS jsonb LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  v_event public.schedules%ROWTYPE;
  v_award public.resident_reward_awards%ROWTYPE;
  v_points integer;
  v_coins integer;
  v_existing boolean;
  v_kind text;
  v_tx uuid;
  v_entry jsonb;
  v_action text;
  v_result constant jsonb := '{"changed":false,"points_delta":0,"coins_delta":0}';
BEGIN
  -- Same first lock as attendance and cancellation. Backfill uses this same
  -- path, and the unique index also protects the award identity.
  SELECT * INTO v_event FROM public.schedules WHERE id=p_schedule_id FOR UPDATE;
  IF NOT FOUND OR v_event.schedule_type IS DISTINCT FROM 'club' THEN RETURN v_result; END IF;
  IF NOT EXISTS (
    SELECT FROM public.schedule_participants sp
    WHERE sp.schedule_id=p_schedule_id AND sp.user_id=p_user_id
      AND sp.attended IS NOT DISTINCT FROM p_attended AND sp.attended_marked_at IS NOT NULL
      AND sp.attended_marked_by=p_actor
  ) OR NOT COALESCE(public.is_kemp_founder(p_actor),false) THEN RETURN v_result; END IF;

  v_kind := public._resident_effective_club_event_kind(p_schedule_id,v_event.club_kind);
  SELECT * INTO v_award FROM public.resident_reward_awards
    WHERE user_id=p_user_id AND schedule_id=p_schedule_id AND award_kind='club_event'
    FOR UPDATE;
  v_existing := FOUND;
  IF v_existing THEN
    IF (v_award.status='active')=p_attended THEN RETURN v_result; END IF;
    v_points := v_award.points;
    v_coins := v_award.coins;
  ELSE
    IF NOT p_attended OR v_event.is_active IS DISTINCT FROM true THEN RETURN v_result; END IF;
    SELECT points,coins INTO v_points,v_coins FROM public._resident_club_event_rate(v_kind);
    IF NOT FOUND THEN RETURN v_result; END IF;
  END IF;

  -- An existing award can be reversed after deactivation or loss of
  -- residency. Positive operations require current eligibility.
  IF p_attended THEN
    IF v_event.start_time IS NULL OR v_event.start_time < public._resident_activity_start() OR v_event.start_time > now()
      THEN RETURN v_result; END IF;
    PERFORM 1 FROM public.profiles WHERE user_id=p_user_id AND participant_status='club_resident' AND approved FOR SHARE;
    IF NOT FOUND THEN RETURN v_result; END IF;
  ELSE
    v_points := -v_points;
    v_coins := -v_coins;
  END IF;

  v_action := CASE WHEN NOT p_attended THEN 'reverse' WHEN v_existing THEN 'restore' ELSE 'award' END;
  IF v_coins <> 0 THEN v_tx := gen_random_uuid(); END IF;
  IF NOT v_existing THEN v_award.id := gen_random_uuid(); END IF;

  v_entry := jsonb_build_array(jsonb_build_object('at',now(),'by',p_actor,'action',v_action,
    'points',v_points,'coins',v_coins,'tx_id',v_tx,'origin',p_origin,'club_kind',v_kind));
  IF v_existing THEN
    UPDATE public.resident_reward_awards SET
      status=CASE WHEN p_attended THEN 'active' ELSE 'reversed' END,
      reversed_at=CASE WHEN p_attended THEN NULL ELSE now() END,
      reversed_by=CASE WHEN p_attended THEN NULL ELSE p_actor END,
      updated_at=now(),history=history||v_entry
    WHERE id=v_award.id;
  ELSE
    INSERT INTO public.resident_reward_awards(id,user_id,schedule_id,award_kind,points,coins,created_by,history)
    VALUES (v_award.id,p_user_id,p_schedule_id,'club_event',v_points,v_coins,p_actor,v_entry);
  END IF;

  -- Reserve the exact transaction in award history before writing the wallet.
  IF v_tx IS NOT NULL THEN
    INSERT INTO public.coin_transactions(id,user_id,amount,reason,source_type,source_id,created_by)
    VALUES (v_tx,p_user_id,v_coins,CASE v_action WHEN 'reverse' THEN 'Сторно награды за клубное мероприятие'
      WHEN 'restore' THEN 'Восстановление награды за клубное мероприятие' ELSE 'Посещение клубного мероприятия' END,
      'resident_club_event',v_award.id,p_actor);
  END IF;
  RETURN jsonb_build_object('changed',true,'points_delta',v_points,'coins_delta',v_coins);
END;
$$;

-- Keep the production functions' ownership, ACL, training and attendance
-- behavior. Stop if the expected installed bodies differ.
DO $patch$
DECLARE v record; v_def text;
BEGIN
  FOR v IN SELECT * FROM (VALUES
    ('public.founder_confirm_attendance(uuid,jsonb)',
      $old$v_award := public._resident_apply_training_award(p_schedule_id, (v_mark->>'user_id')::uuid, (v_mark->>'attended')::boolean, v_uid);$old$,
      $new$IF EXISTS (SELECT FROM public._resident_club_event_rate(public._resident_effective_club_event_kind(p_schedule_id,v_event.club_kind)))
        OR EXISTS (SELECT FROM public.resident_reward_awards a
          WHERE a.schedule_id=p_schedule_id AND a.user_id=(v_mark->>'user_id')::uuid AND a.award_kind='club_event') THEN
        v_award := public._resident_apply_club_event_award(p_schedule_id, (v_mark->>'user_id')::uuid, (v_mark->>'attended')::boolean, v_uid);
      ELSE
        v_award := public._resident_apply_training_award(p_schedule_id, (v_mark->>'user_id')::uuid, (v_mark->>'attended')::boolean, v_uid);
      END IF;$new$),
    ('public._resident_protect_confirmed_event()',
      $old$IF NEW.club_kind IS DISTINCT FROM OLD.club_kind THEN$old$,
      $new$IF NEW.club_kind IS DISTINCT FROM OLD.club_kind
     OR (EXISTS (SELECT FROM public.resident_reward_awards a WHERE a.schedule_id=OLD.id AND a.award_kind='club_event')
       AND (NEW.schedule_type IS DISTINCT FROM OLD.schedule_type
         OR (NEW.start_time >= public._resident_activity_start()) IS DISTINCT FROM
            (OLD.start_time >= public._resident_activity_start()))) THEN$new$),
    ('public.get_resident_activity_dashboard_web()',
      $old$'training_count', count(*) FILTER (WHERE award_kind = 'training'),$old$,
      $new$'training_count', count(*) FILTER (WHERE award_kind = 'training'),
    'event_count', count(*) FILTER (WHERE award_kind = 'club_event'),
    'event_points', COALESCE(sum(points) FILTER (WHERE award_kind = 'club_event'),0),
    'event_coins', COALESCE(sum(coins) FILTER (WHERE award_kind = 'club_event'),0),$new$)
  ) AS changes(signature,before_sql,after_sql) LOOP
    v_def := pg_get_functiondef(v.signature::regprocedure);
    IF (length(v_def)-length(replace(v_def,v.before_sql,''))) <> length(v.before_sql) THEN
      RAISE EXCEPTION 'Unexpected function definition: %',v.signature;
    END IF;
    EXECUTE replace(v_def,v.before_sql,v.after_sql);
  END LOOP;
END;
$patch$;

-- Event rates are snapshotted on the initial award. No later rule edit
-- or correction may change that snapshot or remove past audit entries.
CREATE FUNCTION public._resident_preserve_club_event_award()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF TG_OP IN ('INSERT','UPDATE') AND NEW.award_kind='club_event' THEN
    IF current_user IN ('anon','authenticated','service_role') THEN
      RAISE EXCEPTION 'club_event_award_requires_confirmation' USING ERRCODE='42501';
    END IF;
    IF TG_OP='INSERT' THEN RETURN NEW; END IF;
    IF OLD.award_kind<>'club_event' THEN
      RAISE EXCEPTION 'club_event_reward_snapshot_immutable' USING ERRCODE='23514';
    END IF;
  ELSIF TG_OP='INSERT' THEN RETURN NEW;
  END IF;
  IF OLD.award_kind <> 'club_event' THEN
    IF TG_OP='DELETE' THEN RETURN OLD; END IF;
    RETURN NEW;
  END IF;
  IF TG_OP='DELETE' THEN RAISE EXCEPTION 'club_event_award_history_required' USING ERRCODE='23514'; END IF;
  IF (NEW.id,NEW.user_id,NEW.schedule_id,NEW.award_kind,NEW.points,NEW.coins,NEW.created_by,NEW.created_at)
     IS DISTINCT FROM
     (OLD.id,OLD.user_id,OLD.schedule_id,OLD.award_kind,OLD.points,OLD.coins,OLD.created_by,OLD.created_at)
     OR EXISTS (
       SELECT FROM jsonb_array_elements(OLD.history) WITH ORDINALITY original(entry,position)
       WHERE NEW.history->((original.position-1)::integer) IS DISTINCT FROM original.entry
     ) THEN RAISE EXCEPTION 'club_event_reward_snapshot_immutable' USING ERRCODE='23514'; END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_resident_preserve_club_event_award BEFORE INSERT OR UPDATE OR DELETE ON public.resident_reward_awards
FOR EACH ROW EXECUTE FUNCTION public._resident_preserve_club_event_award();

-- Check both sides of the link. A caller of a generic coin RPC cannot
-- reserve an audit entry, and the same reserved transaction ID is unique.
CREATE FUNCTION public._resident_guard_club_event_coins()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF TG_OP IN ('UPDATE','DELETE') AND OLD.source_type='resident_club_event' THEN
    RAISE EXCEPTION 'club_event_coin_operation_is_immutable' USING ERRCODE='42501';
  END IF;
  IF TG_OP='DELETE' THEN RETURN OLD; END IF;

  IF NEW.source_type='resident_club_event' THEN
    IF TG_OP<>'INSERT' OR NEW.rule_id IS NOT NULL OR NEW.amount=0 OR NEW.created_by IS NULL
      OR NOT EXISTS (
        SELECT FROM public.resident_reward_awards a
        WHERE a.id=NEW.source_id AND a.award_kind='club_event' AND a.user_id=NEW.user_id
          AND a.history @> jsonb_build_array(jsonb_build_object(
            'tx_id',NEW.id,'coins',NEW.amount,'by',NEW.created_by))
      ) THEN RAISE EXCEPTION 'club_event_coin_operation_requires_audit' USING ERRCODE='42501'; END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_resident_guard_club_event_coins BEFORE INSERT OR UPDATE OR DELETE
ON public.coin_transactions FOR EACH ROW EXECUTE FUNCTION public._resident_guard_club_event_coins();

-- The trigger DDL holds the ledger write lock. Existing rows with this
-- source precede the verified link and must be reconciled separately.
DO $$
BEGIN
  IF EXISTS (SELECT FROM public.coin_transactions WHERE source_type='resident_club_event') THEN
    RAISE EXCEPTION 'Existing resident_club_event coin operations require review before installation';
  END IF;
END;
$$;

CREATE FUNCTION public._resident_check_club_event_coin_audit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_previous_length int := 0;
BEGIN
  IF TG_OP='UPDATE' THEN v_previous_length := jsonb_array_length(OLD.history); END IF;
  IF EXISTS (
    SELECT FROM jsonb_array_elements(NEW.history) WITH ORDINALITY AS audit(entry,position)
    WHERE audit.position>v_previous_length AND audit.entry->'coins'<>'0'::jsonb
      AND NOT EXISTS (
        SELECT FROM public.coin_transactions tx
        WHERE tx.id=(audit.entry->>'tx_id')::uuid AND tx.source_type='resident_club_event'
          AND tx.source_id=NEW.id AND tx.user_id=NEW.user_id
          AND to_jsonb(tx.amount)=audit.entry->'coins' AND to_jsonb(tx.created_by)=audit.entry->'by'
      )
  ) THEN RAISE EXCEPTION 'club_event_audit_requires_coin_operation' USING ERRCODE='23514'; END IF;
  RETURN NULL;
END;
$$;
CREATE CONSTRAINT TRIGGER trg_resident_check_club_event_coin_audit AFTER INSERT OR UPDATE
ON public.resident_reward_awards DEFERRABLE INITIALLY DEFERRED FOR EACH ROW
WHEN (NEW.award_kind='club_event') EXECUTE FUNCTION public._resident_check_club_event_coin_audit();

-- The existing rating and award history both consume this view. Training
-- visits and the 3/3 calculation still use their separate training-only view.
CREATE OR REPLACE VIEW public._resident_activity_awards WITH (security_invoker=true) AS
SELECT a.* FROM public.resident_reward_awards a
WHERE a.award_kind='club_event'
OR (a.award_kind='training' AND EXISTS (
  SELECT FROM public.schedules s WHERE s.id=a.schedule_id AND s.schedule_type='club'
    AND s.club_kind IN ('training_bjj','training_ofp','training_kick')
    AND s.start_time>=public._resident_activity_start()
))
OR (a.award_kind='week_full' AND (
  a.history @> '[{"resident_activity":true}]'
  OR (a.created_at>=public._resident_activity_start() AND EXISTS (
    SELECT FROM public._resident_activity_full_weeks w WHERE w.user_id=a.user_id AND w.credit_week=a.week_start
  ))
));

-- Operator-only candidates for the read-only inspection and write scripts.
CREATE VIEW public._resident_club_event_backfill_candidates WITH (security_invoker=true) AS
SELECT s.id AS schedule_id, s.title, s.start_time, classified.kind AS club_kind, sp.user_id, sp.attended_marked_by AS confirmed_by,
       rate.points, rate.coins
FROM public.schedules s
JOIN public.schedule_participants sp ON sp.schedule_id=s.id
JOIN public.profiles p ON p.user_id=sp.user_id
CROSS JOIN LATERAL (SELECT public._resident_effective_club_event_kind(s.id,s.club_kind) AS kind) classified
CROSS JOIN LATERAL public._resident_club_event_rate(classified.kind) rate
WHERE s.schedule_type='club' AND s.is_active AND s.start_time>=public._resident_activity_start() AND s.start_time<=now()
  AND p.participant_status='club_resident' AND p.approved
  AND sp.attended AND sp.attended_marked_at IS NOT NULL AND public.is_kemp_founder(sp.attended_marked_by)
  AND NOT EXISTS (SELECT FROM public.resident_reward_awards a
    WHERE a.schedule_id=s.id AND a.user_id=sp.user_id AND a.award_kind='club_event');

REVOKE ALL ON public._resident_club_event_backfill_candidates FROM PUBLIC,anon,authenticated,service_role;

REVOKE ALL ON FUNCTION public._resident_club_event_rate(text),
  public._resident_effective_club_event_kind(uuid,text),
  public._resident_apply_club_event_award(uuid,uuid,boolean,uuid,text),
  public._resident_preserve_club_event_award(),public._resident_validate_reviewed_event_kind(),
  public._resident_guard_club_event_coins(),public._resident_check_club_event_coin_audit()
FROM PUBLIC,anon,authenticated,service_role;

UPDATE public.resident_club_event_rollback_defs
SET installed_definition=CASE object_name
  WHEN 'activity_awards_view' THEN pg_get_viewdef('public._resident_activity_awards'::regclass)
  WHEN 'award_kind_check' THEN (
    SELECT pg_get_constraintdef(oid) FROM pg_constraint
    WHERE conrelid='public.resident_reward_awards'::regclass AND conname='resident_reward_awards_award_kind_check')
  ELSE pg_get_functiondef(object_name::regprocedure) END;

COMMIT;
