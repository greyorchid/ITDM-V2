(() => {
  "use strict";
  const rubric = window.ITDM_RUBRIC;
  const byId = (id) => document.getElementById(id);
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>'"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[char]);

  async function readJson(id) {
    const file = byId(id).files[0];
    if (!file) throw new Error("Select the outcome key and both locked assessor results.");
    return JSON.parse(await file.text());
  }

  function metric(label, value, detail) {
    return `<div class="metric"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong><small>${escapeHtml(detail)}</small></div>`;
  }

  function evaluate(result, key) {
    const selected = result.prediction.drivers;
    const expected = key.primaryDriverElements;
    const matches = selected.filter((id) => expected.includes(id));
    return {
      code: result.assessor.code,
      outcomeHit: result.prediction.outcome === key.expectedPredictionChoice,
      selected,
      matches,
      precision: matches.length / 3,
      elapsed: result.elapsedSeconds,
      within90: result.elapsedSeconds <= 5400
    };
  }

  byId("reviewButton").addEventListener("click", async () => {
    try {
      const [key, a, b] = await Promise.all([readJson("outcomeKey"), readJson("resultA"), readJson("resultB")]);
      if (![a.caseId, b.caseId].every((id) => id === key.caseId)) throw new Error("The outcome key and assessor files do not belong to the same case.");
      if (!a.lockedFinalAt || !b.lockedFinalAt) throw new Error("Both assessor results must be locked.");
      const ea = evaluate(a, key);
      const eb = evaluate(b, key);

      byId("outcomeSummary").innerHTML = `<strong>${escapeHtml(key.actualOutcome)}</strong><p>${escapeHtml(key.outcomeSummary)}</p><p><a href="${key.primarySourceUrl}" target="_blank" rel="noopener noreferrer">Open primary outcome source</a></p>`;
      byId("outcomeMetrics").innerHTML = [
        metric("Outcome classification", `${Number(ea.outcomeHit) + Number(eb.outcomeHit)} / 2`, "Assessors matching the known class"),
        metric("Driver precision A", `${Math.round(ea.precision * 100)}%`, `${ea.matches.length} of 3 confirmed`),
        metric("Driver precision B", `${Math.round(eb.precision * 100)}%`, `${eb.matches.length} of 3 confirmed`),
        metric("Within 90 minutes", `${Number(ea.within90) + Number(eb.within90)} / 2`, "Completed within target")
      ].join("");

      const title = Object.fromEntries(rubric.map((item) => [item.id, item.title]));
      byId("driverResults").innerHTML = `<table class="results-table"><thead><tr><th>Assessor</th><th>Predicted outcome</th><th>Selected drivers</th><th>Confirmed matches</th></tr></thead><tbody>
        ${[ea, eb].map((row, index) => `<tr><td>${escapeHtml(row.code || `Assessor ${index + 1}`)}</td><td>${row.outcomeHit ? "Match" : "No match"}</td><td>${row.selected.map((id) => `${id} ${escapeHtml(title[id])}`).join("<br>")}</td><td>${row.matches.map((id) => `${id} ${escapeHtml(title[id])}`).join("<br>") || "None"}</td></tr>`).join("")}
      </tbody></table><div class="notice neutral"><strong>Confirmed historical cause areas</strong><p>${key.causeAreas.map(escapeHtml).join("; ")}.</p></div>`;

      const decisionRows = key.evaluationQuestions.map((question) => {
        const evidence = question.elementIds.map((id) => {
          const gap = Math.abs(a.scores[id].score - b.scores[id].score);
          return `${id}: A ${a.scores[id].score}, B ${b.scores[id].score}, gap ${gap}`;
        }).join("<br>");
        return `<tr><td>${escapeHtml(question.question)}</td><td>${evidence}</td><td>${escapeHtml(question.passRule)}</td></tr>`;
      }).join("");
      byId("decisionResults").innerHTML = `<table class="results-table"><thead><tr><th>Calibration question</th><th>Observed scores</th><th>Decision rule</th></tr></thead><tbody>${decisionRows}</tbody></table><div class="notice warning"><strong>Human calibration decision required</strong><p>The page reports evidence and matches. It does not automatically rewrite rubric anchors or declare the model validated.</p></div>`;
      byId("outcomeResults").classList.remove("hidden");
    } catch (error) {
      alert(error.message);
    }
  });
})();
