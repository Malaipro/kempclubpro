\set ON_ERROR_STOP on

CREATE FUNCTION pg_temp.denied(command text, expected text) RETURNS void
LANGUAGE plpgsql AS $$
DECLARE got text;
BEGIN
  BEGIN EXECUTE command; EXCEPTION WHEN OTHERS THEN got := SQLERRM; END;
  PERFORM public.test_expect(got LIKE '%' || expected || '%', expected);
END;
$$;

SET ROLE anon;
SET test.uid='';
SELECT pg_temp.denied($q$INSERT INTO public.referral_leads(referral_code,name,phone,participant_user_id)
VALUES ('UXREF','Security fixture','+79990001001','ee010000-0000-0000-0000-000000000001')$q$, 'permission denied');
SELECT pg_temp.denied($q$INSERT INTO public.referral_leads(referral_code,name,phone,bonus_amount)
VALUES ('UXREF','Security fixture','+79990001001',5000)$q$, 'permission denied');
SELECT pg_temp.denied($q$INSERT INTO public.referral_leads(referral_code,name,phone,status,bonus_awarded)
VALUES ('UXREF','Security fixture','+79990001001','new',true)$q$, 'invalid_legacy_referral_submission');
SELECT pg_temp.denied($q$SELECT public.ensure_referral_code('00000000-0000-0000-0000-000000000001')$q$, 'permission denied');
SELECT pg_temp.denied($q$INSERT INTO public.profiles(user_id,approved)
VALUES ('00000000-0000-0000-0000-000000000001',true)$q$, 'protected_referral_profile_fields');
INSERT INTO public.referral_leads(referrer_user_id,referral_code,name,phone,telegram,comment,status,bonus_awarded)
VALUES ('00000000-0000-0000-0000-000000000002','UXREF','Old Join','+79990001001',NULL,NULL,'new',false);
SELECT public.submit_resident_referral('UXREF','New Join','+79990001003',NULL,NULL);
RESET ROLE;
SELECT public.test_expect((SELECT count(*)=2 AND bool_and(referrer_user_id='00000000-0000-0000-0000-000000000001'
  AND participant_user_id IS NULL AND NOT bonus_awarded AND NOT reward_issued) FROM public.referral_leads),
  'old and new Join each create one canonical unpaid lead');
SELECT id AS web_lead FROM public.referral_leads WHERE name='Old Join' \gset

UPDATE public.profiles SET approved=false WHERE user_id='ee010000-0000-0000-0000-000000000001';
SET ROLE authenticated;
SET test.uid='ee010000-0000-0000-0000-000000000001';
SELECT pg_temp.denied($q$INSERT INTO public.referral_leads(referral_code,name,phone,participant_user_id)
VALUES ('UXREF','Security fixture','+79990001001','ee010000-0000-0000-0000-000000000001')$q$, 'permission denied');
SELECT pg_temp.denied($q$UPDATE public.profiles SET participant_status='club_resident' WHERE user_id=auth.uid()$q$, 'protected_referral_profile_fields');
SELECT pg_temp.denied($q$UPDATE public.profiles SET approved=true WHERE user_id=auth.uid()$q$, 'protected_referral_profile_fields');
SELECT pg_temp.denied($q$UPDATE public.profiles SET referral_code='PRIVATE' WHERE user_id=auth.uid()$q$, 'protected_referral_profile_fields');
SELECT pg_temp.denied($q$UPDATE public.profiles SET current_stream_id=NULL WHERE user_id=auth.uid()$q$, 'protected_referral_profile_fields');
SELECT pg_temp.denied($q$SELECT public.test_legacy_status_write(auth.uid())$q$, 'protected_referral_profile_fields');
SELECT pg_temp.denied($q$SELECT public.ensure_referral_code('00000000-0000-0000-0000-000000000001')$q$, 'forbidden');
SELECT public.test_expect(public.ensure_referral_code(auth.uid()) IS NULL,'intensive user cannot provision a resident referral code');
UPDATE public.profiles SET display_name='Local profile edit' WHERE user_id=auth.uid();
SELECT public.test_expect((SELECT display_name='Local profile edit' FROM public.profiles WHERE user_id=auth.uid()),'normal profile update works');
SELECT pg_temp.denied(format('SELECT public.admin_confirm_paid_intensive_referral(%L,auth.uid())', :'web_lead'),'forbidden');
RESET ROLE;
UPDATE public.profiles SET approved=true WHERE user_id='ee010000-0000-0000-0000-000000000001';
SET ROLE authenticated;
SET test.uid='00000000-0000-0000-0000-000000000001';
SELECT public.test_expect(public.ensure_referral_code(auth.uid())='UXREF','resident retains existing code');
RESET ROLE;
UPDATE public.profiles SET referral_code=NULL WHERE user_id='00000000-0000-0000-0000-000000000001';
SET ROLE authenticated;
SELECT public.test_expect(public.get_resident_referral_summary_web()->>'code' ~ '^[A-F0-9]{8}$',
 'approved resident can generate a code through the controlled summary');
RESET ROLE;
UPDATE public.profiles SET referral_code='UXREF' WHERE user_id='00000000-0000-0000-0000-000000000001';

INSERT INTO public.telegram_leads(id,telegram_id,phone,normalized_phone,referral_code,telegram_first_name)
VALUES ('ee050000-0000-0000-0000-000000000002','fixture-tg-second','+79990001002','9990001002','OTHERREF','Telegram fixture');
SET ROLE authenticated;
SET test.uid='00000000-0000-0000-0000-000000000006';
UPDATE public.referral_leads SET status='in_progress' WHERE id=:'web_lead';
SELECT public.test_expect((SELECT status='in_progress' FROM public.referral_leads WHERE id=:'web_lead'),'admin UI moderation works');
SELECT pg_temp.denied(format('UPDATE public.referral_leads SET reward_issued=true WHERE id=%L', :'web_lead'),'protected_referral_lead_fields');
SELECT public.test_expect(public.link_telegram_lead_to_profile('ee050000-0000-0000-0000-000000000002',
 'ee010000-0000-0000-0000-000000000002') @> '{"linked":true,"referral_award":null}','admin Telegram linkage does not award');
SELECT public.test_expect(public.admin_confirm_paid_intensive_referral(:'web_lead','ee010000-0000-0000-0000-000000000001') @>
 '{"awarded":true,"amount":5000}','admin confirmation works with no CRM');
RESET ROLE;

\ir referrals-close-legacy-ingress.sql
SET ROLE anon;
SET test.uid='';
SELECT pg_temp.denied($q$INSERT INTO public.referral_leads(referral_code,name,phone) VALUES ('UXREF','Closed bridge','+79990001004')$q$, 'permission denied');
SELECT public.submit_resident_referral('UXREF','RPC after close','+79990001004',NULL,NULL);
RESET ROLE;
\ir referrals-reopen-legacy-ingress.sql
SET ROLE anon;
INSERT INTO public.referral_leads(referral_code,name,phone) VALUES ('UXREF','Restored bridge','+79990001005');
SELECT pg_temp.denied($q$INSERT INTO public.referral_leads(referral_code,name,phone,processed_by)
VALUES ('UXREF','Security fixture','+79990001006','00000000-0000-0000-0000-000000000006')$q$, 'permission denied');
RESET ROLE;
SELECT public.test_expect((SELECT count(*)=5 FROM public.referral_leads),'RPC, bridge rollback and Telegram persisted expected leads');
SELECT public.test_expect((SELECT count(*)=1 AND sum(amount)=5000 FROM public.coin_transactions
 WHERE source_type='referral_intensive_paid'),'only the explicitly confirmed payment credited the ledger');
