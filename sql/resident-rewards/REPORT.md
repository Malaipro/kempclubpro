# Resident rewards — staging (KEMP-CHECKINS-REWARDS-01, доработки REWARDS-02)

## Назначение

Серверный источник истины для начислений резидентам клуба:

- подтверждённая основателем клубная тренировка: **+10 баллов** (по событию и участнику);
- подтверждены БЖЖ + ОФП + кикбоксинг одной недели зачёта: **+10 баллов и +70 коинов** (один раз на неделю);
- награды — только действующим подтверждённым резидентам
  (`participant_status='club_resident' AND approved=true`); прочим участникам
  фиксируется посещение без наград;
- исправление решения основателя обращает награды без удаления истории;
- ручные операции с коинами не влияют на баллы и рейтинг;
- перенос сохраняет исходную неделю зачёта (`week_anchor`, уже существует).

## Состав

- `up.sql` — реестр `resident_reward_awards`, пересчёт недели, расширенный
  `founder_confirm_attendance`, `founder_cancel_event_web` (безопасная отмена,
  риск R1), защищённая `founder_set_event_kind` (защита недели зачёта,
  REWARDS-04), обновлённые `get_resident_checkins_web` (отменённые события с
  отметками остаются в истории) и `get_resident_rating_web` (баллы интенсива +
  активные баллы резидентов), новый `get_resident_rewards_web`.
- `down.sql` — откат, **fail-closed, история сохраняется (REWARDS-03)**:
  блокируется только на АКТИВНЫХ (необращённых) наградах — сначала
  `down-compensate.sql`. После компенсации таблица `resident_reward_awards`
  НЕ удаляется и НЕ очищается: остаётся архивом истории начислений и
  корректировок (RLS и индексы сохраняются), TRUNCATE не требуется.
  Удаляются только функции механики. `get_resident_rating_web`
  восстанавливается исправленной версией (позиция в одном операторе с CTE
  `ranked` — двухоператорный вариант с обращением к CTE вне области
  видимости не восстанавливается).
- `down-compensate.sql` — компенсация коинов перед откатом (документирует
  финансовую сторону отдельно): обращает все активные награды
  компенсирующими записями `coin_transactions` (новый `source_id` каждой
  операции), фиксирует в `history` (`rollback_compensated`).
- `coin-balance-access-up.sql` / `coin-balance-access-down.sql` — отдельный
  staging доступа к балансу (REWARDS-03, усилено): REVOKE EXECUTE от
  PUBLIC/anon + проверка внутри функции — чужой баланс доступен только
  основателю (`is_kemp_founder`), административным операциям (`is_admin`) и
  service_role; владелец читает свой баланс. Внутренние пересчёты
  (`award_coins_by_rule`, `admin_adjust_coins`) идут через
  `_internal_get_user_coin_balance` и не затрагиваются. Down-файл возвращает
  prod-состояние (EXECUTE всем, без проверки владельца).
- `test-fixture.sql` — ТОЛЬКО локальный стенд: достраивает схему геймификации
  по `migration-mira-v5` и founder-RPC по `main:sql/resident-checkins/up.sql`;
  `is_kemp_founder` подменён на «любой super_admin стенда». Реплицирует
  prod-ограничения: уникальный индекс `uniq_coin_tx_source_rule` на
  `coin_transactions(user_id, source_type, source_id, rule_id)` и EXECUTE для
  anon на `get_user_coin_balance` (prod-состояние, чтобы тест ограничения был
  честным).
- `test-acceptance.sql` — последовательные приёмочные сценарии (psql,
  JWT-claims через `set_config`).
- `test-local.sh` — оркестрация: fixture → up → coin-balance-access-up →
  приёмка → параллельные подтверждения (гонки).
  Отказывается работать с нелокальным `KEMP_TEST_DB_URL`.

## Ключевые решения

1. **Отдельный реестр, не `leaderboard`.** `update_user_leaderboard`
   пересчитывает `leaderboard.total_points` из таблиц активностей интенсива и
   затёр бы резидентские начисления. Рейтинг резидентов считает сумму
   `leaderboard.total_points` + активные баллы реестра — исторические баллы
   интенсива сохраняются, `leaderboard` не перезаписывается.
2. **Правило `training_attendance` (1 коин) не используется и не меняется.**
   Недельный бонус идёт отдельным правилом `resident_week_full` (70) и своими
   `source_type` в `coin_transactions`; двойного начисления не возникает.
3. **Идентификация coin-операций под prod-индекс (REWARDS-02).** В рабочей БД
   действует `uniq_coin_tx_source_rule (user_id, source_type, source_id,
   rule_id)`, поэтому каждая операция недельного бонуса (начисление, обращение,
   восстановление) создаётся хелпером `_resident_week_coin_op` с НОВЫМ
   `gen_random_uuid()` в `source_id` и `source_type='resident_week_full'`;
   идемпотентность обеспечивает конечный автомат статуса награды под
   блокировками, связь операция↔награда хранится в `history` награды (`tx_id`).
   Индекс не удаляется и не обходится.
