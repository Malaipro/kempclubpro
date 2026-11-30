-- ============================================================================
-- sql/resident-rewards/coin-balance-access-down.sql — откат ограничения
-- доступа к get_user_coin_balance(uuid): возврат к текущему состоянию
-- рабочей БД (EXECUTE выдан всем, включая anon).
-- ============================================================================
BEGIN;

GRANT EXECUTE ON FUNCTION public.get_user_coin_balance(uuid) TO anon, authenticated, service_role;

COMMIT;
