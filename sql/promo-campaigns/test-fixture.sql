CREATE ROLE anon;
CREATE ROLE authenticated;
CREATE ROLE service_role;
CREATE SCHEMA auth;
CREATE SCHEMA storage;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
 SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
$$;
GRANT USAGE ON SCHEMA auth, storage TO anon, authenticated, service_role;
CREATE FUNCTION public.is_super_admin(uuid) RETURNS boolean LANGUAGE sql STABLE AS $$
 SELECT $1='00000000-0000-4000-8000-000000000001'::uuid
$$;
CREATE TABLE storage.buckets(id text PRIMARY KEY,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
CREATE TABLE storage.objects(bucket_id text,name text);
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,UPDATE,DELETE ON storage.objects TO anon, authenticated;
CREATE POLICY legacy_read ON storage.objects FOR SELECT USING (true);
CREATE POLICY legacy_write ON storage.objects FOR ALL USING (true) WITH CHECK (true);
CREATE TABLE public.contact_submissions(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), created_at timestamptz NOT NULL DEFAULT now(),
 name text NOT NULL,phone text NOT NULL,social text,message text,course text,ref_code text,referral_code text,
 referrer_user_id uuid,utm_data jsonb,referrer text,landing_page text,status text
);
GRANT SELECT, INSERT, UPDATE ON public.contact_submissions TO authenticated;
CREATE TABLE public.profiles(user_id uuid PRIMARY KEY,participant_status text);
INSERT INTO public.profiles VALUES('00000000-0000-4000-8000-000000000002','club_resident');
