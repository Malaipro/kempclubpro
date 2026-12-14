BEGIN;

SELECT id AS draft FROM public.promo_campaigns WHERE name='Новогодний набор 2027' \gset
INSERT INTO storage.objects VALUES ('kemp-promo','00000000-0000-4000-8000-000000000009.jpg');
UPDATE public.promo_campaigns SET image_path='00000000-0000-4000-8000-000000000009.jpg'
 WHERE id=:'draft';
SET LOCAL ROLE anon;
SELECT 1/(public.promo_offer('{}','00000000-0000-4000-8000-000000000003') IS NULL)::int;
SELECT 1/(count(*)=0)::int FROM storage.objects;
DO $$ BEGIN
 BEGIN PERFORM * FROM public.promo_campaigns; RAISE EXCEPTION 'anon saw campaign table';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN PERFORM public.promo_stats(now()-interval '1 day',now()); RAISE EXCEPTION 'anon saw stats';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
SELECT 1/(count(*)=0)::int FROM public.promo_campaigns;
SELECT 1/(count(*)=0)::int FROM storage.objects;
DO $$ BEGIN
 BEGIN INSERT INTO public.promo_campaigns(name,title) VALUES('denied','denied'); RAISE EXCEPTION 'resident created campaign';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN PERFORM public.promo_stats(now()-interval '1 day',now()); RAISE EXCEPTION 'resident saw stats';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN INSERT INTO storage.objects VALUES('kemp-promo','00000000-0000-4000-8000-000000000008.jpg'); RAISE EXCEPTION 'resident uploaded';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
SELECT 1/(count(*)=1)::int FROM storage.objects;
INSERT INTO storage.objects VALUES ('kemp-promo','00000000-0000-4000-8000-000000000008.png');
DO $$ BEGIN
 BEGIN INSERT INTO storage.objects VALUES('kemp-promo','unsafe.svg'); RAISE EXCEPTION 'unsafe filename accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
UPDATE public.promo_campaigns SET enabled=true, starts_at=now()+interval '1 hour', ends_at=now()+interval '2 hour' WHERE id=:'draft';
RESET ROLE;
SELECT set_config('request.jwt.claim.sub','',true);
SET LOCAL ROLE anon;
SELECT 1/(public.promo_offer('{}','00000000-0000-4000-8000-000000000003') IS NULL)::int;
RESET ROLE;

UPDATE public.promo_campaigns SET starts_at=now()-interval '1 hour', audience='utm',
  utm_rules='{"utm_source":["yandex","fixture"]}', yclid_rule=true WHERE id=:'draft';
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
SELECT 1/(public.promo_offer('{"utm_source":"fixture","yclid":"original"}','00000000-0000-4000-8000-000000000003') IS NULL)::int;
RESET ROLE;
SELECT set_config('request.jwt.claim.sub','',true);
SET LOCAL ROLE anon;
SELECT 1/(public.promo_offer('{"utm_source":"fixture"}','00000000-0000-4000-8000-000000000003') IS NULL)::int;
SELECT 1/(public.promo_offer('{"utm_source":"fixture","yclid":"original"}','00000000-0000-4000-8000-000000000003')->>'id'=:'draft')::int;
SELECT 1/(public.promo_offer('{"utm_source":"fixture","yclid":"original"}',
 '00000000-0000-4000-8000-000000000003')->>'image_alt'='')::int;
SELECT 1/(count(*)=1)::int FROM storage.objects;
SELECT public.promo_view(:'draft','00000000-0000-4000-8000-000000000003','{"utm_source":"fixture","yclid":"original"}') AS view_id \gset
SELECT 1/(public.promo_view(:'draft','00000000-0000-4000-8000-000000000003','{"utm_source":"fixture","yclid":"original"}') IS NULL)::int;
SELECT 1/public.promo_interaction(:'view_id','open','primary')::int;
SELECT 1/(NOT public.promo_interaction(:'view_id','open','primary'))::int;
RESET ROLE;

SET LOCAL ROLE service_role;
SELECT 1/(public.promo_save_submission(:'view_id','primary','trial_training','{}') IS NULL)::int;
SELECT public.promo_save_submission(:'view_id','primary','club_intro','{"name":"Test","phone":"79990000001","utm_data":{"utm_source":"fixture","yclid":"original"}}')->>'id' AS lead_id \gset
SELECT 1/((public.promo_save_submission(:'view_id','primary','club_intro','{}')->>'id')=:'lead_id')::int;
RESET ROLE;
SELECT 1/(count(*)=1 AND min(utm_data->>'yclid')='original' AND min(phone)='+79990000001')::int FROM public.contact_submissions WHERE promo_campaign_id=:'draft';

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
SELECT 1/((public.promo_stats(now()-interval '1 hour',now()+interval '1 hour')->0->>'leads')::int=1)::int;
UPDATE public.promo_campaigns SET ends_at=now()-interval '1 minute' WHERE id=:'draft';
RESET ROLE;
SELECT set_config('request.jwt.claim.sub','',true);
SET LOCAL ROLE anon;
SELECT 1/(public.promo_offer('{"utm_source":"fixture","yclid":"original"}','00000000-0000-4000-8000-000000000004') IS NULL)::int;
SELECT 1/(count(*)=0)::int FROM storage.objects;
RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
DO $$ BEGIN
 BEGIN UPDATE public.contact_submissions SET promo_campaign_id=NULL; RAISE EXCEPTION 'forged attribution';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
UPDATE public.promo_campaigns SET enabled=false, archived_at=now() WHERE id=:'draft';
SELECT 1/((public.promo_stats(now()-interval '1 hour',now()+interval '1 hour')->0->>'leads')::int=1)::int;
RESET ROLE;
SELECT set_config('request.jwt.claim.sub','',true);
SET LOCAL ROLE anon;
SELECT 1/(count(*)=0)::int FROM storage.objects;
SELECT 1/(public.promo_offer('{"utm_source":"fixture","yclid":"original"}','00000000-0000-4000-8000-000000000004') IS NULL)::int;
ROLLBACK;
