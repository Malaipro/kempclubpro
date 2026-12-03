\set ON_ERROR_STOP on

INSERT INTO public.coin_transactions(user_id,amount,reason) VALUES
 ('00000000-0000-0000-0000-000000000001',17,'Other historical coins'),
 ('00000000-0000-0000-0000-000000000001',-2,'Historical expense');
INSERT INTO public.rewards(id,title,cost_coins,stock)
VALUES ('ee030000-0000-0000-0000-000000000001','Синтетическая цель',5050,2);
INSERT INTO public.resident_reward_goals(user_id,reward_id)
VALUES ('00000000-0000-0000-0000-000000000001','ee030000-0000-0000-0000-000000000001');
CREATE TEMP TABLE rating_before AS SELECT * FROM public._resident_activity_ranks;

BEGIN;
UPDATE public.profiles SET referral_code=NULL WHERE user_id='00000000-0000-0000-0000-000000000002';
UPDATE public.referral_settings SET enabled=false;
SELECT set_config('test.uid','00000000-0000-0000-0000-000000000002',true);
SET LOCAL ROLE authenticated;
SELECT public.test_expect(public.get_resident_referral_summary_web() @> '{"code":null,"enabled":false}',
 'disabled referral program does not provision a new code');
RESET ROLE;
UPDATE public.referral_settings SET enabled=true;
SET LOCAL ROLE authenticated;
SELECT public.get_resident_referral_summary_web()->>'code' AS generated_code \gset
SELECT public.test_expect(:'generated_code' ~ '^[A-F0-9]{8}$'
 AND public.get_resident_referral_summary_web()->>'code'=:'generated_code',
 'approved resident gets a stable invitation link without a previous code');
ROLLBACK;

SET ROLE anon;
SELECT public.test_expect(NOT has_function_privilege('anon','public.get_resident_referral_summary_web()','EXECUTE'), 'anonymous visitors cannot read wallets');
SELECT public.submit_resident_referral('uxref','Заявка из сайта','+7 999 000 10 01',NULL,NULL);
RESET ROLE;
SELECT public.test_expect((SELECT count(*)=1 AND bool_and(referrer_user_id='00000000-0000-0000-0000-000000000001' AND NOT bonus_awarded)
 FROM referral_leads WHERE referral_code='UXREF'), 'site code attributes a new unpaid application');
SELECT id AS web_lead FROM referral_leads WHERE referral_code='UXREF' \gset
SELECT public.test_expect(NOT EXISTS (SELECT FROM coin_transactions WHERE source_type LIKE 'referral%' OR source_type = 'telegram_lead'), 'submitting a valid referral earns zero coins');

INSERT INTO public.contact_submissions(id,name,phone,ref_code)
VALUES ('ee040000-0000-0000-0000-000000000001','Участник сайта','89990001001','UXREF');
INSERT INTO public.telegram_leads(id,telegram_id,phone,normalized_phone,referral_code,telegram_first_name)
VALUES
 ('ee050000-0000-0000-0000-000000000001','fixture-tg-first','+79990001001','9990001001','OTHERREF','Повтор по Telegram'),
 ('ee050000-0000-0000-0000-000000000002','fixture-tg-second','+79990001002','9990001002','OTHERREF','Новый по Telegram');

SELECT set_config('test.uid','00000000-0000-0000-0000-000000000006',false);
SELECT public.test_expect((public.enroll_application('ee040000-0000-0000-0000-000000000001','ee020000-0000-0000-0000-000000000001',
  'ee010000-0000-0000-0000-000000000001')->>'referral_awarded')::boolean = false,
  'site enrollment attaches without paying');
SELECT public.test_expect((SELECT participant_user_id='ee010000-0000-0000-0000-000000000001' FROM referral_leads WHERE id=:'web_lead'),
 'confirmed identity stays with the attributed web lead');
SELECT public.test_expect(public.link_telegram_lead_to_profile('ee050000-0000-0000-0000-000000000001',
 'ee010000-0000-0000-0000-000000000001') @> '{"linked":true,"referrer_id":"00000000-0000-0000-0000-000000000001","referral_award":null}',
 'Telegram linking cannot replace attribution or pay coins');
SELECT public.test_expect(public.link_telegram_lead_to_profile('ee050000-0000-0000-0000-000000000002',
 'ee010000-0000-0000-0000-000000000002') @> '{"linked":true,"referrer_id":"00000000-0000-0000-0000-000000000002","referral_award":null}',
 'Telegram-only invitation appears without reward');
