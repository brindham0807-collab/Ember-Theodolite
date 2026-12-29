/**
 * Ember Theodolite — Level 2 · Phase 5: New Environment
 * Multi-level bootstrap, switcher & game loop.
 */
(function () {
  "use strict";

  const {
    levels,
    InputManager,
    BlacksmithBackground,
    drawPlatforms,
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

  // Level completion banner elements
  const winBanner = document.getElementById("winBanner");
  const winTitleEl = document.getElementById("winTitle");
  const winPlayerEl = document.getElementById("winPlayer");
  const nextLevelBtn = document.getElementById("nextLevelBtn");
  const playAgainBtn = document.getElementById("playAgainBtn");

  // Theodolite live telemetry elements
  const laserDotEl = document.getElementById("laserDot");
  const angleReadoutEl = document.getElementById("angleReadout");
  const dirReadoutEl = document.getElementById("dirReadout");
  const hitReadoutEl = document.getElementById("hitReadout");

  // Cache baked room backgrounds so switching between L1 and L2 is instantaneous
  const backgroundCache = new Map();
  function getBackground(level) {
    if (!backgroundCache.has(level.id)) {
      backgroundCache.set(level.id, new BlacksmithBackground(level));
    }
    return backgroundCache.get(level.id);
  }

  // Active level state (starts directly on Level 2 for Phase 5!)
  let currentLevelIndex = Math.min(1, levels.length - 1);
  let activeLevel = levels[currentLevelIndex];
  let background = null;
  let puzzle = null;
  let theodolite = null;
  let players = [];
  let platforms = [];

  const input = new InputManager();
  const state = {
    showGrid: false,
    showGuide: false
  };

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(activeLevel.world.width * dpr);
    canvas.height = Math.round(activeLevel.world.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function loadLevel(index) {
    currentLevelIndex = Math.max(0, Math.min(levels.length - 1, index));
    activeLevel = levels[currentLevelIndex];
    background = getBackground(activeLevel);
    puzzle = new LaserPuzzle(activeLevel.puzzle);
    theodolite = new Theodolite(activeLevel.theodolite);
    players = createPlayers(activeLevel);
    platforms = activeLevel.platforms;

    resizeCanvas();

    // Update level metadata in HUD & guide
    if (levelSubtitleEl) {
      levelSubtitleEl.textContent = activeLevel.subtitle;
    }
    levelBtns.forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.level) === activeLevel.id);
    });
    if (guideTitleEl) {
      guideTitleEl.textContent =
        activeLevel.id === 1 ? "Level 1: Blacksmith Workshop" : "Level 2: Grand Foundry Hall";
    }
    if (guideWorldLabel) {
      guideWorldLabel.textContent = `${activeLevel.world.width}×${activeLevel.world.height}`;
    }
    if (guideTargetsLabel) {
      const count = activeLevel.puzzle.targets.length;
      guideTargetsLabel.textContent =
        count === 1 ? "1 Prism Target" : `${count} Prism Targets (A & B)`;
    }
    if (p1StartLabel && activeLevel.players[0]) {
      p1StartLabel.textContent = `(${activeLevel.players[0].startX}, ${activeLevel.players[0].startY})`;
    }
    if (p2StartLabel && activeLevel.players[1]) {
      p2StartLabel.textContent = `(${activeLevel.players[1].startX}, ${activeLevel.players[1].startY})`;
    }

    syncHudState();
  }

  window.addEventListener("resize", resizeCanvas);

  // Convert pointer event into active level logical coordinates
  function pointerToWorld(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * activeLevel.world.width,
      y: ((event.clientY - rect.top) / rect.height) * activeLevel.world.height
    };
  }

  function syncHudState() {
    toggleGridBtn.classList.toggle("active", state.showGrid);
    toggleGuideBtn.classList.toggle("active", state.showGuide);
    if (toggleLaserBtn && theodolite) {
      toggleLaserBtn.classList.toggle("active", theodolite.laserOn);
    }
    basicsCard.hidden = !state.showGuide;
    if (winBanner && puzzle) {
      winBanner.hidden = !puzzle.completed;
    }
    if (nextLevelBtn) {
      nextLevelBtn.hidden = currentLevelIndex >= levels.length - 1;
    }
  }

  function updateTheodoliteReadout() {
    const t = theodolite.getTelemetry();
    if (laserDotEl) {
      laserDotEl.classList.toggle("off", !t.laserOn);
    }
    if (toggleLaserBtn) {
      toggleLaserBtn.classList.toggle("active", t.laserOn);
    }
    if (angleReadoutEl) {
      angleReadoutEl.textContent = `${t.angleDeg.toFixed(1)}° ${t.cardinal}`;
    }
    if (dirReadoutEl) {
      dirReadoutEl.textContent = `(${t.dirX.toFixed(2)}, ${t.dirY.toFixed(2)})`;
    }
    if (hitReadoutEl) {
      hitReadoutEl.textContent = t.laserOn ? `${t.target} · ${t.distance}px` : "OFF";
    }
    if (winBanner && puzzle.completed && winBanner.hidden) {
      if (winTitleEl) {
        winTitleEl.textContent = `Level ${activeLevel.id} Complete!`;
      }
      if (winPlayerEl) {
        winPlayerEl.textContent = puzzle.completedBy || "Player";
      }
      if (nextLevelBtn) {
        nextLevelBtn.hidden = currentLevelIndex >= levels.length - 1;
      }
      winBanner.hidden = false;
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
    players.forEach((player) => player.resetToStart());
    theodolite.reset();
    puzzle.reset();
    syncHudState();
  }

  // Pointer aiming: click or drag anywhere on the canvas to aim the laser
  let isAiming = false;
  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    isAiming = true;
    canvas.setPointerCapture(event.pointerId);
    const pt = pointerToWorld(event);
    theodolite.aimAt(pt.x, pt.y);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!isAiming) return;
    const pt = pointerToWorld(event);
    theodolite.aimAt(pt.x, pt.y);
  });
  const stopAiming = () => {
    isAiming = false;
  };
  canvas.addEventListener("pointerup", stopAiming);
  canvas.addEventListener("pointercancel", stopAiming);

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

  // Wire HUD buttons
  if (toggleLaserBtn) {
    toggleLaserBtn.addEventListener("click", () => {
      theodolite.toggleLaser();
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
  if (playAgainBtn) {
    playAgainBtn.addEventListener("click", resetScene);
  }
  if (nextLevelBtn) {
    nextLevelBtn.addEventListener("click", () => {
      if (currentLevelIndex < levels.length - 1) {
        loadLevel(currentLevelIndex + 1);
      }
    });
  }

  // Boot Level 2 (Grand Foundry Hall) immediately for Phase 5
  loadLevel(currentLevelIndex);

  // Main update / render loop
  let lastTime = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    // Hotkeys
    if (input.wasPressed("Digit1")) loadLevel(0);
    if (input.wasPressed("Digit2")) loadLevel(1);
    if (input.wasPressed("KeyG")) toggleGrid();
    if (input.wasPressed("KeyR")) resetScene();
    if (input.wasPressed("KeyH")) toggleGuide();

    // Update systems
    background.update(dt);
    for (let i = 0; i < players.length; i += 1) {
      players[i].update(dt, input, activeLevel.world, activeLevel.physics, platforms);
    }
    theodolite.update(dt, input, activeLevel.world, platforms, players, puzzle.targets);
    puzzle.update(dt, theodolite, players);

    // Clear & draw scene in clean painter's order
    ctx.clearRect(0, 0, activeLevel.world.width, activeLevel.world.height);
    background.draw(ctx);

    drawPlatforms(ctx, platforms, activeLevel.world.floorY, activeLevel.world.ceilingY);
    puzzle.draw(ctx);

    for (let i = 0; i < players.length; i += 1) {
      players[i].drawSpawnPad(ctx, background.time, state.showGrid);
    }

    theodolite.drawInstrument(ctx);

    for (let i = 0; i < players.length; i += 1) {
      players[i].draw(ctx, activeLevel.world.floorY, platforms);
    }

    theodolite.drawLaser(ctx);
    background.drawVignette(ctx);

    if (state.showGrid) {
      drawSetupOverlay(ctx, activeLevel.world, platforms, players, theodolite, puzzle);
    }

    updateTheodoliteReadout();
    input.endFrame();
    window.requestAnimationFrame(frame);
  }

  window.requestAnimationFrame(frame);
})();
