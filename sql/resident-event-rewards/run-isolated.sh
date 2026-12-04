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
  # The empty-rollback baseline uses an old allowed kind for synthetic rows.
  "${db[@]}" -c "UPDATE public.schedules SET club_kind='banya' WHERE club_kind='club_meeting'"
fi
"${db[@]}" -f sql/resident-event-rewards/test-compat-fixture.sql

if [[ ${1:-} == --compat ]]; then
  "${db[@]}" -f sql/resident-ux/test-referrals-fixture.sql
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
  "${db[@]}" -f sql/resident-ux/referrals-up.sql -f sql/resident-event-rewards/test-compat.sql -f sql/resident-event-rewards/test-ledger-security.sql
  exit
fi

if [[ ${1:-} == --rollback ]]; then
  "${db[@]}" -f sql/resident-event-rewards/test-rollback.sql
  if "${db[@]}" -f sql/resident-event-rewards/down.sql >"$pg_root/down.log" 2>&1; then
    echo 'Unexpected rollback with a club meeting schedule' >&2
    exit 1
  fi
  grep -q 'Club event rollback refused: existing club_meeting schedules require the validator' "$pg_root/down.log"
  "${db[@]}" -c "SELECT public.test_expect(
    EXISTS (SELECT FROM public.schedules WHERE club_kind='club_meeting')
    AND NOT EXISTS (SELECT FROM public.resident_reward_awards WHERE award_kind='club_event'),
    'refusal preserves the meeting before the first award');"
  "${db[@]}" -c "SET ROLE authenticated; SET test.uid='00000000-0000-0000-0000-000000000006';
    SELECT test_expect(public.founder_confirm_attendance('77000000-0000-0000-0000-000000000001',
      '[{\"user_id\":\"00000000-0000-0000-0000-000000000001\",\"attended\":true}]')
      @> '{\"awards\":[{\"points_delta\":10,\"coins_delta\":15}]}',
      'reapplied migration awards one event without backfill');"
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
