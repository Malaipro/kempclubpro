-- ============================================================================
-- sql/resident-rewards/coin-balance-access-down.sql — откат ограничения
-- доступа к get_user_coin_balance(uuid): возврат к текущему состоянию
-- рабочей БД (EXECUTE выдан всем, включая anon; проверки владельца нет).
-- ============================================================================
BEGIN;

CREATE OR REPLACE FUNCTION public.get_user_coin_balance(p_user_id uuid)
RETURNS INTEGER
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(SUM(amount), 0)::INTEGER
  FROM public.coin_transactions
  WHERE user_id = p_user_id;
$$;

GRANT EXECUTE ON FUNCTION public.get_user_coin_balance(uuid) TO anon, authenticated, service_role;

COMMIT;
