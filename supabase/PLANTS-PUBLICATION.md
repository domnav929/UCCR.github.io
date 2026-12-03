# Plants publication workflow — candidate
The existing officer allowlist remains the authorization boundary. The candidate SQL revokes direct browser writes to event/match tables, provides one transaction for event metadata and all match rows, requires optimistic revision checks, keeps published event corrections explicit, and records before/after state in an officer-only audit table. Match UUIDs stay stable; excluded results are voided, not silently deleted. Bot UUID and existing slugs are immutable; display names are editable. Historical participant class changes are blocked. Historical profile unlisting does not remove the competition identity from the separate snapshot.

The initial admin workflow should:
1. Load event plus match rows as an officer, with current revision.
2. Create a draft or load a historical draft. Import participant matches via explicit UUID selection, never automatically resolve ambiguous names. Preview any CSV rows and manually resolve unknowns.
3. Mark each result rated, forfeit or void. No automatic publication on import.
4. Submit the complete event to uccr_save_plant_event with action save_draft or publish. A publication reason is required. A later correction must use correct with expected revision and reason, preserve existing match IDs, and submit the full event.
5. Refresh from returned data and replay the snapshot, reporting a failure rather than claiming success if the RPC fails.

Outstanding: execute SQL on real PostgreSQL with Supabase-compatible roles/functions; test constraints, concurrency, permissions, revision conflicts, audit, rollback and database owner boundaries; add UI and importer. No direct production writes. This draft deliberately rejects a published event with zero rated matches; any need to represent an all-forfeit event or remove a whole erroneous event requires a separate reviewed workflow. Reordering occupied match keys may currently hit immediate unique constraints; reject and review rather than mutate silently. Do not run on production.
