#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
pg_root=$(mktemp -d "${TMPDIR:-/tmp}/kemp-event-rewards.XXXXXX")
cleanup() {
  pg_ctl -D "$pg_root/data" stop -m fast >/dev/null 2>&1 || true
  rm -rf -- "$pg_root"
}
trap cleanup EXIT
initdb -U postgres -D "$pg_root/data" -A trust --no-locale -E UTF8 >/dev/null
pg_ctl -D "$pg_root/data" -o "-k $pg_root -c listen_addresses=''" -l "$pg_root/postgres.log" start -w >/dev/null
db=(psql -X -h "$pg_root" -U postgres -d postgres -v ON_ERROR_STOP=1)
"${db[@]}" -f sql/club-recurring/schema-fixture.sql -f sql/resident-dashboard/test-fixture.sql \
  -f sql/resident-checkins-request/up.sql -f sql/club-recurring/up.sql \
  -f sql/resident-rewards/test-fixture.sql -f sql/resident-rewards/up.sql \
  -f sql/resident-rewards/coin-balance-access-up.sql -f sql/resident-dashboard/up.sql \
  -f sql/resident-rewards/training-award-null-up.sql -f sql/resident-ux/up.sql \
  -f sql/resident-event-rewards/test-seed.sql

if [[ ${1:-} == --rollback ]]; then
  "${db[@]}" -f sql/resident-event-rewards/test-rollback.sql
  if "${db[@]}" -f sql/resident-event-rewards/down.sql >"$pg_root/down.log" 2>&1; then
    echo 'Unexpected rollback with an active award' >&2
    exit 1
  fi
  grep -q 'Club event rollback refused: retain existing award and review history' "$pg_root/down.log"
  "${db[@]}" -f sql/resident-event-rewards/test-rollback-reverse.sql
  if "${db[@]}" -f sql/resident-event-rewards/down.sql >"$pg_root/down.log" 2>&1; then
    echo 'Unexpected rollback with a reversed award' >&2
    exit 1
  fi
  grep -q 'Club event rollback refused: retain existing award and review history' "$pg_root/down.log"
  "${db[@]}" -c "SELECT test_expect(
    (SELECT count(*)=1 AND bool_and(status='reversed') FROM public.resident_reward_awards WHERE award_kind='club_event')
    AND (SELECT count(*)=2 AND sum(amount)=0 FROM public.coin_transactions WHERE source_type='resident_club_event'),
    'refused rollback preserves original credit and reversal')"
  exit
fi

"${db[@]}" -f sql/resident-event-rewards/up.sql -f sql/resident-event-rewards/test-acceptance.sql

"${db[@]}" -c "BEGIN; SELECT id FROM schedules WHERE title='Concurrent' FOR UPDATE; SELECT pg_sleep(0.25); SET ROLE authenticated;
  SET test.uid='00000000-0000-0000-0000-000000000006';
  SELECT founder_confirm_attendance('77000000-0000-0000-0000-000000000012',
  '[{\"user_id\":\"00000000-0000-0000-0000-000000000001\",\"attended\":true}]'); COMMIT" >"$pg_root/first.log" &
one=$!
"${db[@]}" -c "SET ROLE authenticated; SET test.uid='00000000-0000-0000-0000-000000000006';
  SELECT founder_confirm_attendance('77000000-0000-0000-0000-000000000012',
  '[{\"user_id\":\"00000000-0000-0000-0000-000000000001\",\"attended\":true}]')" >"$pg_root/second.log" &
two=$!
wait "$one"
wait "$two"
"${db[@]}" -c "SELECT test_expect((SELECT count(*)=1 FROM resident_reward_awards WHERE schedule_id='77000000-0000-0000-0000-000000000012'), 'parallel confirmations create one award');
  SELECT test_expect((SELECT count(*)=8 AND sum(amount)=90 FROM coin_transactions WHERE source_type='resident_club_event'),
    'parallel confirmations credit coins once')"
