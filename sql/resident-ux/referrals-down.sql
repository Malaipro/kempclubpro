-- UI rollback does not require this file. Restores legacy behavior only before any paid decision.
BEGIN;
SET LOCAL lock_timeout = '4s';
LOCK TABLE public.referral_leads IN ACCESS EXCLUSIVE MODE;
LOCK TABLE resident_referral_private.payments IN ACCESS EXCLUSIVE MODE;
DO $$
DECLARE v_prior record;
BEGIN
  IF EXISTS (SELECT FROM resident_referral_private.payments) THEN
    RAISE EXCEPTION 'referral rollback refused: paid decisions must remain auditable';
  END IF;
  IF EXISTS (SELECT FROM public.referral_leads WHERE participant_user_id IS NOT NULL) THEN
    RAISE EXCEPTION 'referral rollback refused: preserve captured participant attribution';
  END IF;
  FOR v_prior IN SELECT definition FROM resident_referral_private.prior_functions LOOP
    EXECUTE v_prior.definition;
  END LOOP;
END;
$$;
-- Empty financial rollback leaves profile protection and removes public table ingress.
REVOKE INSERT (referrer_user_id,referral_code,name,phone,telegram,comment,status,bonus_awarded)
ON public.referral_leads FROM anon, authenticated;
DROP TRIGGER trg_bridge_legacy_referral_submit ON public.referral_leads;
DROP TRIGGER trg_guard_referral_lead_update ON public.referral_leads;
DROP FUNCTION resident_referral_private.bridge_legacy_submit();
DROP FUNCTION resident_referral_private.guard_lead_update();
DROP TRIGGER trg_resident_referral_guard_ledger ON public.coin_transactions;
DROP FUNCTION public.submit_resident_referral(text,text,text,text,text);
DROP FUNCTION public.get_resident_referral_summary_web();
DROP FUNCTION public.admin_get_paid_intensive_referral_candidate(uuid);
DROP FUNCTION public.admin_confirm_paid_intensive_referral(uuid,uuid);
DROP FUNCTION public.admin_reverse_paid_intensive_referral(uuid,text);
DROP FUNCTION resident_referral_private.payment_candidate(public.referral_leads);
DROP FUNCTION resident_referral_private.guard_ledger();
DROP FUNCTION resident_referral_private.capture_lead(uuid,text,text,text);
DROP TABLE resident_referral_private.prior_functions;
DROP TABLE resident_referral_private.payments;
ALTER TABLE public.referral_leads DROP COLUMN participant_user_id;
DROP SCHEMA resident_referral_private;
COMMIT;
