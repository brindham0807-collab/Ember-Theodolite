/**
 * Ember Theodolite — Level 2 · Phase 6: Mirror System
 * Multi-level bootstrap, pointer interaction & game loop.
 *
 * Pointer controls:
 *   - Drag a mirror bar   → MOVE the mirror anywhere inside the room
 *   - Drag a brass knob   → ROTATE that mirror smoothly
 *   - Scroll wheel        → Fine-rotate hovered/selected mirror
 *   - Drag empty canvas   → Aim the theodolite laser directly
 */
(function () {
  "use strict";

  const {
    levels,
    InputManager,
    BlacksmithBackground,
    drawPlatforms,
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

  // Active level state (boots on Level 2 so Phase 6 mirrors shine immediately)
  let currentLevelIndex = Math.min(1, levels.length - 1);
  let activeLevel = levels[currentLevelIndex];
  let background = null;
  let puzzle = null;
  let gears = null;
  let theodolite = null;
  let mirrors = [];
  let players = [];
  let platforms = [];
  let selectedMirror = null;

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
    gears = new GearSystem(activeLevel.gearTrains);
    theodolite = new Theodolite(activeLevel.theodolite);
    mirrors = createMirrors(activeLevel.mirrors);
    selectedMirror = mirrors[0] || null;
    if (selectedMirror) selectedMirror.selected = true;
    players = createPlayers(activeLevel);
    platforms = activeLevel.platforms;
    gears.reset(platforms);

    resizeCanvas();

    if (levelSubtitleEl) {
      levelSubtitleEl.textContent =
        activeLevel.id === 2 ? "LEVEL 2 · PHASE 7" : activeLevel.subtitle;
    }
    levelBtns.forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.level) === activeLevel.id);
    });
    if (guideTitleEl) {
      guideTitleEl.textContent =
        activeLevel.id === 1
          ? "Level 1: Blacksmith Workshop"
          : "Level 2: Mirror Reflection Puzzle";
    }
    if (guideWorldLabel) {
      guideWorldLabel.textContent = `${activeLevel.world.width}×${activeLevel.world.height}`;
    }
    if (guideTargetsLabel) {
      const count = activeLevel.puzzle.targets.length;
      guideTargetsLabel.textContent =
        count === 1 ? "1 Prism Target" : `${count} Targets + ${mirrors.length} Mirrors`;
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

  function pointerToWorld(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * activeLevel.world.width,
      y: ((event.clientY - rect.top) / rect.height) * activeLevel.world.height
    };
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
      const bounceTag = t.bounces > 0 ? ` · ${t.bounces}B` : "";
      hitReadoutEl.textContent = t.laserOn ? `${t.target}${bounceTag}` : "OFF";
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
    mirrors.forEach((m) => m.reset());
    puzzle.reset();
    gears.reset(platforms);
    syncHudState();
  }

  // Pointer interaction: move mirror, rotate mirror knob, or aim theodolite
  let dragState = null;

  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    const pt = pointerToWorld(event);
    const hit = findMirrorHit(pt);

    canvas.setPointerCapture(event.pointerId);

    if (hit) {
      selectMirror(hit.mirror);
      dragState = {
        kind: hit.mode, // "move" or "rotate"
        mirror: hit.mirror,
        offsetX: hit.mirror.x - pt.x,
        offsetY: hit.mirror.y - pt.y
      };
      canvas.style.cursor = "grabbing";
    } else {
      dragState = { kind: "aim" };
      theodolite.aimAt(pt.x, pt.y);
      canvas.style.cursor = "crosshair";
    }
  });

  canvas.addEventListener("pointermove", (event) => {
    const pt = pointerToWorld(event);

    if (dragState) {
      if (dragState.kind === "move") {
        dragState.mirror.x = pt.x + dragState.offsetX;
        dragState.mirror.y = pt.y + dragState.offsetY;
        dragState.mirror.clampToWorld(activeLevel.world);
      } else if (dragState.kind === "rotate") {
        dragState.mirror.aimAngleToward(pt.x, pt.y);
      } else if (dragState.kind === "aim") {
        theodolite.aimAt(pt.x, pt.y);
      }
      return;
    }

    // Hover feedback on mirrors & knobs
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

  // Scroll wheel smoothly rotates the hovered or selected mirror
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

  // Boot Level 2 (Grand Foundry Hall) immediately for Phase 6
  loadLevel(currentLevelIndex);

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

    // Rotate selected mirror with Z / C (Shift for fine precision)
    if (selectedMirror) {
      const fine = input.isDown(["ShiftLeft", "ShiftRight"]) ? 0.25 : 1;
      let mTurn = 0;
      if (input.isDown(["KeyZ"])) mTurn += 1;
      if (input.isDown(["KeyC"])) mTurn -= 1;
      if (mTurn !== 0) {
        selectedMirror.rotateBy(mTurn * 72 * fine * dt);
      }
    }

    // Update systems
    background.update(dt);
    theodolite.update(dt, input, activeLevel.world, platforms, players, puzzle.targets, mirrors);
    puzzle.update(dt, theodolite, players);
    gears.update(dt, puzzle, platforms);
    for (let i = 0; i < players.length; i += 1) {
      players[i].update(dt, input, activeLevel.world, activeLevel.physics, platforms);
    }

    // Build set of currently reflecting mirror IDs for visual shimmer
    const reflectingIds = new Set();
    for (let i = 0; i < theodolite.reflections.length; i += 1) {
      reflectingIds.add(theodolite.reflections[i].mirrorId);
    }

    // Clear & draw scene in clean painter's order
    ctx.clearRect(0, 0, activeLevel.world.width, activeLevel.world.height);
    background.draw(ctx);

    // Draw conduit pipes, exit door & laser targets behind meshing gears
    puzzle.draw(ctx);
    gears.draw(ctx, platforms);

    drawPlatforms(ctx, platforms, activeLevel.world.floorY, activeLevel.world.ceilingY);

    for (let i = 0; i < players.length; i += 1) {
      players[i].drawSpawnPad(ctx, background.time, state.showGrid);
    }

    theodolite.drawInstrument(ctx);

    for (let i = 0; i < players.length; i += 1) {
      players[i].draw(ctx, activeLevel.world.floorY, platforms);
    }

    // Draw laser segments & θi=θr reflections cleanly, with mirrors framing the bounce
    theodolite.drawLaser(ctx);
    for (let i = 0; i < mirrors.length; i += 1) {
      mirrors[i].draw(ctx, background.time, reflectingIds.has(mirrors[i].id));
    }

    background.drawVignette(ctx);

    if (state.showGrid) {
      drawSetupOverlay(ctx, activeLevel.world, platforms, players, theodolite, puzzle, mirrors);
    }

    updateTheodoliteReadout();
    input.endFrame();
    window.requestAnimationFrame(frame);
  }

  window.requestAnimationFrame(frame);
})();
