# KEMP SECURITY — Release Candidate

Date: 2026-12-09
Status: DRAFT / NO-GO
Supabase project: wfjvjvbjjxcgkaolkgdq

## Scope

- Private leaderboard RPC for approved participants.
- Restriction of eight public RLS policies.
- Revocation of public access to three legacy RPCs.
- Preservation of service_role access.

## Tests

- Local isolated SQL tests: PASS.
- Release SQL contract test (STEP 214): PASS.
- Telegram production source and dist service_role: VERIFIED.
- Production user-path acceptance: NOT PERFORMED.

## Files

- APPLY_REVIEW_ONLY.sql — locked SQL; cannot be deployed.
- ROLLBACK_RPC_REVIEW_ONLY.sql — emergency rights restoration.
- ROLLBACK_RLS_REVIEW_ONLY.sql — emergency RLS restoration.

## Important

DO NOT execute these files in production.
The rollback restores previously public participant data access.

Before production:
1. Obtain explicit owner authorization.
2. Verify Supabase project ref, cwd and active branch.
3. Review exact production policy and function signatures.
4. Prepare an approved executable migration.
5. Define deployment order and rollback criteria.
6. Verify resident, admin, trainer and Telegram user paths.

Do not change unrelated supabase/functions/mcp/index.ts.
Do not merge or deploy as part of this package creation.

## Privacy correction — 2026-12-10

- Preserve leaderboard_visible and profile_private.
- STEP 220: three local privacy assertions PASS.
- Transaction rolled back.
- Full corrected release acceptance remains pending.
- Production status remains DRAFT / NO-GO.

STEP 225: corrected SQL contract PASS on synthetic local database; ROLLBACK. Production acceptance pending.