SELECT public.test_expect(NOT EXISTS (SELECT FROM coin_transactions WHERE source_type LIKE 'referral%' OR source_type = 'telegram_lead'), 'enrollment and Telegram linking do not award money');

SELECT set_config('test.uid','00000000-0000-0000-0000-000000000001',false);
SELECT public.test_expect(public.get_resident_referral_summary_web() @>
 '{"code":"UXREF","bonus_amount":5000,"total":1,"confirmed":0,"in_progress":1,"training":140,"referral":0,"other":17,"spent":72,"balance":85}',
 'wallet includes gross by source, net balance and only own pending invitations');

BEGIN;
INSERT INTO public.coin_transactions(user_id,amount,reason,source_type)
VALUES ('00000000-0000-0000-0000-000000000001',1,'Historic training','training_attendance');
SELECT public.test_expect(public.get_resident_referral_summary_web() @>
 '{"training":141,"other":17,"balance":86}', 'historical training credits stay in the training category');
ROLLBACK;

CREATE FUNCTION pg_temp.expect_failure(p_command text,p_message text)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE v_message text;
BEGIN
  BEGIN EXECUTE p_command;
  EXCEPTION WHEN OTHERS THEN v_message := SQLERRM; END;
  PERFORM public.test_expect(v_message LIKE '%' || p_message || '%', p_message);
END;
$$;

SET ROLE authenticated;
SELECT pg_temp.expect_failure(format('SELECT public.admin_confirm_paid_intensive_referral(%L,%L)', :'web_lead',
 'ee010000-0000-0000-0000-000000000001'), 'forbidden');
SELECT public.test_expect(NOT has_function_privilege('service_role','public.admin_confirm_paid_intensive_referral(uuid,uuid)','EXECUTE'),
 'machine role has no permission to attest payment');
RESET ROLE;
SELECT set_config('test.uid','00000000-0000-0000-0000-000000000006',false);
SELECT pg_temp.expect_failure(format('SELECT public.confirm_referral_lead(%L)', :'web_lead'),'paid_intensive_confirmation_required');
SELECT pg_temp.expect_failure(format('SELECT public.admin_confirm_referral(%L)', :'web_lead'),'paid_intensive_confirmation_required');
SELECT pg_temp.expect_failure(format('SELECT public.award_coins_by_rule(%L,%L,%L,%L)', '00000000-0000-0000-0000-000000000001',
 'referral_confirmed','referral_lead',:'web_lead'),'paid_intensive_confirmation_required');
SELECT pg_temp.expect_failure(format('SELECT public.award_coins_by_rule(%L,%L,%L,%L)', '00000000-0000-0000-0000-000000000001',
 'referral_telegram_signup','telegram_lead','ee050000-0000-0000-0000-000000000001'),'paid_intensive_confirmation_required');
SELECT pg_temp.expect_failure($q$INSERT INTO coin_transactions(user_id,amount,reason,source_type)
 VALUES ('00000000-0000-0000-0000-000000000001',2,'Legacy invitation','invite_participant')$q$,
 'paid_intensive_confirmation_required');
SELECT pg_temp.expect_failure(format('INSERT INTO coin_transactions(user_id,amount,reason,source_type,source_id)
 VALUES (%L,5000,%L,%L,%L)', '00000000-0000-0000-0000-000000000001','Unreserved fixture','referral_intensive_paid',
 'ee010000-0000-0000-0000-000000000001'),'paid_intensive_confirmation_required');
SELECT pg_temp.expect_failure(format('SELECT public.admin_confirm_paid_intensive_referral(%L,%L)', :'web_lead',
 'ee010000-0000-0000-0000-000000000002'), 'referral_participant_mismatch');

SELECT public.test_expect(public.admin_get_paid_intensive_referral_candidate(:'web_lead') @>
 '{"candidates":[{"user_id":"ee010000-0000-0000-0000-000000000001"}],"can_reverse":false}', 'admin can identify the one linked participant');
SELECT public.test_expect(public.admin_confirm_paid_intensive_referral(:'web_lead','ee010000-0000-0000-0000-000000000001') @>
 '{"awarded":true,"amount":5000}', 'explicit paid confirmation credits exactly configured amount');
SELECT public.test_expect(public.admin_confirm_paid_intensive_referral(:'web_lead','ee010000-0000-0000-0000-000000000001') @>
 '{"awarded":false,"duplicate":true}', 'retry preserves a single credit');

