# UCCR development checkpoint — December 9, 2026

Repository: https://github.com/domnav929/UCCR.github.io
Development branch: plants-rankings. Last implementation commit before this handoff: 5e2c149feee34bf90d2b72f7604c0d7f140d9f1e (bulk photo albums). Main observed at b6187259bc1f8ff7ef1732eea577b9d588a3eb9b, unchanged by this project. The handoff adds documentation only. Verify current heads before further work.

## Decisions from project owner
- Replace external live bracket management with our own site, not just an after-the-fact CSV importer. Retain external fallback until mock and real reliability tests pass.
- Registration through Google Forms; officer imports response CSV, resolves existing identities/new entries and generates groups/brackets. Initial formats: round-robin groups and single elimination; add Swiss after the core flow. Allow random or rating-balanced seeding and manual adjustments.
- Official Glicko-2 remains event-batched, score rating − 2RD. Prediction research is separate. Save pre-event predictions automatically in tournament workflow; do not tune forever on historical data.
- Historical builder/photo collection is finished. Three final builder associations (DrumRoll, Catomizer, Mini Riot) were saved and verified as unpublished development records on Dec 9. The Catomizer development record was added using an earlier export; verify UUID and all fields against original before any release. Do not publish unconfirmed member information. Unknown builders stay unknown; missing pictures get placeholders. User has no further historical photos. Existing selected photo assets are not yet fully integrated.
- Gallery: choose general album or named album, drag/drop or pick many images, publish together, no mandatory individual metadata. Homepage image management stays separate.
- Design: existing UCCR brand, Orbitron headings, Manrope fallback until Neulis webfont license verified; colors #000000 #212121 #696969 #871621 #E00122 #FFFFFF. Compact KOdex-inspired standings/profiles. Primary nav Home/About/Contact/The Pit/Rankings/Members/Resources/Sponsorship; Rankings opens methodology first. Gallery reachable through footer. Avoid anchor-jump navigation for methodology.

## Implemented on development branch
| Area | State and evidence |
|---|---|
| Ranking engine | Pure event-batched Glicko-2, uncertainty, provisional status, active within six calendar months, current/all-time views, chronological event replay, immutable match identity via UUID adapter. Historical regression checks. |
| Public site | Shared validated V2 snapshot wired to directory, profiles, Pit, homepage, member and competition views, gated behind staging flag. Compact leaderboard, matchups, history, events/rivals and visual methodology. Simulated rendering, not full browser QA. |
| Admin | Robot list search/group/filter, member/leadership editor, atomic builder associations, alias preservation, draft/manual match entry, normalized single-event RESULTS CSV preview and resolution. Registration CSV import not yet implemented. |
| Publication | Transactional draft/publish/correct RPC, revisions, audit, class/identity guards, reviewed rated outcomes. Actual development PostgreSQL rollback smoke tests passed; real HTTP authorization/concurrency and browser workflow outstanding. |
| Resource library | Published resources, signed private downloads and officer dashboard navigation. Simulated checks only. |
| Prediction lab | Commit ff6d4494b7065846f1c86656f6c83a45c963d527 added 11 research models, event filtering, coverage, rolling selection and chronological checks. No persistent pre-event forecast capture; no official predictor change. |
| Gallery | Commit 5e2c149feee34bf90d2b72f7604c0d7f140d9f1e added default Club photos, named albums, 100-file drop/upload, optional metadata, immediate/batch publishing, public gallery and lightbox. Verified dev schema allows named slots and NULL titles; rollback test of 100 caption-free rows, anonymous draft exclusion and published visibility passed. No actual image-byte upload/browser QA yet. |

