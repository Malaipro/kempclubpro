#!/usr/bin/env bash
# Disposable PostgreSQL only. Staged SQL is never sent to a hosted database.
set -euo pipefail
cd "$(dirname "$0")/../.."
pg_root=$(mktemp -d "${TMPDIR:-/tmp}/kemp-final-ux.XXXXXX")
cleanup() {
  pg_ctl -D "$pg_root/data" stop -m fast >/dev/null 2>&1 || true
  rm -rf -- "$pg_root"
}
trap cleanup EXIT
initdb -U postgres -D "$pg_root/data" -A trust --no-locale -E UTF8 >/dev/null
pg_ctl -D "$pg_root/data" -o "-k $pg_root -c listen_addresses=''" -l "$pg_root/postgres.log" start -w >/dev/null
acceptance_seed=()
acceptance_post=()
if [[ ${1:-} != --security && ${1:-} != --compat ]]; then
  acceptance_seed=(-f sql/resident-ux/test-legacy-week-seed.sql)
  acceptance_post=(-f sql/resident-ux/test-legacy-week.sql)
fi
db=(psql -X -h "$pg_root" -U postgres -d postgres -v ON_ERROR_STOP=1)
"${db[@]}" -f sql/club-recurring/schema-fixture.sql -f sql/resident-dashboard/test-fixture.sql \
  -f sql/resident-checkins-request/up.sql -f sql/club-recurring/up.sql \
  -f sql/resident-rewards/test-fixture.sql -f sql/resident-rewards/up.sql \
  -f sql/resident-rewards/coin-balance-access-up.sql -f sql/resident-dashboard/up.sql \
  -f sql/resident-rewards/training-award-null-up.sql \
  ${acceptance_seed[@]+"${acceptance_seed[@]}"} \
  -f sql/resident-ux/up.sql ${acceptance_post[@]+"${acceptance_post[@]}"} \
  -f sql/resident-ux/test-referrals-fixture.sql
{
  sed -n '/^CREATE OR REPLACE FUNCTION public.normalize_phone(/,/^\$function\$/p' migration-mira-v5/migrations/04_functions.sql
  echo ';'
  sed -n '/^CREATE OR REPLACE FUNCTION public.enroll_application(/,/^\$function\$/p' migration-mira-v5/migrations/04_functions.sql
  echo ';'
  sed -n '/^CREATE OR REPLACE FUNCTION public.generate_referral_code(/,/^\$function\$/p' migration-mira-v5/migrations/04_functions.sql
  echo ';'
  sed -n '/^CREATE TRIGGER auto_referral_code /p' migration-mira-v5/migrations/05_triggers.sql
  sed -n '/^CREATE OR REPLACE FUNCTION public.ensure_referral_code(/,/^\$\$;/p' supabase/migrations/20260504103359_bd34ad31-05c7-4b3f-a024-f61cc94fa0d7.sql
  sed -n '/^CREATE OR REPLACE FUNCTION public.confirm_referral_lead(/,/^\$\$;/p' supabase/migrations/20260504103359_bd34ad31-05c7-4b3f-a024-f61cc94fa0d7.sql
  sed -n '/^CREATE OR REPLACE FUNCTION public.admin_confirm_referral(/,/^\$\$;/p' supabase/migrations/20260610101939_a8738c62-3fa5-410b-9f2d-bd03d0ef14ac.sql
  sed -n '/^CREATE OR REPLACE FUNCTION public.link_telegram_lead_to_profile(/,/^\$\$;/p' supabase/migrations/20260624120000_link_telegram_lead_to_profile.sql
} | "${db[@]}"
if [[ ${1:-} == --compat ]]; then
  "${db[@]}" -f sql/resident-ux/test-referral-security-fixture.sql \
    -c 'ALTER TABLE public.profiles DISABLE TRIGGER auto_referral_code'
  if "${db[@]}" -f sql/resident-ux/referrals-up.sql >"$pg_root/compat-preflight.log" 2>&1; then
    echo 'Referral install accepted a disabled production code trigger' >&2
    exit 1
  fi
  grep -q 'Expected generate_referral_code.*BEFORE INSERT' "$pg_root/compat-preflight.log"
  "${db[@]}" -c 'ALTER TABLE public.profiles ENABLE TRIGGER auto_referral_code' \
    -f sql/resident-ux/referrals-up.sql
  {
    sed -n '/^CREATE OR REPLACE FUNCTION public.handle_new_user(/,/^\$function\$/p' migration-mira-v5/migrations/04_functions.sql
    echo ';'
    sed -n '/^CREATE OR REPLACE FUNCTION public.link_or_create_telegram_profile(/,/^\$function\$/p' migration-mira-v5/migrations/04_functions.sql
    echo ';'
  } | "${db[@]}"
  "${db[@]}" -f sql/resident-ux/test-referral-compat.sql
  exit
fi
if [[ ${1:-} == --security ]]; then
  "${db[@]}" -f sql/resident-ux/test-referral-security-fixture.sql \
    -f sql/resident-ux/referrals-up.sql -f sql/resident-ux/referrals-down.sql \
    -c "SELECT public.test_expect(NOT has_any_column_privilege('anon','public.referral_leads','INSERT')
      AND EXISTS (SELECT FROM pg_trigger WHERE tgname='trg_guard_referral_profile' AND tgrelid='public.profiles'::regclass),
      'empty SQL rollback keeps profile guard and public INSERT closed')" \
    -f sql/resident-ux/referrals-up.sql -f sql/resident-ux/test-referral-security.sql
  exit
fi
"${db[@]}" -f sql/resident-ux/referrals-up.sql -f sql/resident-ux/referrals-down.sql \
  -c "SELECT public.test_expect(to_regprocedure('public.get_resident_referral_summary_web()') IS NULL, 'empty referral SQL rollback restores previous API')" \
  -f sql/resident-ux/referrals-up.sql -f sql/resident-ux/test-referral-acceptance.sql
telegram_referral=$("${db[@]}" -At -c "SELECT id FROM public.referral_leads WHERE participant_user_id='ee010000-0000-0000-0000-000000000002'")
concurrent_confirm() {
  "${db[@]}" -At -v telegram_referral="$telegram_referral" <<'SQL'
SET ROLE authenticated;
SET test.uid = '00000000-0000-0000-0000-000000000006';
SELECT public.admin_confirm_paid_intensive_referral(:'telegram_referral', 'ee010000-0000-0000-0000-000000000002');
SQL
}
concurrent_confirm >"$pg_root/confirm1.log" &
one=$!
concurrent_confirm >"$pg_root/confirm2.log" &
two=$!
wait "$one" "$two"
cat "$pg_root/confirm1.log" "$pg_root/confirm2.log"
"${db[@]}" -c "SELECT public.test_expect((SELECT count(*)=1 AND sum(amount)=6000 FROM public.coin_transactions
  WHERE source_type='referral_intensive_paid' AND source_id='ee010000-0000-0000-0000-000000000002'),
  'parallel confirmations write one credit at the changed admin setting')"
if "${db[@]}" -f sql/resident-ux/referrals-down.sql >"$pg_root/down.log" 2>&1; then
  echo 'Referral down accepted existing paid decisions' >&2
  exit 1
fi
grep -F 'referral rollback refused: paid decisions must remain auditable' "$pg_root/down.log"
