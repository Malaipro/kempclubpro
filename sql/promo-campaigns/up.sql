BEGIN;

CREATE TABLE public.promo_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 120),
  eyebrow text NOT NULL DEFAULT '' CHECK (length(eyebrow) <= 100),
  title text NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 160),
  subtitle text NOT NULL DEFAULT '' CHECK (length(subtitle) <= 160),
  description text NOT NULL DEFAULT '' CHECK (length(description) <= 1400),
  event_name text NOT NULL DEFAULT '' CHECK (length(event_name) <= 120),
  event_date date,
  image_path text CHECK (image_path ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}[.](jpg|png|webp)$'),
  image_alt text NOT NULL DEFAULT '' CHECK (length(image_alt) <= 240),
  primary_label text NOT NULL DEFAULT '' CHECK (length(primary_label) <= 80),
  primary_kind text CHECK (primary_kind IN ('club_intro', 'trial_training')),
  secondary_label text NOT NULL DEFAULT '' CHECK (length(secondary_label) <= 80),
  secondary_kind text CHECK (secondary_kind IN ('club_intro', 'trial_training')),
  starts_at timestamptz,
  ends_at timestamptz,
  trigger_mode text NOT NULL DEFAULT 'either' CHECK (trigger_mode IN ('immediate','delay','scroll','either')),
  delay_seconds integer NOT NULL DEFAULT 20 CHECK (delay_seconds BETWEEN 0 AND 3600),
  scroll_percent integer NOT NULL DEFAULT 40 CHECK (scroll_percent BETWEEN 1 AND 100),
  frequency_mode text NOT NULL DEFAULT 'interval' CHECK (frequency_mode IN ('visit','interval','campaign')),
  frequency_hours integer NOT NULL DEFAULT 24 CHECK (frequency_hours BETWEEN 1 AND 168),
  audience text NOT NULL DEFAULT 'all' CHECK (audience IN ('all', 'yandex', 'unmarked', 'utm')),
  utm_rules jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(utm_rules) = 'object' AND octet_length(utm_rules::text) <= 4096),
  yclid_rule boolean,
  priority integer NOT NULL DEFAULT 0 CHECK (priority BETWEEN -1000 AND 1000),
  enabled boolean NOT NULL DEFAULT false,
  activated_at timestamptz,
  archived_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (starts_at IS NULL OR ends_at IS NULL OR starts_at < ends_at),
  CHECK (primary_kind IS NULL OR length(btrim(primary_label)) > 0),
  CHECK (secondary_kind IS NULL OR length(btrim(secondary_label)) > 0),
  CHECK (NOT enabled OR (archived_at IS NULL AND starts_at IS NOT NULL AND ends_at IS NOT NULL
                          AND (primary_kind IS NOT NULL OR secondary_kind IS NOT NULL)))
);

CREATE SCHEMA promo_private;
REVOKE ALL ON SCHEMA promo_private FROM PUBLIC;

-- Normalize before existing INSERT policies check the row. This also works with Edge v48.
CREATE FUNCTION promo_private.normalize_contact_phone() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  compact text;
  digits text;
  explicit_country_code boolean;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.phone IS NOT DISTINCT FROM OLD.phone THEN
    RETURN NEW;
  END IF;

  -- Keep the accepted separators and rules in sync with applicationPhone.ts.
  compact := translate(NEW.phone, E' \t\r\n\f\013()-' || chr(160) || chr(8239), '');
  explicit_country_code := left(compact, 1) = '+';
  digits := CASE WHEN explicit_country_code THEN substr(compact, 2) ELSE compact END;

  IF digits ~ '^[0-9]+$' THEN
    IF length(digits) = 10 AND NOT explicit_country_code THEN
      NEW.phone := '+7' || digits;
      RETURN NEW;
    END IF;
    IF length(digits) = 11 AND (
      left(digits, 1) = '7' OR (NOT explicit_country_code AND left(digits, 1) = '8')
    ) THEN
      NEW.phone := '+7' || substr(digits, 2);
      RETURN NEW;
    END IF;
  END IF;

  RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'invalid_phone';
END $$;

