# BBC DMI Pilot Runbook

## Roles

- Facilitator: controls case files, monitors protocol, and does not influence scores.
- Assessor A: transformation, governance, or operating-model perspective.
- Assessor B: benefits, data, controls, service, or operational perspective.
- Calibration panel: reviews disagreements and approves rubric changes after outcome evaluation.

The rubric author should not adjudicate the first scoring round.

## Session procedure

### Before the session

1. Confirm neither assessor has opened the private outcome file.
2. Record prior familiarity honestly. High familiarity does not invalidate usability timing, but it weakens predictive testing.
3. Give both assessors the same GitHub Pages address.
4. Require separate browser profiles or devices.
5. Do not provide verbal case interpretation.

### Round 1

1. Start the 90-minute timer.
2. Review A01 through A10.
3. Score all 16 elements.
4. Assign an evidence status to every element.
5. Score all six ECI dimensions.
6. Lock Round 1.

### Round 2

1. Review B01 through B05.
2. Reassess ECI.
3. Change an element score only where the new evidence changes the maturity judgment.
4. Record the evidence IDs and rationale for every material change.
5. Predict the likely outcome and select exactly three primary drivers.
6. Lock and export the submission.

### Comparison

1. Import both locked files into `compare.html`.
2. Record exact agreement, within-one-point agreement, weighted kappa, and scoring time.
3. Review every element with a score gap above one point.
4. Review every wording flag, including flags with matching scores.
5. Examine whether ECI changed more broadly than capability scores after Round 2.

### Outcome review

1. Import the private key into `facilitator.html`.
2. Compare outcome classification and selected drivers with the historical result.
3. Review false positives, missed causes, and unsupported causal claims.
4. Decide rubric changes through the calibration panel.

## BBC dry-run thresholds

- All 16 elements completed by each assessor within 90 minutes.
- At least 85 percent of element scores within one point.
- No more than four maturity-score changes per assessor after contradiction release unless each change cites direct evidence.
- ECI consistency and corroboration should respond to the contradiction release.
- At least two of each assessor's three predicted drivers should match the independently documented cause set.
- Governance, accountability, user engagement, assurance, and benefits must appear in findings or documented uncertainty before outcome disclosure.

These are pilot decision rules. They are not validated psychometric thresholds.

## Rubric repair rules

Create a repair item when any of the following occurs:

- Score gap exceeds one point.
- Both assessors flag wording ambiguity.
- One assessor flags ambiguity and the evidence rationale shows anchor overlap.
- Assessors use the same evidence to support materially different constructs.
- An element score moves only because ECI fell.
- A known primary cause has no plausible home in the 16-element rubric.

For each repair, record the original wording, observed interpretation, proposed wording, expected effect, and retest result. Preserve the original evidence and scores.

## Decision after the dry run

- Proceed to the other four cases if the application works, the outcome remained blind, and no structural scoring defect affected more than three elements.
- Repair and rerun BBC DMI if outcome leakage occurred, more than three elements have score gaps above one, or assessors could not distinguish evidence confidence from maturity.
- Do not adjust weights or thresholds from one case. Use the five-case dataset for provisional calibration.

