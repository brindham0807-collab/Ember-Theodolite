/**
 * Ember Theodolite — Level 1 · Phase 4: First Puzzle
 * Main bootstrap & game loop.
 */
(function () {
  "use strict";

  const {
    config,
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

  const toggleLaserBtn = document.getElementById("toggleLaserBtn");
  const toggleGridBtn = document.getElementById("toggleGridBtn");
  const resetBtn = document.getElementById("resetBtn");
  const toggleGuideBtn = document.getElementById("toggleGuideBtn");
  const closeGuideBtn = document.getElementById("closeGuideBtn");
  const basicsCard = document.getElementById("basicsCard");
  const p1StartLabel = document.getElementById("p1StartLabel");
  const p2StartLabel = document.getElementById("p2StartLabel");

  // Level completion banner elements
  const winBanner = document.getElementById("winBanner");
  const winPlayerEl = document.getElementById("winPlayer");
  const playAgainBtn = document.getElementById("playAgainBtn");

  // Theodolite live telemetry elements
  const laserDotEl = document.getElementById("laserDot");
  const angleReadoutEl = document.getElementById("angleReadout");
  const dirReadoutEl = document.getElementById("dirReadout");
  const hitReadoutEl = document.getElementById("hitReadout");

  // Populate starting coordinates in the Guide card from config
  if (p1StartLabel && config.players[0]) {
    p1StartLabel.textContent = `(${config.players[0].startX}, ${config.players[0].startY})`;
  }
  if (p2StartLabel && config.players[1]) {
    p2StartLabel.textContent = `(${config.players[1].startX}, ${config.players[1].startY})`;
  }

  // Keep canvas crisp on high-DPI displays while using logical 1280x720 coordinates
  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(config.world.width * dpr);
    canvas.height = Math.round(config.world.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  // Convert pointer event into logical 1280x720 world coordinates
  function pointerToWorld(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * config.world.width,
      y: ((event.clientY - rect.top) / rect.height) * config.world.height
    };
  }

  // Initialize core game systems
  const input = new InputManager();
  const background = new BlacksmithBackground(config);
  const puzzle = new LaserPuzzle(config.puzzle);
  const theodolite = new Theodolite(config.theodolite);
  const players = createPlayers(config);
  const platforms = config.platforms;

  const state = {
    showGrid: false,
    showGuide: false
  };

  function syncHudState() {
    toggleGridBtn.classList.toggle("active", state.showGrid);
    toggleGuideBtn.classList.toggle("active", state.showGuide);
    if (toggleLaserBtn) {
      toggleLaserBtn.classList.toggle("active", theodolite.laserOn);
    }
    basicsCard.hidden = !state.showGuide;
    if (winBanner) {
      winBanner.hidden = !puzzle.completed;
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
      if (winPlayerEl) {
        winPlayerEl.textContent = puzzle.completedBy || "Player";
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
  syncHudState();

  // Main update / render loop
  let lastTime = performance.now();

  function frame(now) {
    // Clamp delta time so switching tabs doesn't cause huge jumps
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    // Hotkeys
    if (input.wasPressed("KeyG")) toggleGrid();
    if (input.wasPressed("KeyR")) resetScene();
    if (input.wasPressed("KeyH")) toggleGuide();

    // Update systems
    background.update(dt);
    for (let i = 0; i < players.length; i += 1) {
      players[i].update(dt, input, config.world, config.physics, platforms);
    }
    theodolite.update(dt, input, config.world, platforms, players, puzzle.target);
    puzzle.update(dt, theodolite, players);

    // Clear & draw scene in clean painter's order
    ctx.clearRect(0, 0, config.world.width, config.world.height);
    background.draw(ctx);

    // Draw elevated blacksmith platforms & solid supply crate
    drawPlatforms(ctx, platforms, config.world.floorY);

    // Draw conduit, exit door & laser target
    puzzle.draw(ctx);

    // Draw brass starting-position floor markers
    for (let i = 0; i < players.length; i += 1) {
      players[i].drawSpawnPad(ctx, background.time, state.showGrid);
    }

    // Draw theodolite tripod
    theodolite.drawInstrument(ctx);

    // Draw both players with platform-aware shadows
    for (let i = 0; i < players.length; i += 1) {
      players[i].draw(ctx, config.world.floorY, platforms);
    }

    // Draw laser direction beam on top so direction chevrons & angle remain crisp
    theodolite.drawLaser(ctx);

    // Subtle atmospheric vignette
    background.drawVignette(ctx);

    // Optional Setup & Collision Overlay
    if (state.showGrid) {
      drawSetupOverlay(ctx, config.world, platforms, players, theodolite, puzzle);
    }

    updateTheodoliteReadout();
    input.endFrame();
    window.requestAnimationFrame(frame);
  }

  window.requestAnimationFrame(frame);
})();
