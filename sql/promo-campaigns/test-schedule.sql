BEGIN;

SELECT id AS campaign FROM public.promo_campaigns WHERE name='Новогодний набор 2027' \gset
-- Rows following the old contract keep the old trigger and 24-hour interval.
SELECT 1/(trigger_mode='either' AND frequency_mode='interval' AND frequency_hours=24)::int
FROM public.promo_campaigns WHERE id=:'campaign';
UPDATE public.promo_campaigns SET enabled=true, starts_at=now()-interval '1 day', ends_at=now()+interval '30 days',
  trigger_mode='scroll', frequency_mode='visit' WHERE id=:'campaign';
SELECT '10000000-0000-4000-8000-000000000001' AS browser,
       '10000000-0000-4000-8000-000000000002' AS visit,
       '10000000-0000-4000-8000-000000000003' AS new_visit \gset
SET LOCAL ROLE anon;
SELECT 1/(public.promo_offer('{}',:'browser') IS NULL)::int;
SELECT 1/(public.promo_offer('{}',:'browser',:'visit')->>'trigger_mode'='scroll')::int;
SELECT public.promo_view(:'campaign',:'browser','{}',:'visit') AS first_view \gset
SELECT 1/(public.promo_offer('{}',:'browser',:'visit') IS NULL)::int;
SELECT 1/(public.promo_view(:'campaign',:'browser','{}',:'visit') IS NULL)::int;
SELECT 1/(public.promo_offer('{}',:'browser',:'new_visit') IS NOT NULL)::int;
RESET ROLE;

UPDATE public.promo_campaigns SET frequency_mode='campaign' WHERE id=:'campaign';
UPDATE promo_private.views SET seen_at=now()-interval '8 days' WHERE id=:'first_view';
SET LOCAL ROLE anon;
SELECT 1/(public.promo_view(:'campaign',:'browser','{}',:'new_visit') IS NULL)::int;
RESET ROLE;

UPDATE public.promo_campaigns SET frequency_mode='interval' WHERE id=:'campaign';
DO $$
DECLARE
  checked_hours integer;
  c uuid := (SELECT id FROM public.promo_campaigns WHERE name='Новогодний набор 2027');
  browser uuid := '10000000-0000-4000-8000-000000000001';
BEGIN
  FOREACH checked_hours IN ARRAY ARRAY[24,72,168] LOOP
    UPDATE public.promo_campaigns SET frequency_hours=checked_hours WHERE id=c;
    UPDATE promo_private.views SET seen_at=now()-make_interval(hours=>checked_hours)+interval '1 minute'
    WHERE browser_id=browser;
    IF public.promo_offer('{}',browser) IS NOT NULL THEN
      RAISE EXCEPTION 'Interval % accepted an early impression', checked_hours;
    END IF;
    UPDATE promo_private.views SET seen_at=now()-make_interval(hours=>checked_hours)-interval '1 minute'
    WHERE browser_id=browser;
    IF public.promo_offer('{}',browser) IS NULL THEN
      RAISE EXCEPTION 'Interval % rejected an eligible impression', checked_hours;
    END IF;
  END LOOP;
END $$;
ROLLBACK;
