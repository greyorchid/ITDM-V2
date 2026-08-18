(() => {
  "use strict";

  const STORAGE_KEY = "itdm-bbc-dmi-pilot-v1";
  const rubric = window.ITDM_RUBRIC || [];
  const caseData = window.BBC_DMI_CASE;
  const byId = (id) => document.getElementById(id);
  let timerHandle;
  const lockArms = {};

  const blankState = () => ({
    schemaVersion: "1.0",
    caseId: caseData.id,
    sessionId: globalThis.crypto?.randomUUID?.() || `session-${Date.now()}`,
    startedAt: null,
    elapsedSeconds: 0,
    round: 1,
    lockedRound1At: null,
    lockedFinalAt: null,
    assessor: { code: "", role: "", familiarity: "none", experience: "", blindAgreement: false },
    scores: Object.fromEntries(rubric.map((item) => [item.id, {
      score: null,
      evidenceStatus: "",
      confidence: 50,
      evidenceIds: "",
      finding: "",
      wordingIssue: false,
      wordingNote: ""
    }])),
    eci: Object.fromEntries(caseData.eciDimensions.map((item) => [item.id, null])),
    eciRationale: "",
    round1Snapshot: null,
    prediction: { outcome: "", confidence: 50, drivers: [], rationale: "" },
    declaration: false,
    eventLog: []
  });

  let state = loadState();

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved?.caseId === caseData.id) return { ...blankState(), ...saved };
    } catch (_) {
      localStorage.removeItem(STORAGE_KEY);
    }
    return blankState();
  }

  function saveState(message = "Saved locally") {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    byId("saveState").textContent = message;
    window.setTimeout(() => { byId("saveState").textContent = "Saved locally"; }, 900);
  }

  function logEvent(type, detail = {}) {
    state.eventLog.push({ type, at: new Date().toISOString(), elapsedSeconds: state.elapsedSeconds, ...detail });
  }

  function requireSecondClick(button, key, prompt, action) {
    const now = Date.now();
    if (lockArms[key] && now - lockArms[key] < 8000) {
      delete lockArms[key];
      button.textContent = button.dataset.originalText || button.textContent;
      action();
      return;
    }
    lockArms[key] = now;
    button.dataset.originalText = button.textContent;
    button.textContent = prompt;
    window.setTimeout(() => {
      if (!lockArms[key]) return;
      delete lockArms[key];
      button.textContent = button.dataset.originalText;
    }, 8000);
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>'"]/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;"
    })[char]);
  }

  function navigate(target) {
    document.querySelectorAll(".panel").forEach((panel) => panel.classList.toggle("active-panel", panel.id === target));
    document.querySelectorAll(".nav-button").forEach((button) => button.classList.toggle("active", button.dataset.target === target));
    byId(target)?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function formatTime(seconds) {
    const minutes = Math.floor(Math.abs(seconds) / 60);
    const secs = Math.abs(seconds) % 60;
    return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function updateTimer() {
    const remaining = 5400 - state.elapsedSeconds;
    byId("timer").textContent = remaining >= 0 ? formatTime(remaining) : `+${formatTime(remaining)}`;
    byId("timerLabel").textContent = state.lockedFinalAt ? "Final locked" : state.startedAt ? "Time remaining" : "Not started";
    document.querySelector(".timer-panel").classList.toggle("overtime", remaining < 0);
    byId("elapsedSummary").textContent = formatTime(state.elapsedSeconds);
  }

  function startTimer() {
    clearInterval(timerHandle);
    if (!state.startedAt || state.lockedFinalAt) return;
    timerHandle = window.setInterval(() => {
      state.elapsedSeconds += 1;
      updateTimer();
      if (state.elapsedSeconds % 10 === 0) saveState();
    }, 1000);
  }

  function renderInstructions() {
    byId("caseInstructions").innerHTML = caseData.instructions.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
  }

  function renderEvidenceFilter() {
    byId("evidenceFilter").innerHTML += rubric.map((item) => `<option value="${item.id}">${item.id} ${escapeHtml(item.title)}</option>`).join("");
  }

  function evidenceCard(item) {
    const isContradiction = item.status === "Contradiction";
    return `<article class="evidence-card ${isContradiction ? "contradiction" : ""}" data-elements="${item.elements.join(" ")}">
      <div class="card-meta">
        <span class="tag">${item.id}</span><span class="tag">${escapeHtml(item.date)}</span><span class="tag status">${escapeHtml(item.status)}</span>
      </div>
      <h3>${escapeHtml(item.title)}</h3>
      <p>${escapeHtml(item.text)}</p>
      <div class="tag-row">${item.elements.map((id) => `<span class="tag">${id}</span>`).join("")}</div>
      <p class="small"><strong>Source class:</strong> ${escapeHtml(item.sourceClass)} | <strong>Authority:</strong> ${escapeHtml(item.authority)}</p>
      ${item.sourceUrl ? `<a class="source-link" href="${item.sourceUrl}" target="_blank" rel="noopener noreferrer">Open official source</a>` : `<span class="small"><strong>Full source link withheld until outcome review.</strong></span>`}
    </article>`;
  }

  function renderEvidence() {
    const evidence = state.round === 1 ? caseData.round1 : [...caseData.round1, ...caseData.round2];
    byId("evidenceCards").innerHTML = evidence.map(evidenceCard).join("");
    byId("roundLabel").textContent = `Round ${state.round}`;
    byId("evidenceRoundTitle").textContent = state.round === 1 ? "Round 1 evidence" : "Round 2 contradiction release";
    byId("evidenceRoundDescription").textContent = state.round === 1
      ? "Evidence available at the baseline diagnostic cutoff. Later case information is withheld."
      : "Previously withheld or conflicting evidence has been added. The historical result remains withheld.";
    byId("round2Locked").classList.toggle("hidden", state.round === 2 || Boolean(state.lockedFinalAt));
    document.body.classList.toggle("round2", state.round === 2);
    filterEvidence();
  }

  function renderRubric() {
    byId("rubricCards").innerHTML = rubric.map((item, index) => {
      const score = state.scores[item.id];
      const original = state.round1Snapshot?.scores?.[item.id]?.score;
      const selectedStatus = score.evidenceStatus;
      return `<details class="rubric-card" id="card-${item.id}" ${index === 0 ? "open" : ""}>
        <summary>
          <h3><span class="tag">${item.id}</span> ${escapeHtml(item.title)}</h3>
          <span class="element-state" id="state-${item.id}">${score.score === null ? "Not scored" : `Score ${score.score}`}</span>
        </summary>
        <div class="rubric-content">
          <p><strong>Diagnostic question:</strong> ${escapeHtml(item.question)}</p>
          <div class="rubric-context">
            <div><strong>Evidence sought</strong>${escapeHtml(item.evidence)}</div>
            <div><strong>Contradiction test</strong>${escapeHtml(item.contradictions)}</div>
          </div>
          <p><strong>Red flags:</strong> ${escapeHtml(item.redFlags)}</p>
          <div class="anchor-list">${item.anchors.map((anchor, value) => `<div class="anchor"><strong>${value}</strong>${escapeHtml(anchor)}</div>`).join("")}</div>
          <fieldset>
            <legend>Defensible score <span class="round-change">Round 1 score: ${original ?? "not available"}</span></legend>
            <div class="score-buttons">${[0,1,2,3,4,5].map((value) => `<label><input type="radio" name="score-${item.id}" value="${value}" ${score.score === value ? "checked" : ""}><span>${value}</span></label>`).join("")}</div>
          </fieldset>
          <div class="element-fields">
            <label>Evidence status
              <select data-field="evidenceStatus" data-id="${item.id}">
                <option value="">Select status</option>
                ${caseData.evidenceStatuses.map((status) => `<option ${status === selectedStatus ? "selected" : ""}>${escapeHtml(status)}</option>`).join("")}
              </select>
            </label>
            <label>Judgment confidence
              <span class="range-output"><output id="confidence-output-${item.id}">${score.confidence}</output>%</span>
              <input type="range" min="0" max="100" value="${score.confidence}" data-field="confidence" data-id="${item.id}">
            </label>
            <label class="full">Evidence IDs used
              <input value="${escapeHtml(score.evidenceIds)}" data-field="evidenceIds" data-id="${item.id}" placeholder="Example: A02, A04, B01">
            </label>
            <label class="full">Finding and rationale
              <textarea rows="4" data-field="finding" data-id="${item.id}" placeholder="State the supported finding, material gap, and uncertainty.">${escapeHtml(score.finding)}</textarea>
            </label>
          </div>
          <div class="wording-box">
            <label class="check-row"><input type="checkbox" data-field="wordingIssue" data-id="${item.id}" ${score.wordingIssue ? "checked" : ""}><span>The rubric wording was ambiguous or difficult to apply.</span></label>
            <label>What caused difficulty?
              <textarea rows="2" data-field="wordingNote" data-id="${item.id}" placeholder="Identify the term, anchor, overlap, or evidence rule.">${escapeHtml(score.wordingNote)}</textarea>
            </label>
          </div>
          <p class="small"><strong>Decision rule:</strong> ${escapeHtml(item.decision)}</p>
        </div>
      </details>`;
    }).join("");
    bindRubricInputs();
  }

  function bindRubricInputs() {
    rubric.forEach((item) => {
      document.querySelectorAll(`input[name="score-${item.id}"]`).forEach((input) => input.addEventListener("change", () => {
        state.scores[item.id].score = Number(input.value);
        logEvent("element-score", { element: item.id, value: Number(input.value), round: state.round });
        byId(`state-${item.id}`).textContent = `Score ${input.value}`;
        saveState();
        updateProgress();
      }));
    });
    document.querySelectorAll("[data-field][data-id]").forEach((input) => input.addEventListener("input", () => {
      const value = input.type === "checkbox" ? input.checked : input.type === "range" ? Number(input.value) : input.value;
      state.scores[input.dataset.id][input.dataset.field] = value;
      if (input.dataset.field === "confidence") byId(`confidence-output-${input.dataset.id}`).textContent = value;
      saveState();
      updateProgress();
    }));
  }

  function renderEci() {
    byId("eciCards").innerHTML = caseData.eciDimensions.map((item) => {
      const value = state.eci[item.id];
      const original = state.round1Snapshot?.eci?.[item.id];
      return `<div class="eci-card">
        <label for="eci-${item.id}">${escapeHtml(item.label)}</label>
        <p>${escapeHtml(item.help)}</p>
        <output id="eci-output-${item.id}">${value === null ? "Not scored" : `${value} / 5`}</output>
        <input id="eci-${item.id}" type="range" min="0" max="5" step="1" value="${value ?? 0}" data-eci="${item.id}" aria-label="${escapeHtml(item.label)} score">
        <div class="small round-change">Round 1 score: ${original ?? "not available"}</div>
      </div>`;
    }).join("");
    byId("eciRationale").value = state.eciRationale;
    document.querySelectorAll("[data-eci]").forEach((input) => input.addEventListener("input", () => {
      state.eci[input.dataset.eci] = Number(input.value);
      byId(`eci-output-${input.dataset.eci}`).textContent = `${input.value} / 5`;
      logEvent("eci-score", { dimension: input.dataset.eci, value: Number(input.value), round: state.round });
      saveState();
      updateEci();
    }));
    updateEci();
  }

  function eciPercent(eci = state.eci) {
    const values = Object.values(eci);
    return values.every((value) => value !== null) ? Math.round(values.reduce((sum, value) => sum + value, 0) / (values.length * 5) * 100) : null;
  }

  function updateEci() {
    const score = eciPercent();
    byId("eciScore").textContent = score === null ? "Not complete" : `${score}%`;
    byId("eciSummary").textContent = score === null ? "Incomplete" : `${score}%`;
    updateProgress();
  }

  function renderPrediction() {
    byId("outcomePrediction").innerHTML += caseData.outcomeChoices.map((choice) => `<option ${choice === state.prediction.outcome ? "selected" : ""}>${escapeHtml(choice)}</option>`).join("");
    byId("predictionConfidence").value = state.prediction.confidence;
    byId("predictionConfidenceOutput").textContent = state.prediction.confidence;
    byId("predictionRationale").value = state.prediction.rationale;
    byId("driverChoices").innerHTML = rubric.map((item) => `<label class="driver-choice"><input type="checkbox" value="${item.id}" ${state.prediction.drivers.includes(item.id) ? "checked" : ""}><span><strong>${item.id}</strong> ${escapeHtml(item.title)}</span></label>`).join("");
    byId("driverChoices").querySelectorAll("input").forEach((input) => input.addEventListener("change", () => {
      const selected = [...byId("driverChoices").querySelectorAll("input:checked")].map((item) => item.value);
      if (selected.length > 3) {
        input.checked = false;
        alert("Select exactly three primary drivers.");
        return;
      }
      state.prediction.drivers = [...byId("driverChoices").querySelectorAll("input:checked")].map((item) => item.value);
      saveState();
      updateProgress();
    }));
  }

  function scoredCount() {
    return rubric.filter((item) => state.scores[item.id].score !== null).length;
  }

  function updateProgress() {
    const scored = scoredCount();
    const percent = Math.round(scored / rubric.length * 100);
    byId("completion").value = percent;
    byId("completionText").textContent = `${scored} of ${rubric.length} elements scored`;
    byId("scoredSummary").textContent = `${scored} / ${rubric.length}`;
    byId("wordingSummary").textContent = rubric.filter((item) => state.scores[item.id].wordingIssue).length;
    validateFinal(false);
  }

  function validateRound1() {
    const missingScores = rubric.filter((item) => state.scores[item.id].score === null).map((item) => item.id);
    const missingStatuses = rubric.filter((item) => !state.scores[item.id].evidenceStatus).map((item) => item.id);
    const missingEci = caseData.eciDimensions.filter((item) => state.eci[item.id] === null).map((item) => item.label);
    return { valid: !missingScores.length && !missingStatuses.length && !missingEci.length, missingScores, missingStatuses, missingEci };
  }

  function validateFinal(show = true) {
    const round1 = validateRound1();
    const issues = [];
    if (state.round !== 2) issues.push("Round 1 has not been locked and contradiction evidence has not been reviewed.");
    if (!round1.valid) issues.push("All element scores, evidence statuses, and ECI dimensions are required.");
    if (!state.prediction.outcome) issues.push("Select a likely outcome.");
    if (state.prediction.drivers.length !== 3) issues.push("Select exactly three primary drivers.");
    if (!state.prediction.rationale.trim()) issues.push("Enter a prediction rationale.");
    if (!state.declaration) issues.push("Confirm the final declaration.");
    const summary = byId("validationSummary");
    if (summary) {
      summary.className = `notice ${issues.length ? "neutral" : "success"}`;
      summary.innerHTML = issues.length
        ? `<strong>Assessment incomplete</strong><p>${escapeHtml(issues.join(" "))}</p>`
        : "<strong>Ready to lock</strong><p>Required fields are complete. Locking prevents further edits in this browser.</p>";
    }
    if (show && issues.length) alert(issues.join("\n"));
    return issues.length === 0;
  }

  function updateLockedState() {
    const locked = Boolean(state.lockedFinalAt);
    document.querySelectorAll("input, select, textarea").forEach((input) => {
      if (!["resetButton", "exportFinal"].includes(input.id)) input.disabled = locked;
    });
    byId("lockFinal").disabled = locked;
    byId("exportFinal").disabled = !locked;
    byId("exportDraft").disabled = locked;
    if (locked) {
      byId("validationSummary").className = "notice success";
      byId("validationSummary").innerHTML = `<strong>Submission locked</strong><p>Locked at ${escapeHtml(state.lockedFinalAt)}. Export the result for comparison.</p>`;
    }
  }

  function filterEvidence() {
    const filter = byId("evidenceFilter").value;
    document.querySelectorAll(".evidence-card").forEach((card) => card.classList.toggle("hidden", filter !== "all" && !card.dataset.elements.split(" ").includes(filter)));
  }

  function bindStaticEvents() {
    document.querySelectorAll(".nav-button").forEach((button) => button.addEventListener("click", () => navigate(button.dataset.target)));
    byId("evidenceFilter").addEventListener("change", filterEvidence);
    byId("startButton").addEventListener("click", () => {
      state.assessor = {
        code: byId("assessorCode").value.trim(),
        role: byId("assessorRole").value,
        familiarity: byId("priorFamiliarity").value,
        experience: byId("experience").value,
        blindAgreement: byId("blindAgreement").checked
      };
      if (!state.assessor.code || !state.assessor.role || !state.assessor.experience || !state.assessor.blindAgreement) {
        alert("Enter an assessor code, role, experience level, and accept the blind-test rule.");
        return;
      }
      if (!state.startedAt) {
        state.startedAt = new Date().toISOString();
        logEvent("assessment-started");
      }
      saveState();
      startTimer();
      navigate("evidence");
    });
    byId("resetButton").addEventListener("click", () => {
      if (!confirm("Delete the assessment saved in this browser? Export it first if you need a copy.")) return;
      localStorage.removeItem(STORAGE_KEY);
      location.reload();
    });
    byId("lockRound1").addEventListener("click", (event) => {
      const check = validateRound1();
      if (!check.valid) {
        alert(`Round 1 is incomplete.\nMissing scores: ${check.missingScores.join(", ") || "none"}\nMissing statuses: ${check.missingStatuses.join(", ") || "none"}\nMissing ECI: ${check.missingEci.join(", ") || "none"}`);
        return;
      }
      requireSecondClick(event.currentTarget, "round1", "Click again to lock Round 1", () => {
        state.round1Snapshot = { scores: JSON.parse(JSON.stringify(state.scores)), eci: { ...state.eci }, eciRationale: state.eciRationale };
        state.round = 2;
        state.lockedRound1At = new Date().toISOString();
        logEvent("round1-locked");
        saveState();
        renderEvidence();
        renderRubric();
        renderEci();
        navigate("evidence");
      });
    });
    byId("eciRationale").addEventListener("input", (event) => { state.eciRationale = event.target.value; saveState(); });
    byId("outcomePrediction").addEventListener("change", (event) => { state.prediction.outcome = event.target.value; saveState(); updateProgress(); });
    byId("predictionConfidence").addEventListener("input", (event) => {
      state.prediction.confidence = Number(event.target.value);
      byId("predictionConfidenceOutput").textContent = event.target.value;
      saveState();
    });
    byId("predictionRationale").addEventListener("input", (event) => { state.prediction.rationale = event.target.value; saveState(); updateProgress(); });
    byId("finalDeclaration").addEventListener("change", (event) => { state.declaration = event.target.checked; saveState(); updateProgress(); });
    byId("exportDraft").addEventListener("click", () => exportState("draft"));
    byId("lockFinal").addEventListener("click", (event) => {
      if (!validateFinal(true)) return;
      requireSecondClick(event.currentTarget, "final", "Click again to lock final", () => {
        state.lockedFinalAt = new Date().toISOString();
        logEvent("final-locked");
        saveState("Final locked");
        clearInterval(timerHandle);
        updateTimer();
        updateLockedState();
      });
    });
    byId("exportFinal").addEventListener("click", () => exportState("locked"));
  }

  async function exportState(status) {
    const exportData = {
      ...state,
      exportStatus: status,
      exportedAt: new Date().toISOString(),
      metrics: {
        completedWithin90Minutes: state.elapsedSeconds <= 5400,
        eciRound1: state.round1Snapshot ? eciPercent(state.round1Snapshot.eci) : null,
        eciFinal: eciPercent(),
        changedElementScores: state.round1Snapshot ? rubric.filter((item) => state.round1Snapshot.scores[item.id].score !== state.scores[item.id].score).map((item) => item.id) : [],
        wordingFlags: rubric.filter((item) => state.scores[item.id].wordingIssue).map((item) => item.id)
      }
    };
    const canonical = JSON.stringify(exportData);
    if (globalThis.crypto?.subtle) {
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonical));
      exportData.integrityDigest = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
    }
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${caseData.id}-${state.assessor.code || "assessor"}-${status}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
    logEvent("export", { status });
    saveState();
  }

  function hydrateSetup() {
    byId("assessorCode").value = state.assessor.code;
    byId("assessorRole").value = state.assessor.role;
    byId("priorFamiliarity").value = state.assessor.familiarity;
    byId("experience").value = state.assessor.experience;
    byId("blindAgreement").checked = state.assessor.blindAgreement;
    byId("finalDeclaration").checked = state.declaration;
  }

  function init() {
    renderInstructions();
    renderEvidenceFilter();
    renderEvidence();
    renderRubric();
    renderEci();
    renderPrediction();
    hydrateSetup();
    bindStaticEvents();
    updateProgress();
    updateTimer();
    updateLockedState();
    startTimer();
  }

  init();
})();