## Database checkpoint
Development project ref wbxlizkygiyckmlrjkjh, independent development organization. Existing baseline plus member/Plants, publication, snapshot, security hardening, member management, aliases and public-site snapshot scripts installed. Historical staging data: 48 Plants robots (45 with matches, 3 registration-only), four draft events, 116 unreviewed matches. Synthetic QA fixture adds four bots, three members, one published event and one rated fight; three final builder links and a draft Catomizer plus three draft members added later. Inspect fresh counts; do not assume old pristine smoke-test counts. Synthetic data must never migrate to production. Do not rerun all migrations on populated dev.
Historical parity was tested in a rolled-back real SQL transaction: 116 matches, 45 ranked, 26 current on Dec 3, no numeric rating/RD/record differences versus JS. The JS historical results remain preliminary; possible forfeits need review. Official staging public rankings may contain only synthetic results until reviewed data is published.
Production access remains restricted. Earlier user exports showed seven tables, 64 columns, six original robot profiles and 14 policies; not a complete current schema audit. Preserve Robocat, Sidewinder, Secator, BIGturong, Catomizer and Scrap Cat. Do not copy staging-generated IDs over existing production profiles.

## Prediction findings
Historical baseline on 116 preliminary fights in four events: Brier .2525047, log loss .7012333; 28 correct/17 incorrect/71 tied favorites (62.22% conditional accuracy). Only 13 matches involved two known robots, 34 one known, 69 neither. More conservative variants improved historical probability error; the exploratory reduced-confidence/builder model reached Brier .2454167/log loss .6838551, 33 correct/21 wrong/62 ties (61.1% conditional accuracy). This model is not the public predictor and is not a validated future forecast. The public Rating Lab excludes builder adjustments until dated verified builder associations are available; no private roster embedded. Freeze model definitions and record genuine prospective forecasts.

## Next steps, in order
1. Run actual full regression suite and inspect current branch, existing DB schemas and test fixture state. Fix any obvious regression in the Rating Lab or gallery (see QA notes). Establish reproducible local preview and officer login without touching production.
2. Design additive tournament lifecycle and pure deterministic group/bracket engine; implement/test in a feature branch based on plants-rankings. Start registration CSV preview with real header sample or synthetic documented template; never expose contact fields.
3. Build staging-only officer workflow and public live page; execute mock 16-robot competition end to end, including pre-event forecast capture and reviewed final ranking publication. Then implement Swiss and scheduling refinements.
4. In parallel where safe, finish core website browser QA and existing-asset/roster integration. Release core features separately if tournament system is not ready. Historical missing data is accepted; do not block for additional photos or past builder names.
5. Complete production read-only preflight, owner-approved backup/rollback, migration review, permission and browser QA, owner merge and live smoke tests. No production changes until explicit owner approval.

## Known QA gaps / checks to prioritize
- Real desktop/mobile browser checks: ranking tabs, methodology, filter controls, member/bot links, gallery drop/upload, caption-free batch publication, public lightbox, signed resource download/logout, member/robot edit and photo upload, publication/correction/conflicts. Inspect Rating Lab rendering for helper/handler name mismatches; prior checks validated pure engine and syntax, not DOM.
- Gallery drafts are absent from public list but media files are public if URL known. Confirm actual file types/storage limits, failure recovery/orphan handling, no unintended publishing, large uploads and album persistence (custom empty album exists client-side until a photo is saved). Verify source asset rendering.
- Actual anonymous/nonofficer/officer HTTP API behavior and concurrent stale revisions; never treat simulated SQL JWT checks as complete.
- Old documents may still call implemented features drafts/pending. This checkpoint plus latest source and actual tests supersede stale claims.

- Dec 12, 2026: Center standalone methodology SVG figure cards horizontally with responsive width; keep captions and copy left aligned and retain 760px maximum. All six current figures checked against page markup; full browser visual review pending.

- Dec 12, 2026: Recovered the 15 approved Plants photo assets from the prior website review and checked each Git blob against the original byte content. Added repository-relative paths under images/plants, legacy mapping and an idempotent development-only SQL mapping script. New uploads must take precedence; missing-image placeholders remain for robots without photos. Browser verification pending.
