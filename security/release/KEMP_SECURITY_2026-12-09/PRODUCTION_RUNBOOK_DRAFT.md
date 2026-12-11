# KEMP Security — manual production release candidate

Status: DRAFT_NO_GO / owner approval not obtained.
Source: 87c312243fd3511165690de20aca8aa6b9ba709a; step 220 privacy test PASS and step 225 synthetic SQL contract PASS.
Scope: adult KEMP only. Target Supabase ref `wfjvjvbjjxcgkaolkgdq`.
PR #26 targets `release/kemp-security-20261209`; PR #25 targets `amvera-release`.
Expected bases as observed 2026-12-11: `9d76429` and `59fa1138` respectively.

## Candidate files

- `01_ADD_PRIVATE_RATING_CANDIDATE.sql` — additive new RPC and its grants.
- `02_RESTRICT_ACCESS_CANDIDATE.sql` — eight policy removals, two replacements, legacy RPC restrictions.
- Both reuse the tested SQL body; transaction wrappers and stage-specific guards are new.
- The split executable candidates have been statically checked, not executed or independently runtime-tested.
- Original APPLY_REVIEW_ONLY.sql, rollback drafts and manifest remain unchanged.
- Files live outside supabase/migrations; do not use CLI db push or run them automatically.
- Each stage has its own transaction and deliberate accidental-execution guard. After explicit owner approval, the authorized executor must insert the corresponding statement immediately after BEGIN in the execution copy:
  - Stage 01: `SET LOCAL kemp.security_release_approved = 'KEMP-SECURITY-2026-12-09/01';`
  - Stage 02: `SET LOCAL kemp.security_release_approved = 'KEMP-SECURITY-2026-12-09/02';`
- The marker is NOT a security credential or proof of project identity or owner approval.

## Gate 0 — read-only preflight

- Reconfirm owner authorization separately for production SQL, merges/deployment and any test data writes.
- Pin exact reviewed commits, verify actual deployment configuration for kempclub.pro and kemp-app.ru independently, and resolve current live version evidence. Do not equate a repository branch or HTTP 200 with a published version.
- Verify the adult KEMP project ref using the connection/tool target, not a local default config. Do not touch MIRA or Junior.
- Verify exact live table/RLS/function metadata against reviewed definitions: eight old policies, neither replacement present, new RPC absent before stage 01, legacy function signatures and effective grants. Record exact policy and ACL metadata for emergency rollback, without personal data.
- Confirm recovery/backup availability and deployment/rollback controls before changes.
- Confirm role-scoped compatibility and all active consumers, including the web app, trainer/admin/captain paths and Telegram API. The prior service_role code/dist check does not replace end-to-end testing.
- If preflight differs or a required user path cannot be tested, STOP.

## Gate 1 — additive RPC

Run only stage 01 against the explicitly verified KEMP project after separate authorization. No removal of legacy permissions at this step. Verify actual function definition, grants, no anonymous EXECUTE, expected authorized scope and privacy using authorized synthetic test accounts. STOP on any error.

## Gate 2 — compatible application code

Only with explicit owner approval: integrate PR #26 into the head branch of PR #25, confirm actual merged diff; then integrate PR #25 into amvera-release and verify the corresponding deployment. For the public site, confirm its actual hosting/publishing mechanism and publish the intended compatible revision separately if necessary; do not assume Amvera publishes both domains. No wrong-branch /v2 work.

Check rendered website and app, application submission/UTM and notification using an explicitly authorized test, user login (including phone), resident/intensive ratings, admin/trainer/captain workflows, Telegram. Confirm removal of public UI exposing participant data. Keep old permissions only until this gate passes. Do not proceed if versions or compatibility are uncertain.

## Gate 3 — restrictive database stage

Refresh the live metadata precheck immediately before stage 02. After explicit stage approval and compatible UI verification, execute stage 02. Check actual RLS state and RPC grants; verify no public exposure via affected tables/RPCs, using counts/status only, not exporting participant data. Verify participant self access, cross-stream/role isolation, private/hidden profile behavior, admin/trainer/captain authorized paths, rating and Telegram end-to-end. Validate website/application paths after restrictions. Stop on any failure.

## Recovery

An error before COMMIT rolls back that transaction. After a successful commit, stop further stages on failure; prefer a restricted fix-forward. For stage 01, dropping the new RPC is safe only once no deployed consumer requires it and separately approved. After stage 02, any rollback restoring old broad policies or RPC grants can reopen data exposure: use only with separate explicit owner authorization and after matching the fresh captured exact policy/ACL metadata. The existing rollback review-only files are NOT approved executable recovery scripts. Do not automatically restore public access. Document affected paths, decision, and evidence.

## Scope limits and records

Synthetic test coverage does not establish full production role behavior; residual RPC/API review remains open. Production not approved or verified. Keep unrelated local mcp/index.ts and local untracked review file untouched. Record actual deployment SHA, applied migration/SQL hashes, non-sensitive checks, and decisions in PROJECT_HUB handoff after task closure; do not modify canon or invoke Iskra before owner's agreed closure point.
