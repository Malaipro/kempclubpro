INSERT INTO public.schedules(id,title,activity_type,schedule_type,club_kind,start_time,end_time)
SELECT id::uuid,title,'other','club',kind,start_time,start_time+interval '1 hour' FROM (VALUES
 ('77000003-0000-0000-0000-000000000001','Краш-тест','crash_test',timestamptz '2026-12-02 12:00+03'),
 ('77000003-0000-0000-0000-000000000002','Исторический краш-тест','crash_test',timestamptz '2026-12-01 00:00+03'),
 ('77000003-0000-0000-0000-000000000003','История без вида',NULL,timestamptz '2026-12-02 12:00+03'),
 ('77000003-0000-0000-0000-000000000004','Краш-тест до границы','crash_test',timestamptz '2026-11-30 23:59:59+03')
) AS fixture(id,title,kind,start_time);
INSERT INTO public.schedule_participants(schedule_id,user_id)
SELECT id,'00000000-0000-0000-0000-000000000001' FROM public.schedules WHERE id::text LIKE '77000003-%';

CREATE FUNCTION pg_temp.mark(p_schedule uuid,p_attended boolean)
RETURNS jsonb LANGUAGE sql AS $$
 SELECT public.founder_confirm_attendance(p_schedule,
   jsonb_build_array(jsonb_build_object('user_id','00000000-0000-0000-0000-000000000001','attended',p_attended)))
$$;
SET ROLE authenticated;
SET test.uid='00000000-0000-0000-0000-000000000006';
SELECT public.test_expect(pg_temp.mark('77000000-0000-0000-0000-000000000013',true)
  @> '{"awards":[{"points_delta":10,"coins_delta":0}]}','OFP retains prior rate');
SELECT public.test_expect(pg_temp.mark('77000000-0000-0000-0000-000000000001',true)
  @> '{"awards":[{"points_delta":10,"coins_delta":15}]}','meeting retains prior rate');
SELECT public.test_expect(pg_temp.mark('77000003-0000-0000-0000-000000000002',true)
  @> '{"updated":1,"awards":[]}','pre-patch crash attendance has no award');
SELECT pg_temp.mark('77000003-0000-0000-0000-000000000003',true);
SELECT pg_temp.mark('77000003-0000-0000-0000-000000000004',true);
RESET ROLE;
