# UCCR pre-launch release checklist

Status: development only. Branch `plants-rankings`. Main auto-deploys; do not merge or execute production SQL before explicit owner approval. Maintain this checklist with evidence rather than marking a feature complete because its UI exists.

## 1. Existing architecture
- [x] Inspect original website, database schema and admin editor.
- [x] Review production CSV snapshot; preserve six existing bot profiles, UUIDs, image paths, specs and galleries.
- [x] Confirm existing site uses shared Supabase client, media bucket and officer allowlist.
- [ ] Verify actual constraints, grants, function definitions, RLS flags and storage policies (read-only audit).
- [ ] Compare current main and development branch; resolve upstream changes without overwriting existing features.
- [x] Verify Supabase keep-alive workflow identical to main.

## 2. Schema and import
- [x] Draft additive member, builder, leadership, Plants event/match schema and staging import.
- [ ] Separate profile visibility/roster activity from historical rating inclusion; prevent accidental truncation of history.
- [x] Draft transactional publication/correction RPC, revision checks, audit trail and identity guards.
- [ ] Execute and verify publication SQL, RLS, concurrent writes, rollback and full event corrections in staging.
- [ ] Confirm historical brackets including possible forfeits and duplicate names. Baseline: 116 preliminary fights, 45 ranked bots, 26 current as of 2026-12-03, plus three registration-only robots.
- [x] Prepare disposable staging instructions and rollback-only SQL smoke checks.
- [ ] Execute SQL and rollback against a disposable database with representative legacy content.
- [ ] Prepare reviewed mapping and import for existing and new bots without replacing existing profiles.
- [ ] Collect missing member consent, membership status, builder/team links and role transition details.
- [ ] Import approved member profiles and leadership terms; do not publish unconfirmed assignments.
- [ ] Import 15 selected Plants photos into existing public media storage; collect remaining photos. Preserve existing non-Plants image paths.

## 3. Website integration
- [x] Implement pure public Plants snapshot loader; six fixture tests, no silent fallback.
- [ ] Test snapshot RPC in PostgreSQL, review security-definer owner/grants and public historical identity rules; wire shared loader into actual frontend and stage cutover.
- [x] Implement and fixture-test pure UUID replay adapter; preserves ratings and records on rename (12 tests).
- [ ] Integrate UUID-based data into the actual frontend and stable links; test alias resolution and exact-tie policy.
- [ ] One canonical robot profile/record/image per bot; cross-links from members, Pit and rankings.
- [ ] Keep non-Plants activity manually controlled, Plants six-calendar-month activity based on recorded fights; alumni eligibility independent.
- [ ] Handle unranked, archived and missing-data cases, published/empty/error states.
- [ ] Keep original site and sponsor page; verify sponsor table (website logo check for all tiers), contact links, all navigation and mobile menu.
- [ ] Verify font licensing (use Manrope fallback until licensed Neulis available); check final logo asset and contrast.

## 4. Existing admin dashboard
- [x] Extend existing robot editor behind databaseV2 flag; stable URLs and non-destructive roster editing.
- [ ] Browser test robot editor.
- [x] Implement member and leadership editor with year selection and draft-by-default publication; staging-gated.
- [ ] Browser test member/leadership editor and photo upload.
- [x] Implement staging-gated builder association editor with atomic saves; SQL smoke test passed.
- [ ] Browser test builder editor, including conflict/error states.
- [x] Implement gated tournament editor with draft/manual result entry, review and correction actions; eight request validation tests passed.
- [x] Implement normalized single-event CSV preview with unknown/ambiguous name review and duplicate detection; seven tests passed.
- [x] Retain historical names automatically and use persisted alias mappings in CSV preview; alias smoke test passed.
- [ ] Browser end-to-end test editor; provide manual alias editing and verify actual Challonge export/API format before direct integration.
- [ ] Publish reviewed results atomically; correction workflow with history replay and audit.
- [ ] Protect historical foreign keys; archive/unlist instead of destructive deletes.
- [ ] Verify existing login, resources, photos, sponsors, timeline and admin allowlist functionality.

## 5. Release QA
- [x] Add and execute repeatable historical Glicko-2 regression checks (16 tests); fixture results recorded for initial baseline.
- [ ] Run regression suite against database-adapted data and document any reviewed result changes.
- [ ] Test SQL with real PostgreSQL; RLS denial for anonymous/non-admin writes, drafts hidden, resources restricted, admin rights intact.
- [ ] End-to-end tests for event publish/correction, member/bot edit, images, records, duplicate imports, stale-data prevention and renames.
- [ ] Browser testing with full native site/assets and representative data: desktop/mobile, keyboard, links, fonts and contrast.
- [ ] User and media-team visual review; verify public content accuracy and consent.
- [ ] Final PR review, owner signs off on database and website changes.

