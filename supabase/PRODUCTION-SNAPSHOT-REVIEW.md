# Production snapshot review (December 3, 2026)

Source: three user-provided read-only CSV exports from the UCCR Supabase project. The exports contain 64 column definitions across seven public tables, six robot rows and 14 public-schema policies. Their observed columns and policy predicates match the repository schema. This is a snapshot, not proof of every database constraint, function definition, RLS enablement flag, storage policy, or grant.

## Existing robot records

| Existing slug | Display name | Weight class | Record in specs | Photo source |
|---|---|---|---|---|
| robocat | Robocat | 12 lb | 28-13 | Repository |
| sidewinder | Sidewinder | 3 lb | 10-4 | Existing media bucket path |
| secator | Secator | Unspecified | 1-2 | Repository |
| bigturong | BIGturong | 3 lb | Not entered | Existing media bucket path |
| catomizer | Catomizer | 12 lb | Not entered | Existing media bucket path |
| scrap-cat | Scrap Cat | 12 lb | Not entered | Existing media bucket path |

All six are published. Robocat, Sidewinder and Secator explicitly have Active in specs. The other three need manual activity confirmation; do not remove them automatically. The existing image paths, descriptions, galleries, specs and UUIDs must be retained. No photo bytes or storage access were verified by these CSV exports.

## Staging import

PLANTS-HISTORY-STAGING.sql is a generated, non-deployment draft for a disposable database after the candidate schema is installed there. It stages 45 historical ranked robots plus grounded, Governor and TommyToughKnuckles as registration-only bots, four events, and 116 unreviewed match rows (28, 34, 23, 31). Three month-only dates retain month precision; the August 15 event has day precision. Glicko-2 replay of the existing JS dataset still produces 45 historical and 26 current rankings as of Dec 3, 2026.

No existing robot is updated. Stable candidate slugs are used, with a collision guard; names do not become permanent match identifiers. New bot and event rows are unpublished. Potential forfeits need review before any public rating cutover. No member data or guessed team relationships are included.

## Remaining gates

- Confirm actual constraints, function definitions, RLS enablement, grants and storage policies. The supplied CSVs do not establish these.
- Obtain a backup and restore-tested disposable database. SQL has not been executed against PostgreSQL in this environment.
- Implement atomic import review/publication, historical identity protection, admin editor integration and a shared database adapter. The staging script alone does not enable public rankings.
- Verify public image loads, member consent, member-to-bot UUID mappings, and publication lifecycle; preserve all existing site features. Do not merge or apply SQL to production until the owner reviews.
