#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
pg_root=$(mktemp -d "${TMPDIR:-/tmp}/kemp-crash-test.XXXXXX")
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
  -f sql/resident-event-rewards/test-seed.sql -f sql/resident-event-rewards/test-compat-fixture.sql \
  -f sql/resident-event-rewards/up.sql -f sql/resident-crash-test/test-seed.sql \
  -f sql/resident-crash-test/up.sql -f sql/resident-crash-test/down.sql \
  -c "SELECT public.test_expect(NOT EXISTS (SELECT FROM public._resident_club_event_rate('crash_test'))
    AND (SELECT count(*)=2 FROM public.resident_reward_awards WHERE status='active'),
    'empty crash rollback restores PR 21 rates and retains training and meeting awards')" \
  -f sql/resident-crash-test/up.sql -f sql/resident-crash-test/test-acceptance.sql
if "${db[@]}" -f sql/resident-crash-test/down.sql >"$pg_root/down.log" 2>&1; then
  echo 'Unexpected rollback after a crash test award' >&2
  exit 1
fi
grep -q 'Crash test rollback refused: retain crash test awards' "$pg_root/down.log"
"${db[@]}" -c "SELECT public.test_expect((SELECT count(*)=3 AND sum(amount)=30
   FROM public.coin_transactions WHERE source_type='resident_club_event' AND abs(amount)=30),
   'refused rollback preserves crash test credit, reversal and restoration')"
