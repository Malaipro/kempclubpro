\set ON_ERROR_STOP on
SELECT public.test_expect('public.generate_referral_code()'::regprocedure IN (
  SELECT oid FROM pg_proc WHERE prorettype='trigger'::regtype), 'production generator returns trigger');

UPDATE public.profiles SET referral_code=NULL WHERE user_id='00000000-0000-0000-0000-000000000001';
SET ROLE authenticated;
SET test.uid='00000000-0000-0000-0000-000000000001';
SELECT public.test_expect(public.ensure_referral_code(auth.uid()) ~ '^[0-9A-F]{8}$',
 'approved resident without code gets one through the legacy RPC');
RESET ROLE;

SELECT public.test_expect((SELECT referral_code='OTHERREF' FROM public.profiles
 WHERE user_id='00000000-0000-0000-0000-000000000002'), 'existing codes survive install and backfill');
UPDATE public.profiles SET referral_code=NULL WHERE user_id='00000000-0000-0000-0000-000000000002';
SET ROLE authenticated;
SET test.uid='00000000-0000-0000-0000-000000000002';
SELECT public.get_resident_referral_summary_web()->>'code' AS summary_code \gset
SELECT public.test_expect(:'summary_code' ~ '^[0-9A-F]{8}$'
 AND public.ensure_referral_code(auth.uid())=:'summary_code'
 AND public.get_resident_referral_summary_web()->>'code'=:'summary_code',
 'summary backfills its missing code once and shares it with the legacy RPC');
RESET ROLE;

CREATE FUNCTION pg_temp.expect_guard(statement text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE v_detail text;
BEGIN
  BEGIN EXECUTE statement; EXCEPTION WHEN insufficient_privilege THEN v_detail := SQLERRM; END;
  PERFORM public.test_expect(v_detail='protected_referral_profile_fields','guard rejects client-supplied protected profile fields');
END;
$$;

INSERT INTO auth.users(id) VALUES ('ee090000-0000-0000-0000-000000000001'),('ee090000-0000-0000-0000-000000000002');
SET ROLE authenticated;
SET test.uid='ee090000-0000-0000-0000-000000000001';
INSERT INTO public.profiles(user_id,first_name) VALUES (auth.uid(),'Local client');
SELECT public.test_expect((SELECT referral_code ~ '^[0-9A-F]{8}$' AND NOT approved
 FROM public.profiles WHERE user_id=auth.uid()), 'guard runs before generator on client INSERT');
SELECT pg_temp.expect_guard($q$UPDATE public.profiles SET referral_code='ABCDEF12' WHERE user_id=auth.uid()$q$);
SELECT pg_temp.expect_guard($q$UPDATE public.profiles SET participant_status='club_resident' WHERE user_id=auth.uid()$q$);
SET test.uid='ee090000-0000-0000-0000-000000000002';
SELECT pg_temp.expect_guard($q$INSERT INTO public.profiles(user_id,first_name,referral_code)
VALUES (auth.uid(),'Local client','ABCDEF12')$q$);
SELECT pg_temp.expect_guard($q$INSERT INTO public.profiles(user_id,first_name,participant_status)
VALUES (auth.uid(),'Local client','club_resident')$q$);
RESET ROLE;

-- Reproduce the DB boundary of signup / create-user with the repository Auth hook.
ALTER TABLE auth.users ADD COLUMN raw_user_meta_data jsonb;
ALTER TABLE public.profiles ADD COLUMN email text, ALTER COLUMN participant_status SET DEFAULT 'intensive_active';
CREATE ROLE supabase_auth_admin NOLOGIN;
GRANT USAGE ON SCHEMA auth TO supabase_auth_admin;
GRANT INSERT ON auth.users TO supabase_auth_admin;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

SET ROLE supabase_auth_admin;
SET test.uid='';
INSERT INTO auth.users(id,email,raw_user_meta_data) VALUES (
 'ee090000-0000-0000-0000-000000000003','compat-web@example.test',
 '{"first_name":"Web signup","referral_code":"ABCDEF12","approved":true,"participant_status":"club_resident"}'
);
RESET ROLE;
SELECT public.test_expect((SELECT referral_code ~ '^[0-9A-F]{8}$' AND referral_code<>'ABCDEF12'
 AND NOT approved AND participant_status='intensive_active' AND display_name='compat-web@example.test'
 FROM public.profiles WHERE user_id='ee090000-0000-0000-0000-000000000003'),
 'Auth signup generates a code and ignores privileged signup metadata');

SET ROLE service_role;
SET test.uid='';
SELECT public.link_or_create_telegram_profile('compat-tg',NULL,'Telegram signup',NULL,'+79991116661',:'summary_code') AS telegram_result \gset
RESET ROLE;
SELECT public.test_expect(:'telegram_result'::jsonb @> '{"status":"application_created","linked":false}',
 'Telegram service role creates the normal pending lead');
SELECT :'telegram_result'::jsonb->>'lead_id' AS telegram_lead \gset
SET ROLE supabase_auth_admin;
INSERT INTO auth.users(id,email,raw_user_meta_data) VALUES (
 'ee090000-0000-0000-0000-000000000004','compat-tg@example.test','{"first_name":"Telegram signup"}'
);
RESET ROLE;
UPDATE public.profiles SET phone='+79991116661' WHERE user_id='ee090000-0000-0000-0000-000000000004';
SELECT referral_code AS telegram_code FROM public.profiles WHERE user_id='ee090000-0000-0000-0000-000000000004' \gset
SET ROLE authenticated;
SET test.uid='00000000-0000-0000-0000-000000000006';
SELECT public.test_expect(public.link_telegram_lead_to_profile(:'telegram_lead','ee090000-0000-0000-0000-000000000004') @>
 '{"linked":true,"referral_award":null}','admin can bind Telegram signup without awarding coins');
RESET ROLE;
SELECT public.test_expect((SELECT referral_code=:'telegram_code' AND referral_code ~ '^[0-9A-F]{8}$' AND telegram_id='compat-tg'
 FROM public.profiles WHERE user_id='ee090000-0000-0000-0000-000000000004'),
 'Telegram registration retains the preexisting generated code');
SELECT public.test_expect(NOT EXISTS (SELECT FROM public.coin_transactions WHERE source_type LIKE 'referral%'),
 'registration and Telegram linkage do not award referral coins');
