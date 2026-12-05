# Prediction research v1

Official Glicko-2 and rank score (rating − 2RD) are unchanged. Public matchup probability remains the existing symmetric approximation until prospective evidence supports a change.

The Rating Lab uses published rated results in database mode and preliminary historical results in legacy mode. No builder identities or tentative builder mappings are embedded in the public code. The exploratory builder adjustment is deferred until dated, confirmed builder/driver associations are available; a present-day assignment does not prove that association at a past tournament.

## Validation plan

1. Freeze research-v1 candidate definitions and the official baseline before the next event. Keep this commit as an immutable model reference.
2. Before each new tournament, generate a dated pre-event forecast for each scheduled matchup from the published prior-results snapshot; record model version, event order, participants, probabilities, and a dataset hash. If pairings are unknown until the event, preserve a complete pre-event pairwise forecast or pre-event model state. Do not use results from that event in pre-event forecasts.
3. Store the forecasts independently of mutable/corrected results; reconcile actual rated results afterwards. Evaluate Brier, log loss, coverage, correct/wrong/ties, and all-fight expected tie-break accuracy. Compare models on the same results. Score unknown bots neutrally where information is missing. Do not silently discard unfavorable events.
4. Track performance across multiple additional tournaments, with event-level variability. Do not declare superiority from the historical model sweep. Prefer simpler models when differences are small. Changes to ranking policy and forecasting policy are separate.
5. Add time-stamped builder associations, driver identity, major rebuild records, and outcome/reliability codes only after definitions and data entry are agreed. Assess each feature independently with chronological replay and prospective validation.

## Limits

The lab currently recomputes retrospective predictions, not immutable saved forecasts. Forecast capture and audit storage are a separate next step. No production schema or data changes in this commit. Candidate selection was informed by four historical events; rolling model selection uses prior events only but is not independently validated.
