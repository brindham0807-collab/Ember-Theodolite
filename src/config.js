/**
 * Ember Theodolite — Level 1 · Phase 1: Game Setup
 * Central configuration file.
 *
 * BEGINNER TIP:
 * Tweak world dimensions, floor height, gravity, or player starting positions
 * right here without touching the rest of the game code.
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
      gridSize: 80      // Cell spacing for the optional Phase 1 Setup Grid (G)
    },

    // Basic 2D movement physics
    physics: {
      gravity: 1580,
      moveSpeed: 290,
      groundAccel: 2200,
      airAccel: 1350,
      friction: 2050,
      jumpVelocity: 570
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

    // Players & their Phase 1 starting positions (feet sit directly on floorY)
    players: [
      {
        id: "p1",
        code: "P1",
        name: "Ember",
        role: "Apprentice",
        startX: 250,
        startY: 586,
        facing: 1, // 1 = facing right, -1 = facing left
        width: 48,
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
          jump: ["KeyW", "Space"]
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
        width: 48,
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
          jump: ["ArrowUp"]
        }
      }
    ]
  };

  window.EmberGame = window.EmberGame || {};
  window.EmberGame.config = GAME_CONFIG;
})();
