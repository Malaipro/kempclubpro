\set ON_ERROR_STOP on
INSERT INTO public.leaderboard(user_id,total_points) VALUES
 ('00000000-0000-0000-0000-000000000001',4),('00000000-0000-0000-0000-000000000002',90);
INSERT INTO public.coin_transactions(user_id,amount,reason)
VALUES ('00000000-0000-0000-0000-000000000001',17,'Historical synthetic balance');

INSERT INTO public.rewards(id,title,cost_coins,stock) VALUES ('e2200000-0000-0000-0000-000000000001','Синтетическая цель',100,2);
INSERT INTO public.resident_reward_goals(user_id,reward_id)
VALUES ('00000000-0000-0000-0000-000000000001','e2200000-0000-0000-0000-000000000001');

INSERT INTO public.schedules(id,title,activity_type,start_time,end_time,schedule_type)
SELECT id, title, title, start_time, start_time + interval '1 hour', 'club'
FROM (VALUES
 ('e2100000-0000-0000-0000-000000000001'::uuid,'БЖЖ',timestamptz '2026-11-16 06:00+03'),
 ('e2100000-0000-0000-0000-000000000002','БЖЖ','2026-11-30 23:59:59+03'),
 ('e2100000-0000-0000-0000-000000000003','БЖЖ','2026-12-01 00:00+03'),
 ('e2100000-0000-0000-0000-000000000005','ОФП','2026-12-01 06:00+03'),
 ('e2100000-0000-0000-0000-000000000006','Кикбоксинг','2026-12-02 07:00+03'),
 ('e2100000-0000-0000-0000-000000000007','Встреча','2026-12-02 07:00+03')
) AS events(id,title,start_time);

-- Synthetic reproduction of the legacy unclassified OFP row.
ALTER TABLE public.schedules DISABLE TRIGGER trg_resident_classify_club_training;
INSERT INTO public.schedules(id,title,activity_type,start_time,end_time,schedule_type)
VALUES ('e2100000-0000-0000-0000-000000000004','ОФП','ОФП','2026-12-02 06:00+03','2026-12-02 07:00+03','club');
ALTER TABLE public.schedules ENABLE TRIGGER trg_resident_classify_club_training;

INSERT INTO public.schedule_participants(schedule_id,user_id,attended,attended_marked_at)
SELECT id, '00000000-0000-0000-0000-000000000001',
       id = 'e2100000-0000-0000-0000-000000000001',
       CASE WHEN id = 'e2100000-0000-0000-0000-000000000001' THEN start_time + interval '1 hour' END
FROM public.schedules WHERE id::text LIKE 'e2100000-%' AND id <> 'e2100000-0000-0000-0000-000000000004';
