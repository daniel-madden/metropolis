/**
 * METROPOLIS (1927) — v4.0 UI/UX SHELL & PHOTO MODE (Step 7)
 *
 * Strictly decoupled from WebGL, geometry buffers, and simulation arrays.
 * Communicates EXCLUSIVELY via globalThis.worldAPI.
 *
 * Features:
 *   - Uncluttered Criterion / 1927 silent-film Player HUD (Stratum + Landmark + quick strip)
 *   - Toggleable Engineering Telemetry (F3 / H, hidden by default)
 *   - Title / Pause Overlay (Esc) with Cameras, Teleport, Dossiers, Ledger, Atmosphere & Controls
 *   - Scrollable Architectural Dossiers drawer with one-click "Visit Landmark"
 *   - Unified Provenance Ledger & integrated 2D Spatial Atlas (M)
 *   - 1.33:1 Academy Photo / Postcard Mode (P) with PNG export & optional caption
 */
(function (root) {
  "use strict";

  const api = root.worldAPI;
  if (!api) {
    throw new Error("worldAPI is required before ui-shell.js");
  }

  const C = api.getContract();
  const stratumMap = new Map(C.strata.map((s) => [s.id, s]));

  // Hide legacy dev HUD container cleanly
  const legacyHud = document.getElementById("greybox-hud");
  if (legacyHud) legacyHud.hidden = true;

  const uiState = {
    pauseOpen: false,
    dossierOpen: false,
    ledgerOpen: false,
    telemetryOpen: false, // Hidden by default for clean restoration view
    photoMode: false,
    photoCaption: true,
    selectedParcelId: C.parcels[0].id,
    activePauseTab: "cameras",
  };

  // DOM References
  const elPlayerHud = document.getElementById("player-hud");
  const elLocStratum = document.getElementById("hud-stratum");
  const elLocLandmark = document.getElementById("hud-landmark");
  const elPrompt = document.getElementById("hud-prompt");
  const elTelemetry = document.getElementById("telemetry-panel");
  const elPauseModal = document.getElementById("pause-modal");
  const elPauseContent = document.getElementById("pause-tab-body");
  const elDossierModal = document.getElementById("dossier-modal");
  const elDossierList = document.getElementById("dossier-list");
  const elDossierDetail = document.getElementById("dossier-detail");
  const elLedgerModal = document.getElementById("ledger-modal");
  const elLedgerBody = document.getElementById("ledger-body");
  const elPhotoBar = document.getElementById("photo-bar");
  const elPhotoToast = document.getElementById("photo-toast");

  const btnQuickMode = document.getElementById("q-mode");
  const btnQuickTime = document.getElementById("q-time");
  const btnQuickWeather = document.getElementById("q-weather");
  const btnQuickAudio = document.getElementById("q-audio");
  const btnQuickAtlas = document.getElementById("q-atlas");
  const btnQuickPhoto = document.getElementById("q-photo");
  const btnQuickMenu = document.getElementById("q-menu");

  // ---------------------------------------------------------------------------
  // MODAL / OVERLAY STATE MANAGEMENT
  // ---------------------------------------------------------------------------
  function syncVisibility() {
    const pose = api.getPlayerPose();
    const in3D = pose.viewMode === "3d";

    elPlayerHud.hidden = !in3D || uiState.photoMode;
    elTelemetry.hidden = !in3D || uiState.photoMode || !uiState.telemetryOpen;
    elPhotoBar.hidden = !in3D || !uiState.photoMode;
    elPauseModal.hidden = !uiState.pauseOpen;
    elDossierModal.hidden = !uiState.dossierOpen;
    elLedgerModal.hidden = !uiState.ledgerOpen;

    const capBtn = document.getElementById("photo-caption-btn");
    if (capBtn) capBtn.textContent = uiState.photoCaption ? "Caption: ON" : "Caption: OFF";
  }

  function closeAllModals() {
    uiState.pauseOpen = false;
    uiState.dossierOpen = false;
    uiState.ledgerOpen = false;
    syncVisibility();
  }

  function openPause(tab = uiState.activePauseTab) {
    if (document.pointerLockElement) document.exitPointerLock?.();
    uiState.photoMode = false;
    uiState.dossierOpen = false;
    uiState.ledgerOpen = false;
    uiState.pauseOpen = true;
    uiState.activePauseTab = tab;
    renderPauseTab();
    syncVisibility();
  }

  function openDossiers(parcelId) {
    if (document.pointerLockElement) document.exitPointerLock?.();
    if (parcelId) uiState.selectedParcelId = parcelId;
    uiState.pauseOpen = false;
    uiState.ledgerOpen = false;
    uiState.photoMode = false;
    uiState.dossierOpen = true;
    renderDossierModal();
    syncVisibility();
  }

  function openLedger() {
    if (document.pointerLockElement) document.exitPointerLock?.();
    uiState.pauseOpen = false;
    uiState.dossierOpen = false;
    uiState.photoMode = false;
    uiState.ledgerOpen = true;
    const report = C.validate();
    elLedgerBody.innerHTML = `
      <h3>Governing Mission</h3>
      <p>${C.provenanceLedger.mission}</p>
      <h3>Evidence Hierarchy</h3>
      <ul>${C.provenanceLedger.evidenceHierarchy.map((line) => `<li>${line}</li>`).join("")}</ul>
      <h3>Critical Assessment</h3>
      <p>${C.provenanceLedger.criticalAssessment}</p>
      <h3>World Contract Audit (${report.ok ? "PASS" : "FAIL"})</h3>
      <p>Parcels: ${report.parcelCount} · Overlaps: ${report.overlapCount} · Closed Transit Loops: ${report.closedLoopCount}/${report.corridorCount} · Film Portals: ${report.portalCount} · Max Road Grade: ${report.maxRoadGradePct}% · S1–S2 Bedrock: ${report.bedrockClearanceM} m.</p>
    `;
    syncVisibility();
  }

  function toggleTelemetry(force) {
    uiState.telemetryOpen = typeof force === "boolean" ? force : !uiState.telemetryOpen;
    syncVisibility();
    return uiState.telemetryOpen;
  }

  function togglePhotoMode(force) {
    const next = typeof force === "boolean" ? force : !uiState.photoMode;
    if (next) {
      if (document.pointerLockElement) document.exitPointerLock?.();
      api.toggleAtlas("3d");
      uiState.pauseOpen = false;
      uiState.dossierOpen = false;
      uiState.ledgerOpen = false;
      api.setMatte(true);
    }
    uiState.photoMode = next;
    syncVisibility();
    return uiState.photoMode;
  }

  function triggerPhotoCapture(download = true) {
    const res = api.capturePhoto({ caption: uiState.photoCaption, download });
    if (elPhotoToast) {
      elPhotoToast.textContent = `Saved ${res.filename} (${res.width}×${res.height})`;
      elPhotoToast.hidden = false;
      clearTimeout(elPhotoToast._timer);
      elPhotoToast._timer = setTimeout(() => { elPhotoToast.hidden = true; }, 2600);
    }
    return res;
  }

  // ---------------------------------------------------------------------------
  // RENDER PAUSE MENU TABS & ARCHITECTURAL DOSSIERS
  // ---------------------------------------------------------------------------
  function renderPauseTab() {
    document.querySelectorAll(".pause-nav-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === uiState.activePauseTab);
    });

    const tab = uiState.activePauseTab;
    const tel = api.getTelemetry();

    if (tab === "cameras") {
      elPauseContent.innerHTML = `
        <h3>Golden Cameras (1.33:1 Academy Ratio)</h3>
        <div class="ui-grid-2">
          ${C.goldenCameras
            .map(
              (cam, idx) => `
            <button class="ui-card-btn" data-cam-idx="${idx}">
              <div class="ui-card-head"><strong>${cam.id}</strong><span>${cam.stratum} · ${cam.vFovDeg}°</span></div>
              <div class="ui-card-title">${cam.name}</div>
            </button>`
            )
            .join("")}
        </div>
      `;
      elPauseContent.querySelectorAll("[data-cam-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          api.snapCamera(parseInt(btn.dataset.camIdx, 10));
          closeAllModals();
        });
      });
    } else if (tab === "teleport") {
      elPauseContent.innerHTML = C.strata
        .map((st) => {
          const list = C.parcels.filter((p) => p.stratum === st.id);
          return `
            <h3>${st.roman} · ${st.name} (${st.yMin}m to +${st.yMax}m)</h3>
            <div class="ui-chip-wrap">
              ${list
                .map(
                  (p) => `<button class="ui-chip-btn" data-tp-id="${p.id}">${p.name}</button>`
                )
                .join("")}
            </div>
          `;
        })
        .join("");
      elPauseContent.querySelectorAll("[data-tp-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          api.teleportToLandmark(btn.dataset.tpId);
          closeAllModals();
        });
      });
    } else if (tab === "atmosphere") {
      const modes = ["Tinted 1927", "Nitrate B&W", "Kettelhut Ink", "Stratigraphy"];
      const times = ["High Noon", "Dawn", "Dusk", "Metropolis Night"];
      const weathers = ["Clear", "Overcast", "Rain", "Snow"];
      elPauseContent.innerHTML = `
        <h3>Film Visual Mode (G)</h3>
        <div class="ui-chip-wrap">
          ${modes.map((m) => `<button class="ui-chip-btn ${tel.visualMode === m ? "active" : ""}" data-vm="${m}">${m}</button>`).join("")}
        </div>
        <h3>Time of Day (T)</h3>
        <div class="ui-chip-wrap">
          ${times.map((t) => `<button class="ui-chip-btn ${tel.timeOfDay === t ? "active" : ""}" data-tod="${t}">${t}</button>`).join("")}
        </div>
        <h3>Weather (R)</h3>
        <div class="ui-chip-wrap">
          ${weathers.map((w) => `<button class="ui-chip-btn ${tel.weather === w ? "active" : ""}" data-wx="${w}">${w}</button>`).join("")}
        </div>
        <h3>Audio &amp; Diagnostics</h3>
        <div class="ui-chip-wrap">
          <button class="ui-chip-btn ${tel.muted ? "active" : ""}" id="pause-audio-btn">${tel.muted ? "Audio: Muted (U)" : "Audio: Active (U)"}</button>
          <button class="ui-chip-btn ${uiState.telemetryOpen ? "active" : ""}" id="pause-tel-btn">${uiState.telemetryOpen ? "Dev Telemetry: Visible (F3)" : "Dev Telemetry: Hidden (F3)"}</button>
        </div>
      `;
      elPauseContent.querySelectorAll("[data-vm]").forEach((b) =>
        b.addEventListener("click", () => { api.setVisualMode(b.dataset.vm); renderPauseTab(); })
      );
      elPauseContent.querySelectorAll("[data-tod]").forEach((b) =>
        b.addEventListener("click", () => { api.setTimeOfDay(b.dataset.tod); renderPauseTab(); })
      );
      elPauseContent.querySelectorAll("[data-wx]").forEach((b) =>
        b.addEventListener("click", () => { api.setWeather(b.dataset.wx); renderPauseTab(); })
      );
      document.getElementById("pause-audio-btn")?.addEventListener("click", () => {
        api.toggleAudioMuted();
        renderPauseTab();
      });
      document.getElementById("pause-tel-btn")?.addEventListener("click", () => {
        toggleTelemetry();
        renderPauseTab();
      });
    } else if (tab === "controls") {
      elPauseContent.innerHTML = `
        <h3>Navigation &amp; Exploration</h3>
        <div class="ctrl-table">
          <span>WASD / Click</span><span>Walk &amp; Pointer-Lock Look (Shift: Slow · Space: Jump)</span>
          <span>E / Q</span><span>Interact: Drive Car · Board Train · Vertical Lift Up/Down</span>
          <span>Tab</span><span>Toggle 1st / 3rd-Person Driving Camera</span>
          <span>V</span><span>Toggle Architectural Fly / Noclip Mode</span>
          <span>1 – 8</span><span>Snap to Calibrated Golden Cameras (GC-01 – GC-08)</span>
          <span>M</span><span>Toggle Live 2D Spatial Atlas</span>
          <span>P</span><span>1.33:1 Academy Photo / Postcard Mode</span>
          <span>G / T / Y / U</span><span>Cycle Film Mode · Time of Day · Weather · Mute Audio</span>
          <span>F / F3 or H</span><span>Toggle 1.33:1 Matte · Toggle Engineering Telemetry</span>
          <span>Esc</span><span>Open / Close Metropolis Menu</span>
        </div>
      `;
    }
  }

  function renderDossierModal() {
    elDossierList.innerHTML = C.strata
      .map((st) => {
        const list = C.parcels.filter((p) => p.stratum === st.id);
        return `
          <div class="dos-group-head">${st.roman} · ${st.name}</div>
          ${list
            .map(
              (p) => `
            <button class="dos-item ${p.id === uiState.selectedParcelId ? "active" : ""}" data-dos-id="${p.id}">
              <span>${p.name}</span>
              <span class="dos-elev">${p.roofY >= 0 ? "+" : ""}${p.roofY}m</span>
            </button>`
            )
            .join("")}
        `;
      })
      .join("");

    elDossierList.querySelectorAll("[data-dos-id]").forEach((b) => {
      b.addEventListener("click", () => {
        uiState.selectedParcelId = b.dataset.dosId;
        renderDossierModal();
      });
    });

    const p = C.parcels.find((x) => x.id === uiState.selectedParcelId) || C.parcels[0];
    const st = stratumMap.get(p.stratum);
    const portals = C.portals.filter((pt) => pt.parcelId === p.id);
    const dims = p.shape === "rect" ? `${p.w} × ${p.d} m` : `R = ${p.r} m`;

    elDossierDetail.innerHTML = `
      <div class="dossier-title">${p.name}</div>
      <div class="dossier-german">${p.german}</div>
      <div class="badge-row">
        <span class="badge ${p.provenance}">${p.provLabel}</span>
        <span class="badge">${st.roman} · ${st.name}</span>
        <span class="badge">${p.baseY}m → ${p.roofY >= 0 ? "+" : ""}${p.roofY}m</span>
      </div>
      <p class="dos-desc">${p.desc}</p>
      <div class="meta-table">
        <span class="meta-k">Center</span><span>X ${p.x} m, Z ${p.z} m</span>
        <span class="meta-k">Footprint</span><span>${dims} (${p.shape})</span>
        <span class="meta-k">Designers</span><span>${p.designer}</span>
        <span class="meta-k">UFA Craft</span><span>${p.technique}</span>
        <span class="meta-k">Portals</span><span>${portals.length ? portals.map((x) => x.name).join(" · ") : "Exterior landmark mass"}</span>
      </div>
      <div class="dos-actions">
        <button class="btn btn-accent" id="dos-visit-btn">Visit Landmark</button>
      </div>
    `;

    document.getElementById("dos-visit-btn")?.addEventListener("click", () => {
      api.teleportToLandmark(p.id);
      closeAllModals();
    });
  }

  // ---------------------------------------------------------------------------
  // LIVE HUD & TELEMETRY REFRESH (Light 6 Hz UI Poll via worldAPI)
  // ---------------------------------------------------------------------------
  function refreshHud() {
    const pose = api.getPlayerPose();
    const tel = api.getTelemetry();

    elLocStratum.textContent = `${pose.stratumRoman} · ${pose.stratumName} · ${pose.modeLabel}`;
    elLocLandmark.textContent = pose.nearestLandmark ? pose.nearestLandmark.name : "Metropolis";

    if (pose.promptText && pose.viewMode === "3d" && !uiState.photoMode) {
      elPrompt.textContent = pose.promptText;
      elPrompt.hidden = false;
    } else {
      elPrompt.hidden = true;
    }

    btnQuickMode.textContent = tel.visualMode;
    btnQuickTime.textContent = tel.timeOfDay;
    btnQuickWeather.textContent = tel.weather;
    btnQuickAudio.textContent = tel.muted ? "Muted" : "Audio";

    if (uiState.telemetryOpen) {
      elTelemetry.innerHTML = `
        <div><strong>ENGINEERING TELEMETRY</strong> (F3 / H)</div>
        <div>FPS: ${tel.fps} · INST: ${tel.staticInstances.toLocaleString()}+${tel.dynamicInstances} · DC: ${tel.baseDrawCalls}+${tel.extraDrawCalls} (${tel.totalDrawCalls})</div>
        <div>POS: (${tel.x}, ${tel.y}, ${tel.z}) m · ${tel.stratumId} · ${tel.visualMode} · ${tel.timeOfDay}</div>
      `;
    }

    syncVisibility();
  }

  // ---------------------------------------------------------------------------
  // EVENT WIRING
  // ---------------------------------------------------------------------------
  btnQuickMode.addEventListener("click", () => { api.cycleVisualMode(); refreshHud(); });
  btnQuickTime.addEventListener("click", () => { api.cycleTimeOfDay(); refreshHud(); });
  btnQuickWeather.addEventListener("click", () => { api.cycleWeather(); refreshHud(); });
  btnQuickAudio.addEventListener("click", () => { api.toggleAudioMuted(); refreshHud(); });
  btnQuickAtlas.addEventListener("click", () => { api.toggleAtlas(); refreshHud(); });
  btnQuickPhoto.addEventListener("click", () => togglePhotoMode(true));
  btnQuickMenu.addEventListener("click", () => openPause());

  document.getElementById("btn-return-3d")?.addEventListener("click", () => {
    api.toggleAtlas("3d");
    refreshHud();
  });

  document.getElementById("pause-resume")?.addEventListener("click", closeAllModals);
  document.getElementById("pause-open-dossiers")?.addEventListener("click", () => openDossiers());
  document.getElementById("pause-open-ledger")?.addEventListener("click", openLedger);
  document.getElementById("close-dossier")?.addEventListener("click", closeAllModals);
  document.getElementById("close-ledger")?.addEventListener("click", closeAllModals);

  document.querySelectorAll(".pause-nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      uiState.activePauseTab = btn.dataset.tab;
      renderPauseTab();
    });
  });

  // Photo Mode buttons
  document.getElementById("photo-capture-btn")?.addEventListener("click", () => triggerPhotoCapture(true));
  document.getElementById("photo-caption-btn")?.addEventListener("click", () => {
    uiState.photoCaption = !uiState.photoCaption;
    syncVisibility();
  });
  document.getElementById("photo-mode-btn")?.addEventListener("click", () => { api.cycleVisualMode(); refreshHud(); });
  document.getElementById("photo-time-btn")?.addEventListener("click", () => { api.cycleTimeOfDay(); refreshHud(); });
  document.getElementById("photo-weather-btn")?.addEventListener("click", () => { api.cycleWeather(); refreshHud(); });
  document.getElementById("photo-exit-btn")?.addEventListener("click", () => togglePhotoMode(false));

  // Keyboard shortcuts (Esc, P, F3, H)
  window.addEventListener("keydown", (e) => {
    if (e.code === "F3" || e.code === "KeyH") {
      e.preventDefault();
      toggleTelemetry();
      refreshHud();
    } else if (e.code === "KeyP") {
      e.preventDefault();
      togglePhotoMode();
    } else if (e.code === "Escape") {
      if (document.pointerLockElement) {
        return; // Browser releases Pointer Lock cleanly first; next Esc opens Pause Menu
      }
      if (uiState.photoMode) {
        togglePhotoMode(false);
      } else if (uiState.dossierOpen || uiState.ledgerOpen || uiState.pauseOpen) {
        closeAllModals();
      } else {
        openPause();
      }
    } else if (uiState.photoMode && e.code === "KeyC") {
      uiState.photoCaption = !uiState.photoCaption;
      syncVisibility();
    }
  });

  // Periodic light HUD sync (160 ms)
  setInterval(refreshHud, 160);
  refreshHud();

  root.METROPOLIS_UI = {
    refreshHud,
    openPause,
    openDossiers,
    openLedger,
    closeAllModals,
    toggleTelemetry,
    togglePhotoMode,
    triggerPhotoCapture,
    getUIState: () => ({ ...uiState }),
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
