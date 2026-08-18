(() => {
  "use strict";
  const rubric = window.ITDM_RUBRIC;
  const byId = (id) => document.getElementById(id);

  async function readJson(input) {
    if (!input.files[0]) throw new Error("Select both assessor files.");
    return JSON.parse(await input.files[0].text());
  }

  function eciPercent(eci) {
    const values = Object.values(eci || {}).filter((value) => Number.isFinite(value));
    return values.length === 6 ? Math.round(values.reduce((sum, value) => sum + value, 0) / 30 * 100) : null;
  }

  function weightedKappa(a, b) {
    const k = 6;
    const matrix = Array.from({ length: k }, () => Array(k).fill(0));
    a.forEach((value, index) => matrix[value][b[index]] += 1);
    const n = a.length;
    const rows = matrix.map((row) => row.reduce((sum, value) => sum + value, 0));
    const cols = Array.from({ length: k }, (_, col) => matrix.reduce((sum, row) => sum + row[col], 0));
    let observed = 0;
    let expected = 0;
    for (let i = 0; i < k; i += 1) {
      for (let j = 0; j < k; j += 1) {
        const weight = ((i - j) ** 2) / ((k - 1) ** 2);
        observed += weight * matrix[i][j] / n;
        expected += weight * (rows[i] * cols[j]) / (n * n);
      }
    }
    return expected === 0 ? 1 : 1 - observed / expected;
  }

  function metric(label, value, detail) {
    return `<div class="metric"><span>${label}</span><strong>${value}</strong><small>${detail}</small></div>`;
  }

  function changedElements(result) {
    if (!result.round1Snapshot) return [];
    return rubric.filter((item) => result.round1Snapshot.scores[item.id].score !== result.scores[item.id].score).map((item) => item.id);
  }

  function renderRepairQueue(a, b, diffs) {
    const queue = rubric.map((item) => {
      const aFlag = a.scores[item.id].wordingIssue;
      const bFlag = b.scores[item.id].wordingIssue;
      const gap = diffs.find((row) => row.id === item.id).gap;
      const priority = gap > 1 ? 3 : aFlag && bFlag ? 2 : aFlag || bFlag ? 1 : 0;
      return { item, aFlag, bFlag, gap, priority, notes: [a.scores[item.id].wordingNote, b.scores[item.id].wordingNote].filter(Boolean) };
    }).filter((row) => row.priority > 0).sort((x, y) => y.priority - x.priority || y.gap - x.gap);

    byId("repairQueue").innerHTML = queue.length ? `<table class="results-table"><thead><tr><th>Priority</th><th>Element</th><th>Trigger</th><th>Assessor comments</th></tr></thead><tbody>${queue.map((row) => `<tr><td>P${4 - row.priority}</td><td><strong>${row.item.id}</strong> ${row.item.title}</td><td>${row.gap > 1 ? `Score gap ${row.gap}` : "Wording flag"}</td><td>${row.notes.map((note) => `<div>${escapeHtml(note)}</div>`).join("") || "No written comment"}</td></tr>`).join("")}</tbody></table>` : `<div class="notice success"><strong>No repair trigger</strong><p>No score gap exceeded one point and neither assessor flagged wording.</p></div>`;
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>'"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[char]);
  }

  byId("compareButton").addEventListener("click", async () => {
    try {
      const [a, b] = await Promise.all([readJson(byId("fileA")), readJson(byId("fileB"))]);
      if (a.caseId !== b.caseId) throw new Error("The files belong to different cases.");
      if (!a.lockedFinalAt || !b.lockedFinalAt) throw new Error("Both files must be locked final submissions.");

      const diffs = rubric.map((item) => ({
        id: item.id,
        title: item.title,
        a: a.scores[item.id].score,
        b: b.scores[item.id].score,
        gap: Math.abs(a.scores[item.id].score - b.scores[item.id].score),
        statusA: a.scores[item.id].evidenceStatus,
        statusB: b.scores[item.id].evidenceStatus,
        wordingA: a.scores[item.id].wordingIssue,
        wordingB: b.scores[item.id].wordingIssue
      }));
      const exact = diffs.filter((row) => row.gap === 0).length;
      const withinOne = diffs.filter((row) => row.gap <= 1).length;
      const valuesA = diffs.map((row) => row.a);
      const valuesB = diffs.map((row) => row.b);
      const kappa = weightedKappa(valuesA, valuesB);
      const targetMet = withinOne / 16 >= 0.85;

      byId("metricCards").innerHTML = [
        metric("Exact agreement", `${Math.round(exact / 16 * 100)}%`, `${exact} of 16 elements`),
        metric("Within one point", `${Math.round(withinOne / 16 * 100)}%`, `${withinOne} of 16 elements`),
        metric("Weighted kappa", kappa.toFixed(2), "Quadratic weights"),
        metric("Scoring time", `${Math.round(a.elapsedSeconds / 60)} / ${Math.round(b.elapsedSeconds / 60)} min`, "Assessor A / B")
      ].join("");
      byId("agreementNotice").className = `notice ${targetMet ? "success" : "warning"}`;
      byId("agreementNotice").innerHTML = targetMet
        ? "<strong>Initial agreement threshold met</strong><p>At least 85 percent of element scores are within one point.</p>"
        : "<strong>Rubric repair required</strong><p>Fewer than 85 percent of element scores are within one point. Review the largest gaps before the next case.</p>";

      byId("differenceRows").innerHTML = diffs.map((row) => `<tr><td><strong>${row.id}</strong> ${escapeHtml(row.title)}</td><td>${row.a}</td><td>${row.b}</td><td>${row.gap}</td><td>${escapeHtml(row.statusA)}<br>${escapeHtml(row.statusB)}</td><td>${row.wordingA || row.wordingB ? "Flagged" : "None"}</td></tr>`).join("");

      const changedA = changedElements(a);
      const changedB = changedElements(b);
      const eciA1 = eciPercent(a.round1Snapshot?.eci);
      const eciA2 = eciPercent(a.eci);
      const eciB1 = eciPercent(b.round1Snapshot?.eci);
      const eciB2 = eciPercent(b.eci);
      byId("sensitivityResults").innerHTML = `<div class="metric-cards">
        ${metric("Assessor A ECI", `${eciA1}% to ${eciA2}%`, `${eciA2 - eciA1} points`)}
        ${metric("Assessor B ECI", `${eciB1}% to ${eciB2}%`, `${eciB2 - eciB1} points`)}
        ${metric("A maturity changes", changedA.length, changedA.join(", ") || "None")}
        ${metric("B maturity changes", changedB.length, changedB.join(", ") || "None")}
      </div><div class="notice neutral"><strong>Interpretation</strong><p>A large ECI decrease with selective, evidence-explained maturity changes supports the intended decoupling. Broad automatic score reductions indicate assessor guidance or rubric wording needs repair.</p></div>`;

      renderRepairQueue(a, b, diffs);
      byId("comparisonResults").classList.remove("hidden");
    } catch (error) {
      alert(error.message);
    }
  });
})();
