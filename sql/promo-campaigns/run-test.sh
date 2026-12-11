#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
fixture="$(mktemp -d /tmp/kemp-promo-db.XXXXXX)"
trap 'pg_ctl -D "$fixture/data" -m immediate stop >/dev/null 2>&1 || true' EXIT
initdb -D "$fixture/data" --auth=trust --no-locale -E UTF8 >/dev/null
mkdir "$fixture/socket"
pg_ctl -D "$fixture/data" -l "$fixture/postgres.log" -o "-c listen_addresses='' -c unix_socket_directories=$fixture/socket" -w start >/dev/null
psql -X -v ON_ERROR_STOP=1 -h "$fixture/socket" -d postgres -f test-fixture.sql -f up.sql -f test.sql -f test-schedule.sql

# Two independent connections submit the same view while holding a row lock.
db=(psql -X -A -q -t -v ON_ERROR_STOP=1 -h "$fixture/socket" -d postgres)
view="$("${db[@]}" <<'SQL'
UPDATE public.promo_campaigns SET enabled=true,starts_at=now()-interval '1 hour',
  ends_at=now()+interval '1 hour' WHERE name='Новогодний набор 2027';
SELECT id AS campaign FROM public.promo_campaigns WHERE name='Новогодний набор 2027' \gset
SET ROLE anon;
SELECT public.promo_view(:'campaign','00000000-0000-4000-8000-000000000020','{}') AS view \gset
SELECT public.promo_interaction(:'view','open','secondary') AS opened \gset
SELECT :'view';
SQL
)"
submit() {
  "${db[@]}" -v view="$view" <<'SQL'
BEGIN;
SET LOCAL ROLE service_role;
SELECT public.promo_save_submission(:'view','secondary','trial_training',
  '{"name":"Concurrent fixture","phone":"79990000001"}')->>'duplicate';
DO $$ BEGIN PERFORM pg_sleep(0.2); END $$;
COMMIT;
SQL
}
submit > "$fixture/first" &
first=$!
submit > "$fixture/second" &
second=$!
wait "$first"
wait "$second"
test "$(sort "$fixture/first" "$fixture/second")" = "$(printf 'false\ntrue')"
test "$("${db[@]}" -c 'SELECT count(*) FROM public.contact_submissions WHERE promo_campaign_id IS NOT NULL')" = 1
printf 'PASS concurrent promo submission\n'
