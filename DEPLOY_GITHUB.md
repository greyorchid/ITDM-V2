# Deploy to GitHub Pages

## Recommended method

1. Create a new repository, for example `bbc-dmi-itdm-pilot`.
2. Keep the repository private while you check the file list and outcome controls.
3. Upload or push every file except the `private/` folder.
4. Confirm that `private/bbc-dmi-outcome-key.private.json` is absent from the repository.
5. In repository settings, open **Pages**.
6. Under **Build and deployment**, select **GitHub Actions**.
7. The included workflow publishes the static files after a push to `main`.
8. Open the generated Pages address and run the deployment checks below.

GitHub may require a plan or organization setting for Pages access on a private repository. If the site must be public, the outcome key must remain outside the repository.

## Leakage check before every pilot

Search all tracked files for any specific result, final cost, disposition, or post-event conclusion copied from the private outcome key. The publishable files may state that the historical result is withheld. They must not reveal what happened.

## Live checks

- `index.html` loads without a console error.
- All 16 rubric elements appear.
- The timer starts at 90 minutes and continues beyond zero without blocking completion.
- Round 2 stays locked until all element scores, evidence statuses, and ECI dimensions are complete.
- Round 1 values remain visible as preserved reference values after contradiction release.
- A locked export downloads as JSON.
- `compare.html` accepts two locked files and rejects drafts.
- `facilitator.html` contains no outcome until the private key is imported.
- Refreshing the page preserves an unfinished assessment in the same browser.

## Simple branch deployment

GitHub Pages can also publish directly from the `main` branch root. The Actions workflow gives a clearer deployment record and publishes only repository-tracked content.