INSERT INTO public.referral_leads(id,referrer_user_id,referral_code,name,phone,bitrix_lead_id)
VALUES ('ee060000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002','OTHERREF',
 'Дубль Bitrix','8 999 000 10 01','fixture-bitrix-deal');
SELECT pg_temp.expect_failure($q$SELECT public.admin_confirm_paid_intensive_referral('ee060000-0000-0000-0000-000000000001',
 'ee010000-0000-0000-0000-000000000001')$q$, 'referral_participant_already_rewarded');
BEGIN;
INSERT INTO auth.users(id) VALUES ('ee010000-0000-0000-0000-000000000003');
INSERT INTO public.profiles(user_id,first_name,phone,participant_status,current_stream_id,approved)
VALUES ('ee010000-0000-0000-0000-000000000003','Дублирующий профиль','8 999 000 10 01','intensive_active','ee020000-0000-0000-0000-000000000001',true);
UPDATE public.referral_leads SET participant_user_id='ee010000-0000-0000-0000-000000000003'
WHERE id='ee060000-0000-0000-0000-000000000001';
SELECT pg_temp.expect_failure($q$SELECT public.admin_confirm_paid_intensive_referral('ee060000-0000-0000-0000-000000000001',
 'ee010000-0000-0000-0000-000000000003')$q$, 'referral_participant_already_rewarded');
ROLLBACK;

SELECT public.test_expect((SELECT referral_coins=0 FROM public.profiles WHERE user_id='00000000-0000-0000-0000-000000000001'),
 'referral_coins is not written');
SELECT public.test_expect(NOT EXISTS (SELECT * FROM rating_before EXCEPT SELECT * FROM public._resident_activity_ranks),
 'referral credit cannot change club points or ranking');

SELECT set_config('test.uid','00000000-0000-0000-0000-000000000001',false);
SELECT public.test_expect(public.get_resident_referral_summary_web() @>
 '{"referral":5000,"referral_net":5000,"confirmed":1,"balance":5085}', 'credit appears in ledger-derived resident summary');
SELECT public.test_expect(public.get_resident_activity_dashboard_web() @>
 '{"balance":5085,"goal_id":"ee030000-0000-0000-0000-000000000001"}', 'same wallet feeds the saved goal');
SELECT set_config('test.uid','00000000-0000-0000-0000-000000000002',false);
SELECT public.test_expect(public.get_resident_referral_summary_web() @>
 '{"code":"OTHERREF","total":2,"confirmed":0,"referral_net":0}', 'other resident sees only own leads and coins');

UPDATE public.referral_settings SET bonus_amount=6000;
SELECT set_config('test.uid','00000000-0000-0000-0000-000000000006',false);
SELECT public.test_expect(public.admin_reverse_paid_intensive_referral(:'web_lead','Синтетическая ошибка подтверждения') @>
 '{"reversed":true,"amount":-5000}', 'controlled reversal uses original amount after settings change');
SELECT public.test_expect(public.admin_reverse_paid_intensive_referral(:'web_lead','Повтор запроса') @>
 '{"reversed":false,"duplicate":true}', 'repeat reversal does not debit twice');
SELECT public.test_expect(public.admin_confirm_paid_intensive_referral(:'web_lead','ee010000-0000-0000-0000-000000000001') @>
 '{"awarded":false,"duplicate":true,"reversed":true}', 'reversed payment retains idempotency key');
SELECT public.test_expect((SELECT count(*)=2 AND sum(amount)=0 FROM coin_transactions WHERE source_id='ee010000-0000-0000-0000-000000000001'),
 'credit and compensation remain in shared ledger');
SELECT public.test_expect((SELECT reversal_reason='Синтетическая ошибка подтверждения' AND reversed_by IS NOT NULL
 FROM resident_referral_private.payments WHERE lead_id=:'web_lead'), 'reversal records actor and reason');
SELECT pg_temp.expect_failure($q$DELETE FROM coin_transactions WHERE source_type='referral_intensive_paid'$q$,
 'referral_ledger_is_append_only');
SELECT set_config('test.uid','00000000-0000-0000-0000-000000000001',false);
SELECT public.test_expect(public.get_resident_referral_summary_web() @>
 '{"referral":5000,"referral_net":0,"confirmed":0,"in_progress":0,"spent":5072,"balance":85}', 'wallet and attribution account for compensation');
