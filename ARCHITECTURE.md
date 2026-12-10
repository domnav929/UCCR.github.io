# Website architecture and developer setup

## Stack and source of truth
GitHub Pages static HTML/CSS/plain JavaScript, with Supabase PostgreSQL, Auth, RLS and Storage. There is no required framework build or npm dependency install for current static site. Check the branch, rather than rewriting in React or adding a server by default. Production main auto-deploys. Use plants-rankings as development base, new feature branches for major work.

## Key modules
- Static public pages: index.html, pits.html, bot.html, members.html, plants-info.html, plants-rankings.html, resources-login.html, resources.html, sponsor.html, gallery.html. Styling base.css, page.css, home.css, directory.css, plants-rankings.css, gallery.css and page-specific styles; site.js shared navigation.
- plants-engine.js: pure ranking computation and prediction, per-event batches, inactivity by missed rating periods; six-month active filter. plants-data.js: preliminary historical legacy matches. plants-replay.js: UUID adapter filters published rated matches and normalizes ordered immutable IDs. plants-snapshot.js and site-data-v2.js: validated shared snapshots; directory-v2.js, content.js, home-competition.js, robot-records.js consume them. No silent legacy fallback on V2 failure.
- plants-rating-lab.js: pure research model comparison, event-held-out replay within fixed history, prior-event-only rolling selection. plants-rankings.js: render leaderboard, matchup, robot details, events and lab. Official matchups unaffected by research models. See PREDICTION-RESEARCH.md.
- admin.html/admin.js/admin.css: existing authenticated officer dashboard, generic CRUD, dedicated competition and builder UI. admin-lists.js list helpers. admin-match-csv.js normalized results import preview (not Google Form registration). admin-competition-core.js/admin-competition-ui.js publication validation and editor. admin-builders.js atomic associations. resources-library.js and gallery.js public/resource views.
- release-config.js defaults to false; supabase-client.js explicitly checks V2 staging hostname and project. Legacy mode points to production; never test write actions there.
- Database schema scripts in supabase/: original schema.sql, additive PLANTS-MEMBERS-DRAFT.sql, PLANTS-PUBLICATION-DRAFT.sql, PLANTS-SNAPSHOT-DRAFT.sql, SECURITY-HARDENING.sql, MEMBER-MANAGEMENT.sql, BOT-ALIASES.sql, PUBLIC-SITE-SNAPSHOT.sql; staging history import and separate smoke scripts. Read actual SQL; these are not automatic production migrations. Do not rerun baseline/schema on populated project. Existing private resource-files and public media buckets. Officer allowlist and RLS are the authority.
- Existing competition publication is Plants-specific. Design new live tournament schema generically for weight classes, but final official rating replay remains Plants only until explicitly extended. Store live draft results separately from official rated rows. Finalization uses existing reviewed publication rules or a carefully tested atomic extension; never bypass revision/audit constraints.

## Local setup
From a clean working folder:
```sh
git clone https://github.com/domnav929/UCCR.github.io.git
cd UCCR.github.io
git switch plants-rankings
git status --short --branch
git rev-parse HEAD
```
If already cloned, fetch and check out the exact development branch without overwriting local changes. Read supabase/STAGING-PREVIEW.md. Apply its local-only V2 override in release-config.js with the isolated dev publishable key obtained from the dev project. Do not commit local override. Serve on loopback:
```sh
python -m http.server 8000 --bind 127.0.0.1
```
On Windows use py -m http.server 8000 --bind 127.0.0.1 if needed. Visit http://127.0.0.1:8000/plants-info.html and /admin.html. Use an authorized dev officer login for admin. No prod secrets or database passwords needed in repository. Codex must have its own authorized GitHub/Supabase access; chat connectors and tokens do not transfer automatically. Use local/disposable test DB if cloud preview unavailable. Never work around the staging host guard.

## Tests
Node.js built-in assertions/VM; from repo root run each existing test:
```sh
for f in tests/*.cjs; do echo "$f"; node "$f" || exit 1; done
```
Windows PowerShell:
```powershell
Get-ChildItem tests/*.cjs | ForEach-Object { node $_.FullName; if ($LASTEXITCODE -ne 0) { throw "Test failed: $_" } }
```
Existing scripts: admin-lists, competition-admin, gallery, match-csv, plants-regression, plants-snapshot, rating-lab, uuid-replay. Add tests for new functionality and check JS syntax. Do not claim entire suite passed unless executed. Existing smoke SQL files must be read before execution; some expect pristine fixtures, so use isolated database or transaction-safe updated fixture counts. Compare results to PROJECT-STATUS.md. Run browser and API tests, not just pure functions. Inspect git diff and ensure no local release override, private files or secrets are staged.

## Release boundary
Read RELEASE-CHECKLIST.md and supabase/PRODUCTION-SNAPSHOT-REVIEW.md. The production preflight is read-only and owner-authorized. No auto deploy, destructive DB operation, or production flag toggle until approved. Keep rollback/backups and validate existing site behavior before cutover.
