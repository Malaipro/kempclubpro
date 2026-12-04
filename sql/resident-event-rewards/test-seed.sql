INSERT INTO public.schedules(id,title,activity_type,schedule_type,club_kind,start_time,end_time,is_active)
SELECT ('77000000-0000-0000-0000-'||lpad(i::text,12,'0'))::uuid,title,'other','club',kind,
  start_time,start_time+interval '1 hour',active
FROM (VALUES
 (1,'Клубная встреча','club_meeting',timestamptz '2026-12-02 15:00 Europe/Moscow',true),
 (2,'Баня','banya','2026-12-02 09:00+03',true),
 (3,'Соревнование','sport','2026-12-02 09:00+03',true),
 (4,'Визит','excursion','2026-12-02 09:00+03',true),
 (5,'Лекция','lecture','2026-12-02 09:00+03',true),
 (6,'Мастермайнд','mastermind','2026-12-02 09:00+03',true),
 (7,'Неизвестный вид',NULL,'2026-12-02 09:00+03',true),
 (8,'В ноябре','club_meeting','2026-11-30 23:59:59+03',true),
 (9,'В будущем','club_meeting',now()+interval '3 days',true),
 (10,'Отменено до подтверждения','club_meeting','2026-12-02 09:00+03',false),
 (11,'Встреча к сверке',NULL,'2026-12-01 00:00:00+03',true),
 (12,'Concurrent','club_meeting','2026-12-02 15:00+03',true),
 (13,'ОФП','training_ofp','2026-12-02 07:00+03',true)
) t(i,title,kind,start_time,active);

INSERT INTO public.schedule_participants(schedule_id,user_id)
SELECT id,'00000000-0000-0000-0000-000000000001' FROM public.schedules WHERE id::text LIKE '77000000-%';
INSERT INTO public.schedule_participants(schedule_id,user_id)
VALUES ('77000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002');
UPDATE public.profiles SET approved=false WHERE user_id='00000000-0000-0000-0000-000000000002';

SET ROLE authenticated;
SET test.uid='00000000-0000-0000-0000-000000000006';
SELECT public.founder_confirm_attendance('77000000-0000-0000-0000-000000000011',
  '[{"user_id":"00000000-0000-0000-0000-000000000001","attended":true}]');
RESET ROLE;
