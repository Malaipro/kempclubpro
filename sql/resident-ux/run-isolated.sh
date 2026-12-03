#!/usr/bin/env bash
# Disposable PostgreSQL cluster on a private Unix socket. No hosted services.
set -euo pipefail
cd "$(dirname "$0")/../.."
pg_root=$(mktemp -d "${TMPDIR:-/tmp}/kemp-resident-ux.XXXXXX")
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
  -f sql/resident-ux/test-baseline.sql -f sql/resident-ux/up.sql -f sql/resident-ux/test-acceptance.sql
ofp_patch() {
  sed "s/constant uuid := NULL;/constant uuid := 'e2100000-0000-0000-0000-000000000004';/" "$1" | "${db[@]}"
}
ofp_patch sql/resident-ux/ofp-repair.sql
"${db[@]}" \
  -c "SELECT public.test_expect((SELECT club_kind='training_ofp' AND week_anchor='2026-11-30'
    FROM schedules WHERE id='e2100000-0000-0000-0000-000000000004'), 'guarded OFP correction')"
if ofp_patch sql/resident-ux/ofp-repair.sql >"$pg_root/replay.log" 2>&1; then
  echo 'OFP correction accepted changed state' >&2
  exit 1
fi
grep -F 'OFP fixture differs from audited state' "$pg_root/replay.log"
ofp_patch sql/resident-ux/ofp-rollback.sql
"${db[@]}" -f sql/resident-ux/down.sql -f sql/resident-ux/test-rollback.sql
