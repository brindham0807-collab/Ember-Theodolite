/**
 * Ember Theodolite — Level 1 · Phase 2: Player Movement & Platforms
 * Main bootstrap & game loop.
 */
(function () {
  "use strict";

  const {
    config,
    InputManager,
    BlacksmithBackground,
    drawPlatforms,
    createPlayers,
    drawSetupOverlay
  } = window.EmberGame;

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const toggleGridBtn = document.getElementById("toggleGridBtn");
  const resetBtn = document.getElementById("resetBtn");
  const toggleGuideBtn = document.getElementById("toggleGuideBtn");
  const closeGuideBtn = document.getElementById("closeGuideBtn");
  const basicsCard = document.getElementById("basicsCard");
  const p1StartLabel = document.getElementById("p1StartLabel");
  const p2StartLabel = document.getElementById("p2StartLabel");

  // Populate starting coordinates in the Basics Guide card from config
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

  // Initialize core game systems
  const input = new InputManager();
  const background = new BlacksmithBackground(config);
  const players = createPlayers(config);
  const platforms = config.platforms;

  const state = {
    showGrid: false,
    showGuide: false
  };

  function syncHudState() {
    toggleGridBtn.classList.toggle("active", state.showGrid);
    toggleGuideBtn.classList.toggle("active", state.showGuide);
    basicsCard.hidden = !state.showGuide;
  }

  function toggleGrid() {
    state.showGrid = !state.showGrid;
    syncHudState();
  }

  function toggleGuide() {
    state.showGuide = !state.showGuide;
    syncHudState();
  }

  function resetPlayers() {
    players.forEach((player) => player.resetToStart());
  }

  // Wire HUD buttons
  toggleGridBtn.addEventListener("click", toggleGrid);
  toggleGuideBtn.addEventListener("click", toggleGuide);
  closeGuideBtn.addEventListener("click", () => {
    state.showGuide = false;
    syncHudState();
  });
  resetBtn.addEventListener("click", resetPlayers);
  syncHudState();

  // Main update / render loop
  let lastTime = performance.now();

  function frame(now) {
    // Clamp delta time so switching tabs doesn't cause huge jumps
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    // Hotkeys
    if (input.wasPressed("KeyG")) toggleGrid();
    if (input.wasPressed("KeyR")) resetPlayers();
    if (input.wasPressed("KeyH")) toggleGuide();

    // Update systems
    background.update(dt);
    for (let i = 0; i < players.length; i += 1) {
      players[i].update(dt, input, config.world, config.physics, platforms);
    }

    // Clear & draw scene in clean painter's order
    ctx.clearRect(0, 0, config.world.width, config.world.height);
    background.draw(ctx);

    // Draw elevated blacksmith platforms & solid supply crate
    drawPlatforms(ctx, platforms, config.world.floorY);

    // Draw brass starting-position floor markers
    for (let i = 0; i < players.length; i += 1) {
      players[i].drawSpawnPad(ctx, background.time, state.showGrid);
    }

    // Draw both players with platform-aware shadows
    for (let i = 0; i < players.length; i += 1) {
      players[i].draw(ctx, config.world.floorY, platforms);
    }

    // Subtle atmospheric vignette
    background.drawVignette(ctx);

    // Optional Setup & Collision Overlay
    if (state.showGrid) {
      drawSetupOverlay(ctx, config.world, platforms, players);
    }

    input.endFrame();
    window.requestAnimationFrame(frame);
  }

  window.requestAnimationFrame(frame);
})();
