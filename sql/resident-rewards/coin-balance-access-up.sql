-- ============================================================================
-- sql/resident-rewards/coin-balance-access-up.sql — ограничение доступа к
-- get_user_coin_balance(uuid) (REWARDS-02, п.5).
--
-- СТАТУС: STAGING. НЕ ПРИМЕНЯТЬ к рабочей БД без отдельного APPROVE владельца.
--
-- В рабочей БД anon имеет EXECUTE на get_user_coin_balance(uuid): любой
-- анонимный клиент может запросить чужой баланс коинов по user_id.
-- Функция вызывается только:
--   * кабинетом/магазином резидента и административными панелями — под
--     authenticated (ResidentOverview, MyCoins, ParticipantCoinsManager);
--   * mcp-инструментами Edge Functions — под service_role.
-- Анонимных вызовов нет, поэтому ограничение совместимо с приложением.
-- Тест совместимости — T18 в test-acceptance.sql.
-- ============================================================================
BEGIN;

REVOKE EXECUTE ON FUNCTION public.get_user_coin_balance(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_user_coin_balance(uuid) TO authenticated, service_role;

COMMIT;
