-- Build both legacy bonuses through the prior engine, before expanding the club period.
BEGIN;
INSERT INTO public.schedules(id,title,activity_type,start_time,end_time,schedule_type)
SELECT id,title,title,start_at,start_at+interval '1 hour','club'
FROM (VALUES
 ('ed010000-0000-0000-0000-000000000001'::uuid,'БЖЖ',timestamptz '2026-11-30 06:00+03'),
 ('ed010000-0000-0000-0000-000000000002','ОФП','2026-12-01 06:00+03'),
 ('ed010000-0000-0000-0000-000000000003','Кикбоксинг','2026-12-02 06:00+03'),
 ('ed010000-0000-0000-0000-000000000004','БЖЖ','2026-12-01 07:00+03'),
 ('ed010000-0000-0000-0000-000000000005','БЖЖ','2026-11-23 06:00+03'),
 ('ed010000-0000-0000-0000-000000000006','ОФП','2026-11-24 06:00+03'),
 ('ed010000-0000-0000-0000-000000000007','Кикбоксинг','2026-11-25 06:00+03')
) AS seeds(id,title,start_at);
INSERT INTO public.schedule_participants(schedule_id,user_id)
SELECT id, CASE WHEN id <= 'ed010000-0000-0000-0000-000000000004'
  THEN '00000000-0000-0000-0000-000000000001'::uuid ELSE '00000000-0000-0000-0000-000000000002'::uuid END
FROM schedules WHERE id::text LIKE 'ed010000-%';
SELECT set_config('test.uid','00000000-0000-0000-0000-000000000006',true);
SELECT public.founder_confirm_attendance(sp.schedule_id,jsonb_build_array(jsonb_build_object('user_id',sp.user_id,'attended',true)))
FROM schedule_participants sp WHERE sp.schedule_id::text LIKE 'ed010000-%' AND sp.schedule_id <> 'ed010000-0000-0000-0000-000000000004';
-- The prior-week bonus predates the December cutoff as well as this migration.
UPDATE public.resident_reward_awards SET created_at='2026-11-25 07:00+03'
WHERE user_id='00000000-0000-0000-0000-000000000002' AND award_kind='week_full';
CREATE TEMP TABLE pre_migration_wallet AS
SELECT user_id,count(*) AS tx_count,sum(amount) AS balance FROM coin_transactions GROUP BY user_id;
CREATE TEMP TABLE pre_migration_awards AS SELECT * FROM resident_reward_awards;
COMMIT;
