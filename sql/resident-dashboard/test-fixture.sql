-- Synthetic-only additions to the recurring/rewards fixtures.
ALTER TABLE auth.users ADD COLUMN email text;
UPDATE auth.users SET email = 'admin.pr10@example.test' WHERE id = '00000000-0000-0000-0000-000000000006';
UPDATE auth.users SET email = 'resident.pr10@example.test' WHERE id = '00000000-0000-0000-0000-000000000001';
CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT COALESCE(NULLIF(current_setting('request.jwt.claims', true), '')::jsonb->>'sub',
                  NULLIF(current_setting('test.uid', true), ''))::uuid
$$;
CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT NULLIF(current_setting('request.jwt.claims', true), '')::jsonb->>'role'
$$;
CREATE FUNCTION public.is_super_admin(p_uid uuid) RETURNS boolean LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT public.has_role(p_uid, 'super_admin')
$$;
CREATE TABLE public.rewards (
  id uuid PRIMARY KEY, title text NOT NULL, description text, image_url text,
  cost_coins integer NOT NULL CHECK (cost_coins >= 0),
  stock integer, is_active boolean NOT NULL DEFAULT true, sort_order integer NOT NULL DEFAULT 0
);