4. **Идемпотентность:** уникальные индексы `(user_id, schedule_id)` для
   тренировок и `(user_id, week_start)` для недели; повторное подтверждение —
   `skipped` без новых записей (фильтр `IS DISTINCT FROM` в исходной функции
   сохранён).
5. **Параллелизм:** `SELECT … FOR UPDATE` на событии (уже было) +
   `pg_advisory_xact_lock` на пару (участник, неделя) + уникальные индексы.
6. **Обратимость:** награды не удаляются, а переводятся в `reversed` с
   записью в `history`; коины компенсируются встречной записью −70.
7. **R1:** событие с историей (любая запись участника, посещение, бронь,
   награда) деактивируется (`is_active=false`), а не удаляется; FK
   `schedule_participants.schedule_id` имеет `ON DELETE CASCADE`, а
   `paid_bookings.schedule_id` — `ON DELETE RESTRICT` (прямое удаление платного
   события сломалось бы о FK). Клиентский fallback на прямое удаление в
   `ClubScheduleManagement.tsx` удалён (REWARDS-02): при недоступности RPC
   показывается ошибка, событие сохраняется. Читатель резидента показывает
   отменённые события, если по ним есть отметки. Регулярные серии не
   пересоздают отменённые экземпляры — это гарантирует ledger
   `club_recurring_occurrences` (`ON CONFLICT DO NOTHING`).
8. **Исторические данные:** подтверждения, сделанные до включения системы,
   наград не порождают (массовый перерасчёт не выполняется — отдельное
   решение владельца).
9. **Защита недели зачёта (REWARDS-04).** `founder_set_event_kind` —
   единственный RPC-путь изменения `club_kind`/`week_anchor`. Событие с
   подтверждённой посещаемостью (`attended_marked_at` у кого-либо из
   `schedule_participants`) или с записями в `resident_reward_awards`
   защищается: смена вида или перенос вычисленной недели отклоняются
   (`event_has_confirmed_attendance`), иначе пересчёт недели в
   `_resident_apply_training_award` по текущим kind/anchor разошёлся бы с
   подтверждёнными отметками и наградами. Семантический no-op (тот же вид и
   та же вычисленная неделя) разрешён — это сохраняет сценарий переноса
   занятия с простановкой якоря. События без такой истории редактируются
   свободно.
10. **Защита на уровне БД (REWARDS-05).** Форма редактирования мероприятия
    делает прямой UPDATE `schedules` мимо RPC — те же правила закреплены
    триггером `trg_resident_protect_confirmed_event` (BEFORE UPDATE):
    запрет смены `club_kind`, автоматическая простановка якоря (старая
    вычисленная неделя) при переносе даты без якоря, запрет явной смены
    недели зачёта, согласованность названия/типа с видом тренировки через
    `club_recurring_training_kind` (распознанный «чужой» вид отклоняется,
    косметические названия разрешены). Прямой UPDATE через границу недели
    теперь сохраняет зачёт; `week_anchor IS NULL` перестал быть лазейкой.
    Откат снимает триггер и функцию (проверено на стенде).

## Найдено при сверке (этап A)

- В рабочей БД сигнатуры `founder_confirm_attendance`, `founder_get_event_attendance`,
  `founder_set_event_kind`, `get_resident_checkins_web`, `request_attendance_web`,
  `get_resident_rating_web`, `get_rating_web`, `get_user_coin_balance`,
  `award_coins_by_rule`, `is_kemp_founder` существуют (VERIFIED_LOG, пробы REST
  только чтением, 42501 для anon / 200 для get_user_coin_balance).
- Таблицы `coin_rules`, `coin_transactions`, `leaderboard`, `user_points`,
  `activity_checkins` существуют в рабочей БД (VERIFIED_LOG, REST `limit=0`).
- `get_user_coin_balance(uuid)` исполняема ролью **anon** — любой может узнать
  баланс любого пользователя по UUID. Закрывается отдельным staging-файлом
  `coin-balance-access-up.sql` (REWARDS-02/03, применение — отдельный APPROVE).
- Исходная `get_resident_rating_web` из `sql/web-app-resident.sql` содержит
  обращение к CTE `ranked` вне её оператора — вероятна ошибка выполнения на
  проде при реальном вызове. Новая версия в `up.sql` это исправляет
  (один оператор); `down.sql` восстанавливает исправленную leaderboard-only
  версию. Требует проверки при приёмке.

## Структурная сверка prod RPC (REWARDS-03, read-only, 2026-11-30)

Метод: POST на `/rest/v1/rpc/<fn>` с anon-ключом и невалидными/null-аргументами
(пишущие функции не исполнялись); сверялись существование, имена параметров и
grant-поверхность. Тела функций недоступны (OpenAPI требует service_role) —
содержимое тел **UNKNOWN**. Логи: `/tmp/prod-rpc-probe.txt`, `/tmp/prod-rpc-probe2.txt`.