CREATE TRIGGER promo_normalize_contact_phone
BEFORE INSERT OR UPDATE OF phone ON public.contact_submissions
FOR EACH ROW EXECUTE FUNCTION promo_private.normalize_contact_phone();
CREATE TABLE promo_private.views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.promo_campaigns,
  browser_id uuid NOT NULL,
  visit_id uuid,
  seen_at timestamptz NOT NULL DEFAULT now(),
  primary_kind text,
  secondary_kind text,
  closed_at timestamptz,
  primary_clicked_at timestamptz,
  secondary_clicked_at timestamptz,
  form_opened_at timestamptz,
  opened_cta text,
  lead_id uuid
);
CREATE INDEX promo_views_campaign_seen ON promo_private.views(campaign_id, seen_at);
CREATE INDEX promo_views_browser_recent ON promo_private.views(browser_id, seen_at);
ALTER TABLE promo_private.views ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.contact_submissions
  ADD COLUMN promo_campaign_id uuid REFERENCES public.promo_campaigns,
  ADD COLUMN promo_cta text CHECK (promo_cta IN ('primary','secondary')),
  ADD COLUMN promo_lead_kind text CHECK (promo_lead_kind IN ('club_intro','trial_training'));
CREATE FUNCTION promo_private.protect_attribution() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF current_user IN ('anon','authenticated') AND (
    (TG_OP = 'INSERT' AND (NEW.promo_campaign_id IS NOT NULL OR NEW.promo_cta IS NOT NULL OR NEW.promo_lead_kind IS NOT NULL)) OR
    (TG_OP = 'UPDATE' AND (NEW.promo_campaign_id, NEW.promo_cta, NEW.promo_lead_kind)
      IS DISTINCT FROM (OLD.promo_campaign_id, OLD.promo_cta, OLD.promo_lead_kind))
  ) THEN RAISE insufficient_privilege;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER promo_protect_attribution BEFORE INSERT OR UPDATE ON public.contact_submissions
FOR EACH ROW EXECUTE FUNCTION promo_private.protect_attribution();

CREATE INDEX promo_leads_campaign_date ON public.contact_submissions(promo_campaign_id, created_at)
  WHERE promo_campaign_id IS NOT NULL;

ALTER TABLE public.promo_campaigns ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.promo_campaigns FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.promo_campaigns TO authenticated;
CREATE POLICY promo_admin_select ON public.promo_campaigns FOR SELECT TO authenticated
  USING (public.is_super_admin(auth.uid()));
CREATE POLICY promo_admin_insert ON public.promo_campaigns FOR INSERT TO authenticated
  WITH CHECK (public.is_super_admin(auth.uid()));
CREATE POLICY promo_admin_update ON public.promo_campaigns FOR UPDATE TO authenticated
  USING (public.is_super_admin(auth.uid()) AND archived_at IS NULL)
  WITH CHECK (public.is_super_admin(auth.uid()));

