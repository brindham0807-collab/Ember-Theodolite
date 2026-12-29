/**
 * Ember Theodolite — Level 2 · Phase 8: Connected Challenge & Level Unlock
 * Multi-level bootstrap, progression persistence, pointer controls & loop.
 */
(function () {
  "use strict";

  const STORAGE_KEY = "ember-theodolite-unlocked-level";
  const COMPLETED_KEY = "ember-theodolite-completed-levels";

  const {
    levels,
    InputManager,
    BlacksmithBackground,
    drawPlatforms,
    updateMovingPlatforms,
    resetMovingPlatforms,
    LavaHazardSystem,
    ChamberTrapSystem,
    CharcoalDraftSystem,
    LaserBridgeSystem,
    createMirrors,
    GearSystem,
    LaserPuzzle,
    Theodolite,
    createPlayers,
    drawSetupOverlay
  } = window.EmberGame;

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const levelSubtitleEl = document.getElementById("levelSubtitle");
  const levelBtns = Array.from(document.querySelectorAll("[data-level]"));
  const toggleLaserBtn = document.getElementById("toggleLaserBtn");
  const toggleGridBtn = document.getElementById("toggleGridBtn");
  const resetBtn = document.getElementById("resetBtn");
  const toggleGuideBtn = document.getElementById("toggleGuideBtn");
  const closeGuideBtn = document.getElementById("closeGuideBtn");
  const basicsCard = document.getElementById("basicsCard");
  const guideTitleEl = document.getElementById("guideTitle");
  const guideWorldLabel = document.getElementById("guideWorldLabel");
  const guideTargetsLabel = document.getElementById("guideTargetsLabel");
  const p1StartLabel = document.getElementById("p1StartLabel");
  const p2StartLabel = document.getElementById("p2StartLabel");

  // Connected puzzle status strip elements
  const puzzleChainEl = document.getElementById("puzzleChain");

  // Time challenge elements (Phase 12)
  const timerPillEl = document.getElementById("timerPill");
  const timerReadoutEl = document.getElementById("timerReadout");
  const timerBarEl = document.getElementById("timerBar");
  const timeoutBanner = document.getElementById("timeoutBanner");
  const timeoutTitleEl = document.getElementById("timeoutTitle");
  const timeoutProgressEl = document.getElementById("timeoutProgress");
  const timeoutRestartBtn = document.getElementById("timeoutRestartBtn");
  const winTimeNoteEl = document.getElementById("winTimeNote");

  // Player health & damage feedback elements (Phase 15)
  const p1HpFillEl = document.getElementById("p1HpFill");
  const p2HpFillEl = document.getElementById("p2HpFill");
  const p1HpTextEl = document.getElementById("p1HpText");
  const p2HpTextEl = document.getElementById("p2HpText");
  const healthHudEl = document.getElementById("healthHud");
  const damageVignetteEl = document.getElementById("damageVignette");
  const defeatBanner = document.getElementById("defeatBanner");
  const defeatReasonEl = document.getElementById("defeatReason");
  const defeatRestartBtn = document.getElementById("defeatRestartBtn");

  // Level completion banner elements
  const winBanner = document.getElementById("winBanner");
  const winKickerEl = document.getElementById("winKicker");
  const winTitleEl = document.getElementById("winTitle");
  const winPlayerEl = document.getElementById("winPlayer");
  const unlockNoteEl = document.getElementById("unlockNote");
  const nextLevelBtn = document.getElementById("nextLevelBtn");
  const playAgainBtn = document.getElementById("playAgainBtn");
  const winLevelsNoteEl = document.getElementById("winLevelsNote");

  // Grand Final Victory Screen elements (Phase 20)
  const victoryModal = document.getElementById("victoryModal");
  const vicTotalLevelsEl = document.getElementById("vicTotalLevels");
  const vicCompletedLevelsEl = document.getElementById("vicCompletedLevels");
  const vicFinalTimeEl = document.getElementById("vicFinalTime");
  const vicPlayerEl = document.getElementById("vicPlayer");
  const vicLevelListEl = document.getElementById("vicLevelList");
  const vicReplayBtn = document.getElementById("vicReplayBtn");
  const vicRestartGameBtn = document.getElementById("vicRestartGameBtn");
  const vicCloseBtn = document.getElementById("vicCloseBtn");

  // Theodolite live telemetry elements
  const laserDotEl = document.getElementById("laserDot");
  const angleReadoutEl = document.getElementById("angleReadout");
  const dirReadoutEl = document.getElementById("dirReadout");
  const hitReadoutEl = document.getElementById("hitReadout");

  // Load persisted progression (L1–L5 unlocked so Phase 16 Combined Puzzle is playable immediately!)
  function loadUnlockedLevel() {
    try {
      const raw = Number(window.localStorage.getItem(STORAGE_KEY));
      return Number.isFinite(raw) && raw >= 5 ? Math.min(levels.length, raw) : 5;
    } catch (_err) {
      return 5;
    }
  }

  function saveUnlockedLevel(val) {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(val));
    } catch (_err) {
      // Ignore storage errors in restricted private browsing modes
    }
  }

  function loadCompletedLevels() {
    try {
      const raw = JSON.parse(window.localStorage.getItem(COMPLETED_KEY) || "[]");
      return new Set(Array.isArray(raw) ? raw.filter((id) => Number.isFinite(Number(id))).map(Number) : []);
    } catch (_err) {
      return new Set();
    }
  }

  function saveCompletedLevels(set) {
    try {
      window.localStorage.setItem(COMPLETED_KEY, JSON.stringify(Array.from(set).sort((a, b) => a - b)));
    } catch (_err) {
      // Ignore storage errors
    }
  }

  let unlockedLevel = loadUnlockedLevel();
  let completedLevels = loadCompletedLevels();
  let lastUnlockedReward = null;

  // Cache baked room backgrounds so switching between levels is instantaneous
  const backgroundCache = new Map();
  function getBackground(level) {
    if (!backgroundCache.has(level.id)) {
      backgroundCache.set(level.id, new BlacksmithBackground(level));
    }
    return backgroundCache.get(level.id);
  }

  // Active level state (boots straight into Level 5 Combined Puzzle for Phase 16!)
  let currentLevelIndex = Math.min(4, levels.length - 1);
  let activeLevel = levels[currentLevelIndex];
  let background = null;
  let hazards = null;
  let traps = null;
  let drafts = null;
  let bridges = null;
  let puzzle = null;
  let gears = null;
  let theodolite = null;
  let extraLasers = [];
  let allLasers = [];
  let activeLaserIndex = 0;
  let mirrors = [];
  let players = [];
  let platforms = [];
  let selectedMirror = null;

  const input = new InputManager();
  const state = {
    showGrid: false,
    showGuide: false,
    timeLimit: 0,
    timeRemaining: 0,
    elapsed: 0,
    timeUp: false,
    defeated: false,
    victoryDismissed: false,
    screenDamageFlash: 0
  };

  function formatTime(sec) {
    const clamped = Math.max(0, sec);
    const mins = Math.floor(clamped / 60);
    const secs = Math.floor(clamped % 60);
    const tenths = Math.floor((clamped % 1) * 10);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenths}`;
  }

  function resetTimer() {
    state.timeLimit = activeLevel.timeLimit || 0;
    state.timeRemaining = state.timeLimit;
    state.elapsed = 0;
    state.timeUp = false;
    state.defeated = false;
    state.screenDamageFlash = 0;
  }

  function handlePlayerDamage(player, _amount, source) {
    state.screenDamageFlash = 1;
    if (player.hp <= 0 && !state.defeated && !puzzle.completed) {
      state.defeated = true;
      if (defeatBanner) {
        if (defeatReasonEl) {
          defeatReasonEl.textContent = `${player.code} · ${player.name} was overcome by ${source}.`;
        }
        defeatBanner.hidden = false;
      }
    }
  }

  function updateHealthHud() {
    if (players[0]) {
      const pct1 = Math.max(0, (players[0].hp / players[0].maxHp) * 100);
      if (p1HpFillEl) p1HpFillEl.style.width = `${pct1}%`;
      if (p1HpTextEl) p1HpTextEl.textContent = `${Math.round(players[0].hp)}`;
      if (p1HpFillEl) p1HpFillEl.classList.toggle("low", pct1 <= 30);
    }
    if (players[1]) {
      const pct2 = Math.max(0, (players[1].hp / players[1].maxHp) * 100);
      if (p2HpFillEl) p2HpFillEl.style.width = `${pct2}%`;
      if (p2HpTextEl) p2HpTextEl.textContent = `${Math.round(players[1].hp)}`;
      if (p2HpFillEl) p2HpFillEl.classList.toggle("low", pct2 <= 30);
    }
    if (healthHudEl) {
      healthHudEl.classList.toggle("hit", state.screenDamageFlash > 0.35);
    }
    if (damageVignetteEl) {
      damageVignetteEl.style.opacity = String(Math.max(0, state.screenDamageFlash * 0.72));
    }
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(activeLevel.world.width * dpr);
    canvas.height = Math.round(activeLevel.world.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function syncLevelButtons() {
    levelBtns.forEach((btn) => {
      const id = Number(btn.dataset.level);
      const isLocked = id > unlockedLevel;
      const isDone = completedLevels.has(id);
      btn.disabled = isLocked;
      btn.classList.toggle("locked", isLocked);
      btn.classList.toggle("completed", isDone);
      btn.classList.toggle("active", id === activeLevel.id);
      btn.textContent = isLocked ? `L${id} 🔒` : isDone ? `L${id} ✓` : `L${id}`;
      if (isLocked) {
        btn.title = `Complete Level ${id - 1} to unlock Level ${id}`;
      } else {
        const lv = levels.find((l) => l.id === id);
        btn.title = lv ? `Level ${id}: ${lv.title} (${id})${isDone ? " — Completed" : ""}` : `Level ${id}`;
      }
    });
  }

  function loadLevel(index) {
    const targetLevel = levels[index];
    if (!targetLevel || targetLevel.id > unlockedLevel) return;

    currentLevelIndex = index;
    activeLevel = targetLevel;
    lastUnlockedReward = null;
    state.victoryDismissed = false;
    background = getBackground(activeLevel);
    hazards = new LavaHazardSystem(activeLevel.world.lavaPits);
    traps = new ChamberTrapSystem(activeLevel.fireTraps, activeLevel.movingObstacles);
    drafts = new CharcoalDraftSystem(activeLevel.charcoalDrafts);
    bridges = new LaserBridgeSystem(activeLevel.laserBridges);
    puzzle = new LaserPuzzle(activeLevel.puzzle);
    gears = new GearSystem(activeLevel.gearTrains);
    theodolite = new Theodolite(activeLevel.theodolite);
    extraLasers = (activeLevel.extraLasers || []).map((spec) => new Theodolite(spec));
    allLasers = [theodolite, ...extraLasers];
    activeLaserIndex = 0;
    syncActiveLaser();
    mirrors = createMirrors(activeLevel.mirrors);
    selectedMirror = mirrors[0] || null;
    if (selectedMirror) selectedMirror.selected = true;
    players = createPlayers(activeLevel);
    platforms = activeLevel.platforms;
    resetMovingPlatforms(platforms);
    bridges.reset(platforms);
    gears.reset(platforms);
    resetTimer();

    resizeCanvas();

    if (levelSubtitleEl) {
      levelSubtitleEl.textContent =
        activeLevel.id === 5 ? "LEVEL 5 · PHASE 20 · FINALE" : activeLevel.subtitle;
    }
    if (guideTitleEl) {
      if (activeLevel.id === 1) {
        guideTitleEl.textContent = "Level 1: Blacksmith Workshop";
      } else if (activeLevel.id === 2) {
        guideTitleEl.textContent = "Level 2: Connected Mirror & Gear Challenge";
      } else if (activeLevel.id === 3) {
        guideTitleEl.textContent = "Level 3: Underground Forge";
      } else if (activeLevel.id === 4) {
        guideTitleEl.textContent = "Level 4: Dark Mechanical Chamber";
      } else {
        guideTitleEl.textContent = "Level 5: Final Blacksmith Chamber";
      }
    }
    if (guideWorldLabel) {
      guideWorldLabel.textContent = `${activeLevel.world.width}×${activeLevel.world.height}`;
    }
    if (guideTargetsLabel) {
      const count = activeLevel.puzzle.targets.length;
      guideTargetsLabel.textContent =
        count === 1 ? "1 Target" : `${count} Connected Targets + ${mirrors.length} Mirrors`;
    }
    if (p1StartLabel && activeLevel.players[0]) {
      p1StartLabel.textContent = `(${activeLevel.players[0].startX}, ${activeLevel.players[0].startY})`;
    }
    if (p2StartLabel && activeLevel.players[1]) {
      p2StartLabel.textContent = `(${activeLevel.players[1].startX}, ${activeLevel.players[1].startY})`;
    }

    syncLevelButtons();
    syncHudState();
  }

  window.addEventListener("resize", resizeCanvas);

  function pointerToWorld(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * activeLevel.world.width,
      y: ((event.clientY - rect.top) / rect.height) * activeLevel.world.height
    };
  }

  function syncActiveLaser() {
    for (let i = 0; i < allLasers.length; i += 1) {
      allLasers[i].selected = i === activeLaserIndex;
    }
  }

  function cycleActiveLaser() {
    if (allLasers.length <= 1) return;
    activeLaserIndex = (activeLaserIndex + 1) % allLasers.length;
    syncActiveLaser();
  }

  function getActiveLaser() {
    return allLasers[activeLaserIndex] || theodolite;
  }

  function findLaserHit(pt) {
    for (let i = allLasers.length - 1; i >= 0; i -= 1) {
      if (allLasers[i].hitTest(pt.x, pt.y)) {
        return i;
      }
    }
    return -1;
  }

  function findMirrorHit(pt) {
    for (let i = mirrors.length - 1; i >= 0; i -= 1) {
      const mode = mirrors[i].hitTest(pt.x, pt.y);
      if (mode) {
        return { mirror: mirrors[i], mode };
      }
    }
    return null;
  }

  function selectMirror(mirror) {
    selectedMirror = mirror;
    for (let i = 0; i < mirrors.length; i += 1) {
      mirrors[i].selected = mirrors[i] === mirror;
    }
  }

  function syncHudState() {
    toggleGridBtn.classList.toggle("active", state.showGrid);
    toggleGuideBtn.classList.toggle("active", state.showGuide);
    if (toggleLaserBtn && theodolite) {
      toggleLaserBtn.classList.toggle("active", theodolite.laserOn);
    }
    basicsCard.hidden = !state.showGuide;
    if (winBanner && puzzle) {
      winBanner.hidden = !puzzle.completed || activeLevel.id === levels[levels.length - 1].id;
    }
    if (victoryModal && puzzle && !puzzle.completed) {
      victoryModal.hidden = true;
    }
    if (timeoutBanner) {
      timeoutBanner.hidden = !state.timeUp;
    }
    if (defeatBanner) {
      defeatBanner.hidden = !state.defeated;
    }
    if (timerPillEl) {
      timerPillEl.hidden = state.timeLimit <= 0;
    }
    if (puzzleChainEl && puzzle) {
      puzzleChainEl.hidden = puzzle.targets.length < 2;
    }
    if (nextLevelBtn) {
      const hasNext = currentLevelIndex < levels.length - 1;
      nextLevelBtn.hidden = !hasNext;
    }
  }

  function updatePuzzleChainHud() {
    if (!puzzleChainEl || puzzle.targets.length < 2) return;

    if (puzzle.requireSimultaneous) {
      let hitCount = 0;
      for (let i = 0; i < puzzle.targets.length; i += 1) {
        const t = puzzle.targets[i];
        if (t.isBeingHit || t.active) hitCount += 1;
        const cls = t.active ? "chain-step done" : t.isBeingHit ? "chain-step unlocked" : "chain-step";
        const icon = t.active ? " ✓" : t.isBeingHit ? " ●" : "";
        parts.push(`<span class="${cls}">${t.label}${icon}</span>`);
      }
      const syncCls = puzzle.solved ? "chain-step done" : hitCount === puzzle.targets.length ? "chain-step unlocked" : "chain-step";
      parts.push(`<span class="chain-arrow" aria-hidden="true">|</span>`);
      parts.push(`<span class="${syncCls}">${puzzle.solved ? "EXIT OPEN ✓" : `SYNC ${hitCount}/${puzzle.targets.length}`}</span>`);
      puzzleChainEl.innerHTML = parts.join("");
      return;
    }

    // Build dynamic sequence steps for both 2-target (L2) and 3-target sequence (L3)
    const parts = [];
    for (let i = 0; i < puzzle.targets.length; i += 1) {
      const t = puzzle.targets[i];
      const isNext = puzzle.enforceSequence ? !t.active && t.order === puzzle.nextOrder : i === 0 ? !t.active : puzzle.targets[0].active && !t.active;
      const cls =
        puzzle.errorFlash > 0.7 && !t.active
          ? "chain-step error"
          : t.active
            ? "chain-step done"
            : isNext
              ? "chain-step unlocked"
              : "chain-step";
      const icon = t.active ? " ✓" : !isNext && puzzle.enforceSequence ? " 🔒" : "";
      parts.push(`<span class="${cls}">${t.label}${icon}</span>`);
      parts.push(`<span class="chain-arrow" aria-hidden="true">&rarr;</span>`);
    }
    if (activeLevel.requireAllMechanisms && bridges && bridges.bridges.length > 0) {
      const bReady = bridges.bridges.filter((b) => b.walkable).length;
      const bTotal = bridges.bridges.length;
      parts.push(`<span class="chain-step ${bReady === bTotal ? "done" : ""}">BR ${bReady}/${bTotal}</span>`);
      parts.push(`<span class="chain-arrow" aria-hidden="true">&rarr;</span>`);
    }
    const exitCls = puzzle.solved ? "chain-step done" : "chain-step";
    const openLabel = activeLevel.puzzle.exit.openLabel || "EXIT OPEN";
    const lockedLabel = activeLevel.puzzle.exit.lockedLabel || "EXIT LOCKED";
    parts.push(`<span class="${exitCls}">${puzzle.solved ? `${openLabel} ✓` : lockedLabel}</span>`);
    puzzleChainEl.innerHTML = parts.join("");
  }

  function updateTimerHud() {
    if (!timerPillEl || state.timeLimit <= 0) return;
    const pct = Math.max(0, Math.min(100, (state.timeRemaining / state.timeLimit) * 100));
    if (timerReadoutEl) {
      timerReadoutEl.textContent = formatTime(state.timeRemaining);
    }
    if (timerBarEl) {
      timerBarEl.style.width = `${pct}%`;
    }
    timerPillEl.classList.toggle("warn", state.timeRemaining <= 15 && state.timeRemaining > 8);
    timerPillEl.classList.toggle("urgent", state.timeRemaining <= 8);
  }

  function triggerTimeout() {
    state.timeUp = true;
    state.timeRemaining = 0;
    if (timeoutBanner) {
      if (timeoutTitleEl) {
        timeoutTitleEl.textContent = `Time's Up!`;
      }
      if (timeoutProgressEl) {
        const done = puzzle.getActiveCount();
        const total = puzzle.targets.length;
        timeoutProgressEl.textContent = `Mechanisms activated: ${done}/${total}. Activate all before the clock hits 00:00.`;
      }
      timeoutBanner.hidden = false;
    }
    updateTimerHud();
  }

  function renderVictoryBreakdown() {
    if (!vicLevelListEl) return;
    vicLevelListEl.innerHTML = levels
      .map((lv) => {
        const done = completedLevels.has(lv.id);
        return `<button type="button" class="vic-lvl-chip ${done ? "done" : ""}" data-vic-level="${lv.id}" title="Play Level ${lv.id}: ${lv.title}">
          <span class="vic-chip-mark">${done ? "✓" : "○"}</span>
          <span>L${lv.id} · ${lv.title}</span>
        </button>`;
      })
      .join("");

    vicLevelListEl.querySelectorAll("[data-vic-level]").forEach((chip) => {
      chip.addEventListener("click", () => {
        const id = Number(chip.dataset.vicLevel);
        const idx = levels.findIndex((lv) => lv.id === id);
        if (idx !== -1) {
          if (victoryModal) victoryModal.hidden = true;
          loadLevel(idx);
        }
      });
    });
  }

  function showFinalVictoryScreen() {
    if (!victoryModal) return;
    if (vicTotalLevelsEl) vicTotalLevelsEl.textContent = String(levels.length);
    if (vicCompletedLevelsEl) vicCompletedLevelsEl.textContent = `${completedLevels.size} / ${levels.length}`;
    if (vicFinalTimeEl) vicFinalTimeEl.textContent = `${state.elapsed.toFixed(1)}s`;
    if (vicPlayerEl) vicPlayerEl.textContent = puzzle.completedBy || "P1 · Ember";
    renderVictoryBreakdown();
    victoryModal.hidden = false;
  }

  function restartEntireGame() {
    completedLevels.clear();
    saveCompletedLevels(completedLevels);
    lastUnlockedReward = null;
    if (victoryModal) victoryModal.hidden = true;
    if (winBanner) winBanner.hidden = true;
    loadLevel(0);
  }

  function handleLevelCompletion() {
    completedLevels.add(activeLevel.id);
    saveCompletedLevels(completedLevels);

    const nextIdx = currentLevelIndex + 1;
    if (nextIdx < levels.length) {
      const nextLv = levels[nextIdx];
      if (nextLv.id > unlockedLevel) {
        unlockedLevel = nextLv.id;
        saveUnlockedLevel(unlockedLevel);
        lastUnlockedReward = nextLv;
      }
    }
    syncLevelButtons();

    // Final level (Level 5) unveils the grand Final Victory Screen!
    if (nextIdx >= levels.length && victoryModal) {
      if (winBanner) winBanner.hidden = true;
      showFinalVictoryScreen();
      return;
    }

    if (winBanner) {
      if (winKickerEl) {
        winKickerEl.textContent =
          lastUnlockedReward
            ? `🔓 LEVEL ${lastUnlockedReward.id} UNLOCKED · ${lastUnlockedReward.title.toUpperCase()}`
            : activeLevel.id === 5
              ? "CENTRAL FURNACE GATE CONQUERED · VICTORY!"
              : "ALL PUZZLES SOLVED · EXIT REACHED";
      }
      if (winTitleEl) {
        winTitleEl.textContent =
          activeLevel.id === 5 ? "Ember Theodolite Complete!" : `Level ${activeLevel.id} Complete!`;
      }
      if (winPlayerEl) {
        winPlayerEl.textContent = puzzle.completedBy || "Player";
      }
      if (winLevelsNoteEl) {
        winLevelsNoteEl.textContent = `Levels Completed: ${completedLevels.size} / ${levels.length}`;
        winLevelsNoteEl.hidden = false;
      }
      if (winTimeNoteEl) {
        if (state.timeLimit > 0) {
          winTimeNoteEl.textContent = `Solved in ${state.elapsed.toFixed(1)}s · ${state.timeRemaining.toFixed(1)}s remaining`;
          winTimeNoteEl.hidden = false;
        } else {
          winTimeNoteEl.hidden = true;
        }
      }
      if (unlockNoteEl) {
        if (lastUnlockedReward) {
          unlockNoteEl.textContent = `Next challenge unlocked: ${lastUnlockedReward.title}!`;
          unlockNoteEl.hidden = false;
        } else if (nextIdx >= levels.length) {
          unlockNoteEl.textContent = "You mastered every level in Ember Theodolite!";
          unlockNoteEl.hidden = false;
        } else {
          unlockNoteEl.hidden = true;
        }
      }
      if (nextLevelBtn) {
        nextLevelBtn.hidden = nextIdx >= levels.length;
        if (nextIdx < levels.length) {
          nextLevelBtn.textContent = `Play Level ${levels[nextIdx].id} →`;
        }
      }
      winBanner.hidden = false;
    }
  }

  function updateTheodoliteReadout() {
    const active = getActiveLaser();
    const t = active.getTelemetry();
    if (laserDotEl) {
      laserDotEl.classList.toggle("off", !t.laserOn);
    }
    if (toggleLaserBtn) {
      toggleLaserBtn.classList.toggle("active", t.laserOn);
    }
    if (angleReadoutEl) {
      const prefix = allLasers.length > 1 ? `${active.label} · ` : "";
      angleReadoutEl.textContent = `${prefix}${t.angleDeg.toFixed(1)}° ${t.cardinal}`;
    }
    if (dirReadoutEl) {
      dirReadoutEl.textContent = `(${t.dirX.toFixed(2)}, ${t.dirY.toFixed(2)})`;
    }
    if (hitReadoutEl) {
      const bounceTag = t.bounces > 0 ? ` · ${t.bounces}B` : "";
      hitReadoutEl.textContent = t.laserOn ? `${t.target}${bounceTag}` : "OFF";
    }
    updatePuzzleChainHud();
    const isFinalVisible = victoryModal && !victoryModal.hidden;
    if (puzzle.completed && !isFinalVisible && winBanner && winBanner.hidden && !state.victoryDismissed) {
      handleLevelCompletion();
    }
  }

  function toggleGrid() {
    state.showGrid = !state.showGrid;
    syncHudState();
  }

  function toggleGuide() {
    state.showGuide = !state.showGuide;
    syncHudState();
  }

  function resetScene() {
    players.forEach((player) => player.resetAll());
    allLasers.forEach((l) => l.reset());
    mirrors.forEach((m) => m.reset());
    puzzle.reset();
    resetMovingPlatforms(platforms);
    bridges.reset(platforms);
    gears.reset(platforms);
    hazards.reset();
    traps.reset();
    drafts.reset();
    resetTimer();
    state.victoryDismissed = false;
    lastUnlockedReward = null;
    if (victoryModal) victoryModal.hidden = true;
    syncHudState();
  }

  // Pointer interaction: move mirror, rotate mirror knob, or aim theodolite
  let dragState = null;

  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || state.timeUp || state.defeated) return;
    const pt = pointerToWorld(event);
    const hit = findMirrorHit(pt);

    canvas.setPointerCapture(event.pointerId);

    if (hit) {
      selectMirror(hit.mirror);
      dragState = {
        kind: hit.mode,
        mirror: hit.mirror,
        offsetX: hit.mirror.x - pt.x,
        offsetY: hit.mirror.y - pt.y
      };
      canvas.style.cursor = "grabbing";
    } else {
      const laserIdx = findLaserHit(pt);
      if (laserIdx !== -1) {
        activeLaserIndex = laserIdx;
        syncActiveLaser();
      }
      dragState = { kind: "aim", laser: getActiveLaser() };
      dragState.laser.aimAt(pt.x, pt.y);
      canvas.style.cursor = "crosshair";
    }
  });

  canvas.addEventListener("pointermove", (event) => {
    if (state.timeUp || state.defeated) return;
    const pt = pointerToWorld(event);

    if (dragState) {
      if (dragState.kind === "move") {
        dragState.mirror.x = pt.x + dragState.offsetX;
        dragState.mirror.y = pt.y + dragState.offsetY;
        dragState.mirror.startX = dragState.mirror.x;
        dragState.mirror.startY = dragState.mirror.y;
        dragState.mirror.clampToWorld(activeLevel.world);
      } else if (dragState.kind === "rotate") {
        dragState.mirror.aimAngleToward(pt.x, pt.y);
      } else if (dragState.kind === "aim") {
        (dragState.laser || getActiveLaser()).aimAt(pt.x, pt.y);
      }
      return;
    }

    const hit = findMirrorHit(pt);
    for (let i = 0; i < mirrors.length; i += 1) {
      mirrors[i].hovered = Boolean(hit && hit.mirror === mirrors[i]);
    }
    canvas.style.cursor = hit
      ? hit.mode === "rotate"
        ? "ew-resize"
        : "grab"
      : "crosshair";
  });

  const endPointer = () => {
    dragState = null;
    canvas.style.cursor = "crosshair";
  };
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);

  canvas.addEventListener(
    "wheel",
    (event) => {
      if (mirrors.length === 0) return;
      const pt = pointerToWorld(event);
      const hit = findMirrorHit(pt);
      const targetMirror = hit ? hit.mirror : selectedMirror;
      if (!targetMirror) return;
      event.preventDefault();
      selectMirror(targetMirror);
      const step = event.shiftKey ? 1 : 3;
      targetMirror.rotateBy(event.deltaY < 0 ? step : -step);
    },
    { passive: false }
  );

  // Wire level switcher buttons
  levelBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = Number(btn.dataset.level);
      const idx = levels.findIndex((lv) => lv.id === targetId);
      if (idx !== -1 && idx !== currentLevelIndex) {
        loadLevel(idx);
      }
    });
  });

  if (toggleLaserBtn) {
    toggleLaserBtn.addEventListener("click", () => {
      getActiveLaser().toggleLaser();
      syncHudState();
    });
  }
  toggleGridBtn.addEventListener("click", toggleGrid);
  toggleGuideBtn.addEventListener("click", toggleGuide);
  closeGuideBtn.addEventListener("click", () => {
    state.showGuide = false;
    syncHudState();
  });
  resetBtn.addEventListener("click", resetScene);
  if (timeoutRestartBtn) {
    timeoutRestartBtn.addEventListener("click", resetScene);
  }
  if (defeatRestartBtn) {
    defeatRestartBtn.addEventListener("click", resetScene);
  }
  if (playAgainBtn) {
    playAgainBtn.addEventListener("click", resetScene);
  }
  if (vicReplayBtn) {
    vicReplayBtn.addEventListener("click", resetScene);
  }
  if (vicRestartGameBtn) {
    vicRestartGameBtn.addEventListener("click", restartEntireGame);
  }
  if (vicCloseBtn) {
    vicCloseBtn.addEventListener("click", () => {
      state.victoryDismissed = true;
      if (victoryModal) victoryModal.hidden = true;
    });
  }
  if (nextLevelBtn) {
    nextLevelBtn.addEventListener("click", () => {
      if (currentLevelIndex < levels.length - 1) {
        loadLevel(currentLevelIndex + 1);
      }
    });
  }

  // Boot Level 2 challenge
  loadLevel(currentLevelIndex);

  let lastTime = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    // Hotkeys
    if (input.wasPressed("Digit1")) loadLevel(0);
    if (input.wasPressed("Digit2")) loadLevel(1);
    if (input.wasPressed("Digit3")) loadLevel(2);
    if (input.wasPressed("Digit4")) loadLevel(3);
    if (input.wasPressed("Digit5")) loadLevel(4);
    if (input.wasPressed("Tab")) cycleActiveLaser();
    if (input.wasPressed("KeyG")) toggleGrid();
    if (input.wasPressed("KeyR")) resetScene();
    if (input.wasPressed("KeyH")) toggleGuide();

    if (selectedMirror) {
      const fine = input.isDown(["ShiftLeft", "ShiftRight"]) ? 0.25 : 1;
      let mTurn = 0;
      if (input.isDown(["KeyZ"])) mTurn += 1;
      if (input.isDown(["KeyC"])) mTurn -= 1;
      if (mTurn !== 0) {
        selectedMirror.rotateBy(mTurn * 72 * fine * dt);
      }
    }

    if (state.screenDamageFlash > 0) {
      state.screenDamageFlash = Math.max(0, state.screenDamageFlash - dt * 2.8);
    }

    // Update systems (freeze gameplay if time ran out or a player was defeated)
    background.update(dt);
    if (!state.timeUp && !state.defeated) {
      if (!puzzle.completed) {
        state.elapsed += dt;
        if (state.timeLimit > 0) {
          state.timeRemaining -= dt;
          if (state.timeRemaining <= 0) {
            triggerTimeout();
          }
        }
      }

      if (!state.timeUp && !state.defeated) {
        updateMovingPlatforms(platforms, background.time);
        const hitTargetIds = new Set();
        for (let i = 0; i < allLasers.length; i += 1) {
          const laser = allLasers[i];
          laser.update(
            dt,
            input,
            activeLevel.world,
            platforms,
            players,
            puzzle.targets,
            mirrors,
            i === activeLaserIndex
          );
          if (laser.laserOn && laser.ray.hitTargetId) {
            hitTargetIds.add(laser.ray.hitTargetId);
          }
        }
        // In Combined Puzzle mode (Level 5), require ALL gears, targets & laser bridges active!
        const allMechanismsReady = () => {
          if (!activeLevel.requireAllMechanisms) return true;
          const allBridgesOn = bridges.bridges.every((b) => b.walkable);
          const allGearsOn = gears.trains.every((tr) => tr.active);
          return allBridgesOn && allGearsOn;
        };
        puzzle.update(dt, hitTargetIds, players, allMechanismsReady);
        bridges.update(dt, theodolite, puzzle, platforms);
        gears.update(dt, puzzle, platforms);
        for (let i = 0; i < players.length; i += 1) {
          players[i].update(dt, input, activeLevel.world, activeLevel.physics, platforms);
        }
        hazards.update(dt, players, handlePlayerDamage);
        traps.update(dt, players, handlePlayerDamage);
        drafts.update(dt, players, handlePlayerDamage);
      }
    }
    updateTimerHud();
    updateHealthHud();

    const reflectingIds = new Set();
    for (let l = 0; l < allLasers.length; l += 1) {
      for (let i = 0; i < allLasers[l].reflections.length; i += 1) {
        reflectingIds.add(allLasers[l].reflections[i].mirrorId);
      }
    }

    // Update gear-coupled moving relay mirrors (skip whichever mirror the user is dragging!)
    if (!state.timeUp && !state.defeated) {
      for (let i = 0; i < mirrors.length; i += 1) {
        const m = mirrors[i];
        const isDraggingThis = dragState && dragState.mirror === m && dragState.kind === "move";
        if (!isDraggingThis) {
          m.update(dt, background.time, reflectingIds.has(m.id));
        }
      }
    }

    // Combine brief camera shake from lava falls or mechanical trap hits
    const s1 = hazards.getShakeOffset();
    const s2 = traps.getShakeOffset();
    ctx.save();
    ctx.clearRect(0, 0, activeLevel.world.width, activeLevel.world.height);
    ctx.translate(s1.x + s2.x, s1.y + s2.y);

    background.draw(ctx);
    hazards.draw(ctx, activeLevel.world.height);

    puzzle.draw(ctx);
    gears.draw(ctx, platforms);
    bridges.draw(ctx);
    drawPlatforms(ctx, platforms, activeLevel.world.floorY, activeLevel.world.ceilingY);
    traps.draw(ctx);

    for (let i = 0; i < players.length; i += 1) {
      players[i].drawSpawnPad(ctx, background.time, state.showGrid);
    }

    for (let i = 0; i < allLasers.length; i += 1) {
      allLasers[i].drawInstrument(ctx);
    }

    for (let i = 0; i < players.length; i += 1) {
      players[i].draw(ctx, activeLevel.world.floorY, platforms, activeLevel.world.floorSegments);
    }

    // Billowing charcoal smoke drafts swirl menacingly across puzzle areas
    drafts.draw(ctx);

    for (let i = 0; i < allLasers.length; i += 1) {
      allLasers[i].drawLaser(ctx);
    }
    for (let i = 0; i < mirrors.length; i += 1) {
      mirrors[i].draw(ctx, background.time, reflectingIds.has(mirrors[i].id));
    }

    background.drawVignette(ctx);

    if (state.showGrid) {
      drawSetupOverlay(ctx, activeLevel.world, platforms, players, theodolite, puzzle, mirrors, traps, drafts);
    }

    ctx.restore();

    updateTheodoliteReadout();
    input.endFrame();
    window.requestAnimationFrame(frame);
  }

  window.requestAnimationFrame(frame);
})();
