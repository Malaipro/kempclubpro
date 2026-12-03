-- After the new Join UI is serving. Cached old forms lose the submit path.
BEGIN;
SET LOCAL lock_timeout = '4s';
REVOKE INSERT (referrer_user_id,referral_code,name,phone,telegram,comment,status,bonus_awarded)
ON public.referral_leads FROM anon, authenticated;
COMMIT;
