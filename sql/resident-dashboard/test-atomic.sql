\set ON_ERROR_STOP on
BEGIN;
SELECT set_config('test.uid','00000000-0000-0000-0000-000000000006',true);
SELECT public.paid_event_save(NULL, 'БЖЖ', NULL, '2026-12-07 06:00+03', '2026-12-07 07:00+03',
  'Локальный зал', NULL, NULL, 'paid', 1000, 400, 600, 20, 120, NULL, NULL, 'https://example.test/pay')->>'schedule_id' AS paid_id \gset
SELECT public.test_expect((SELECT booking_mode = 'paid' AND club_kind IS NULL AND price_total_rub = 1000
  FROM public.schedules WHERE id = :'paid_id'), 'paid save keeps price and is not classified as free training');
SELECT public.paid_event_save(:'paid_id', 'БЖЖ', NULL, '2026-12-07 06:00+03', '2026-12-07 07:00+03',
  'Локальный зал', NULL, NULL, 'free', NULL, NULL, NULL, NULL, 120, NULL, NULL, NULL);
SELECT public.test_expect((SELECT booking_mode = 'free' AND club_kind = 'training_bjj' AND week_anchor = '2026-12-07'
  FROM public.schedules WHERE id = :'paid_id'), 'atomic paid-to-free save classifies in the same transaction');
SELECT public.paid_event_save(:'paid_id', 'БЖЖ', NULL, '2026-12-14 06:00+03', '2026-12-14 07:00+03',
  'Локальный зал', NULL, NULL, 'free', NULL, NULL, NULL, NULL, 120, NULL, NULL, NULL);
SELECT public.test_expect((SELECT week_anchor = '2026-12-07' FROM public.schedules WHERE id = :'paid_id'), 'atomic move preserves anchor');
ROLLBACK;
