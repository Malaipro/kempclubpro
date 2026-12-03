#!/usr/bin/env bash
# Only a disposable PostgreSQL cluster on a private Unix socket.
set -euo pipefail
cd "$(dirname "$0")/../.."

pg_root=$(mktemp -d "${TMPDIR:-/tmp}/kemp-dashboard.XXXXXX")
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
  -f sql/resident-rewards/training-award-null-up.sql \
  -f sql/resident-rewards/training-award-null-up.sql \
  -f sql/resident-dashboard/test-award-null.sql \
  -f sql/resident-dashboard/test-acceptance.sql

# Test compatibility against the original E1 RPC body from its reviewed commit.
# The remaining E1 tables/notifications are covered by that branch's own suite.
git show 6090b3cec8adc343424533813b7b76e0ed6dfbd5:sql/paid-bookings/up.sql |
  sed -n '/^CREATE FUNCTION public.paid_event_save(/,/^END \$\$;/p' | "${db[@]}"
"${db[@]}" -f sql/resident-dashboard/test-atomic.sql
"${db[@]}" -f sql/resident-dashboard/down.sql
"${db[@]}" -c "SELECT public.test_expect(to_regprocedure('public.get_resident_dashboard_web()') IS NULL
  AND to_regclass('public.resident_reward_goals') IS NOT NULL
  AND to_regprocedure('public.get_resident_rewards_web()') IS NOT NULL, 'rollback preserves goal storage and reward engine')"
