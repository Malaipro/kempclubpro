-- Roles have deliberately broad baseline grants and owner/admin policies.
ALTER TABLE public.referral_leads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can submit referral lead with valid code" ON public.referral_leads
FOR INSERT TO anon, authenticated WITH CHECK (status='new' AND NOT bonus_awarded);
CREATE POLICY referral_test_read ON public.referral_leads FOR SELECT TO authenticated
USING (public.is_admin(auth.uid()) OR referrer_user_id = auth.uid());
CREATE POLICY referral_test_admin ON public.referral_leads FOR UPDATE TO authenticated
USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
GRANT INSERT ON public.referral_leads TO anon, authenticated;
GRANT SELECT, UPDATE ON public.referral_leads TO authenticated;
GRANT INSERT (bonus_amount) ON public.referral_leads TO anon;
GRANT INSERT, UPDATE ON public.profiles TO anon, authenticated;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY referral_test_profile_owner ON public.profiles TO anon, authenticated
USING (user_id = auth.uid() OR public.is_admin(auth.uid()))
WITH CHECK (user_id = auth.uid() OR public.is_admin(auth.uid()));

-- Models a historical SECURITY DEFINER status writer with no caller check.
CREATE FUNCTION public.test_legacy_status_write(p_user_id uuid) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  UPDATE public.profiles SET participant_status='club_resident' WHERE user_id=p_user_id
$$;