CREATE FUNCTION promo_private.stamp() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE rule record;
BEGIN
  IF NEW.audience = 'utm' AND NEW.utm_rules = '{}' AND NEW.yclid_rule IS NULL THEN
    RAISE EXCEPTION 'Для аудитории по UTM требуется хотя бы одно условие';
  END IF;
  FOR rule IN SELECT * FROM jsonb_each(NEW.utm_rules) LOOP
    IF rule.key NOT IN ('utm_source','utm_medium','utm_campaign','utm_content','utm_term')
       OR jsonb_typeof(rule.value) <> 'array' THEN
      RAISE EXCEPTION 'Некорректное условие UTM';
    END IF;
    IF jsonb_array_length(rule.value) NOT BETWEEN 1 AND 20 OR EXISTS (
      SELECT 1 FROM jsonb_array_elements(rule.value) AS v
      WHERE jsonb_typeof(v) <> 'string' OR length(btrim(v #>> '{}')) NOT BETWEEN 1 AND 255
    ) THEN RAISE EXCEPTION 'Некорректные значения UTM'; END IF;
  END LOOP;
  NEW.updated_at := now();
  IF TG_OP = 'UPDATE' THEN NEW.activated_at := OLD.activated_at;
  ELSE NEW.activated_at := NULL;
  END IF;
  IF NEW.enabled THEN NEW.activated_at := coalesce(NEW.activated_at, now()); END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER promo_stamp BEFORE INSERT OR UPDATE ON public.promo_campaigns
FOR EACH ROW EXECUTE FUNCTION promo_private.stamp();

CREATE FUNCTION promo_private.matches(c public.promo_campaigns, p_utm jsonb) RETURNS boolean
LANGUAGE sql STABLE SET search_path = '' AS $$
 SELECT CASE c.audience
  WHEN 'all' THEN true
  WHEN 'yandex' THEN coalesce(btrim(p_utm->>'yclid'), '') <> '' OR
    (lower(coalesce(p_utm->>'utm_source','')) IN ('yandex','yandex_direct','yandex-direct','yandex.direct') AND
     lower(coalesce(p_utm->>'utm_medium','')) IN ('cpc','ppc','paid','cpm'))
  WHEN 'unmarked' THEN NOT EXISTS (
    SELECT 1 FROM unnest(ARRAY['utm_source','utm_medium','utm_campaign','utm_content','utm_term','yclid']) k
    WHERE coalesce(btrim(p_utm->>k),'') <> '')
  WHEN 'utm' THEN (c.yclid_rule IS NULL OR c.yclid_rule = (coalesce(btrim(p_utm->>'yclid'),'') <> ''))
    AND NOT EXISTS (
      SELECT 1 FROM jsonb_each(c.utm_rules) r
      WHERE NOT EXISTS (SELECT 1 FROM jsonb_array_elements_text(r.value) v
        WHERE lower(btrim(v)) = lower(btrim(coalesce(p_utm->>r.key,'')))))
  ELSE false END
$$;

CREATE FUNCTION promo_private.can_view() RETURNS boolean
LANGUAGE sql STABLE SET search_path = '' AS $$
 SELECT NOT EXISTS (
   SELECT 1 FROM public.profiles WHERE user_id=auth.uid() AND participant_status='club_resident'
 )
$$;

CREATE FUNCTION public.promo_offer(p_utm jsonb, p_browser uuid, p_visit uuid DEFAULT NULL) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT jsonb_build_object('id',c.id,'title',c.title,'eyebrow',c.eyebrow,'subtitle',c.subtitle,
   'description',c.description,'event_name',c.event_name,'event_date',c.event_date,
   'image_path',c.image_path,'image_alt',c.image_alt,'primary_label',c.primary_label,'primary_kind',c.primary_kind,
   'secondary_label',c.secondary_label,'secondary_kind',c.secondary_kind,
   'trigger_mode',c.trigger_mode,'delay_seconds',c.delay_seconds,'scroll_percent',c.scroll_percent,'ends_at',c.ends_at)
 FROM public.promo_campaigns c
 WHERE promo_private.can_view() AND p_browser IS NOT NULL AND c.enabled AND c.archived_at IS NULL
   AND now() >= c.starts_at AND now() < c.ends_at
   AND octet_length(coalesce(p_utm::text,'')) <= 4096 AND promo_private.matches(c,p_utm)
   AND (c.frequency_mode <> 'visit' OR p_visit IS NOT NULL)
   AND NOT EXISTS (
     SELECT 1 FROM promo_private.views v WHERE v.campaign_id=c.id AND v.browser_id=p_browser
       AND (v.lead_id IS NOT NULL OR CASE c.frequency_mode
         WHEN 'visit' THEN v.visit_id = p_visit
         WHEN 'campaign' THEN true
         ELSE v.seen_at >= now() - make_interval(hours=>c.frequency_hours)
       END)
   )
 ORDER BY c.priority DESC, c.starts_at, c.id LIMIT 1
$$;

CREATE FUNCTION public.promo_view(p_campaign uuid,p_browser uuid,p_utm jsonb,p_visit uuid DEFAULT NULL) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE c public.promo_campaigns; new_view uuid;
BEGIN
  -- Serialize admission per campaign so caps remain effective under simultaneous calls.
  PERFORM pg_advisory_xact_lock(hashtextextended(p_campaign::text,831));
  IF public.promo_offer(p_utm,p_browser,p_visit)->>'id' IS DISTINCT FROM p_campaign::text OR p_campaign IS NULL THEN
    RETURN NULL;
  END IF;
  IF (SELECT count(*) FROM promo_private.views WHERE campaign_id=p_campaign AND seen_at > now()-interval '1 minute') >= 1000 THEN
    RETURN NULL;
  END IF;
  IF (SELECT count(*) FROM promo_private.views WHERE browser_id=p_browser AND seen_at > now()-interval '1 hour') >= 8 THEN
    RETURN NULL;
  END IF;
  SELECT * INTO c FROM public.promo_campaigns WHERE id=p_campaign;
  INSERT INTO promo_private.views(campaign_id,browser_id,visit_id,primary_kind,secondary_kind)
    VALUES(c.id,p_browser,p_visit,c.primary_kind,c.secondary_kind) RETURNING id INTO new_view;
  RETURN new_view;
END $$;

CREATE FUNCTION public.promo_interaction(p_view uuid,p_event text,p_cta text DEFAULT NULL) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT promo_private.can_view() THEN RETURN false; END IF;
  IF p_event='close' THEN
    UPDATE promo_private.views SET closed_at=now() WHERE id=p_view AND closed_at IS NULL
      AND opened_cta IS NULL AND seen_at > now()-interval '24 hours';
  ELSIF p_event='open' AND p_cta IN ('primary','secondary') THEN
    UPDATE promo_private.views SET opened_cta=p_cta, form_opened_at=now(),
      primary_clicked_at=CASE WHEN p_cta='primary' THEN now() ELSE primary_clicked_at END,
      secondary_clicked_at=CASE WHEN p_cta='secondary' THEN now() ELSE secondary_clicked_at END
    WHERE id=p_view AND closed_at IS NULL AND opened_cta IS NULL AND seen_at > now()-interval '24 hours'
      AND CASE p_cta WHEN 'primary' THEN primary_kind ELSE secondary_kind END IS NOT NULL;
  ELSE RETURN false; END IF;
  RETURN FOUND;
END $$;

CREATE FUNCTION public.promo_save_submission(p_view uuid,p_cta text,p_kind text,p_application jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v promo_private.views; c public.promo_campaigns; a public.contact_submissions; saved_id uuid;
BEGIN
  SELECT * INTO v FROM promo_private.views WHERE id=p_view FOR UPDATE;
  IF NOT FOUND OR v.opened_cta IS NULL OR v.opened_cta IS DISTINCT FROM p_cta
     OR (CASE p_cta WHEN 'primary' THEN v.primary_kind ELSE v.secondary_kind END) IS DISTINCT FROM p_kind
     OR p_kind IS NULL OR v.seen_at <= now()-interval '24 hours' THEN RETURN NULL; END IF;
  SELECT * INTO c FROM public.promo_campaigns WHERE id=v.campaign_id;
  IF v.lead_id IS NOT NULL THEN
    RETURN jsonb_build_object('id',v.lead_id,'duplicate',true);
  END IF;
  a := jsonb_populate_record(NULL::public.contact_submissions,p_application);
  INSERT INTO public.contact_submissions(name,phone,social,message,course,ref_code,referral_code,referrer_user_id,
    utm_data,referrer,landing_page,status,promo_campaign_id,promo_cta,promo_lead_kind)
  VALUES(a.name,a.phone,a.social,a.message,a.course,a.ref_code,a.referral_code,a.referrer_user_id,
    a.utm_data,a.referrer,a.landing_page,'new',c.id,p_cta,p_kind) RETURNING id INTO saved_id;
  UPDATE promo_private.views SET lead_id=saved_id WHERE id=p_view;
  RETURN jsonb_build_object('id',saved_id,'duplicate',false,'campaign',c.name);
END $$;

CREATE FUNCTION public.promo_stats(p_start timestamptz,p_end timestamptz) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 IF NOT coalesce(public.is_super_admin(auth.uid()),false) THEN RAISE insufficient_privilege; END IF;
 IF p_start IS NULL OR p_end IS NULL OR p_end <= p_start OR p_end-p_start > interval '367 days' THEN
   RAISE EXCEPTION 'Некорректный период статистики';
 END IF;
 RETURN coalesce((SELECT jsonb_agg(to_jsonb(row)) FROM (
  SELECT c.id, a.views, a.unique_views, a.closes, a.primary_clicks, a.secondary_clicks,
         a.form_opens, l.leads, l.trial_training, l.club_intro, o.sources
  FROM public.promo_campaigns c
  CROSS JOIN LATERAL (
    SELECT count(*) FILTER (WHERE seen_at>=p_start AND seen_at<p_end) AS views,
      count(DISTINCT browser_id) FILTER (WHERE seen_at>=p_start AND seen_at<p_end) AS unique_views,
      count(*) FILTER (WHERE closed_at>=p_start AND closed_at<p_end) AS closes,
      count(*) FILTER (WHERE primary_clicked_at>=p_start AND primary_clicked_at<p_end) AS primary_clicks,
      count(*) FILTER (WHERE secondary_clicked_at>=p_start AND secondary_clicked_at<p_end) AS secondary_clicks,
      count(*) FILTER (WHERE form_opened_at>=p_start AND form_opened_at<p_end) AS form_opens
    FROM promo_private.views WHERE campaign_id=c.id AND seen_at>=p_start-interval '24 hours' AND seen_at<p_end
  ) a
  CROSS JOIN LATERAL (
    SELECT count(*) AS leads, count(*) FILTER (WHERE promo_lead_kind='trial_training') AS trial_training,
       count(*) FILTER (WHERE promo_lead_kind='club_intro') AS club_intro
    FROM public.contact_submissions WHERE promo_campaign_id=c.id AND created_at>=p_start AND created_at<p_end
  ) l
  CROSS JOIN LATERAL (
    SELECT coalesce(jsonb_agg(jsonb_build_object('source',src,'leads',n) ORDER BY n DESC,src),'[]'::jsonb) sources
    FROM (SELECT coalesce(nullif(utm_data->>'utm_source',''),
                         CASE WHEN nullif(utm_data->>'yclid','') IS NULL THEN 'Без метки' ELSE 'Яндекс Директ' END) src,
                 count(*) n FROM public.contact_submissions
          WHERE promo_campaign_id=c.id AND created_at>=p_start AND created_at<p_end GROUP BY 1) grouped
  ) o
 ) row),'[]'::jsonb);
END $$;

REVOKE ALL ON FUNCTION public.promo_offer(jsonb,uuid,uuid), public.promo_view(uuid,uuid,jsonb,uuid),
  public.promo_interaction(uuid,text,text), public.promo_save_submission(uuid,text,text,jsonb),
  public.promo_stats(timestamptz,timestamptz) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.promo_offer(jsonb,uuid,uuid), public.promo_view(uuid,uuid,jsonb,uuid),
  public.promo_interaction(uuid,text,text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.promo_stats(timestamptz,timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.promo_save_submission(uuid,text,text,jsonb) TO service_role;

INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
VALUES('kemp-promo','kemp-promo',false,3145728,ARRAY['image/jpeg','image/png','image/webp']);

CREATE FUNCTION public.promo_image_available(p_path text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT coalesce(public.is_super_admin(auth.uid()),false) OR EXISTS(SELECT 1 FROM public.promo_campaigns
 WHERE image_path=p_path AND enabled AND archived_at IS NULL AND starts_at<=now() AND ends_at>now())
$$;
REVOKE ALL ON FUNCTION public.promo_image_available(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.promo_image_available(text) TO anon, authenticated;
CREATE POLICY promo_image_read ON storage.objects FOR SELECT TO anon,authenticated USING (
  bucket_id='kemp-promo' AND public.promo_image_available(name));
CREATE POLICY promo_image_read_guard ON storage.objects AS RESTRICTIVE FOR SELECT TO anon,authenticated USING (
  bucket_id<>'kemp-promo' OR public.promo_image_available(name));
CREATE POLICY promo_image_upload ON storage.objects FOR INSERT TO authenticated WITH CHECK (
  bucket_id='kemp-promo' AND public.is_super_admin(auth.uid()));
CREATE POLICY promo_image_insert_guard ON storage.objects AS RESTRICTIVE FOR INSERT TO anon,authenticated WITH CHECK (
  bucket_id<>'kemp-promo' OR (public.is_super_admin(auth.uid()) AND
    name ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}[.](jpg|png|webp)$'));
CREATE POLICY promo_image_update_guard ON storage.objects AS RESTRICTIVE FOR UPDATE TO anon,authenticated
  USING (bucket_id<>'kemp-promo') WITH CHECK (bucket_id<>'kemp-promo');
CREATE POLICY promo_image_delete_guard ON storage.objects AS RESTRICTIVE FOR DELETE TO anon,authenticated
  USING (bucket_id<>'kemp-promo');

INSERT INTO public.promo_campaigns(name,eyebrow,title,subtitle,description,event_name,event_date,
  primary_label,primary_kind,secondary_label,secondary_kind)
VALUES ('Новогодний набор 2027','КЭМП | НОВЫЙ ПОТОК','РЕШИЛ ИЗМЕНИТЬ ЖИЗНЬ С НОВОГО ГОДА?','НАЧНИ УЖЕ СЕЙЧАС.',
  E'Новое окружение. Новые привычки. Новый уровень требований к себе.\n\n60 дней физического и ментального развития в сильном мужском окружении. Вход в закрытый мужской клуб КЭМП.',
  '60-дневный интенсив','2027-01-04','Познакомиться с клубом','club_intro','Записаться на бесплатную тренировку','trial_training');

COMMIT;
