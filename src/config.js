/**
 * Ember Theodolite — Level 1 · Phase 4: First Puzzle
 * Central configuration file.
 *
 * BEGINNER TIP:
 * Tweak target position, charge time, exit door placement, or theodolite aim
 * settings here to customize your first laser puzzle.
 */
(function () {
  "use strict";

  const GAME_CONFIG = {
    // Logical 2D world resolution (16:9 widescreen)
    world: {
      width: 1280,
      height: 720,
      floorY: 586,      // Top surface of the blacksmith workshop floor
      leftWall: 56,     // Left playable boundary inside the room
      rightWall: 1224,  // Right playable boundary inside the room
      gridSize: 80      // Cell spacing for the optional Setup Grid (G)
    },

    // Smooth 2D platformer movement physics
    physics: {
      gravity: 1600,
      maxFallSpeed: 880,
      moveSpeed: 320,
      groundAccel: 2650,
      turnBoost: 1.85,     // Extra acceleration when reversing direction on ground
      groundFriction: 2300,
      airAccel: 1750,
      airDrag: 420,
      jumpVelocity: 640,   // ~128px max jump height (clears ~96px platform tiers easily)
      jumpCutMultiplier: 0.52, // Variable jump height when releasing jump early
      coyoteTime: 0.11,    // Seconds after leaving a ledge you can still jump
      jumpBufferTime: 0.12,// Seconds before landing a jump press is remembered
      dropThroughTime: 0.22 // Seconds to ignore one-way platforms when dropping
    },

    // Blacksmith room ambient effect anchor points
    background: {
      forgeGlow: { x: 215, y: 405, radius: 290 },
      emberOrigin: { x: 215, y: 430, spreadX: 90 },
      lanterns: [
        { x: 492, y: 142, radius: 165 },
        { x: 932, y: 142, radius: 165 }
      ]
    },

    // Workshop platforms & solid collision blocks
    // type: "oneWay" -> jump up through from below, land on top, press Down to drop
    // type: "solid"  -> full 4-sided collision (blocks left, right, top & bottom)
    platforms: [
      {
        id: "supply-crate",
        label: "Supply Crate",
        x: 606,
        y: 536,
        w: 68,
        h: 50,
        type: "solid",
        style: "crate"
      },
      {
        id: "forge-ledge",
        label: "Iron Ledge",
        x: 290,
        y: 482,
        w: 158,
        h: 18,
        type: "oneWay",
        style: "iron"
      },
      {
        id: "workbench-deck",
        label: "Workbench",
        x: 822,
        y: 486,
        w: 290,
        h: 18,
        type: "oneWay",
        style: "workbench"
      },
      {
        id: "center-bridge",
        label: "Center Bridge",
        x: 526,
        y: 392,
        w: 228,
        h: 20,
        type: "oneWay",
        style: "timber"
      },
      {
        id: "left-gallery",
        label: "West Gallery",
        x: 168,
        y: 306,
        w: 236,
        h: 20,
        type: "oneWay",
        style: "iron"
      },
      {
        id: "right-gallery",
        label: "East Gallery",
        x: 876,
        y: 306,
        w: 236,
        h: 20,
        type: "oneWay",
        style: "timber"
      }
    ],

    // Theodolite sighting instrument mounted on the Center Bridge
    theodolite: {
      baseX: 640,          // Tripod feet center X (centered on Center Bridge)
      baseY: 392,          // Matches Center Bridge top surface (y = 392)
      pivotHeight: 56,     // Optical pivot height above bridge surface (pivotY = 336)
      lensOffset: 34,      // Distance from pivot to telescope objective lens
      defaultAngleDeg: 204,// Math angle: 0° right, 90° up, 180° left, 270° down
      rotateSpeedDeg: 82,  // Keyboard rotation speed (degrees / second)
      fineMultiplier: 0.25,// Shift + Q/E precision aiming multiplier
      laserOn: true,
      maxRange: 1600,
      ceilingY: 64,        // Underside of main timber ceiling beam
      color: "#4ecdc4",    // High-contrast teal-cyan surveying laser
      coreColor: "#eaffff",
      controls: {
        rotateCCW: ["KeyQ"],
        rotateCW: ["KeyE"],
        fine: ["ShiftLeft", "ShiftRight"],
        toggleLaser: ["KeyF"]
      }
    },

    // First Puzzle: wall-mounted Laser Target & Exit Door
    puzzle: {
      target: {
        x: 1168,
        y: 240,
        radius: 26,         // Forgiving hit radius for beginner aiming
        chargeTime: 0.55    // Seconds of continuous laser hit to unlock the exit
      },
      exit: {
        x: 1138,
        y: 464,
        w: 76,
        h: 122              // Bottom sits cleanly on floorY (586)
      },
      // Conduit pipe path linking the laser target down to the exit door
      conduit: [
        { x: 1168, y: 266 },
        { x: 1168, y: 382 },
        { x: 1176, y: 382 },
        { x: 1176, y: 464 }
      ]
    },

    // Players & their starting positions (feet sit directly on floorY)
    players: [
      {
        id: "p1",
        code: "P1",
        name: "Ember",
        role: "Apprentice",
        startX: 250,
        startY: 586,
        facing: 1, // 1 = facing right, -1 = facing left
        width: 46,
        height: 88,
        palette: {
          primary: "#d96236",    // Terracotta tunic
          secondary: "#6e4228",  // Leather apron
          accent: "#ff9b42",     // Ember highlight & badge
          trim: "#f2c96b",       // Brass goggles/buckle
          skin: "#f1c49d",
          hair: "#3c2318",
          boots: "#271b16"
        },
        controls: {
          left: ["KeyA"],
          right: ["KeyD"],
          jump: ["KeyW", "Space"],
          down: ["KeyS"]
        }
      },
      {
        id: "p2",
        code: "P2",
        name: "Theodolite",
        role: "Surveyor",
        startX: 1030,
        startY: 586,
        facing: -1, // 1 = facing right, -1 = facing left
        width: 46,
        height: 90,
        palette: {
          primary: "#2f6b73",    // Deep slate-teal coat
          secondary: "#47352a",  // Leather strap & gloves
          accent: "#4ecdc4",     // Surveyor cyan highlight & badge
          trim: "#e6b95c",       // Brass theodolite & cap trim
          skin: "#ecc29c",
          hair: "#2d303c",
          boots: "#1f1d22"
        },
        controls: {
          left: ["ArrowLeft"],
          right: ["ArrowRight"],
          jump: ["ArrowUp"],
          down: ["ArrowDown"]
        }
      }
    ]
  };

  window.EmberGame = window.EmberGame || {};
  window.EmberGame.config = GAME_CONFIG;
})();
