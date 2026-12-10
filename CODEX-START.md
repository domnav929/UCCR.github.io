# Start a Codex session

Open Codex, select the repository domnav929/UCCR.github.io, and base work on plants-rankings (not main). Configure independent authorized access to the isolated development Supabase project or use a disposable local database. Read AGENTS.md automatically and the linked status/architecture/roadmap. Do not assume current ChatGPT conversation or credentials migrate to Codex.

Suggested first task:

Read AGENTS.md, PROJECT-STATUS.md, ARCHITECTURE.md, TOURNAMENT-ROADMAP.md, RELEASE-CHECKLIST.md and PREDICTION-RESEARCH.md. Verify the current branch and run the regression tests. Address concrete blockers in the existing development build, then implement the tournament lifecycle and pure scheduling engine as Milestone A. Continue in tested increments toward a 16-robot mock tournament, prioritizing registration CSV, round-robin groups, playoffs, live operator/public views, prospective forecast capture, and reviewed ranking publication. Keep official Glicko-2 unchanged and all writes isolated to development. Do not merge/deploy or touch production. Record verified results, remaining risks, and next actions in PROJECT-STATUS.md and RELEASE-CHECKLIST.md. Proceed on safe reversible tasks without repeated check-ins; ask only for necessary access, data, approval, or irreversible choices.