## 6. Deployment
- [ ] Owner-approved database and relevant storage backup; verify restore and rollback process (free plan).
- [ ] Apply reviewed additive migration and import only after staging passes and owner approves.
- [ ] Verify production DB readiness before enabling new frontend data source.
- [ ] Owner merges PR; smoke-test live site, existing admin, resources and keep-alive job.
- [ ] Document maintenance workflow and handoff to future officers.

## Current blockers
Development database is connected and SQL smoke tests passed. Production access remains restricted; supplied exports require final compatibility review. Do not treat draft scripts as release-ready. Roster confirmation, photo coverage and historical forfeit review are outstanding. The production database has not been changed.

## Staging checkpoint — Dec 3, 2026
- [x] Install baseline schema and draft migrations in isolated UCCR Development project; import 48 bots / 116 matches / 4 events as drafts.
- [x] Run SQL smoke tests after security hardening.
- [ ] Confirm API schemas exclude uccr_internal and review production rollout, real HTTP authorization and concurrency.

- [x] Test atomic builder associations, stable member URLs, shared builders, unpublished privacy and nonofficer denial on staging PostgreSQL.

- [x] Install and test unified public directory/rankings snapshot against actual staging database and JS parser; verify drafts and associations hidden.
- [x] Wire public rankings, tournament, Pit, member, robot and homepage renderers to shared snapshot, behind explicit staging-only flag; ten simulated page tests passed.
- [x] Replay all 116 preliminary rows from real PostgreSQL within rollback transaction; 45 historical, 26 current, no numerical rating/record/provisional differences.
- [ ] Browser and HTTP verification of populated staging pages; check old links and exact-tie behavior.
- [ ] Synthetic QA browser fixtures are not production data. Remove from disposable staging before repeating original draft-only smoke test.

- [x] Distinguish resource placeholders from actionable links; add officer-only dashboard navigation and private-bucket signed downloads. Simulated auth/render/download/logout checks passed with URL test double.
- [ ] Real-browser resource and logout checks with an uploaded test file.

- [x] Group admin robots by weight class, searchable/filterable/sortable lists; merge team sections; gallery organization and draft bulk uploads. 13 pure list tests passed; browser upload/reorder QA pending.

- [x] Add KOdex-inspired compact leaderboard, profile overview, event cards and independent methodology page. Engine unchanged; visual QA pending.

- [x] Rankings primary navigation opens methodology first; six accessible explanatory SVG figures, continuous reading without section jump links, and primary button contrast fix. Browser visual review pending.

- [x] Prediction research v1: fixed candidate comparison, per-event rolling selection, cold-start coverage and chronology checks. Official standings and matchup unchanged; browser QA and prospective forecast persistence pending.

- [x] Historical collection closed: retain confirmed builder links, leave remaining builders unknown and use placeholders for missing robot photos. No further historical photo or builder collection required. Existing supplied assets still require integration; unreviewed results still require review.
- [x] Gallery: default Club photos album, optional captions, drag/drop up to 100 images, batch publish, public gallery with lazy thumbnails and lightbox. Existing homepage slots preserved. Staging gallery schema allows named slots and nullable titles; real file upload/browser verification pending.

## Handoff checkpoint — Dec 9, 2026
- [x] Add AGENTS.md, PROJECT-STATUS.md, ARCHITECTURE.md, TOURNAMENT-ROADMAP.md and CODEX-START.md to guide continued development. See dated PROJECT-STATUS.md for superseding decisions and verified staging progress; older unchecked entries may have partial implementation but remain release QA gates.
- [x] Close historical builder/photo collection (unknowns and placeholders accepted). Three final links stored as unpublished development records; keep consent and import review separate.
- [ ] Implement and test live tournament lifecycle, registration CSV, round-robin and playoffs, public/operator UI, frozen forecasts and atomic finalization. Run 16-bot mock event before relying on it at a competition.
- [ ] Actual browser QA, production metadata audit and owner-approved deployment remain outstanding.

- [x] Center standalone methodology figures on the explanation page; static selector/markup check passed for six diagrams. Full browser visual review pending.

- [x] Recover and commit the 15 previously selected Plants photos from the old review HTML; repository assets are byte-identical to the original preview. Use RESTORE-PLANTS-PHOTOS-DEV.sql to fill only blank Plants image references. Verify development links and local browser after updating the checkout. Existing non-Plants production storage files remain a separate migration issue.
