-- Synthetic subset for the KEMP payment and attribution paths.
CREATE TYPE public.participant_status_type AS ENUM ('intensive_active','intensive_completed','club_resident');
ALTER TABLE public.profiles ADD COLUMN referral_code text UNIQUE;
ALTER TABLE public.profiles ADD COLUMN referral_coins integer NOT NULL DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN telegram_id text;
ALTER TABLE public.profiles ADD COLUMN telegram_username text;
ALTER TABLE public.profiles ADD COLUMN telegram_first_name text;
ALTER TABLE public.profiles ADD COLUMN telegram_last_name text;
ALTER TABLE public.profiles ADD COLUMN telegram_linked_at timestamptz;
ALTER TABLE public.profiles ADD COLUMN current_stream_id uuid;
ALTER TABLE public.profiles ADD COLUMN stream_start_date date;
ALTER TABLE public.profiles ADD COLUMN updated_at timestamptz DEFAULT now();

CREATE TABLE public.intensive_streams (id uuid PRIMARY KEY, name text NOT NULL);
CREATE TABLE public.referral_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), enabled boolean NOT NULL DEFAULT true,
  bonus_amount integer NOT NULL, default_invite_text text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.referral_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), referrer_user_id uuid NOT NULL,
  referral_code text NOT NULL, name text NOT NULL, phone text, telegram text, email text, comment text,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','in_progress','contacted','paid','confirmed','rejected','rewarded')),
  bonus_awarded boolean NOT NULL DEFAULT false, reward_issued boolean NOT NULL DEFAULT false,
  bonus_amount integer, bitrix_lead_id text, confirmed_at timestamptz, processed_by uuid, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.contact_submissions (
  id uuid PRIMARY KEY, name text NOT NULL, phone text, referral_code text, ref_code text,
  status text NOT NULL DEFAULT 'new', stream_id uuid, enrolled_user_id uuid, processed boolean,
  processed_at timestamptz, processed_by uuid
);
CREATE TABLE public.telegram_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), telegram_id text NOT NULL, telegram_username text, telegram_first_name text,
  telegram_last_name text, phone text, normalized_phone text, referral_code text,
  status text NOT NULL DEFAULT 'waiting_admin_approval', processed_by uuid, processed_at timestamptz,
  updated_at timestamptz DEFAULT now()
);
CREATE FUNCTION public.generate_telegram_link_code(p_user_id uuid)
RETURNS text LANGUAGE sql SET search_path='' AS $$ SELECT 'fixture' $$;

INSERT INTO public.referral_settings (bonus_amount, default_invite_text) VALUES (5000,'Приглашаю в КЭМП');
INSERT INTO public.coin_rules(code,name,coin_amount,is_active)
VALUES ('referral_telegram_signup','Legacy Telegram',10,true);
UPDATE public.coin_rules SET coin_amount=5 WHERE code='referral_confirmed';
UPDATE public.profiles SET referral_code='UXREF' WHERE user_id='00000000-0000-0000-0000-000000000001';
UPDATE public.profiles SET referral_code='OTHERREF' WHERE user_id='00000000-0000-0000-0000-000000000002';
INSERT INTO public.intensive_streams(id,name)
VALUES ('ee020000-0000-0000-0000-000000000001','60-дневный интенсив · синтетика');
INSERT INTO auth.users (id) VALUES ('ee010000-0000-0000-0000-000000000001'),('ee010000-0000-0000-0000-000000000002');
INSERT INTO public.profiles(user_id,first_name,phone,participant_status,current_stream_id,approved)
VALUES
 ('ee010000-0000-0000-0000-000000000001','Первый участник','+79990001001','intensive_active','ee020000-0000-0000-0000-000000000001',true),
 ('ee010000-0000-0000-0000-000000000002','Второй участник','+79990001002','intensive_active','ee020000-0000-0000-0000-000000000001',true);
