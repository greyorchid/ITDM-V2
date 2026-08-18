# BBC DMI ITDM v0.2 Pilot Dossier

This repository contains a static, blinded retrospective assessment application for calibrating the 16-element Intact Transformation Diagnostic Model v0.2.

## What the pilot tests

- Whether an assessor can score all 16 elements within 90 minutes.
- Whether contradictory or withheld evidence lowers Evidence Confidence without mechanically lowering every capability score.
- Whether the model detects governance, user engagement, accountability, assurance, and benefits weaknesses before the historical result is disclosed.
- Whether two independent assessors score each element within one point.
- Which questions, anchors, or evidence rules produce disagreement.

## Blindness architecture

The public application contains baseline evidence and a controlled contradiction release. It does not contain the historical result.

The outcome key is stored under `private/`, which `.gitignore` excludes from Git. The facilitator imports that file locally after both assessor submissions are locked. Browser imports do not upload the file to a server.

Do not manually upload the `private/` folder to a public repository. A hidden HTML section, password in JavaScript, or concealed JSON file would not preserve blindness.

## Pilot workflow

1. Deploy the publishable repository through GitHub Pages.
2. Assign two assessors who did not prepare the case evidence.
3. Ask each assessor to use a separate browser profile or device.
4. Each assessor starts the timer, reviews Round 1 evidence, and scores all 16 elements plus six ECI dimensions.
5. Each assessor locks Round 1 and reviews the contradiction release.
6. Each assessor updates ECI and changes maturity scores only where the evidence supports a different maturity judgment.
7. Each assessor selects a likely outcome and exactly three diagnostic drivers.
8. Each assessor locks and exports a JSON file.
9. The facilitator imports both files into `compare.html`.
10. The facilitator imports the private outcome key into `facilitator.html` after agreement analysis is complete.

## Local use

Open `index.html` in a modern browser. No package installation, web server, API key, database, or external JavaScript library is required.

Browser data is stored in local storage. Use the export function before clearing site data or changing browsers.

## Repository contents

- `index.html`: blinded assessor workflow.
- `compare.html`: two-assessor agreement and repair queue.
- `facilitator.html`: local outcome-key importer and outcome evaluation.
- `data/rubric-data.js`: ITDM v0.2 rubric extracted from the governing methodology document.
- `data/case-data.js`: time-locked BBC DMI evidence cards and source links.
- `PILOT_RUNBOOK.md`: facilitator procedures and decision rules.
- `EVIDENCE_PROTOCOL.md`: source boundaries, evidence treatment, and leakage controls.
- `DEPLOY_GITHUB.md`: GitHub Pages deployment instructions.
- `private/`: excluded outcome package for the facilitator.

## Data and security limits

- The site is a static research tool. It has no authentication or shared database.
- Do not enter client-confidential information.
- JSON exports contain assessor judgments and should be handled as research records.
- GitHub Pages cannot securely store secrets or enforce outcome access.
- The tool calculates agreement and timing. A human calibration panel approves rubric changes.

## Research status

ITDM v0.2 is provisional. This pilot tests usability, evidence discipline, and assessor consistency. It does not validate predictive accuracy or establish certification, audit, or compliance status.
