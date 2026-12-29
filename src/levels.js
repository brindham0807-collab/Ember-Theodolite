/**
 * Ember Theodolite — Level Definitions
 *
 * Central catalog for all playable levels:
 *   - Level 1: Blacksmith Workshop (1280x720) — 1 Laser Target (Phases 1–4)
 *   - Level 2: Grand Foundry Hall  (1600x900) — 2 Laser Targets, Walls & Obstacles (Phase 5)
 *
 * Both levels use an exact 16:9 aspect ratio so the entire room, both players,
 * the theodolite, all laser targets, and the exit door stay visible at once.
 */
(function () {
  "use strict";

  const SHARED_PHYSICS = {
    gravity: 1600,
    maxFallSpeed: 880,
    moveSpeed: 320,
    groundAccel: 2650,
    turnBoost: 1.85,
    groundFriction: 2300,
    airAccel: 1750,
    airDrag: 420,
    jumpVelocity: 640,        // ~128px max jump height
    jumpCutMultiplier: 0.52,
    coyoteTime: 0.11,
    jumpBufferTime: 0.12,
    dropThroughTime: 0.22
  };

  const PLAYER_TEMPLATES = {
    p1: {
      id: "p1",
      code: "P1",
      name: "Ember",
      role: "Apprentice",
      width: 46,
      height: 88,
      palette: {
        primary: "#d96236",
        secondary: "#6e4228",
        accent: "#ff9b42",
        trim: "#f2c96b",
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
    p2: {
      id: "p2",
      code: "P2",
      name: "Theodolite",
      role: "Surveyor",
      width: 46,
      height: 90,
      palette: {
        primary: "#2f6b73",
        secondary: "#47352a",
        accent: "#4ecdc4",
        trim: "#e6b95c",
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
  };

  const LEVELS = [
    // =========================================================================
    // LEVEL 1 — Blacksmith Workshop (1280×720, 1 Laser Target)
    // =========================================================================
    {
      id: 1,
      shortName: "L1",
      title: "Blacksmith Workshop",
      subtitle: "LEVEL 1 · BEGINNER",
      theme: "workshop",
      world: {
        width: 1280,
        height: 720,
        floorY: 586,
        leftWall: 56,
        rightWall: 1224,
        ceilingY: 64,
        gridSize: 80
      },
      physics: SHARED_PHYSICS,
      background: {
        forgeGlow: { x: 215, y: 405, radius: 290 },
        emberOrigin: { x: 215, y: 430, spreadX: 90 },
        lanterns: [
          { x: 492, y: 142, radius: 165 },
          { x: 932, y: 142, radius: 165 }
        ]
      },
      platforms: [
        { id: "supply-crate", label: "Supply Crate", x: 606, y: 536, w: 68, h: 50, type: "solid", style: "crate" },
        { id: "forge-ledge", label: "Iron Ledge", x: 290, y: 482, w: 158, h: 18, type: "oneWay", style: "iron" },
        { id: "workbench-deck", label: "Workbench", x: 822, y: 486, w: 290, h: 18, type: "oneWay", style: "workbench" },
        { id: "center-bridge", label: "Center Bridge", x: 526, y: 392, w: 228, h: 20, type: "oneWay", style: "timber" },
        { id: "left-gallery", label: "West Gallery", x: 168, y: 306, w: 236, h: 20, type: "oneWay", style: "iron" },
        { id: "right-gallery", label: "East Gallery", x: 876, y: 306, w: 236, h: 20, type: "oneWay", style: "timber" }
      ],
      theodolite: {
        baseX: 640,
        baseY: 392,
        pivotHeight: 56,
        lensOffset: 34,
        defaultAngleDeg: 204,
        rotateSpeedDeg: 82,
        fineMultiplier: 0.25,
        laserOn: true,
        maxRange: 1600,
        ceilingY: 64,
        color: "#4ecdc4",
        coreColor: "#eaffff",
        controls: {
          rotateCCW: ["KeyQ"],
          rotateCW: ["KeyE"],
          fine: ["ShiftLeft", "ShiftRight"],
          toggleLaser: ["KeyF"]
        }
      },
      // Rotating brass gear train driven by Level 1's Prism Target
      gearTrains: [
        {
          id: "l1-exit-gears",
          linkedTargetId: "target-a",
          accent: "#4ecdc4",
          speed: 1.9,
          gears: [
            { x: 1168, y: 306, radius: 24, teeth: 12, color: "#d9a441", spokes: 4 },
            { x: 1136, y: 344, radius: 20, teeth: 10, color: "#a0aec4", spokes: 4 },
            { x: 1172, y: 382, radius: 26, teeth: 14, color: "#d9a441", spokes: 5 }
          ]
        }
      ],
      puzzle: {
        targets: [
          {
            id: "target-a",
            label: "TARGET",
            x: 1168,
            y: 240,
            radius: 26,
            chargeTime: 0.55,
            conduit: [
              { x: 1168, y: 266 },
              { x: 1168, y: 382 },
              { x: 1176, y: 382 },
              { x: 1176, y: 464 }
            ]
          }
        ],
        exit: { x: 1138, y: 464, w: 76, h: 122 }
      },
      players: [
        { ...PLAYER_TEMPLATES.p1, startX: 250, startY: 586, facing: 1 },
        { ...PLAYER_TEMPLATES.p2, startX: 1030, startY: 586, facing: -1 }
      ]
    },

    // =========================================================================
    // LEVEL 2 — Grand Foundry Hall (1600×900, Walls, Obstacles & 2 Laser Targets)
    // =========================================================================
    {
      id: 2,
      shortName: "L2",
      title: "Grand Foundry Hall",
      subtitle: "LEVEL 2 · PHASE 5",
      theme: "foundry",
      timeLimit: 75, // seconds (Phase 12 time challenge)
      world: {
        width: 1600,
        height: 900,
        floorY: 768,
        leftWall: 64,
        rightWall: 1536,
        ceilingY: 72,
        gridSize: 100
      },
      physics: SHARED_PHYSICS,
      background: {
        forgeGlow: { x: 224, y: 585, radius: 340 },
        eastForgeGlow: { x: 1376, y: 585, radius: 310 },
        emberOrigin: { x: 224, y: 612, spreadX: 108 },
        eastEmberOrigin: { x: 1376, y: 612, spreadX: 98 },
        lanterns: [
          { x: 356, y: 170, radius: 185 },
          { x: 650, y: 160, radius: 175 },
          { x: 950, y: 160, radius: 175 },
          { x: 1244, y: 170, radius: 185 }
        ]
      },
      platforms: [
        // --- Solid divider lintels + gear-driven blocked lower doors! ---
        { id: "west-lintel", label: "West Lintel", x: 420, y: 568, w: 36, h: 68, type: "solid", style: "wall" },
        { id: "west-gate", label: "West Gate", x: 420, y: 636, w: 36, h: 132, type: "solid", style: "gearGate", linkedTargetId: "target-a", accent: "#ff9b42" },
        { id: "east-lintel", label: "East Lintel", x: 1144, y: 568, w: 36, h: 68, type: "solid", style: "wall" },
        { id: "east-gate", label: "East Gate", x: 1144, y: 636, w: 36, h: 132, type: "solid", style: "gearGate", linkedTargetId: "target-b", accent: "#4ecdc4" },

        // --- Suspended upper baffles (block direct shots so players learn reflection!) ---
        { id: "west-baffle", label: "Iron Baffle", x: 492, y: 230, w: 34, h: 172, type: "solid", style: "baffle" },
        { id: "east-baffle", label: "Iron Baffle", x: 1074, y: 230, w: 34, h: 172, type: "solid", style: "baffle" },
        // Connected puzzle shutter: blocks East laser lane until Puzzle 1 (TARGET A + West Gears) opens it!
        {
          id: "east-shutter",
          label: "Laser Shutter",
          badge: "LINKED: A",
          x: 1078,
          y: 402,
          w: 26,
          h: 110,
          type: "solid",
          style: "gearGate",
          linkedTargetId: "target-a",
          accent: "#ff9b42"
        },

        // --- Solid floor obstacles (full 4-sided collision) ---
        { id: "anvil-block", label: "Anvil Block", x: 536, y: 682, w: 92, h: 86, type: "solid", style: "anvilBlock" },
        { id: "center-crate", label: "Coal Crate", x: 762, y: 710, w: 76, h: 58, type: "solid", style: "crate" },
        { id: "ingot-block", label: "Ingot Stack", x: 972, y: 682, w: 92, h: 86, type: "solid", style: "ingotBlock" },

        // --- West Wing climbable catwalks ---
        { id: "west-step", label: "West Step", x: 112, y: 668, w: 170, h: 20, type: "oneWay", style: "iron" },
        { id: "west-catwalk", label: "West Catwalk", x: 242, y: 572, w: 168, h: 20, type: "oneWay", style: "timber" },
        { id: "west-loft", label: "West Loft", x: 120, y: 476, w: 196, h: 20, type: "oneWay", style: "iron" },

        // --- Central stepped scaffolding & elevated Theodolite Deck ---
        { id: "west-center-ledge", label: "West Ledge", x: 512, y: 600, w: 152, h: 18, type: "oneWay", style: "iron" },
        { id: "east-center-ledge", label: "East Ledge", x: 936, y: 600, w: 152, h: 18, type: "oneWay", style: "iron" },
        { id: "center-deck", label: "Theodolite Deck", x: 688, y: 512, w: 224, h: 22, type: "oneWay", style: "timber" },

        // --- East Wing climbable catwalks ---
        { id: "east-step", label: "East Step", x: 1318, y: 668, w: 170, h: 20, type: "oneWay", style: "iron" },
        { id: "east-catwalk", label: "East Catwalk", x: 1190, y: 572, w: 168, h: 20, type: "oneWay", style: "timber" },
        { id: "east-loft", label: "East Loft", x: 1284, y: 476, w: 196, h: 20, type: "oneWay", style: "iron" }
      ],
      theodolite: {
        baseX: 800,
        baseY: 512,
        pivotHeight: 56,     // Optical pivot at (800, 456)
        lensOffset: 34,
        defaultAngleDeg: 180,// Aims straight into Mirror M1 so reflection is visible on frame 1!
        rotateSpeedDeg: 86,
        fineMultiplier: 0.25,
        laserOn: true,
        maxRange: 1900,
        maxBounces: 6,
        ceilingY: 72,
        color: "#4ecdc4",
        coreColor: "#eaffff",
        controls: {
          rotateCCW: ["KeyQ"],
          rotateCW: ["KeyE"],
          fine: ["ShiftLeft", "ShiftRight"],
          toggleLaser: ["KeyF"]
        }
      },
      // Movable & rotatable laser mirrors (Phase 6: Reflection Puzzle)
      // Solution hints:
      //   M1 at (280, 456) tilted 135° reflects left beam straight UP into TARGET A!
      //   M2 at (1320, 456) tilted 45° reflects right beam straight UP into TARGET B!
      mirrors: [
        { id: "mirror-1", label: "M1", x: 280, y: 456, angleDeg: 122, length: 92 },
        { id: "mirror-2", label: "M2", x: 1320, y: 456, angleDeg: 58, length: 92 }
      ],
      // Meshing gear trains (Phase 7): Laser target activation spins the gears,
      // which winch open the blocked West Gate & East Gate!
      gearTrains: [
        {
          id: "west-train",
          linkedTargetId: "target-a",
          gateIds: ["west-gate", "east-shutter"],
          accent: "#ff9b42",
          speed: 1.85,
          winchAnchor: { x: 438, y: 562 },
          gears: [
            { x: 280, y: 318, radius: 30, teeth: 14, color: "#d9923f", spokes: 5 },
            { x: 326, y: 352, radius: 24, teeth: 12, color: "#9da9be", spokes: 4 },
            { x: 374, y: 382, radius: 28, teeth: 12, color: "#d9a441", spokes: 5 }
          ]
        },
        {
          id: "east-train",
          linkedTargetId: "target-b",
          gateId: "east-gate",
          accent: "#4ecdc4",
          speed: 1.85,
          winchAnchor: { x: 1162, y: 562 },
          gears: [
            { x: 1320, y: 318, radius: 30, teeth: 14, color: "#4ecdc4", spokes: 5 },
            { x: 1274, y: 352, radius: 24, teeth: 12, color: "#9da9be", spokes: 4 },
            { x: 1226, y: 382, radius: 28, teeth: 12, color: "#d9a441", spokes: 5 }
          ]
        }
      ],
      puzzle: {
        targets: [
          {
            id: "target-a",
            label: "TARGET A",
            x: 280,
            y: 250,
            radius: 28,
            chargeTime: 0.55,
            accent: "#ff9b42",
            conduit: [
              { x: 280, y: 278 },
              { x: 280, y: 528 },
              { x: 484, y: 528 },
              { x: 484, y: 750 },
              { x: 1456, y: 750 },
              { x: 1456, y: 638 }
            ],
            // Visible brass power link connecting Puzzle 1 (A) directly to East Shutter!
            extraConduit: [
              { x: 484, y: 528 },
              { x: 1091, y: 528 },
              { x: 1091, y: 498 }
            ]
          },
          {
            id: "target-b",
            label: "TARGET B",
            x: 1320,
            y: 250,
            radius: 28,
            chargeTime: 0.55,
            accent: "#4ecdc4",
            conduit: [
              { x: 1320, y: 278 },
              { x: 1320, y: 534 },
              { x: 1482, y: 534 },
              { x: 1482, y: 638 }
            ]
          }
        ],
        exit: { x: 1426, y: 638, w: 84, h: 130 }
      },
      players: [
        { ...PLAYER_TEMPLATES.p1, startX: 205, startY: 768, facing: 1 },
        { ...PLAYER_TEMPLATES.p2, startX: 1300, startY: 768, facing: -1 }
      ]
    },

    // =========================================================================
    // LEVEL 3 — Underground Forge (Phase 9: Lava Pits, Chasms & Moving Platforms!)
    // =========================================================================
    {
      id: 3,
      shortName: "L3",
      title: "Underground Forge",
      subtitle: "LEVEL 3 · PHASE 9",
      theme: "underground",
      timeLimit: 60, // seconds (Phase 12 timed Underground Forge challenge!)
      world: {
        width: 1600,
        height: 900,
        floorY: 744,       // Nominal basalt ledge surface height
        leftWall: 64,
        rightWall: 1536,
        ceilingY: 76,
        gridSize: 100,
        // Split basalt rock floor creating TWO deep volcanic chasms!
        floorSegments: [
          { x: 0, y: 744, w: 388, h: 156 },     // West Basalt Ledge
          { x: 672, y: 716, w: 256, h: 184 },   // Center Obsidian Island
          { x: 1212, y: 744, w: 388, h: 156 }   // East Basalt Ledge
        ],
        // Lethal molten lava pits inside the chasms
        lavaPits: [
          { id: "west-lava", label: "LAVA CHASM", x: 388, y: 832, w: 284 },
          { id: "east-lava", label: "LAVA CHASM", x: 928, y: 832, w: 284 }
        ]
      },
      physics: SHARED_PHYSICS,
      background: {
        forgeGlow: { x: 224, y: 585, radius: 340 },
        eastForgeGlow: { x: 1376, y: 585, radius: 310 },
        emberOrigin: { x: 530, y: 820, spreadX: 240 },
        eastEmberOrigin: { x: 1070, y: 820, spreadX: 240 },
        lanterns: [
          { x: 270, y: 170, radius: 175 },
          { x: 650, y: 160, radius: 170 },
          { x: 950, y: 160, radius: 170 },
          { x: 1330, y: 170, radius: 175 }
        ]
      },
      // Subtle volcanic ash draft sweeping high over the center chasm
      charcoalDrafts: [
        { id: "l3-draft-c", x: 800, y: 396, w: 150, h: 86, damagePerTick: 10, tickInterval: 0.45, motion: { axis: "x", range: 260, speed: 0.72, phase: 0 } }
      ],
      platforms: [
        // --- Laser-Powered Bridges across BOTH lava chasms (Phase 10) ---
        { id: "west-bridge-plat", label: "Laser Bridge W", x: 388, y: 728, w: 284, h: 14, type: "inactiveBridge", style: "laserBridge" },
        { id: "east-bridge-plat", label: "Laser Bridge E", x: 928, y: 728, w: 284, h: 14, type: "inactiveBridge", style: "laserBridge" },

        // --- Moving Platforms across the lava chasms & up to upper galleries! ---
        {
          id: "west-ferry",
          label: "Lava Ferry W",
          x: 471,
          y: 656,
          w: 118,
          h: 20,
          type: "oneWay",
          style: "moving",
          motion: { axis: "x", range: 76, speed: 1.15, phase: 0 }
        },
        {
          id: "east-ferry",
          label: "Lava Ferry E",
          x: 1011,
          y: 656,
          w: 118,
          h: 20,
          type: "oneWay",
          style: "moving",
          motion: { axis: "x", range: 76, speed: 1.15, phase: Math.PI }
        },
        {
          id: "west-elevator",
          label: "Forge Lift W",
          x: 136,
          y: 576,
          w: 122,
          h: 18,
          type: "oneWay",
          style: "moving",
          motion: { axis: "y", range: 78, speed: 1.05, phase: 0 }
        },
        {
          id: "east-elevator",
          label: "Forge Lift E",
          x: 1230,
          y: 576,
          w: 118,
          h: 18,
          type: "oneWay",
          style: "moving",
          motion: { axis: "y", range: 78, speed: 1.05, phase: Math.PI }
        },

        // --- Twin suspended magma baffles + connected shutter ---
        { id: "v-west-baffle", label: "Basalt Baffle", x: 520, y: 210, w: 34, h: 186, type: "solid", style: "baffle" },
        { id: "v-east-baffle", label: "Basalt Baffle", x: 1046, y: 210, w: 34, h: 186, type: "solid", style: "baffle" },
        { id: "v-east-shutter", label: "Vault Shutter", badge: "LINKED: A", x: 1050, y: 396, w: 26, h: 104, type: "solid", style: "gearGate", linkedTargetId: "v-target-a", accent: "#ff9b42" },

        // --- Static basalt & iron ledges ---
        { id: "v-west-loft", label: "West Loft", x: 240, y: 486, w: 150, h: 18, type: "oneWay", style: "iron" },
        { id: "v-center-mid", label: "Magma Step", x: 724, y: 608, w: 152, h: 18, type: "oneWay", style: "iron" },
        { id: "v-center-deck", label: "Theodolite Deck", x: 688, y: 500, w: 224, h: 22, type: "oneWay", style: "timber" },
        { id: "v-east-loft", label: "East Loft", x: 1210, y: 486, w: 150, h: 18, type: "oneWay", style: "iron" },

        // --- Blocked Vault Gate guarding the Exit Door until Target B spins it open! ---
        { id: "v-exit-lintel", label: "Vault Lintel", x: 1368, y: 544, w: 36, h: 68, type: "solid", style: "wall" },
        { id: "v-exit-gate", label: "Vault Gate", x: 1368, y: 612, w: 36, h: 132, type: "solid", style: "gearGate", linkedTargetId: "v-target-b", accent: "#4ecdc4" }
      ],
      theodolite: {
        baseX: 800,
        baseY: 500,
        pivotHeight: 56,     // Optical pivot at (800, 444)
        lensOffset: 34,
        defaultAngleDeg: 180,
        rotateSpeedDeg: 86,
        fineMultiplier: 0.25,
        laserOn: true,
        maxRange: 1900,
        maxBounces: 6,
        ceilingY: 76,
        color: "#4ecdc4",
        coreColor: "#eaffff",
        controls: {
          rotateCCW: ["KeyQ"],
          rotateCW: ["KeyE"],
          fine: ["ShiftLeft", "ShiftRight"],
          toggleLaser: ["KeyF"]
        }
      },
      mirrors: [
        { id: "v-mirror-1", label: "M1", x: 300, y: 444, angleDeg: 120, length: 90 },
        { id: "v-mirror-2", label: "M2", x: 1300, y: 444, angleDeg: 60, length: 90 }
      ],
      // Connected 3-station meshing gear system (Phase 11):
      // Activate gears strictly in sequence 1 → 2 (moving!) → 3!
      gearTrains: [
        {
          id: "v-west-train",
          linkedTargetId: "v-target-a",
          gateIds: ["v-east-shutter"],
          accent: "#ff9b42",
          speed: 2.0,
          gears: [
            { x: 300, y: 294, radius: 30, teeth: 14, color: "#d9923f", spokes: 5 },
            { x: 348, y: 326, radius: 24, teeth: 12, color: "#9da9be", spokes: 4 },
            { x: 398, y: 356, radius: 28, teeth: 12, color: "#d9a441", spokes: 5 }
          ]
        },
        {
          id: "v-center-train",
          linkedTargetId: "v-target-seq2",
          followTargetId: "v-target-seq2",
          accent: "#ffd166",
          speed: 2.2,
          gears: [
            { x: 752, y: 136, radius: 22, teeth: 10, color: "#d9a441", spokes: 4 },
            { x: 800, y: 136, radius: 26, teeth: 12, color: "#ffd166", spokes: 4 },
            { x: 848, y: 136, radius: 22, teeth: 10, color: "#a0aec4", spokes: 4 }
          ]
        },
        {
          id: "v-east-train",
          linkedTargetId: "v-target-b",
          gateIds: ["v-exit-gate"],
          accent: "#4ecdc4",
          speed: 2.0,
          winchAnchor: { x: 1386, y: 538 },
          gears: [
            { x: 1300, y: 294, radius: 30, teeth: 14, color: "#4ecdc4", spokes: 5 },
            { x: 1252, y: 326, radius: 24, teeth: 12, color: "#9da9be", spokes: 4 },
            { x: 1202, y: 356, radius: 28, teeth: 12, color: "#d9a441", spokes: 5 }
          ]
        }
      ],
      // Laser-Powered Hard-Light Bridges (Phase 10)
      // Activate by aiming theodolite directly at each bridge emitter OR solving TARGET A / B!
      laserBridges: [
        {
          id: "west-bridge",
          platformId: "west-bridge-plat",
          shortLabel: "BRIDGE W",
          linkedTargetId: "v-target-a",
          x: 388,
          y: 728,
          w: 284,
          h: 14,
          growFrom: "right",
          color: "#ff9b42",
          chargeTime: 0.45,
          emitter: { x: 678, y: 696, radius: 18 }
        },
        {
          id: "east-bridge",
          platformId: "east-bridge-plat",
          shortLabel: "BRIDGE E",
          linkedTargetId: "v-target-b",
          x: 928,
          y: 728,
          w: 284,
          h: 14,
          growFrom: "left",
          color: "#4ecdc4",
          chargeTime: 0.45,
          emitter: { x: 922, y: 696, radius: 18 }
        }
      ],
      puzzle: {
        enforceSequence: true,
        targets: [
          {
            id: "v-target-a",
            order: 1,
            label: "SEQ 1",
            x: 300,
            y: 224,
            radius: 26,
            chargeTime: 0.5,
            accent: "#ff9b42",
            conduit: [
              { x: 300, y: 250 },
              { x: 300, y: 396 },
              { x: 1063, y: 396 }
            ],
            extraConduit: [
              { x: 300, y: 198 },
              { x: 300, y: 150 },
              { x: 800, y: 150 },
              { x: 800, y: 164 }
            ]
          },
          {
            id: "v-target-seq2",
            order: 2,
            label: "SEQ 2",
            x: 800,
            y: 192,
            radius: 26,
            chargeTime: 0.45,
            accent: "#ffd166",
            motion: { axis: "x", range: 52, speed: 0.9, phase: 0 },
            conduit: [
              { x: 800, y: 150 },
              { x: 1300, y: 150 },
              { x: 1300, y: 198 }
            ]
          },
          {
            id: "v-target-b",
            order: 3,
            label: "SEQ 3",
            x: 1300,
            y: 224,
            radius: 26,
            chargeTime: 0.5,
            accent: "#4ecdc4",
            conduit: [
              { x: 1300, y: 250 },
              { x: 1300, y: 518 },
              { x: 1468, y: 518 },
              { x: 1468, y: 614 }
            ]
          }
        ],
        exit: { x: 1426, y: 614, w: 84, h: 130 }
      },
      players: [
        { ...PLAYER_TEMPLATES.p1, startX: 112, startY: 744, facing: 1 },
        { ...PLAYER_TEMPLATES.p2, startX: 1280, startY: 744, facing: -1 }
      ]
    },

    // =========================================================================
    // LEVEL 4 — Dark Mechanical Chamber (Phase 13: Fire Traps, Moving Obstacles & 3 Areas)
    // =========================================================================
    {
      id: 4,
      shortName: "L4",
      title: "Dark Mechanical Chamber",
      subtitle: "LEVEL 4 · PHASE 13",
      theme: "mechanical",
      timeLimit: 90, // seconds
      world: {
        width: 1600,
        height: 900,
        floorY: 768,
        leftWall: 64,
        rightWall: 1536,
        ceilingY: 72,
        gridSize: 100
      },
      physics: SHARED_PHYSICS,
      background: {
        forgeGlow: { x: 280, y: 740, radius: 220 },
        emberOrigin: { x: 800, y: 750, spreadX: 640 },
        lanterns: [
          { x: 280, y: 150, radius: 155 },
          { x: 800, y: 140, radius: 165 },
          { x: 1320, y: 150, radius: 155 }
        ]
      },
      // Cyclic fire traps with clear IDLE → WARNING → ACTIVE telegraphing!
      fireTraps: [
        { id: "fire-w1", x: 196, y: 768, w: 62, height: 118, idleTime: 1.5, warnTime: 0.65, activeTime: 1.15, phaseOffset: 0 },
        { id: "fire-c1", x: 604, y: 768, w: 62, height: 124, idleTime: 1.4, warnTime: 0.65, activeTime: 1.2, phaseOffset: 0.8 },
        { id: "fire-c2", x: 934, y: 768, w: 62, height: 124, idleTime: 1.4, warnTime: 0.65, activeTime: 1.2, phaseOffset: 2.4 },
        { id: "fire-e1", x: 1152, y: 768, w: 62, height: 118, idleTime: 1.5, warnTime: 0.65, activeTime: 1.15, phaseOffset: 1.2 }
      ],
      // Moving mechanical hazard pistons & sliding rams
      movingObstacles: [
        {
          id: "obs-west-piston",
          label: "Piston W",
          x: 356,
          y: 620,
          w: 58,
          h: 58,
          motion: { axis: "y", range: 78, speed: 1.55, phase: 0 }
        },
        {
          id: "obs-center-ram",
          label: "Hazard Ram",
          x: 764,
          y: 650,
          w: 72,
          h: 48,
          motion: { axis: "x", range: 112, speed: 1.4, phase: 0 }
        },
        {
          id: "obs-east-piston",
          label: "Piston E",
          x: 1308,
          y: 616,
          w: 58,
          h: 58,
          motion: { axis: "y", range: 78, speed: 1.55, phase: Math.PI }
        }
      ],
      // Moving Charcoal Smoke Draft hazards (Phase 15: Dangerous Charcoal Draft!)
      charcoalDrafts: [
        { id: "draft-west", x: 270, y: 540, w: 138, h: 92, damagePerTick: 12, tickInterval: 0.42, motion: { axis: "x", range: 112, speed: 0.92, phase: 0 } },
        { id: "draft-core", x: 800, y: 398, w: 154, h: 90, damagePerTick: 12, tickInterval: 0.42, motion: { axis: "x", range: 185, speed: 0.82, phase: 1.4 } },
        { id: "draft-east", x: 1290, y: 544, w: 138, h: 92, damagePerTick: 12, tickInterval: 0.42, motion: { axis: "x", range: 116, speed: 0.88, phase: Math.PI } }
      ],
      platforms: [
        // --- Area I / II / III bulkhead lintels + gear-driven gates ---
        { id: "m-west-lintel", label: "Bulkhead W", x: 492, y: 568, w: 36, h: 68, type: "solid", style: "wall" },
        { id: "m-west-gate", label: "Bay I Gate", x: 492, y: 636, w: 36, h: 132, type: "solid", style: "gearGate", linkedTargetId: "m-target-1", accent: "#ff9b42" },
        { id: "m-east-lintel", label: "Bulkhead E", x: 1074, y: 568, w: 36, h: 68, type: "solid", style: "wall" },
        { id: "m-east-gate", label: "Vault Gate", x: 1074, y: 636, w: 36, h: 132, type: "solid", style: "gearGate", linkedTargetId: "m-target-3", accent: "#4ecdc4" },

        // --- Suspended steel baffles ---
        { id: "m-west-baffle", label: "Steel Baffle", x: 492, y: 210, w: 36, h: 186, type: "solid", style: "baffle" },
        { id: "m-east-baffle", label: "Steel Baffle", x: 1074, y: 210, w: 36, h: 186, type: "solid", style: "baffle" },

        // --- Area I (Piston Bay) platforms ---
        { id: "m-w-step", label: "Bay Step", x: 108, y: 668, w: 158, h: 18, type: "oneWay", style: "iron" },
        { id: "m-w-cat", label: "Piston Deck", x: 258, y: 572, w: 170, h: 18, type: "oneWay", style: "iron" },
        { id: "m-w-loft", label: "Bay Loft", x: 118, y: 478, w: 172, h: 18, type: "oneWay", style: "timber" },

        // --- Area II (Clockwork Core) platforms ---
        { id: "m-c-left", label: "Core Ledge W", x: 556, y: 604, w: 136, h: 18, type: "oneWay", style: "iron" },
        { id: "m-c-right", label: "Core Ledge E", x: 908, y: 604, w: 136, h: 18, type: "oneWay", style: "iron" },
        { id: "m-c-deck", label: "Theodolite Deck", x: 688, y: 506, w: 224, h: 22, type: "oneWay", style: "timber" },

        // --- Area III (Furnace Vault) platforms + moving lift ---
        { id: "m-e-lift", label: "Vault Lift", x: 1188, y: 590, w: 114, h: 18, type: "oneWay", style: "moving", motion: { axis: "y", range: 76, speed: 1.15, phase: 0 } },
        { id: "m-e-loft", label: "Vault Loft", x: 1152, y: 478, w: 162, h: 18, type: "oneWay", style: "iron" },

        // --- Final Exit Door blocker inside Area III ---
        { id: "m-exit-lintel", label: "Exit Lintel", x: 1372, y: 568, w: 34, h: 68, type: "solid", style: "wall" },
        { id: "m-exit-gate", label: "Exit Gate", x: 1372, y: 636, w: 34, h: 132, type: "solid", style: "gearGate", linkedTargetId: "m-target-3", accent: "#4ecdc4" }
      ],
      theodolite: {
        id: "t1",
        label: "T1",
        baseX: 800,
        baseY: 506,
        pivotHeight: 56,     // Optical pivot at (800, 450)
        lensOffset: 34,
        defaultAngleDeg: 90, // Aims straight up toward AREA II moving target!
        rotateSpeedDeg: 90,
        fineMultiplier: 0.25,
        laserOn: true,
        maxRange: 1900,
        maxBounces: 6,
        ceilingY: 72,
        color: "#4ecdc4",
        coreColor: "#eaffff",
        controls: {
          rotateCCW: ["KeyQ"],
          rotateCW: ["KeyE"],
          fine: ["ShiftLeft", "ShiftRight"],
          toggleLaser: ["KeyF"]
        }
      },
      // Additional simultaneous laser sources (Phase 14: Multiple Laser Paths!)
      extraLasers: [
        {
          id: "s1",
          label: "S1",
          isAuxiliary: true,
          baseX: 84,
          baseY: 520,
          lensOffset: 24,
          defaultAngleDeg: 0,    // Fires East into Mirror M1!
          rotateSpeedDeg: 78,
          fineMultiplier: 0.25,
          laserOn: true,
          maxRange: 1900,
          maxBounces: 6,
          ceilingY: 72,
          color: "#ff9b42",      // Distinct amber West laser path
          coreColor: "#fff4d6",
          controls: {
            rotateCCW: ["KeyQ"],
            rotateCW: ["KeyE"],
            fine: ["ShiftLeft", "ShiftRight"],
            toggleLaser: ["KeyF"]
          }
        },
        {
          id: "s2",
          label: "S2",
          isAuxiliary: true,
          baseX: 1516,
          baseY: 520,
          lensOffset: 24,
          defaultAngleDeg: 180,  // Fires West into Mirror M2!
          rotateSpeedDeg: 78,
          fineMultiplier: 0.25,
          laserOn: true,
          maxRange: 1900,
          maxBounces: 6,
          ceilingY: 72,
          color: "#c77dff",      // Distinct violet East laser path
          coreColor: "#f7ebff",
          controls: {
            rotateCCW: ["KeyQ"],
            rotateCW: ["KeyE"],
            fine: ["ShiftLeft", "ShiftRight"],
            toggleLaser: ["KeyF"]
          }
        }
      ],
      // 4 movable & rotatable mirrors to route multiple laser paths!
      // Solution: M1 -> 45° (S1 bounces UP into AREA I)
      //           M2 -> 135° (S2 bounces UP into AREA III)
      //           T1 -> ~90° N (hits AREA II) — ALL 3 active TOGETHER!
      mirrors: [
        { id: "m-mirror-1", label: "M1", x: 280, y: 520, angleDeg: 58, length: 90 },
        { id: "m-mirror-2", label: "M2", x: 1320, y: 520, angleDeg: 122, length: 90 },
        { id: "m-mirror-3", label: "M3", x: 568, y: 428, angleDeg: 135, length: 78 },
        { id: "m-mirror-4", label: "M4", x: 1032, y: 428, angleDeg: 45, length: 78 }
      ],
      gearTrains: [
        {
          id: "m-west-train",
          linkedTargetId: "m-target-1",
          gateIds: ["m-west-gate"],
          accent: "#ff9b42",
          speed: 2.1,
          winchAnchor: { x: 510, y: 562 },
          gears: [
            { x: 280, y: 290, radius: 30, teeth: 14, color: "#d9923f", spokes: 5 },
            { x: 328, y: 322, radius: 24, teeth: 12, color: "#9da9be", spokes: 4 },
            { x: 378, y: 352, radius: 28, teeth: 12, color: "#d9a441", spokes: 5 }
          ]
        },
        {
          id: "m-center-train",
          linkedTargetId: "m-target-2",
          followTargetId: "m-target-2",
          accent: "#ffd166",
          speed: 2.35,
          gears: [
            { x: 752, y: 136, radius: 22, teeth: 10, color: "#d9a441", spokes: 4 },
            { x: 800, y: 136, radius: 26, teeth: 12, color: "#ffd166", spokes: 4 },
            { x: 848, y: 136, radius: 22, teeth: 10, color: "#a0aec4", spokes: 4 }
          ]
        },
        {
          id: "m-east-train",
          linkedTargetId: "m-target-3",
          gateIds: ["m-east-gate", "m-exit-gate"],
          accent: "#c77dff",
          speed: 2.1,
          winchAnchor: { x: 1092, y: 562 },
          gears: [
            { x: 1320, y: 290, radius: 30, teeth: 14, color: "#c77dff", spokes: 5 },
            { x: 1272, y: 322, radius: 24, teeth: 12, color: "#9da9be", spokes: 4 },
            { x: 1222, y: 352, radius: 28, teeth: 12, color: "#d9a441", spokes: 5 }
          ]
        }
      ],
      puzzle: {
        requireSimultaneous: true,
        targets: [
          {
            id: "m-target-1",
            order: 1,
            label: "AREA I",
            x: 280,
            y: 214,
            radius: 26,
            chargeTime: 0.45,
            accent: "#ff9b42",
            conduit: [
              { x: 280, y: 240 },
              { x: 280, y: 396 },
              { x: 510, y: 396 },
              { x: 510, y: 562 }
            ]
          },
          {
            id: "m-target-2",
            order: 2,
            label: "AREA II",
            x: 800,
            y: 192,
            radius: 28,
            chargeTime: 0.45,
            accent: "#4ecdc4",
            motion: { axis: "x", range: 26, speed: 0.72, phase: 0 },
            conduit: [
              { x: 800, y: 150 },
              { x: 1320, y: 150 },
              { x: 1320, y: 188 }
            ]
          },
          {
            id: "m-target-3",
            order: 3,
            label: "AREA III",
            x: 1320,
            y: 214,
            radius: 26,
            chargeTime: 0.45,
            accent: "#c77dff",
            conduit: [
              { x: 1320, y: 240 },
              { x: 1320, y: 528 },
              { x: 1468, y: 528 },
              { x: 1468, y: 638 }
            ]
          }
        ],
        exit: { x: 1426, y: 638, w: 84, h: 130 }
      },
      players: [
        { ...PLAYER_TEMPLATES.p1, startX: 116, startY: 768, facing: 1 },
        { ...PLAYER_TEMPLATES.p2, startX: 1216, startY: 768, facing: -1 }
      ]
    },

    // =========================================================================
    // LEVEL 5 — The Final Blacksmith Chamber (Phase 17: Grand Final Challenge!)
    // Large 1800×1012 cathedral-forge combining EVERY game mechanic across 4
    // connected puzzle sections:
    //   - 3 Laser Sources (T1 teal, S1 amber, S2 violet) + 4 Movable Mirrors
    //   - 2 Deep Lava Chasms + 2 Laser-Powered Hard-Light Bridges
    //   - 3 Sequential Moving Gear Trains (1 → 2 → 3; wrong order resets!)
    //   - Linked Laser Shutter + Vault Exit Gate + Solid Anvil & Coal Obstacles
    //   - 2 Moving Lava Ferries + 1 Vertical Forge Lift (rider carry physics)
    //   - 3 Cyclic Fire Traps + 3 Moving Piston/Ram Obstacles
    //   - 2 Moving Charcoal Smoke Drafts + Full 100 HP Health & Damage Feedback
    //   - 120s Final Challenge Countdown Timer
    // =========================================================================
    {
      id: 5,
      shortName: "L5",
      title: "Final Blacksmith Chamber",
      subtitle: "LEVEL 5 · PHASE 19 · FINAL PUZZLE",
      theme: "finalChamber",
      timeLimit: 145,
      requireAllMechanisms: true,
      world: {
        width: 1800,
        height: 1012,
        floorY: 856,
        leftWall: 64,
        rightWall: 1736,
        ceilingY: 78,
        gridSize: 100,
        floorSegments: [
          { x: 0, y: 856, w: 460, h: 156 },     // Section I: West Ember Forge
          { x: 760, y: 824, w: 280, h: 188 },   // Section III: Center Clockwork Core
          { x: 1340, y: 856, w: 460, h: 156 }   // Section IV: East Grand Exit
        ],
        lavaPits: [
          { id: "f-west-lava", label: "LAVA CHASM", x: 460, y: 944, w: 300 },
          { id: "f-east-lava", label: "LAVA CHASM", x: 1040, y: 944, w: 300 }
        ]
      },
      physics: SHARED_PHYSICS,
      background: {
        forgeGlow: { x: 228, y: 670, radius: 340 },
        eastForgeGlow: { x: 1572, y: 670, radius: 340 },
        emberOrigin: { x: 900, y: 910, spreadX: 780 },
        lanterns: [
          { x: 260, y: 162, radius: 175 },
          { x: 610, y: 156, radius: 170 },
          { x: 900, y: 150, radius: 180 },
          { x: 1190, y: 156, radius: 170 },
          { x: 1540, y: 162, radius: 175 }
        ]
      },
      // Cyclic floor fire traps flanking the Central Furnace Gate sanctuary
      fireTraps: [
        { id: "f-fire-w", x: 210, y: 856, w: 62, height: 120, idleTime: 1.5, warnTime: 0.65, activeTime: 1.15, phaseOffset: 0 },
        { id: "f-fire-c1", x: 768, y: 824, w: 48, height: 108, idleTime: 1.65, warnTime: 0.65, activeTime: 1.05, phaseOffset: 0.2 },
        { id: "f-fire-c2", x: 984, y: 824, w: 48, height: 108, idleTime: 1.65, warnTime: 0.65, activeTime: 1.05, phaseOffset: 1.5 },
        { id: "f-fire-e", x: 1412, y: 856, w: 62, height: 120, idleTime: 1.5, warnTime: 0.65, activeTime: 1.15, phaseOffset: 1.7 }
      ],
      // Moving mechanical hazard pistons & timed ram in front of the Furnace Gate
      movingObstacles: [
        {
          id: "f-obs-west",
          label: "Piston W",
          x: 344,
          y: 708,
          w: 56,
          h: 56,
          motion: { axis: "y", range: 72, speed: 1.45, phase: 0 }
        },
        {
          id: "f-obs-ram",
          label: "Hazard Ram",
          x: 864,
          y: 762,
          w: 72,
          h: 40,
          motion: { axis: "x", range: 86, speed: 1.25, phase: 0.5 }
        },
        {
          id: "f-obs-east",
          label: "Piston E",
          x: 1490,
          y: 708,
          w: 56,
          h: 56,
          motion: { axis: "y", range: 72, speed: 1.45, phase: Math.PI }
        }
      ],
      // Three billowing charcoal smoke drafts sweeping across the upper sections (Phase 18!)
      charcoalDrafts: [
        { id: "f-draft-w", x: 610, y: 468, w: 150, h: 90, damagePerTick: 10, tickInterval: 0.45, motion: { axis: "x", range: 165, speed: 0.78, phase: 0 } },
        { id: "f-draft-core", x: 900, y: 368, w: 146, h: 86, damagePerTick: 10, tickInterval: 0.45, motion: { axis: "x", range: 195, speed: 0.84, phase: 0.9 } },
        { id: "f-draft-e", x: 1190, y: 468, w: 150, h: 90, damagePerTick: 10, tickInterval: 0.45, motion: { axis: "x", range: 165, speed: 0.78, phase: Math.PI } }
      ],
      platforms: [
        // --- Laser-Powered Hard-Light Bridges across both 300px lava chasms ---
        { id: "f-west-bridge-plat", label: "Laser Bridge W", x: 460, y: 838, w: 300, h: 14, type: "inactiveBridge", style: "laserBridge" },
        { id: "f-east-bridge-plat", label: "Laser Bridge E", x: 1040, y: 838, w: 300, h: 14, type: "inactiveBridge", style: "laserBridge" },

        // --- Solid anvil obstacle block (center lane cleared for Central Furnace Gate!) ---
        { id: "f-anvil-block", label: "Anvil Block", x: 104, y: 774, w: 84, h: 82, type: "solid", style: "anvilBlock" },

        // --- Moving Lava Ferries & Vertical Forge Lift ---
        { id: "f-west-ferry", label: "Lava Ferry W", x: 551, y: 742, w: 118, h: 18, type: "oneWay", style: "moving", motion: { axis: "x", range: 82, speed: 1.12, phase: 0 } },
        { id: "f-east-ferry", label: "Lava Ferry E", x: 1131, y: 742, w: 118, h: 18, type: "oneWay", style: "moving", motion: { axis: "x", range: 82, speed: 1.12, phase: Math.PI } },
        { id: "f-east-lift", label: "Forge Lift E", x: 1364, y: 696, w: 110, h: 18, type: "oneWay", style: "moving", motion: { axis: "y", range: 74, speed: 1.1, phase: 0 } },

        // --- Static stepping catwalks & elevated Theodolite Throne Deck ---
        { id: "f-center-step", label: "Core Step", x: 822, y: 684, w: 156, h: 18, type: "oneWay", style: "iron" },
        { id: "f-center-deck", label: "Theodolite Deck", x: 782, y: 580, w: 236, h: 22, type: "oneWay", style: "timber" },
        { id: "f-west-loft", label: "West Loft", x: 168, y: 560, w: 188, h: 18, type: "oneWay", style: "iron" },
        { id: "f-east-loft", label: "East Loft", x: 1444, y: 560, w: 188, h: 18, type: "oneWay", style: "iron" },

        // --- Suspended steel baffles + linked final shutter ---
        { id: "f-west-baffle", label: "Steel Baffle", x: 540, y: 220, w: 36, h: 196, type: "solid", style: "baffle" },
        { id: "f-east-baffle", label: "Steel Baffle", x: 1224, y: 220, w: 36, h: 196, type: "solid", style: "baffle" },

        // --- Inner vault gate on East island ---
        { id: "f-exit-lintel", label: "Vault Lintel", x: 1562, y: 654, w: 36, h: 68, type: "solid", style: "wall" },
        { id: "f-exit-gate", label: "Vault Gate", x: 1562, y: 722, w: 36, h: 134, type: "solid", style: "gearGate", linkedTargetId: "f-target-4", accent: "#7ef9ee" }
      ],
      theodolite: {
        id: "f-t1",
        label: "T1",
        baseX: 900,
        baseY: 580,
        pivotHeight: 56,     // Optical pivot at (900, 524)
        lensOffset: 34,
        defaultAngleDeg: 142,
        rotateSpeedDeg: 92,
        fineMultiplier: 0.25,
        laserOn: true,
        maxRange: 2100,
        maxBounces: 6,
        ceilingY: 78,
        color: "#4ecdc4",
        coreColor: "#eaffff",
        controls: {
          rotateCCW: ["KeyQ"],
          rotateCW: ["KeyE"],
          fine: ["ShiftLeft", "ShiftRight"],
          toggleLaser: ["KeyF"]
        }
      },
      extraLasers: [
        {
          id: "f-s1",
          label: "S1",
          isAuxiliary: true,
          baseX: 86,
          baseY: 600,
          lensOffset: 24,
          defaultAngleDeg: 0,
          rotateSpeedDeg: 78,
          fineMultiplier: 0.25,
          laserOn: true,
          maxRange: 2100,
          maxBounces: 6,
          ceilingY: 78,
          color: "#ff9b42",
          coreColor: "#fff4d6",
          controls: {
            rotateCCW: ["KeyQ"],
            rotateCW: ["KeyE"],
            fine: ["ShiftLeft", "ShiftRight"],
            toggleLaser: ["KeyF"]
          }
        },
        {
          id: "f-s2",
          label: "S2",
          isAuxiliary: true,
          baseX: 1714,
          baseY: 600,
          lensOffset: 24,
          defaultAngleDeg: 180,
          rotateSpeedDeg: 78,
          fineMultiplier: 0.25,
          laserOn: true,
          maxRange: 2100,
          maxBounces: 6,
          ceilingY: 78,
          color: "#c77dff",
          coreColor: "#f7ebff",
          controls: {
            rotateCCW: ["KeyQ"],
            rotateCW: ["KeyE"],
            fine: ["ShiftLeft", "ShiftRight"],
            toggleLaser: ["KeyF"]
          }
        }
      ],
      mirrors: [
        { id: "f-mirror-1", label: "M1", x: 280, y: 600, angleDeg: 58, length: 92 },
        { id: "f-mirror-2", label: "M2", x: 1520, y: 600, angleDeg: 122, length: 92 },
        // Gear-coupled moving relay mirrors (Phase 18)!
        { id: "f-mirror-3", label: "M3", x: 610, y: 500, angleDeg: 135, length: 82, gearRing: true, motion: { axis: "y", range: 22, speed: 0.95, phase: 0 } },
        { id: "f-mirror-4", label: "M4", x: 1190, y: 500, angleDeg: 56, length: 84, gearRing: true, motion: { axis: "y", range: 20, speed: 0.9, phase: Math.PI } }
      ],
      laserBridges: [
        {
          id: "f-west-bridge",
          platformId: "f-west-bridge-plat",
          shortLabel: "BRIDGE W",
          linkedTargetId: "f-target-1",
          x: 460,
          y: 838,
          w: 300,
          h: 14,
          growFrom: "right",
          color: "#ff9b42",
          chargeTime: 0.45,
          emitter: { x: 766, y: 804, radius: 18 }
        },
        {
          id: "f-east-bridge",
          platformId: "f-east-bridge-plat",
          shortLabel: "BRIDGE E",
          linkedTargetId: "f-target-3",
          x: 1040,
          y: 838,
          w: 300,
          h: 14,
          growFrom: "left",
          color: "#c77dff",
          chargeTime: 0.45,
          emitter: { x: 1034, y: 804, radius: 18 }
        }
      ],
      gearTrains: [
        {
          id: "f-west-train",
          linkedTargetId: "f-target-1",
          accent: "#ff9b42",
          speed: 2.2,
          gears: [
            { x: 280, y: 314, radius: 30, teeth: 14, color: "#d9923f", spokes: 5 },
            { x: 328, y: 346, radius: 24, teeth: 12, color: "#9da9be", spokes: 4 },
            { x: 378, y: 376, radius: 28, teeth: 12, color: "#d9a441", spokes: 5 }
          ]
        },
        {
          id: "f-center-train",
          linkedTargetId: "f-target-2",
          followTargetId: "f-target-2",
          accent: "#ffd166",
          speed: 2.4,
          gears: [
            { x: 852, y: 152, radius: 22, teeth: 10, color: "#d9a441", spokes: 4 },
            { x: 900, y: 152, radius: 26, teeth: 12, color: "#ffd166", spokes: 4 },
            { x: 948, y: 152, radius: 22, teeth: 10, color: "#a0aec4", spokes: 4 }
          ]
        },
        {
          id: "f-east-train",
          linkedTargetId: "f-target-3",
          accent: "#c77dff",
          speed: 2.2,
          gears: [
            { x: 1520, y: 314, radius: 30, teeth: 14, color: "#c77dff", spokes: 5 },
            { x: 1472, y: 346, radius: 24, teeth: 12, color: "#9da9be", spokes: 4 },
            { x: 1422, y: 376, radius: 28, teeth: 12, color: "#d9a441", spokes: 5 }
          ]
        },
        {
          id: "f-seal-train",
          linkedTargetId: "f-target-4",
          gateIds: ["f-exit-gate"],
          accent: "#7ef9ee",
          speed: 2.5,
          winchAnchor: { x: 1580, y: 648 },
          gears: [
            { x: 1190, y: 206, radius: 24, teeth: 12, color: "#7ef9ee", spokes: 4 },
            { x: 1236, y: 206, radius: 22, teeth: 10, color: "#d9a441", spokes: 4 }
          ]
        }
      ],
      puzzle: {
        enforceSequence: true,
        targets: [
          {
            id: "f-target-1",
            order: 1,
            label: "SEQ 1",
            x: 280,
            y: 236,
            radius: 28,
            chargeTime: 0.45,
            accent: "#ff9b42",
            conduit: [
              { x: 280, y: 264 },
              { x: 280, y: 424 },
              { x: 460, y: 424 },
              { x: 460, y: 838 }
            ],
            extraConduit: [
              { x: 280, y: 208 },
              { x: 280, y: 162 },
              { x: 900, y: 162 },
              { x: 900, y: 182 }
            ]
          },
          {
            id: "f-target-2",
            order: 2,
            label: "SEQ 2",
            x: 900,
            y: 210,
            radius: 28,
            chargeTime: 0.45,
            accent: "#ffd166",
            motion: { axis: "x", range: 48, speed: 0.92, phase: 0 },
            conduit: [
              { x: 900, y: 162 },
              { x: 1520, y: 162 },
              { x: 1520, y: 208 }
            ]
          },
          {
            id: "f-target-3",
            order: 3,
            label: "SEQ 3",
            x: 1520,
            y: 236,
            radius: 28,
            chargeTime: 0.45,
            accent: "#c77dff",
            conduit: [
              { x: 1520, y: 264 },
              { x: 1520, y: 424 },
              { x: 1340, y: 424 },
              { x: 1340, y: 838 }
            ],
            extraConduit: [
              { x: 1520, y: 208 },
              { x: 1520, y: 180 },
              { x: 1190, y: 180 },
              { x: 1190, y: 262 }
            ]
          },
          {
            id: "f-target-4",
            order: 4,
            label: "SEAL 4",
            x: 1190,
            y: 290,
            radius: 28,
            chargeTime: 0.45,
            accent: "#7ef9ee",
            conduit: [
              { x: 1190, y: 318 },
              { x: 1190, y: 424 },
              { x: 900, y: 424 },
              { x: 900, y: 678 }
            ],
            extraConduit: [
              { x: 1190, y: 424 },
              { x: 1580, y: 424 },
              { x: 1580, y: 654 }
            ]
          }
        ],
        // Grand Central Furnace Gate — opens only after ALL 4 steps, gears & bridges activate!
        exit: {
          x: 846,
          y: 678,
          w: 108,
          h: 146,
          isFurnace: true,
          lockedLabel: "FURNACE GATE",
          openLabel: "FURNACE OPEN"
        }
      },
      players: [
        { ...PLAYER_TEMPLATES.p1, startX: 138, startY: 774, facing: 1 },
        { ...PLAYER_TEMPLATES.p2, startX: 1390, startY: 856, facing: -1 }
      ]
    }
  ];

  window.EmberGame = window.EmberGame || {};
  window.EmberGame.levels = LEVELS;
  window.EmberGame.config = LEVELS[0];
})();