| RPC (базовая линия) | Результат пробы | Статус |
|---|---|---|
| `founder_confirm_attendance(p_schedule_id, p_marks)` | 42501 anon | CONFIRMED сигнатура |
| `founder_get_event_attendance(p_schedule_id)` | 42501 anon | CONFIRMED |
| `founder_set_event_kind(p_schedule_id, p_club_kind, p_week_anchor)` | 42501 anon | CONFIRMED |
| `request_attendance_web(p_schedule_id)` | 42501 anon | CONFIRMED |
| `get_resident_checkins_web(p_weeks)` | 42501 anon | CONFIRMED |
| `get_resident_rating_web()` | 42501 anon | CONFIRMED |
| `get_rating_web()` | 42501 anon | CONFIRMED |
| `get_user_coin_balance(p_user_id)` | HTTP 200 для anon (вернул 0 для фиктивного uuid) | CONFIRMED — **anon-доступ открыт, риск активен** |
| `award_coins_by_rule(p_user_id, p_rule_code)` | 42501 anon | CONFIRMED |
| `admin_adjust_coins(p_user_id, p_amount, p_reason)` | P0001 — функция исполнилась у anon, внутренний guard `is_admin` сработал | CONFLICT: EXECUTE у PUBLIC не отозван, защита только внутренняя |
| `club_recurring_series_preview(7 параметров базовой линии)` | 42501 anon | CONFIRMED |
| `club_recurring_series_save(9 параметров базовой линии)` | 42501 anon | CONFIRMED |
| `founder_cancel_event_web(p_schedule_id)` | PGRST202 | CONFIRMED отсутствует (staging не применён — ожидаемо) |
| `get_resident_rewards_web()` | PGRST202 | CONFIRMED отсутствует (ожидаемо) |

Расхождение: `admin_adjust_coins` исполняема PUBLIC (тело само защищается
`is_admin`, но REVOKE не выполнен) — зафиксировано как наблюдение grant-дрейфа;
не менялось, отдельное решение владельца.

## Проверки (локальный синтетический стенд)

`test-local.sh`: fixture + up + coin-balance-access-up + 18 последовательных
сценариев + гонки.
Покрытие этапа E: 0/3, 1/3, 2/3, 3/3 (+40/+70), повторное подтверждение,
две гонки (одно событие; разные события недели), «Был»→«Не был»→«Был»,
перенос через границу недели, отмена с историей и без, отмена события с
«голой» регистрацией и с платной бронью, ручные коины,
рейтинг с историей интенсива, исторические подтверждения без перерасчёта,
запреты founder-RPC для резидента, RLS реестра.

Дополнительно (REWARDS-02):

- T15: цикл 3/3→2/3→3/3→2/3→3/3 под prod-индексом — 5 транзакций
  `resident_week_full` с уникальными `source_id`, нетто +70, история недели
  длины 5, у всех записей `tx_id`.
- T16: гость (approved, не резидент) и неподтверждённый резидент получают
  отметку посещения без наград и коинов.
- T17: отмена события с регистрацией и события с платной бронью —
  деактивация, связи сохранены.
- T18a–e: после `coin-balance-access-up` anon получает 42501 на
  `get_user_coin_balance`; владелец читает свой баланс; обычный authenticated
  НЕ читает чужой (отказ 42501 внутри функции); основатель (is_admin) и
  service_role читают чужой баланс.
- T19a–e (REWARDS-04): событие без истории редактируется; смена `club_kind` и
  перенос `week_anchor` на событии с подтверждённой посещаемостью/наградами
  отклонены (`event_has_confirmed_attendance`), значения не изменились;
  семантический no-op на защищённом событии разрешён; баллы, коины, активные
  награды и история недели после отклонённых попыток неизменны. Перенос
  занятия с якорем (T9) сохраняет исходную неделю зачёта.
- T20a–f (REWARDS-05): прямой UPDATE `schedules` проходит те же правила через
  триггер. Перенос даты через границу недели без якоря — якорь проставлен
  автоматически, неделя сохранена в БД и у резидента; прямые смены
  `club_kind` и `week_anchor` отклонены; название «чужого» вида отклонено,
  косметическое переименование разрешено; незащищённое событие редактируется;
  после переносов баллы=50, коины=70, подтверждённых тренировок=4, баланс=570,
  рейтинг=85 — неизменны.
- Откат (без TRUNCATE, REWARDS-03): `down.sql` при АКТИВНЫХ наградах отказывает
  исключением; после `down-compensate.sql` откат применяется, таблица
  `resident_reward_awards` сохраняется архивом истории (все записи reversed),
  журнал `coin_transactions` нетронут; восстановленная
  `get_resident_rating_web` работает.

## Применение — НЕ выполнено

1. Отдельный APPROVE владельца.
2. Перед применением сверить живые определения функций в рабочей БД с базовой
   линией (`sql/resident-checkins-request/REPORT.md`, п. «Enable / rollback»).
3. Применение только через согласованный процесс; автоприменения из
   `supabase/migrations/` нет (каталог не используется).
4. Откат — `down-compensate.sql` → `down.sql` (реестр наград сохраняется
   архивом истории, TRUNCATE не требуется); журнал коинов сохраняется.
5. `coin-balance-access-up.sql` применяется отдельным решением (риск чтения
   баланса anon и чужим authenticated), совместимость подтверждена T18a–e.
