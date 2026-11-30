-- ============================================================================
-- sql/resident-rewards/down-compensate.sql — безопасный сценарий перед
-- откатом: обращает ВСЕ активные награды компенсирующими операциями.
--
-- СТАТУС: STAGING. НЕ ПРИМЕНЯТЬ к рабочей БД без отдельного APPROVE владельца.
--
-- Для каждой активной награды с ненулевыми коинами создаётся новая запись
-- coin_transactions (source_type='resident_week_full', новый gen_random_uuid()
-- в source_id — как и все операции механики, чтобы не конфликтовать с
-- uniq_coin_tx_source_rule). Баллы живут только в реестре наград и снимаются
-- обращением статуса; coin_transactions никогда не удаляются.
--
-- После этого файла resident_reward_awards пустеет по активным записям,
-- но сам реестр НЕ очищается: down.sql требует полностью пустую таблицу.
-- При осознанном откате после компенсации очистите реестр вручную
-- (TRUNCATE public.resident_reward_awards) — история к этому моменту уже
-- продублирована компенсирующими транзакциями в coin_transactions.
-- ============================================================================
BEGIN;

DO $$
DECLARE
  v_rule_id uuid;
  v_cnt integer;
BEGIN
  SELECT id INTO v_rule_id FROM public.coin_rules WHERE code = 'resident_week_full';

  -- Компенсирующие транзакции для активных наград с коинами.
  INSERT INTO public.coin_transactions (user_id, amount, reason, source_type, source_id, rule_id, created_by)
  SELECT a.user_id,
         -a.coins,
         'Компенсация при откате resident-rewards (' || a.award_kind || ', награда ' || a.id || ')',
         'resident_week_full',
         gen_random_uuid(),
         v_rule_id,
         NULL
    FROM public.resident_reward_awards a
   WHERE a.status = 'active' AND a.coins <> 0;

  UPDATE public.resident_reward_awards
     SET status = 'reversed',
         points = 0,
         coins = 0,
         updated_at = now(),
         reversed_at = now(),
         reversed_by = NULL,
         history = history || jsonb_build_array(jsonb_build_object(
           'at', now(), 'by', NULL, 'action', 'rollback_compensated',
           'points', -points, 'coins', -coins))
   WHERE status = 'active';

  GET DIAGNOSTICS v_cnt = ROW_COUNT;
  RAISE NOTICE 'down-compensate: обращено активных наград: %', v_cnt;
END $$;

COMMIT;
