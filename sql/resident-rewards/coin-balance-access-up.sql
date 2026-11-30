-- ============================================================================
-- sql/resident-rewards/coin-balance-access-up.sql — ограничение доступа к
-- get_user_coin_balance(uuid) (REWARDS-02, п.5; усилено REWARDS-03, п.1).
--
-- СТАТУС: STAGING. НЕ ПРИМЕНЯТЬ к рабочей БД без отдельного APPROVE владельца.
--
-- Проблема: в рабочей БД get_user_coin_balance(uuid) исполняема ролью anon,
-- и даже authenticated-пользователь может запросить ЧУЖОЙ баланс по user_id.
--
-- Решение (два контура, оба необходимы):
--   1) REVOKE EXECUTE от PUBLIC/anon — закрывает анонимный доступ.
--   2) Проверка внутри функции — чужой баланс недоступен обычному
--      authenticated-пользователю; доступ сохраняется:
--        * владельцу баланса (auth.uid() = p_user_id);
--        * основателю (is_kemp_founder);
--        * административным операциям (is_admin);
--        * service_role (mcp-инструменты Edge Functions).
--      Внутренние пересчёты (award_coins_by_rule, admin_adjust_coins) идут
--      через _internal_get_user_coin_balance и не затрагиваются.
-- Вызывающие места приложения: ResidentOverview и MyCoins — собственный
-- баланс; ParticipantCoinsManager — под is_admin; mcp — service_role.
-- Тест совместимости и отрицательные сценарии — T18 в test-acceptance.sql.
-- ============================================================================
BEGIN;

CREATE OR REPLACE FUNCTION public.get_user_coin_balance(p_user_id uuid)
RETURNS integer
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS DISTINCT FROM p_user_id
     AND NOT COALESCE(public.is_admin(auth.uid()), false)
     AND NOT COALESCE(public.is_kemp_founder(auth.uid()), false)
     AND COALESCE(auth.role(), '') <> 'service_role'
     AND COALESCE(current_setting('role', true), '') <> 'service_role'
  THEN
    RAISE EXCEPTION 'coin balance access denied' USING ERRCODE = 'insufficient_privilege';
  END IF;

  RETURN (
    SELECT COALESCE(SUM(amount), 0)::INTEGER
    FROM public.coin_transactions
    WHERE user_id = p_user_id
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_user_coin_balance(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_user_coin_balance(uuid) TO authenticated, service_role;

COMMIT;
