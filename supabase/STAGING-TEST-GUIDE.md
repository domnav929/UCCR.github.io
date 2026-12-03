# Disposable Supabase staging — next release gate

Do not execute draft SQL in the club production project. The development branch is safe; `release-config.js` remains disabled. The production preflight export is read-only.

## Production metadata (read only)
In the current club project's SQL Editor, run READ-ONLY-PREFLIGHT-ONE.sql and export its single JSON-containing row as CSV. This verifies the constraints, grants, RLS flags, expected functions and bucket policies that the earlier exports did not include. Do not export auth users or secrets.

## Disposable project
Use a new empty Supabase project or local Supabase CLI environment. Do not reuse the UCCR production project. Run each file in this exact order, checking successful completion:
1. schema.sql (existing baseline; only on empty disposable project)
2. PLANTS-MEMBERS-DRAFT.sql
3. PLANTS-PUBLICATION-DRAFT.sql
4. PLANTS-SNAPSHOT-DRAFT.sql
5. PLANTS-HISTORY-STAGING.sql
6. SECURITY-HARDENING.sql
7. MEMBER-MANAGEMENT.sql
8. BOT-ALIASES.sql
9. PUBLIC-SITE-SNAPSHOT.sql
10. PLANTS-STAGING-SMOKE.sql
11. MEMBER-MANAGEMENT-SMOKE.sql
12. BOT-ALIASES-SMOKE.sql
13. PUBLIC-SITE-SNAPSHOT-SMOKE.sql (transaction rolls back fixture writes)

The smoke file tests anonymous and non-officer permissions, draft visibility, reviewed publication, stale revisions, omitted matches, correction and audit identity, profile hiding/renaming, and historical class protection. These are prepared tests, not executed results. They simulate JWT roles; actual HTTP auth, concurrency, backups, restore, UI, and deployment still require tests.

If any SQL editor error occurs, stop and save the exact error. Do not rerun earlier committed steps blindly. No service-role key or password is needed in chat. If a disposable project is unavailable, use the read-only export first and coordinate a local test environment with the owner.

## Current staging decisions
- All imported Plants, events and matches remain drafts. No ranking publication or changes to current website.
- Existing robot URLs stay immutable through ordinary editing. Display names can change.
- Published competition identities stay public after a profile is hidden. This requires owner review.
- Zero-rated-match events and reordering occupied match keys currently need a special reviewed workflow.
- Tournament tab is present in code but disabled by default. Member/leadership/builder editor, CSV/Challonge importer and frontend cutover remain pending.
