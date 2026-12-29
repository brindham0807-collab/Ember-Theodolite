/**
 * Blacksmith Room Background Renderer
 *
 * Pre-renders the static layered workshop room onto an offscreen canvas once
 * for smooth 60 FPS performance, then layers live atmospheric animation on top:
 *   - Flickering forge coals & flames
 *   - Rising glowing ember particles & soft smoke wisps
 *   - Swaying lantern halos & warm/cool lighting contrast
 *   - Drifting dust motes & shimmering quench-barrel water
 */
(function () {
  "use strict";

  function seededRandom(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  class BlacksmithBackground {
    constructor(level) {
      this.config = level;
      this.world = level.world;
      this.theme = level.theme || "workshop";
      this.time = 0;

      // Static room baked into an offscreen buffer
      this.staticLayer = document.createElement("canvas");
      this.staticLayer.width = this.world.width;
      this.staticLayer.height = this.world.height;
      const bCtx = this.staticLayer.getContext("2d");
      if (this.theme === "foundry") {
        this.bakeGrandFoundry(bCtx);
      } else if (this.theme === "underground") {
        this.bakeUndergroundForge(bCtx);
      } else if (this.theme === "mechanical") {
        this.bakeMechanicalChamber(bCtx);
      } else if (this.theme === "finalChamber") {
        this.bakeFinalChamber(bCtx);
      } else {
        this.bakeStaticRoom(bCtx);
      }

      // Live ambient particle pools
      this.embers = [];
      this.smoke = [];
      this.dust = [];
      this.initParticles();
    }

    initParticles() {
      const origin = this.config.background.emberOrigin;

      for (let i = 0; i < 36; i += 1) {
        this.embers.push(this.createEmber(true));
      }

      for (let i = 0; i < 16; i += 1) {
        this.smoke.push({
          x: origin.x + (Math.random() - 0.5) * 90,
          y: origin.y - 60 + Math.random() * 50,
          radius: 18 + Math.random() * 24,
          vy: 22 + Math.random() * 18,
          drift: (Math.random() - 0.5) * 14,
          alpha: 0.05 + Math.random() * 0.08,
          life: Math.random()
        });
      }

      for (let i = 0; i < 42; i += 1) {
        this.dust.push({
          x: Math.random() * this.world.width,
          y: 60 + Math.random() * (this.world.floorY - 70),
          vx: 4 + Math.random() * 10,
          vy: (Math.random() - 0.5) * 6,
          size: 0.8 + Math.random() * 1.9,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.14 + Math.random() * 0.28
        });
      }
    }

    createEmber(randomizeAge) {
      const origin = this.config.background.emberOrigin;
      const topLimit = origin.y - 210;
      return {
        x: origin.x + (Math.random() - 0.5) * origin.spreadX,
        y: randomizeAge ? topLimit + Math.random() * 220 : origin.y + Math.random() * 18,
        vx: (Math.random() - 0.5) * 32,
        vy: 38 + Math.random() * 78,
        size: 1.4 + Math.random() * 2.6,
        life: randomizeAge ? Math.random() : 0,
        maxLife: 1.4 + Math.random() * 2.2,
        phase: Math.random() * Math.PI * 2
      };
    }

    update(dt) {
      this.time += dt;
      const origin = this.config.background.emberOrigin;

      // Update rising forge embers
      for (let i = 0; i < this.embers.length; i += 1) {
        const e = this.embers[i];
        e.life += dt;
        e.x += (e.vx + Math.sin(this.time * 4 + e.phase) * 18) * dt;
        e.y -= e.vy * dt;

        if (e.life >= e.maxLife || e.y < origin.y - 260) {
          this.embers[i] = this.createEmber(false);
        }
      }

      // Update soft chimney smoke wisps
      for (let i = 0; i < this.smoke.length; i += 1) {
        const s = this.smoke[i];
        s.life += dt * 0.28;
        s.y -= s.vy * dt;
        s.x += (s.drift + Math.sin(this.time + i) * 7) * dt;
        s.radius += dt * 8;
        if (s.life >= 1 || s.y < origin.y - 190) {
          s.x = origin.x + (Math.random() - 0.5) * 86;
          s.y = origin.y - 24 + Math.random() * 20;
          s.radius = 16 + Math.random() * 18;
          s.life = 0;
        }
      }

      // Update floating dust motes
      for (let i = 0; i < this.dust.length; i += 1) {
        const d = this.dust[i];
        d.x += d.vx * dt;
        d.y += (d.vy + Math.sin(this.time * 0.8 + d.phase) * 5) * dt;
        if (d.x > this.world.width + 12) d.x = -12;
        if (d.y < 50) d.y = this.world.floorY - 25;
        if (d.y > this.world.floorY - 12) d.y = 65;
      }
    }

    draw(ctx) {
      // 1. Baked workshop or grand foundry architecture & props
      ctx.drawImage(this.staticLayer, 0, 0);

      // 2. Cool moonlight beam(s) from arched window(s)
      if (this.theme === "foundry") {
        this.drawFoundryMoonBeams(ctx);
      } else if (this.theme === "workshop") {
        this.drawMoonBeam(ctx);
      } else if (this.theme === "mechanical") {
        this.drawMechanicalFlywheels(ctx);
      } else if (this.theme === "finalChamber") {
        this.drawFinalAstrolabe(ctx);
      }

      // 3. Live forge fire(s), coals, smoke, and embers
      if (this.theme === "foundry") {
        this.drawForgeFireAt(ctx, this.config.background.forgeGlow.x, this.world.floorY - 94, 340, 1.15);
        this.drawForgeFireAt(ctx, this.config.background.eastForgeGlow.x, this.world.floorY - 94, 310, 1.05);
      } else if (this.theme === "finalChamber") {
        this.drawForgeFireAt(ctx, this.config.background.forgeGlow.x, this.world.floorY - 102, 340, 1.2);
        this.drawForgeFireAt(ctx, this.config.background.eastForgeGlow.x, this.world.floorY - 102, 340, 1.2);
      } else if (this.theme === "workshop") {
        this.drawForgeFire(ctx);
      }
      if (this.theme !== "underground" && this.theme !== "mechanical" && this.theme !== "finalChamber") {
        this.drawSmoke(ctx);
      }
      this.drawEmbers(ctx);

      // 4. Hanging iron lanterns with subtle sway & warm halos
      this.drawLanterns(ctx);

      // 5. Water shimmer inside quenching barrel (workshop) or molten crucible (foundry)
      if (this.theme === "foundry") {
        this.drawCrucibleGlow(ctx);
      } else if (this.theme === "workshop") {
        this.drawBarrelShimmer(ctx);
      }

      // 6. Floating workshop dust motes
      this.drawDust(ctx);

      // 7. Subtle warm floor light pool(s) from the forge(s)
      if (this.theme === "workshop" || this.theme === "foundry") {
        this.drawForgeFloorBounce(ctx);
      }
      if (this.theme === "foundry") {
        this.drawEastFloorBounce(ctx);
      }
    }

    bakeUndergroundForge(ctx) {
      const { width, height, leftWall, rightWall, ceilingY, floorSegments } = this.world;
      const rand = seededRandom(3319);

      // Deep volcanic cavern gradient
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, "#100c14");
      bg.addColorStop(0.45, "#1e1620");
      bg.addColorStop(0.76, "#2c1718");
      bg.addColorStop(1, "#3b130b");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Distant volcanic rock strata bands
      for (let i = 0; i < 14; i += 1) {
        const y = ceilingY + i * 52;
        ctx.fillStyle = i % 2 === 0 ? "rgba(38, 26, 32, 0.45)" : "rgba(22, 14, 22, 0.45)";
        ctx.beginPath();
        ctx.moveTo(0, y);
        for (let x = 0; x <= width; x += 120) {
          ctx.lineTo(x, y + (rand() - 0.5) * 24);
        }
        ctx.lineTo(width, y + 60);
        ctx.lineTo(0, y + 60);
        ctx.closePath();
        ctx.fill();
      }

      // Distant glowing lava fissures carved into the deep cavern background
      ctx.strokeStyle = "rgba(255, 112, 34, 0.22)";
      ctx.lineWidth = 4;
      [
        [[460, 420], [500, 520], [488, 630], [520, 740]],
        [[1120, 390], [1085, 510], [1106, 620], [1072, 740]]
      ].forEach((pts) => {
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let k = 1; k < pts.length; k += 1) ctx.lineTo(pts[k][0], pts[k][1]);
        ctx.stroke();
      });

      // Heavy iron mining support arches in background
      [388, 672, 928, 1212].forEach((ax) => {
        ctx.fillStyle = "#1d1a22";
        ctx.fillRect(ax - 12, ceilingY, 24, 680);
        ctx.fillStyle = "rgba(255, 140, 50, 0.08)";
        ctx.fillRect(ax - 12, ceilingY, 3, 680);
      });

      // Jagged cave ceiling with hanging basalt stalactites
      ctx.fillStyle = "#120f17";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(width, 0);
      ctx.lineTo(width, ceilingY + 14);
      for (let x = width; x >= 0; x -= 44) {
        const spike = rand() < 0.35 ? 24 + rand() * 38 : rand() * 14;
        ctx.lineTo(x, ceilingY + spike);
      }
      ctx.closePath();
      ctx.fill();

      // Side jagged basalt canyon walls framing playable bounds
      const drawRockWall = (isLeft) => {
        ctx.fillStyle = "#18121a";
        ctx.beginPath();
        if (isLeft) {
          ctx.moveTo(0, 0);
          ctx.lineTo(leftWall - 2, 0);
          for (let y = 0; y <= height; y += 64) {
            ctx.lineTo(leftWall - 2 + (rand() - 0.5) * 6, y);
          }
          ctx.lineTo(0, height);
        } else {
          ctx.moveTo(width, 0);
          ctx.lineTo(rightWall + 2, 0);
          for (let y = 0; y <= height; y += 64) {
            ctx.lineTo(rightWall + 2 + (rand() - 0.5) * 6, y);
          }
          ctx.lineTo(width, height);
        }
        ctx.closePath();
        ctx.fill();
      };
      drawRockWall(true);
      drawRockWall(false);

      // Draw deep basalt rock islands & chasm cliff walls!
      (floorSegments || []).forEach((seg) => {
        // Dark volcanic rock cliff descending down into the magma chasm
        const cliff = ctx.createLinearGradient(0, seg.y, 0, height);
        cliff.addColorStop(0, "#3a3136");
        cliff.addColorStop(0.24, "#281f24");
        cliff.addColorStop(0.7, "#1c1317");
        cliff.addColorStop(1, "#33140c");
        ctx.fillStyle = cliff;
        ctx.fillRect(seg.x, seg.y, seg.w, seg.h);

        // Basalt stone bricks / rock texture across the island face
        ctx.strokeStyle = "rgba(10, 8, 12, 0.52)";
        ctx.lineWidth = 2;
        for (let ry = seg.y + 28; ry < height; ry += 32) {
          ctx.beginPath();
          ctx.moveTo(seg.x, ry);
          ctx.lineTo(seg.x + seg.w, ry);
          ctx.stroke();
        }
        for (let rx = seg.x + 56; rx < seg.x + seg.w; rx += 64) {
          ctx.beginPath();
          ctx.moveTo(rx, seg.y + 8);
          ctx.lineTo(rx + (rand() - 0.5) * 8, height);
          ctx.stroke();
        }

        // Crisp safe walking-surface top slab
        ctx.fillStyle = "#5c504f";
        ctx.fillRect(seg.x, seg.y, seg.w, 8);
        ctx.fillStyle = "rgba(255, 198, 130, 0.28)";
        ctx.fillRect(seg.x, seg.y, seg.w, 2.5);

        // Fiery edge glow from the lava chasms lighting the cliff sides
        if (seg.x > 0) {
          const leftGlow = ctx.createLinearGradient(seg.x, 0, seg.x + 28, 0);
          leftGlow.addColorStop(0, "rgba(255, 122, 34, 0.34)");
          leftGlow.addColorStop(1, "rgba(255, 122, 34, 0)");
          ctx.fillStyle = leftGlow;
          ctx.fillRect(seg.x, seg.y + 8, 28, seg.h - 8);
        }
        if (seg.x + seg.w < width) {
          const rightGlow = ctx.createLinearGradient(seg.x + seg.w, 0, seg.x + seg.w - 28, 0);
          rightGlow.addColorStop(0, "rgba(255, 122, 34, 0.34)");
          rightGlow.addColorStop(1, "rgba(255, 122, 34, 0)");
          ctx.fillStyle = rightGlow;
          ctx.fillRect(seg.x + seg.w - 28, seg.y + 8, 28, seg.h - 8);
        }
      });

      // Dramatic central magma forge arch glow behind center island
      const archGlow = ctx.createRadialGradient(800, 620, 20, 800, 620, 260);
      archGlow.addColorStop(0, "rgba(255, 122, 34, 0.16)");
      archGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = archGlow;
      ctx.fillRect(540, 360, 520, 380);
    }

    bakeMechanicalChamber(ctx) {
      const { width, height, floorY, leftWall, rightWall, ceilingY } = this.world;
      const rand = seededRandom(7741);

      // Brooding dark obsidian-steel vault backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, floorY);
      bg.addColorStop(0, "#090c13");
      bg.addColorStop(0.5, "#131926");
      bg.addColorStop(1, "#0d1018");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, floorY);

      // Riveted steel bulkhead wall panels
      for (let x = leftWall; x < rightWall; x += 120) {
        for (let y = ceilingY; y < floorY; y += 116) {
          const shade = Math.floor(rand() * 10);
          ctx.fillStyle = `rgb(${20 + shade}, ${25 + shade}, ${36 + shade})`;
          ctx.fillRect(x + 2, y + 2, 116, 112);
          ctx.fillStyle = "rgba(180, 210, 255, 0.03)";
          ctx.fillRect(x + 4, y + 4, 112, 3);
          ctx.fillStyle = "#0a0d14";
          ctx.beginPath();
          ctx.arc(x + 10, y + 10, 2, 0, Math.PI * 2);
          ctx.arc(x + 110, y + 10, 2, 0, Math.PI * 2);
          ctx.arc(x + 10, y + 106, 2, 0, Math.PI * 2);
          ctx.arc(x + 110, y + 106, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Cool steel-blue overhead skylight slits casting crisp industrial shafts
      [280, 800, 1320].forEach((sx) => {
        ctx.fillStyle = "rgba(120, 185, 255, 0.14)";
        ctx.fillRect(sx - 56, ceilingY, 112, 12);
        const shaft = ctx.createLinearGradient(sx, ceilingY, sx, floorY * 0.8);
        shaft.addColorStop(0, "rgba(120, 185, 255, 0.1)");
        shaft.addColorStop(1, "rgba(120, 185, 255, 0)");
        ctx.fillStyle = shaft;
        ctx.beginPath();
        ctx.moveTo(sx - 56, ceilingY + 12);
        ctx.lineTo(sx + 56, ceilingY + 12);
        ctx.lineTo(sx + 130, floorY);
        ctx.lineTo(sx - 130, floorY);
        ctx.closePath();
        ctx.fill();
      });

      // Horizontal steel steam pipes spanning the chamber
      [260, 560].forEach((py) => {
        ctx.fillStyle = "#1b212e";
        ctx.fillRect(leftWall, py, rightWall - leftWall, 14);
        ctx.fillStyle = "rgba(255, 220, 180, 0.08)";
        ctx.fillRect(leftWall, py + 1, rightWall - leftWall, 3);
      });

      // Subtle stenciled zone headers defining the 3 Puzzle Areas!
      const areas = [
        { x: 280, label: "AREA I Â· PISTON BAY" },
        { x: 800, label: "AREA II Â· CLOCKWORK CORE" },
        { x: 1320, label: "AREA III Â· FURNACE VAULT" }
      ];
      ctx.font = "800 13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
      ctx.textAlign = "center";
      areas.forEach((a) => {
        ctx.fillStyle = "rgba(217, 164, 65, 0.24)";
        ctx.fillText(a.label, a.x, ceilingY + 34);
      });

      // Vertical heavy bulkhead pillars separating Area I / II / III visually
      [496, 1080].forEach((px) => {
        ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
        ctx.fillRect(px - 6, ceilingY, 44, floorY - ceilingY);
        ctx.fillStyle = "#1c212e";
        ctx.fillRect(px, ceilingY, 32, floorY - ceilingY);
        ctx.fillStyle = "rgba(255, 195, 120, 0.08)";
        ctx.fillRect(px, ceilingY, 3, floorY - ceilingY);
      });

      // Heavy iron ceiling beam & side walls
      ctx.fillStyle = "#0e1118";
      ctx.fillRect(0, 0, width, ceilingY);
      ctx.fillStyle = "#2b3242";
      ctx.fillRect(0, ceilingY - 8, width, 8);
      ctx.fillRect(0, 0, leftWall - 2, floorY);
      ctx.fillRect(rightWall + 2, 0, width - rightWall, floorY);

      // Industrial grated steel floor (supports solid floorSegments over lava chasms for L5!)
      if (this.world.floorSegments && this.world.floorSegments.length > 0) {
        this.world.floorSegments.forEach((seg) => {
          const cliff = ctx.createLinearGradient(0, seg.y, 0, height);
          cliff.addColorStop(0, "#242a38");
          cliff.addColorStop(0.5, "#141822");
          cliff.addColorStop(1, "#2a120c");
          ctx.fillStyle = cliff;
          ctx.fillRect(seg.x, seg.y, seg.w, seg.h);

          // Steel rivets & caution stripe lip on each island
          ctx.fillStyle = "#485266";
          ctx.fillRect(seg.x, seg.y, seg.w, 8);
          ctx.save();
          ctx.beginPath();
          ctx.rect(seg.x, seg.y, seg.w, 8);
          ctx.clip();
          ctx.fillStyle = "rgba(217, 164, 65, 0.42)";
          for (let hx = seg.x; hx < seg.x + seg.w; hx += 28) {
            ctx.beginPath();
            ctx.moveTo(hx, seg.y);
            ctx.lineTo(hx + 12, seg.y);
            ctx.lineTo(hx + 6, seg.y + 8);
            ctx.lineTo(hx - 6, seg.y + 8);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        });
      } else {
        this.drawFloor(ctx, width, height, floorY, rand);
        ctx.save();
        ctx.beginPath();
        ctx.rect(leftWall, floorY, rightWall - leftWall, 8);
        ctx.clip();
        ctx.fillStyle = "#232732";
        ctx.fillRect(leftWall, floorY, rightWall - leftWall, 8);
        ctx.fillStyle = "rgba(217, 164, 65, 0.36)";
        for (let hx = leftWall; hx < rightWall; hx += 28) {
          ctx.beginPath();
          ctx.moveTo(hx, floorY);
          ctx.lineTo(hx + 12, floorY);
          ctx.lineTo(hx + 6, floorY + 8);
          ctx.lineTo(hx - 6, floorY + 8);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
    }

    drawMechanicalFlywheels(ctx) {
      const wheels = [
        { x: 280, y: 420, r: 150, teeth: 18, speed: 0.22 },
        { x: 800, y: 380, r: 190, teeth: 22, speed: -0.18 },
        { x: 1320, y: 420, r: 150, teeth: 18, speed: 0.22 }
      ];
      ctx.save();
      wheels.forEach((w) => {
        ctx.save();
        ctx.translate(w.x, w.y);
        ctx.rotate(this.time * w.speed);
        ctx.strokeStyle = "rgba(78, 96, 128, 0.14)";
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.arc(0, 0, w.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 10;
        for (let i = 0; i < 6; i += 1) {
          const a = (i * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * w.r, Math.sin(a) * w.r);
          ctx.stroke();
        }
        ctx.fillStyle = "rgba(78, 96, 128, 0.14)";
        for (let i = 0; i < w.teeth; i += 1) {
          const a = (i * Math.PI * 2) / w.teeth;
          ctx.save();
          ctx.rotate(a);
          ctx.fillRect(w.r + 6, -7, 16, 14);
          ctx.restore();
        }
        ctx.restore();
      });
      ctx.restore();
    }


    bakeFinalChamber(ctx) {
      const { width, height, floorY, leftWall, rightWall, ceilingY, floorSegments } = this.world;
      const rand = seededRandom(5172);
      const midX = width / 2;

      // Grand gilded obsidian blacksmith cathedral backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, "#0b0d15");
      bg.addColorStop(0.45, "#191c29");
      bg.addColorStop(0.78, "#26171a");
      bg.addColorStop(1, "#3b130a");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Large dressed stone blocks with subtle warm brass mortar glints
      const rowH = 44;
      for (let row = 0; row < Math.ceil(floorY / rowH); row += 1) {
        const y = row * rowH;
        const offset = (row % 2) * 48;
        for (let x = -offset; x < width + 96; x += 96) {
          const t = rand();
          ctx.fillStyle = `rgb(${24 + Math.floor(t * 16)}, ${26 + Math.floor(t * 14)}, ${36 + Math.floor(t * 18)})`;
          ctx.fillRect(x + 2, y + 2, 92, rowH - 4);
          ctx.fillStyle = "rgba(255, 224, 175, 0.032)";
          ctx.fillRect(x + 3, y + 3, 90, 3);
        }
      }

      // Grand central golden rose-window behind the Theodolite Throne
      const roseY = 440;
      const roseGlow = ctx.createRadialGradient(midX, roseY, 24, midX, roseY, 280);
      roseGlow.addColorStop(0, "rgba(255, 214, 112, 0.22)");
      roseGlow.addColorStop(0.45, "rgba(78, 205, 196, 0.08)");
      roseGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = roseGlow;
      ctx.beginPath();
      ctx.arc(midX, roseY, 280, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(217, 164, 65, 0.34)";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(midX, roseY, 178, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(midX, roseY, 132, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 12; i += 1) {
        const a = (i * Math.PI * 2) / 12;
        ctx.beginPath();
        ctx.moveTo(midX + Math.cos(a) * 48, roseY + Math.sin(a) * 48);
        ctx.lineTo(midX + Math.cos(a) * 178, roseY + Math.sin(a) * 178);
        ctx.stroke();
      }

      // Flanking tall gothic moonlit windows
      this.drawWindow(ctx, 512, 136, 132, 190);
      this.drawWindow(ctx, width - 644, 136, 132, 190);

      // Twin colossal Master Forges framing West & East walls
      this.drawBlastFurnace(ctx, 112, 232, floorY);
      this.drawBlastFurnace(ctx, width - 344, 232, floorY);

      // Heavy iron & gilded-brass cathedral columns dividing the 4 sections
      [460, 760, 1040, 1340].forEach((px) => {
        ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
        ctx.fillRect(px - 8, ceilingY, 40, floorY - ceilingY);
        ctx.fillStyle = "#222633";
        ctx.fillRect(px - 4, ceilingY, 24, floorY - ceilingY);
        ctx.fillStyle = "rgba(217, 164, 65, 0.25)";
        ctx.fillRect(px - 4, ceilingY, 3, floorY - ceilingY);
      });

      // Stenciled section headers across the Final Chamber
      ctx.font = "800 13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
      ctx.textAlign = "center";
      [
        { x: 230, label: "SECTION I · EMBER FORGE" },
        { x: 610, label: "SECTION II · MIRROR CHASM" },
        { x: 900, label: "SECTION III · CLOCKWORK CORE" },
        { x: 1520, label: "SECTION IV · GRAND EXIT" }
      ].forEach((s) => {
        ctx.fillStyle = "rgba(242, 201, 107, 0.28)";
        ctx.fillText(s.label, s.x, ceilingY + 34);
      });

      // Vaulted iron ceiling & walls
      ctx.fillStyle = "#0e1017";
      ctx.fillRect(0, 0, width, ceilingY);
      ctx.fillStyle = "#b88935";
      ctx.fillRect(0, ceilingY - 5, width, 5);
      ctx.fillStyle = "#18151d";
      ctx.fillRect(0, 0, leftWall - 2, floorY);
      ctx.fillRect(rightWall + 2, 0, width - rightWall, floorY);

      // Massive basalt-and-brass rock islands hovering above the lava chasms
      (floorSegments || []).forEach((seg) => {
        const cliff = ctx.createLinearGradient(0, seg.y, 0, height);
        cliff.addColorStop(0, "#35313b");
        cliff.addColorStop(0.28, "#221c22");
        cliff.addColorStop(0.75, "#191114");
        cliff.addColorStop(1, "#33120b");
        ctx.fillStyle = cliff;
        ctx.fillRect(seg.x, seg.y, seg.w, seg.h);

        // Stone seam courses
        ctx.strokeStyle = "rgba(8, 8, 12, 0.5)";
        ctx.lineWidth = 2;
        for (let ry = seg.y + 30; ry < height; ry += 34) {
          ctx.beginPath();
          ctx.moveTo(seg.x, ry);
          ctx.lineTo(seg.x + seg.w, ry);
          ctx.stroke();
        }

        // Gilded brass & caution top walking surface
        ctx.fillStyle = "#4d4544";
        ctx.fillRect(seg.x, seg.y, seg.w, 9);
        ctx.fillStyle = "rgba(242, 201, 107, 0.42)";
        ctx.fillRect(seg.x, seg.y, seg.w, 2.5);
      });
    }

    drawFinalAstrolabe(ctx) {
      const midX = this.world.width / 2;
      const midY = 440;
      ctx.save();
      ctx.translate(midX, midY);

      // Outer counter-rotating bronze astrolabe ring
      ctx.save();
      ctx.rotate(this.time * 0.14);
      ctx.strokeStyle = "rgba(217, 164, 65, 0.16)";
      ctx.lineWidth = 8;
      ctx.setLineDash([28, 16]);
      ctx.beginPath();
      ctx.arc(0, 0, 224, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Inner rotating cyan-brass sighting ring
      ctx.save();
      ctx.rotate(-this.time * 0.22);
      ctx.strokeStyle = "rgba(78, 205, 196, 0.14)";
      ctx.lineWidth = 4;
      ctx.setLineDash([16, 12]);
      ctx.beginPath();
      ctx.arc(0, 0, 152, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      ctx.restore();
    }

    bakeGrandFoundry(ctx) {
      const { width, height, floorY, leftWall, rightWall, ceilingY } = this.world;
      const rand = seededRandom(9201);

      // Deep cathedral slate backdrop
      const wallGrad = ctx.createLinearGradient(0, 0, 0, floorY);
      wallGrad.addColorStop(0, "#121622");
      wallGrad.addColorStop(0.55, "#1f2432");
      wallGrad.addColorStop(1, "#181a24");
      ctx.fillStyle = wallGrad;
      ctx.fillRect(0, 0, width, floorY);

      // Large ashlar stone masonry blocks
      const rowH = 38;
      for (let row = 0; row < Math.ceil(floorY / rowH); row += 1) {
        const y = row * rowH;
        const offset = (row % 2) * 42;
        for (let x = -offset; x < width + 84; x += 84) {
          const t = rand();
          const r = Math.floor(31 + t * 18);
          const g = Math.floor(34 + t * 17);
          const b = Math.floor(46 + t * 19);
          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.fillRect(x + 2, y + 2, 80, rowH - 4);
          ctx.fillStyle = "rgba(255, 224, 185, 0.035)";
          ctx.fillRect(x + 3, y + 3, 78, 3);
          ctx.fillStyle = "rgba(6, 8, 13, 0.3)";
          ctx.fillRect(x + 2, y + rowH - 5, 80, 3);
        }
      }

      // Twin warm furnace glow bounces against the stone walls
      const leftTint = ctx.createRadialGradient(224, 570, 40, 224, 570, 620);
      leftTint.addColorStop(0, "rgba(255, 118, 38, 0.28)");
      leftTint.addColorStop(0.5, "rgba(170, 64, 18, 0.09)");
      leftTint.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = leftTint;
      ctx.fillRect(0, 0, width * 0.6, floorY);

      const rightTint = ctx.createRadialGradient(1376, 570, 40, 1376, 570, 560);
      rightTint.addColorStop(0, "rgba(255, 118, 38, 0.24)");
      rightTint.addColorStop(0.5, "rgba(170, 64, 18, 0.08)");
      rightTint.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = rightTint;
      ctx.fillRect(width * 0.4, 0, width * 0.6, floorY);

      // Lower reinforced iron wainscot strip
      const wainscotTop = floorY - 116;
      ctx.fillStyle = "#231e21";
      ctx.fillRect(0, wainscotTop, width, 116);
      ctx.fillStyle = "#3c3234";
      ctx.fillRect(0, wainscotTop, width, 8);
      for (let x = 0; x < width; x += 64) {
        ctx.fillStyle = "rgba(0,0,0,0.22)";
        ctx.fillRect(x, wainscotTop + 8, 2, 108);
      }

      // Three grand arched gothic windows across upper hall
      this.drawWindow(ctx, 436, 136, 130, 168);
      this.drawWindow(ctx, 725, 114, 150, 198);
      this.drawWindow(ctx, 1034, 136, 130, 168);

      // Heavy iron roof trusses & vaulted ceiling beam
      ctx.fillStyle = "#181414";
      ctx.fillRect(0, 0, width, ceilingY);
      ctx.fillStyle = "#2f241f";
      ctx.fillRect(0, ceilingY - 14, width, 14);
      ctx.fillStyle = "rgba(255, 200, 140, 0.08)";
      ctx.fillRect(0, ceilingY - 14, width, 2);

      // Vertical steel structural columns dividing the background wall
      [420, 620, 944, 1144].forEach((px) => {
        ctx.fillStyle = "rgba(10, 12, 18, 0.3)";
        ctx.fillRect(px + 2, ceilingY, 32, floorY - ceilingY);
        ctx.fillStyle = "#242834";
        ctx.fillRect(px + 6, ceilingY, 24, floorY - ceilingY);
      });

      // Side heavy timber-and-iron room walls matching playable boundaries
      const drawSideWall = (x, w) => {
        const pg = ctx.createLinearGradient(x, 0, x + w, 0);
        pg.addColorStop(0, "#161110");
        pg.addColorStop(0.5, "#332620");
        pg.addColorStop(1, "#181210");
        ctx.fillStyle = pg;
        ctx.fillRect(x, 0, w, floorY);
        ctx.fillStyle = "#202430";
        for (let y = 180; y < floorY; y += 190) {
          ctx.fillRect(x - 2, y, w + 4, 12);
        }
      };
      drawSideWall(0, leftWall - 2);
      drawSideWall(rightWall + 2, width - rightWall);

      // Diagonal iron knee braces
      ctx.strokeStyle = "#2b211c";
      ctx.lineWidth = 24;
      ctx.beginPath();
      ctx.moveTo(leftWall - 6, 198);
      ctx.lineTo(leftWall + 120, ceilingY);
      ctx.moveTo(rightWall + 6, 198);
      ctx.lineTo(rightWall - 120, ceilingY);
      ctx.stroke();

      // Twin stone blast furnaces (West & East)
      this.drawBlastFurnace(ctx, 114, 220, floorY);
      this.drawBlastFurnace(ctx, 1266, 220, floorY);

      // Overhead foundry crane beam & suspended molten crucible (high above laser paths)
      ctx.strokeStyle = "#1a1e26";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(800, ceilingY);
      ctx.lineTo(800, 194);
      ctx.stroke();
      ctx.fillStyle = "#2c313d";
      ctx.beginPath();
      ctx.moveTo(768, 194);
      ctx.lineTo(832, 194);
      ctx.lineTo(824, 232);
      ctx.lineTo(776, 232);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ff922b";
      ctx.fillRect(774, 190, 52, 8);
      ctx.strokeStyle = "#d9a441";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(800, 212, 34, Math.PI, 0, false);
      ctx.stroke();

      // Heavy workshop flagstone floor
      this.drawFloor(ctx, width, height, floorY, rand);
    }

    drawBlastFurnace(ctx, fx, fw, floorY) {
      const topY = 472;

      // Soot column & tall iron flue rising to roof
      ctx.fillStyle = "#1f232d";
      ctx.beginPath();
      ctx.moveTo(fx + 52, 72);
      ctx.lineTo(fx + fw - 52, 72);
      ctx.lineTo(fx + fw + 6, topY);
      ctx.lineTo(fx - 6, topY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#3a4252";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Heavy furnace masonry body
      ctx.fillStyle = "#353339";
      ctx.fillRect(fx, topY, fw, floorY - topY);
      ctx.fillStyle = "#4c4648";
      ctx.fillRect(fx - 10, topY, fw + 20, 20);

      // Arched molten firebox cavity
      ctx.save();
      ctx.beginPath();
      ctx.arc(fx + fw / 2, floorY - 134, 72, Math.PI, 0, false);
      ctx.lineTo(fx + fw / 2 + 72, floorY - 90);
      ctx.lineTo(fx + fw / 2 - 72, floorY - 90);
      ctx.closePath();
      ctx.fillStyle = "#190905";
      ctx.fill();
      ctx.strokeStyle = "#5c4d44";
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.restore();

      // Hearth lip
      ctx.fillStyle = "#524a46";
      ctx.fillRect(fx - 14, floorY - 92, fw + 28, 15);
      ctx.fillStyle = "#262326";
      ctx.fillRect(fx - 4, floorY - 77, fw + 8, 73);
    }

    drawFoundryMoonBeams(ctx) {
      const beams = [
        { x: 438, w: 126, endL: 280, endR: 490 },
        { x: 727, w: 146, endL: 580, endR: 830 },
        { x: 1036, w: 126, endL: 920, endR: 1120 }
      ];
      ctx.save();
      beams.forEach((b) => {
        const grad = ctx.createLinearGradient(b.x + b.w / 2, 160, b.endL + 90, this.world.floorY);
        grad.addColorStop(0, "rgba(155, 198, 255, 0.12)");
        grad.addColorStop(0.65, "rgba(120, 168, 230, 0.05)");
        grad.addColorStop(1, "rgba(120, 168, 230, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(b.x, 180);
        ctx.lineTo(b.x + b.w, 180);
        ctx.lineTo(b.endR, this.world.floorY);
        ctx.lineTo(b.endL, this.world.floorY);
        ctx.closePath();
        ctx.fill();
      });
      ctx.restore();
    }


    bakeFinalChamber(ctx) {
      const { width, height, floorY, leftWall, rightWall, ceilingY, floorSegments } = this.world;
      const rand = seededRandom(5172);
      const midX = width / 2;

      // Grand gilded obsidian blacksmith cathedral backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, "#0b0d15");
      bg.addColorStop(0.45, "#191c29");
      bg.addColorStop(0.78, "#26171a");
      bg.addColorStop(1, "#3b130a");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Large dressed stone blocks with subtle warm brass mortar glints
      const rowH = 44;
      for (let row = 0; row < Math.ceil(floorY / rowH); row += 1) {
        const y = row * rowH;
        const offset = (row % 2) * 48;
        for (let x = -offset; x < width + 96; x += 96) {
          const t = rand();
          ctx.fillStyle = `rgb(${24 + Math.floor(t * 16)}, ${26 + Math.floor(t * 14)}, ${36 + Math.floor(t * 18)})`;
          ctx.fillRect(x + 2, y + 2, 92, rowH - 4);
          ctx.fillStyle = "rgba(255, 224, 175, 0.032)";
          ctx.fillRect(x + 3, y + 3, 90, 3);
        }
      }

      // Grand central golden rose-window behind the Theodolite Throne
      const roseY = 440;
      const roseGlow = ctx.createRadialGradient(midX, roseY, 24, midX, roseY, 280);
      roseGlow.addColorStop(0, "rgba(255, 214, 112, 0.22)");
      roseGlow.addColorStop(0.45, "rgba(78, 205, 196, 0.08)");
      roseGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = roseGlow;
      ctx.beginPath();
      ctx.arc(midX, roseY, 280, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(217, 164, 65, 0.34)";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(midX, roseY, 178, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(midX, roseY, 132, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 12; i += 1) {
        const a = (i * Math.PI * 2) / 12;
        ctx.beginPath();
        ctx.moveTo(midX + Math.cos(a) * 48, roseY + Math.sin(a) * 48);
        ctx.lineTo(midX + Math.cos(a) * 178, roseY + Math.sin(a) * 178);
        ctx.stroke();
      }

      // Flanking tall gothic moonlit windows
      this.drawWindow(ctx, 512, 136, 132, 190);
      this.drawWindow(ctx, width - 644, 136, 132, 190);

      // Twin colossal Master Forges framing West & East walls
      this.drawBlastFurnace(ctx, 112, 232, floorY);
      this.drawBlastFurnace(ctx, width - 344, 232, floorY);

      // Heavy iron & gilded-brass cathedral columns dividing the 4 sections
      [460, 760, 1040, 1340].forEach((px) => {
        ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
        ctx.fillRect(px - 8, ceilingY, 40, floorY - ceilingY);
        ctx.fillStyle = "#222633";
        ctx.fillRect(px - 4, ceilingY, 24, floorY - ceilingY);
        ctx.fillStyle = "rgba(217, 164, 65, 0.25)";
        ctx.fillRect(px - 4, ceilingY, 3, floorY - ceilingY);
      });

      // Stenciled section headers across the Final Chamber
      ctx.font = "800 13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
      ctx.textAlign = "center";
      [
        { x: 230, label: "SECTION I · EMBER FORGE" },
        { x: 610, label: "SECTION II · MIRROR CHASM" },
        { x: 900, label: "SECTION III · CLOCKWORK CORE" },
        { x: 1520, label: "SECTION IV · GRAND EXIT" }
      ].forEach((s) => {
        ctx.fillStyle = "rgba(242, 201, 107, 0.28)";
        ctx.fillText(s.label, s.x, ceilingY + 34);
      });

      // Vaulted iron ceiling & walls
      ctx.fillStyle = "#0e1017";
      ctx.fillRect(0, 0, width, ceilingY);
      ctx.fillStyle = "#b88935";
      ctx.fillRect(0, ceilingY - 5, width, 5);
      ctx.fillStyle = "#18151d";
      ctx.fillRect(0, 0, leftWall - 2, floorY);
      ctx.fillRect(rightWall + 2, 0, width - rightWall, floorY);

      // Massive basalt-and-brass rock islands hovering above the lava chasms
      (floorSegments || []).forEach((seg) => {
        const cliff = ctx.createLinearGradient(0, seg.y, 0, height);
        cliff.addColorStop(0, "#35313b");
        cliff.addColorStop(0.28, "#221c22");
        cliff.addColorStop(0.75, "#191114");
        cliff.addColorStop(1, "#33120b");
        ctx.fillStyle = cliff;
        ctx.fillRect(seg.x, seg.y, seg.w, seg.h);

        // Stone seam courses
        ctx.strokeStyle = "rgba(8, 8, 12, 0.5)";
        ctx.lineWidth = 2;
        for (let ry = seg.y + 30; ry < height; ry += 34) {
          ctx.beginPath();
          ctx.moveTo(seg.x, ry);
          ctx.lineTo(seg.x + seg.w, ry);
          ctx.stroke();
        }

        // Gilded brass & caution top walking surface
        ctx.fillStyle = "#4d4544";
        ctx.fillRect(seg.x, seg.y, seg.w, 9);
        ctx.fillStyle = "rgba(242, 201, 107, 0.42)";
        ctx.fillRect(seg.x, seg.y, seg.w, 2.5);
      });
    }

    drawFinalAstrolabe(ctx) {
      const midX = this.world.width / 2;
      const midY = 440;
      ctx.save();
      ctx.translate(midX, midY);

      // Outer counter-rotating bronze astrolabe ring
      ctx.save();
      ctx.rotate(this.time * 0.14);
      ctx.strokeStyle = "rgba(217, 164, 65, 0.16)";
      ctx.lineWidth = 8;
      ctx.setLineDash([28, 16]);
      ctx.beginPath();
      ctx.arc(0, 0, 224, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Inner rotating cyan-brass sighting ring
      ctx.save();
      ctx.rotate(-this.time * 0.22);
      ctx.strokeStyle = "rgba(78, 205, 196, 0.14)";
      ctx.lineWidth = 4;
      ctx.setLineDash([16, 12]);
      ctx.beginPath();
      ctx.arc(0, 0, 152, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      ctx.restore();
    }

    drawForgeFireAt(ctx, cx, baseY, radius, scale) {
      const flicker = Math.sin(this.time * 10.5) * 0.08 + Math.sin(this.time * 22.3) * 0.04;
      const glowRadius = radius * (1 + flicker);
      const glow = ctx.createRadialGradient(cx, baseY - 26, 16, cx, baseY - 26, glowRadius);
      glow.addColorStop(0, "rgba(255, 170, 60, 0.46)");
      glow.addColorStop(0.38, "rgba(255, 102, 24, 0.2)");
      glow.addColorStop(1, "rgba(255, 80, 10, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(cx - glowRadius, baseY - glowRadius, glowRadius * 2, glowRadius * 1.45);

      const coals = ctx.createRadialGradient(cx, baseY - 6, 8, cx, baseY - 6, 66 * scale);
      coals.addColorStop(0, "#fff0a6");
      coals.addColorStop(0.4, "#ff922b");
      coals.addColorStop(0.82, "#a62a0b");
      coals.addColorStop(1, "rgba(60, 14, 4, 0)");
      ctx.fillStyle = coals;
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 8, 64 * scale, 18, 0, 0, Math.PI * 2);
      ctx.fill();

      const tongues = [
        { dx: -30, h: 46, w: 22, speed: 9.4, color: "#ff5a1f" },
        { dx: -10, h: 66, w: 26, speed: 12.2, color: "#ff7e29" },
        { dx: 10, h: 72, w: 28, speed: 10.8, color: "#ff9d2e" },
        { dx: 28, h: 44, w: 20, speed: 13.6, color: "#ff6624" },
        { dx: 0, h: 40, w: 22, speed: 15.0, color: "#ffe07a" }
      ];
      tongues.forEach((t, idx) => {
        const sway = Math.sin(this.time * t.speed + idx * 1.5 + cx * 0.01) * 7;
        const height = t.h * scale * (0.9 + Math.sin(this.time * (t.speed * 0.8) + idx) * 0.14);
        ctx.fillStyle = t.color;
        ctx.globalAlpha = idx === 4 ? 0.92 : 0.82;
        ctx.beginPath();
        ctx.moveTo(cx + t.dx - t.w * 0.5, baseY - 6);
        ctx.quadraticCurveTo(cx + t.dx - t.w * 0.3 + sway * 0.5, baseY - height * 0.65, cx + t.dx + sway, baseY - height);
        ctx.quadraticCurveTo(cx + t.dx + t.w * 0.3 + sway * 0.5, baseY - height * 0.65, cx + t.dx + t.w * 0.5, baseY - 6);
        ctx.closePath();
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    }

    drawCrucibleGlow(ctx) {
      const pulse = 0.88 + Math.sin(this.time * 4.2) * 0.12;
      const g = ctx.createRadialGradient(800, 192, 6, 800, 192, 72 * pulse);
      g.addColorStop(0, "rgba(255, 210, 96, 0.45)");
      g.addColorStop(0.45, "rgba(255, 118, 32, 0.18)");
      g.addColorStop(1, "rgba(255, 90, 10, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(800, 192, 72 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    drawEastFloorBounce(ctx) {
      const flicker = 0.92 + Math.sin(this.time * 9.1 + 1.2) * 0.08;
      const ex = this.config.background.eastForgeGlow.x;
      const g = ctx.createRadialGradient(ex, this.world.floorY + 12, 10, ex, this.world.floorY + 18, 250 * flicker);
      g.addColorStop(0, "rgba(255, 132, 42, 0.2)");
      g.addColorStop(1, "rgba(255, 100, 20, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(ex - 260, this.world.floorY - 2, 520, this.world.height - this.world.floorY + 2);
    }

    drawVignette(ctx) {
      const { width, height } = this.world;
      const g = ctx.createRadialGradient(
        width * 0.5,
        height * 0.48,
        width * 0.28,
        width * 0.5,
        height * 0.5,
        width * 0.68
      );
      g.addColorStop(0, "rgba(0, 0, 0, 0)");
      g.addColorStop(1, "rgba(6, 8, 14, 0.42)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
    }

    bakeStaticRoom(ctx) {
      const { width, height, floorY, leftWall, rightWall } = this.world;
      const rand = seededRandom(4207);

      // --- Base wall gradient ---
      const wallGrad = ctx.createLinearGradient(0, 0, 0, floorY);
      wallGrad.addColorStop(0, "#191e2a");
      wallGrad.addColorStop(0.55, "#252b38");
      wallGrad.addColorStop(1, "#1e2029");
      ctx.fillStyle = wallGrad;
      ctx.fillRect(0, 0, width, floorY);

      // --- Stone/brick coursed masonry ---
      const rowH = 34;
      for (let row = 0; row < Math.ceil(floorY / rowH); row += 1) {
        const y = row * rowH;
        const offset = (row % 2) * 34;
        for (let x = -offset; x < width + 68; x += 68) {
          const w = 64 + Math.floor(rand() * 4);
          const tone = rand();
          const r = Math.floor(38 + tone * 20);
          const g = Math.floor(41 + tone * 19);
          const b = Math.floor(52 + tone * 20);
          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.fillRect(x + 2, y + 2, w - 3, rowH - 4);

          // Top stone highlight lip
          ctx.fillStyle = "rgba(255, 224, 185, 0.045)";
          ctx.fillRect(x + 3, y + 3, w - 5, 3);

          // Bottom stone shadow lip
          ctx.fillStyle = "rgba(8, 10, 15, 0.28)";
          ctx.fillRect(x + 2, y + rowH - 5, w - 3, 3);
        }
      }

      // Warm ambient tint on left half from the forge
      const leftTint = ctx.createRadialGradient(215, 390, 30, 215, 390, 560);
      leftTint.addColorStop(0, "rgba(255, 130, 48, 0.26)");
      leftTint.addColorStop(0.5, "rgba(180, 74, 24, 0.09)");
      leftTint.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = leftTint;
      ctx.fillRect(0, 0, width, floorY);

      // --- Lower timber wainscot paneling along back wall ---
      const wainscotTop = floorY - 122;
      ctx.fillStyle = "#2b2019";
      ctx.fillRect(0, wainscotTop, width, 122);
      for (let x = 0; x < width; x += 48) {
        const shade = Math.floor((rand() - 0.5) * 14);
        ctx.fillStyle = `rgb(${48 + shade}, ${33 + Math.floor(shade * 0.7)}, ${24 + Math.floor(shade * 0.5)})`;
        ctx.fillRect(x + 1, wainscotTop + 8, 46, 112);
      }
      ctx.fillStyle = "#4b3425";
      ctx.fillRect(0, wainscotTop, width, 10);
      ctx.fillStyle = "rgba(255, 218, 170, 0.08)";
      ctx.fillRect(0, wainscotTop + 1, width, 2);
      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.fillRect(0, wainscotTop + 10, width, 5);

      // --- Arched workshop window (center-right for warm/cool contrast) ---
      this.drawWindow(ctx, 642, 138, 140, 176);

      // --- Structural wall beams & side framing ---
      this.drawTimberFrame(ctx, width, floorY, leftWall, rightWall);

      // --- Left wall: Grand stone forge hearth, hood, bellows, firewood ---
      this.drawForgeStructure(ctx, floorY);

      // --- Center back: Weapon/tool rack & anvil on oak stump ---
      this.drawToolRack(ctx, 370, 265, 210, 140);
      this.drawAnvilBackProp(ctx, 520, floorY - 4);

      // --- Right side: Shelves, drafting workbench, blueprints, ingots & barrel ---
      this.drawWallShelves(ctx, 845, 210, 250);
      this.drawWorkbench(ctx, 822, floorY - 4, 290);
      this.drawQuenchBarrel(ctx, 766, floorY - 4);

      // --- Workshop floor (flagstone + heavy timber strip) ---
      this.drawFloor(ctx, width, height, floorY, rand);
    }

    drawWindow(ctx, x, y, w, h) {
      const r = w / 2;
      const archCenterY = y + r;

      // Outer stone surround
      ctx.save();
      ctx.beginPath();
      ctx.arc(x + r, archCenterY, r + 14, Math.PI, 0, false);
      ctx.lineTo(x + w + 14, y + h + 10);
      ctx.lineTo(x - 14, y + h + 10);
      ctx.closePath();
      ctx.fillStyle = "#353c4c";
      ctx.fill();
      ctx.strokeStyle = "#171b24";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Night sky glass interior
      ctx.beginPath();
      ctx.arc(x + r, archCenterY, r, Math.PI, 0, false);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.closePath();
      const sky = ctx.createLinearGradient(x, y, x, y + h);
      sky.addColorStop(0, "#1c2d4a");
      sky.addColorStop(0.55, "#2d486e");
      sky.addColorStop(1, "#446284");
      ctx.fillStyle = sky;
      ctx.fill();
      ctx.clip();

      // Soft moon & distant hills
      ctx.fillStyle = "rgba(220, 236, 255, 0.85)";
      ctx.beginPath();
      ctx.arc(x + w * 0.68, y + 48, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(180, 210, 250, 0.16)";
      ctx.beginPath();
      ctx.arc(x + w * 0.68, y + 48, 38, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#1b283d";
      ctx.beginPath();
      ctx.moveTo(x - 5, y + h);
      ctx.quadraticCurveTo(x + 35, y + h - 42, x + 78, y + h - 22);
      ctx.quadraticCurveTo(x + 112, y + h - 48, x + w + 5, y + h - 14);
      ctx.lineTo(x + w + 5, y + h);
      ctx.closePath();
      ctx.fill();

      // Iron window mullions
      ctx.strokeStyle = "#1c2029";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + r, y + h);
      ctx.moveTo(x, y + h * 0.5);
      ctx.lineTo(x + w, y + h * 0.5);
      ctx.moveTo(x, y + h * 0.78);
      ctx.lineTo(x + w, y + h * 0.78);
      ctx.stroke();

      ctx.restore();

      // Window sill
      ctx.fillStyle = "#485163";
      ctx.fillRect(x - 18, y + h, w + 36, 14);
      ctx.fillStyle = "rgba(220, 236, 255, 0.18)";
      ctx.fillRect(x - 18, y + h, w + 36, 3);
    }

    drawTimberFrame(ctx, width, floorY, leftWall, rightWall) {
      // Top ceiling beam
      const beamGrad = ctx.createLinearGradient(0, 0, 0, 68);
      beamGrad.addColorStop(0, "#1c130d");
      beamGrad.addColorStop(0.65, "#38261a");
      beamGrad.addColorStop(1, "#261810");
      ctx.fillStyle = beamGrad;
      ctx.fillRect(0, 0, width, 64);

      // Rafters
      for (let x = 140; x < width; x += 220) {
        ctx.fillStyle = "#2b1c12";
        ctx.fillRect(x, 0, 32, 82);
        ctx.fillStyle = "rgba(255, 200, 140, 0.06)";
        ctx.fillRect(x + 2, 62, 28, 3);
      }

      // Secondary horizontal timber rail
      ctx.fillStyle = "#342217";
      ctx.fillRect(0, 62, width, 16);
      ctx.fillStyle = "rgba(255, 210, 155, 0.08)";
      ctx.fillRect(0, 63, width, 2);

      // Left & right structural wall pillars matching playable room walls
      const drawPillar = (x, w) => {
        const pg = ctx.createLinearGradient(x, 0, x + w, 0);
        pg.addColorStop(0, "#1a120d");
        pg.addColorStop(0.5, "#3a271b");
        pg.addColorStop(1, "#1e150f");
        ctx.fillStyle = pg;
        ctx.fillRect(x, 0, w, floorY);

        // Iron strap bands
        ctx.fillStyle = "#222631";
        ctx.fillRect(x - 2, 180, w + 4, 12);
        ctx.fillRect(x - 2, 410, w + 4, 12);
        ctx.fillStyle = "#8a6d3b";
        ctx.fillRect(x + 8, 184, 5, 5);
        ctx.fillRect(x + w - 13, 184, 5, 5);
        ctx.fillRect(x + 8, 414, 5, 5);
        ctx.fillRect(x + w - 13, 414, 5, 5);
      };

      drawPillar(0, leftWall - 2);
      drawPillar(rightWall + 2, width - rightWall);

      // Diagonal corner braces
      ctx.strokeStyle = "#332217";
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.moveTo(leftWall - 6, 175);
      ctx.lineTo(leftWall + 96, 68);
      ctx.moveTo(rightWall + 6, 175);
      ctx.lineTo(rightWall - 96, 68);
      ctx.stroke();

      // Subtle central pillar accent behind wall
      ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
      ctx.fillRect(342, 78, 22, floorY - 78);
      ctx.fillRect(800, 78, 22, floorY - 78);
    }

    drawForgeStructure(ctx, floorY) {
      const fx = 96;
      const fw = 238;
      const forgeTop = 305;

      // Soot shadow rising above hood
      const soot = ctx.createLinearGradient(0, 70, 0, 305);
      soot.addColorStop(0, "rgba(8, 8, 10, 0.55)");
      soot.addColorStop(1, "rgba(8, 8, 10, 0)");
      ctx.fillStyle = soot;
      ctx.fillRect(fx + 10, 70, fw - 20, 235);

      // Tapered iron chimney hood
      ctx.fillStyle = "#222630";
      ctx.beginPath();
      ctx.moveTo(fx + 62, 62);
      ctx.lineTo(fx + fw - 62, 62);
      ctx.lineTo(fx + fw + 8, forgeTop + 12);
      ctx.lineTo(fx - 8, forgeTop + 12);
      ctx.closePath();
      ctx.fill();

      // Hood rim highlights & rivets
      ctx.strokeStyle = "#3d4454";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = "#171a22";
      ctx.fillRect(fx - 14, forgeTop + 6, fw + 28, 18);
      ctx.fillStyle = "#525b6e";
      for (let rx = fx - 4; rx <= fx + fw + 2; rx += 26) {
        ctx.beginPath();
        ctx.arc(rx, forgeTop + 15, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Stone hearth base
      ctx.fillStyle = "#3b383b";
      ctx.fillRect(fx, forgeTop + 24, fw, floorY - (forgeTop + 24));

      // Hearth masonry courses
      ctx.strokeStyle = "#1b1c22";
      ctx.lineWidth = 2;
      for (let y = forgeTop + 56; y < floorY; y += 34) {
        ctx.beginPath();
        ctx.moveTo(fx, y);
        ctx.lineTo(fx + fw, y);
        ctx.stroke();
      }

      // Stone arch mantle above firebox
      ctx.fillStyle = "#4d4746";
      ctx.fillRect(fx - 10, forgeTop + 24, fw + 20, 22);
      ctx.fillStyle = "rgba(255, 195, 125, 0.14)";
      ctx.fillRect(fx - 10, forgeTop + 24, fw + 20, 4);

      // Dark arched firebox cavity
      ctx.save();
      ctx.beginPath();
      ctx.arc(fx + fw / 2, floorY - 120, 74, Math.PI, 0, false);
      ctx.lineTo(fx + fw / 2 + 74, floorY - 82);
      ctx.lineTo(fx + fw / 2 - 74, floorY - 82);
      ctx.closePath();
      ctx.fillStyle = "#1a0b07";
      ctx.fill();
      ctx.strokeStyle = "#5c4d44";
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.restore();

      // Hearth ledge
      ctx.fillStyle = "#524a46";
      ctx.fillRect(fx - 16, floorY - 86, fw + 32, 16);
      ctx.fillStyle = "#2b2726";
      ctx.fillRect(fx - 6, floorY - 70, fw + 12, 66);

      // Firewood stacked neatly inside hearth under-arch
      ctx.fillStyle = "#140f0c";
      ctx.beginPath();
      ctx.arc(fx + fw / 2, floorY - 6, 48, Math.PI, 0, false);
      ctx.fill();
      const logs = [
        { x: fx + 92, y: floorY - 16 },
        { x: fx + 114, y: floorY - 16 },
        { x: fx + 136, y: floorY - 16 },
        { x: fx + 103, y: floorY - 34 },
        { x: fx + 125, y: floorY - 34 }
      ];
      logs.forEach((log) => {
        ctx.fillStyle = "#5c3b24";
        ctx.beginPath();
        ctx.arc(log.x, log.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#a3744b";
        ctx.beginPath();
        ctx.arc(log.x, log.y, 6.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Side leather bellows hanging near left-of-hearth
      ctx.save();
      ctx.translate(fx + fw + 22, floorY - 150);
      ctx.rotate(-0.18);
      ctx.fillStyle = "#5d3a24";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(52, -26);
      ctx.lineTo(58, 12);
      ctx.lineTo(0, 14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#8a5a36";
      ctx.lineWidth = 2;
      ctx.stroke();
      // Nozzle
      ctx.fillStyle = "#6c7382";
      ctx.fillRect(-20, 4, 22, 6);
      // Bellows handle
      ctx.fillStyle = "#472c1a";
      ctx.fillRect(54, -12, 18, 6);
      ctx.restore();

      // Iron poker leaning against hearth
      ctx.strokeStyle = "#252934";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(fx + fw + 12, floorY - 5);
      ctx.lineTo(fx + fw - 4, floorY - 102);
      ctx.stroke();
      ctx.fillStyle = "#ff8533";
      ctx.beginPath();
      ctx.arc(fx + fw - 4, floorY - 102, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    drawToolRack(ctx, x, y, w, h) {
      // Wooden backing board
      ctx.fillStyle = "#3c281b";
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = "#24160e";
      ctx.lineWidth = 4;
      ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = "rgba(255, 210, 155, 0.07)";
      ctx.fillRect(x + 2, y + 2, w - 4, 5);

      // Peg strip
      ctx.fillStyle = "#291a11";
      ctx.fillRect(x + 8, y + 24, w - 16, 10);

      // Smithing hammers
      const drawHammer = (hx, hy, headW) => {
        ctx.fillStyle = "#8d623b";
        ctx.fillRect(hx - 3, hy, 6, 62);
        ctx.fillStyle = "#525b6d";
        ctx.fillRect(hx - headW / 2, hy - 8, headW, 14);
        ctx.fillStyle = "#7c879c";
        ctx.fillRect(hx - headW / 2 + 2, hy - 6, headW - 4, 3);
      };
      drawHammer(x + 34, y + 32, 26);
      drawHammer(x + 70, y + 32, 22);

      // Tongs
      ctx.strokeStyle = "#3d4454";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(x + 104, y + 28);
      ctx.lineTo(x + 98, y + 98);
      ctx.moveTo(x + 108, y + 28);
      ctx.lineTo(x + 114, y + 98);
      ctx.stroke();

      // Mounted broadsword
      ctx.save();
      ctx.translate(x + 148, y + 20);
      ctx.fillStyle = "#8f9cb0";
      ctx.beginPath();
      ctx.moveTo(-4, 24);
      ctx.lineTo(4, 24);
      ctx.lineTo(3, 98);
      ctx.lineTo(0, 110);
      ctx.lineTo(-3, 98);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#c9d4e3";
      ctx.fillRect(-1, 26, 2, 74);
      ctx.fillStyle = "#c6923a";
      ctx.fillRect(-13, 20, 26, 5);
      ctx.fillStyle = "#4d2f1e";
      ctx.fillRect(-3, 6, 6, 14);
      ctx.fillStyle = "#c6923a";
      ctx.beginPath();
      ctx.arc(0, 4, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Brass square hanging on right
      ctx.strokeStyle = "#d9a441";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + 186, y + 30);
      ctx.lineTo(x + 186, y + 78);
      ctx.lineTo(x + 168, y + 78);
      ctx.stroke();
    }

    drawAnvilBackProp(ctx, cx, floorY) {
      // Soft contact shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.34)";
      ctx.beginPath();
      ctx.ellipse(cx, floorY, 64, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Oak stump base
      ctx.fillStyle = "#4a301e";
      ctx.fillRect(cx - 38, floorY - 58, 76, 58);
      ctx.fillStyle = "#3b2517";
      ctx.fillRect(cx - 38, floorY - 58, 16, 58);
      ctx.fillStyle = "#262b35";
      ctx.fillRect(cx - 40, floorY - 46, 80, 7);
      ctx.fillRect(cx - 40, floorY - 18, 80, 7);

      // Classic iron anvil
      ctx.fillStyle = "#2c313d";
      ctx.beginPath();
      ctx.moveTo(cx - 34, floorY - 58);
      ctx.lineTo(cx + 34, floorY - 58);
      ctx.lineTo(cx + 22, floorY - 76);
      ctx.lineTo(cx + 46, floorY - 84);
      ctx.lineTo(cx + 46, floorY - 96);
      ctx.lineTo(cx - 36, floorY - 96);
      ctx.lineTo(cx - 64, floorY - 90);
      ctx.lineTo(cx - 38, floorY - 80);
      ctx.lineTo(cx - 22, floorY - 76);
      ctx.closePath();
      ctx.fill();

      // Top polished steel face
      ctx.fillStyle = "#6c768a";
      ctx.fillRect(cx - 36, floorY - 98, 82, 5);
    }

    drawWallShelves(ctx, x, y, w) {
      const drawShelf = (sy) => {
        ctx.fillStyle = "#432d1f";
        ctx.fillRect(x, sy, w, 12);
        ctx.fillStyle = "rgba(255, 220, 170, 0.08)";
        ctx.fillRect(x, sy, w, 2);
        ctx.fillStyle = "#261810";
        ctx.fillRect(x + 18, sy + 12, 10, 16);
        ctx.fillRect(x + w - 28, sy + 12, 10, 16);
      };

      drawShelf(y);
      drawShelf(y + 82);

      // Top shelf: Glowing amber flasks & brass sphere
      const flasks = [
        { fx: x + 36, color: "#ff9b42", h: 30 },
        { fx: x + 64, color: "#4ecdc4", h: 24 },
        { fx: x + 88, color: "#f2c96b", h: 34 }
      ];
      flasks.forEach((f) => {
        ctx.fillStyle = "rgba(220, 232, 248, 0.25)";
        ctx.fillRect(f.fx - 4, y - f.h, 8, 12);
        ctx.fillStyle = f.color;
        ctx.beginPath();
        ctx.arc(f.fx, y - 10, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.4)";
        ctx.beginPath();
        ctx.arc(f.fx - 3, y - 13, 2.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Miniature brass theodolite prop on shelf
      ctx.save();
      ctx.translate(x + 178, y - 2);
      ctx.strokeStyle = "#d9a441";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(-14, 0);
      ctx.moveTo(0, -18);
      ctx.lineTo(14, 0);
      ctx.stroke();
      ctx.fillStyle = "#f2c96b";
      ctx.fillRect(-10, -28, 22, 8);
      ctx.fillStyle = "#4ecdc4";
      ctx.beginPath();
      ctx.arc(12, -24, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Bottom shelf: stacked bronze/iron ingots & rolled scrolls
      for (let i = 0; i < 3; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "#b87f47" : "#7e899e";
        ctx.fillRect(x + 24 + i * 28, y + 69, 24, 13);
      }
      ctx.fillStyle = "#b87f47";
      ctx.fillRect(x + 38, y + 56, 24, 13);

      // Rolled parchment scrolls
      ctx.fillStyle = "#e6d2aa";
      ctx.fillRect(x + 150, y + 68, 74, 12);
      ctx.fillStyle = "#b89f72";
      ctx.beginPath();
      ctx.ellipse(x + 150, y + 74, 4, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    drawWorkbench(ctx, x, floorY, w) {
      const topY = floorY - 96;

      // Ground shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.34)";
      ctx.fillRect(x + 8, floorY - 8, w - 16, 12);

      // Sturdy walnut legs
      ctx.fillStyle = "#362317";
      ctx.fillRect(x + 14, topY + 14, 18, floorY - (topY + 14));
      ctx.fillRect(x + w - 32, topY + 14, 18, floorY - (topY + 14));
      // Lower cross shelf
      ctx.fillStyle = "#2b1c12";
      ctx.fillRect(x + 26, floorY - 34, w - 52, 10);

      // Tabletop
      ctx.fillStyle = "#5b3b25";
      ctx.fillRect(x, topY, w, 18);
      ctx.fillStyle = "rgba(255, 224, 178, 0.14)";
      ctx.fillRect(x + 2, topY + 1, w - 4, 3);
      ctx.fillStyle = "#c9973b";
      ctx.fillRect(x, topY, 8, 18);
      ctx.fillRect(x + w - 8, topY, 8, 18);

      // Open blueprint sheet on table
      ctx.fillStyle = "#274e78";
      ctx.fillRect(x + 36, topY - 4, 108, 6);
      ctx.fillStyle = "#e6d2aa";
      ctx.fillRect(x + 168, topY - 5, 48, 6);

      // Brass caliper / compass triangle standing on bench
      ctx.strokeStyle = "#e6b95c";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 236, topY);
      ctx.lineTo(x + 250, topY - 30);
      ctx.lineTo(x + 264, topY);
      ctx.stroke();

      // Tabletop lantern jar
      ctx.fillStyle = "#262b35";
      ctx.fillRect(x + 26, topY - 26, 18, 26);
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(x + 30, topY - 21, 10, 16);
    }

    drawQuenchBarrel(ctx, cx, floorY) {
      // Shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.34)";
      ctx.beginPath();
      ctx.ellipse(cx, floorY, 44, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Barrel body
      ctx.fillStyle = "#4d301e";
      ctx.beginPath();
      ctx.roundRect(cx - 34, floorY - 76, 68, 76, 10);
      ctx.fill();
      ctx.fillStyle = "#623d26";
      ctx.fillRect(cx - 18, floorY - 75, 16, 74);

      // Iron hoops
      ctx.fillStyle = "#252933";
      ctx.fillRect(cx - 35, floorY - 60, 70, 7);
      ctx.fillRect(cx - 35, floorY - 24, 70, 7);

      // Rim & water surface
      ctx.fillStyle = "#3a2214";
      ctx.beginPath();
      ctx.ellipse(cx, floorY - 76, 34, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#2c6f82";
      ctx.beginPath();
      ctx.ellipse(cx, floorY - 76, 28, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    drawFloor(ctx, width, height, floorY, rand) {
      // Solid floor base
      const floorGrad = ctx.createLinearGradient(0, floorY, 0, height);
      floorGrad.addColorStop(0, "#3b383d");
      floorGrad.addColorStop(0.22, "#2c292f");
      floorGrad.addColorStop(1, "#15161d");
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, floorY, width, height - floorY);

      // Distinct crisp top floor plane bevel so players clearly stand on floorY
      ctx.fillStyle = "#5c5350";
      ctx.fillRect(0, floorY, width, 6);
      ctx.fillStyle = "rgba(255, 224, 175, 0.2)";
      ctx.fillRect(0, floorY, width, 2);

      // Alternating stone flagstones across the playable floor
      const slabRows = [
        { y: floorY + 6, h: 38, w: 96 },
        { y: floorY + 46, h: 42, w: 120 },
        { y: floorY + 90, h: 46, w: 140 }
      ];
      slabRows.forEach((row, rIndex) => {
        const offset = rIndex * 46;
        for (let x = -offset; x < width + row.w; x += row.w) {
          const t = rand();
          const base = 36 + Math.floor(t * 16) - rIndex * 5;
          ctx.fillStyle = `rgb(${base + 4}, ${base + 2}, ${base + 8})`;
          ctx.fillRect(x + 2, row.y + 1, row.w - 4, row.h - 3);
          ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
          ctx.fillRect(x + 3, row.y + 2, row.w - 6, 3);
        }
      });

      // Slight warm wooden runner border edge along back floor line
      ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
      ctx.fillRect(0, floorY + 6, width, 5);
    }

    drawMoonBeam(ctx) {
      ctx.save();
      const grad = ctx.createLinearGradient(712, 160, 620, this.world.floorY + 20);
      grad.addColorStop(0, "rgba(155, 198, 255, 0.14)");
      grad.addColorStop(0.65, "rgba(120, 168, 230, 0.06)");
      grad.addColorStop(1, "rgba(120, 168, 230, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(646, 175);
      ctx.lineTo(778, 175);
      ctx.lineTo(680, this.world.floorY + 20);
      ctx.lineTo(480, this.world.floorY + 20);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    bakeFinalChamber(ctx) {
      const { width, height, floorY, leftWall, rightWall, ceilingY, floorSegments } = this.world;
      const rand = seededRandom(5172);
      const midX = width / 2;

      // Grand gilded obsidian blacksmith cathedral backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, "#0b0d15");
      bg.addColorStop(0.45, "#191c29");
      bg.addColorStop(0.78, "#26171a");
      bg.addColorStop(1, "#3b130a");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Large dressed stone blocks with subtle warm brass mortar glints
      const rowH = 44;
      for (let row = 0; row < Math.ceil(floorY / rowH); row += 1) {
        const y = row * rowH;
        const offset = (row % 2) * 48;
        for (let x = -offset; x < width + 96; x += 96) {
          const t = rand();
          ctx.fillStyle = `rgb(${24 + Math.floor(t * 16)}, ${26 + Math.floor(t * 14)}, ${36 + Math.floor(t * 18)})`;
          ctx.fillRect(x + 2, y + 2, 92, rowH - 4);
          ctx.fillStyle = "rgba(255, 224, 175, 0.032)";
          ctx.fillRect(x + 3, y + 3, 90, 3);
        }
      }

      // Grand central golden rose-window behind the Theodolite Throne
      const roseY = 440;
      const roseGlow = ctx.createRadialGradient(midX, roseY, 24, midX, roseY, 280);
      roseGlow.addColorStop(0, "rgba(255, 214, 112, 0.22)");
      roseGlow.addColorStop(0.45, "rgba(78, 205, 196, 0.08)");
      roseGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = roseGlow;
      ctx.beginPath();
      ctx.arc(midX, roseY, 280, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(217, 164, 65, 0.34)";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(midX, roseY, 178, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(midX, roseY, 132, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 12; i += 1) {
        const a = (i * Math.PI * 2) / 12;
        ctx.beginPath();
        ctx.moveTo(midX + Math.cos(a) * 48, roseY + Math.sin(a) * 48);
        ctx.lineTo(midX + Math.cos(a) * 178, roseY + Math.sin(a) * 178);
        ctx.stroke();
      }

      // Flanking tall gothic moonlit windows
      this.drawWindow(ctx, 512, 136, 132, 190);
      this.drawWindow(ctx, width - 644, 136, 132, 190);

      // Twin colossal Master Forges framing West & East walls
      this.drawBlastFurnace(ctx, 112, 232, floorY);
      this.drawBlastFurnace(ctx, width - 344, 232, floorY);

      // Heavy iron & gilded-brass cathedral columns dividing the 4 sections
      [460, 760, 1040, 1340].forEach((px) => {
        ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
        ctx.fillRect(px - 8, ceilingY, 40, floorY - ceilingY);
        ctx.fillStyle = "#222633";
        ctx.fillRect(px - 4, ceilingY, 24, floorY - ceilingY);
        ctx.fillStyle = "rgba(217, 164, 65, 0.25)";
        ctx.fillRect(px - 4, ceilingY, 3, floorY - ceilingY);
      });

      // Stenciled section headers across the Final Chamber
      ctx.font = "800 13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
      ctx.textAlign = "center";
      [
        { x: 230, label: "SECTION I Â· EMBER FORGE" },
        { x: 610, label: "SECTION II Â· MIRROR CHASM" },
        { x: 900, label: "SECTION III Â· CLOCKWORK CORE" },
        { x: 1520, label: "SECTION IV Â· GRAND EXIT" }
      ].forEach((s) => {
        ctx.fillStyle = "rgba(242, 201, 107, 0.28)";
        ctx.fillText(s.label, s.x, ceilingY + 34);
      });

      // Vaulted iron ceiling & walls
      ctx.fillStyle = "#0e1017";
      ctx.fillRect(0, 0, width, ceilingY);
      ctx.fillStyle = "#b88935";
      ctx.fillRect(0, ceilingY - 5, width, 5);
      ctx.fillStyle = "#18151d";
      ctx.fillRect(0, 0, leftWall - 2, floorY);
      ctx.fillRect(rightWall + 2, 0, width - rightWall, floorY);

      // Massive basalt-and-brass rock islands hovering above the lava chasms
      (floorSegments || []).forEach((seg) => {
        const cliff = ctx.createLinearGradient(0, seg.y, 0, height);
        cliff.addColorStop(0, "#35313b");
        cliff.addColorStop(0.28, "#221c22");
        cliff.addColorStop(0.75, "#191114");
        cliff.addColorStop(1, "#33120b");
        ctx.fillStyle = cliff;
        ctx.fillRect(seg.x, seg.y, seg.w, seg.h);

        // Stone seam courses
        ctx.strokeStyle = "rgba(8, 8, 12, 0.5)";
        ctx.lineWidth = 2;
        for (let ry = seg.y + 30; ry < height; ry += 34) {
          ctx.beginPath();
          ctx.moveTo(seg.x, ry);
          ctx.lineTo(seg.x + seg.w, ry);
          ctx.stroke();
        }

        // Gilded brass & caution top walking surface
        ctx.fillStyle = "#4d4544";
        ctx.fillRect(seg.x, seg.y, seg.w, 9);
        ctx.fillStyle = "rgba(242, 201, 107, 0.42)";
        ctx.fillRect(seg.x, seg.y, seg.w, 2.5);
      });
    }

    drawFinalAstrolabe(ctx) {
      const midX = this.world.width / 2;
      const midY = 440;
      ctx.save();
      ctx.translate(midX, midY);

      // Outer counter-rotating bronze astrolabe ring
      ctx.save();
      ctx.rotate(this.time * 0.14);
      ctx.strokeStyle = "rgba(217, 164, 65, 0.16)";
      ctx.lineWidth = 8;
      ctx.setLineDash([28, 16]);
      ctx.beginPath();
      ctx.arc(0, 0, 224, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Inner rotating cyan-brass sighting ring
      ctx.save();
      ctx.rotate(-this.time * 0.22);
      ctx.strokeStyle = "rgba(78, 205, 196, 0.14)";
      ctx.lineWidth = 4;
      ctx.setLineDash([16, 12]);
      ctx.beginPath();
      ctx.arc(0, 0, 152, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      ctx.restore();
    }

    bakeFinalChamber(ctx) {
      const { width, height, floorY, leftWall, rightWall, ceilingY, floorSegments } = this.world;
      const rand = seededRandom(5172);
      const midX = width / 2;

      // Grand gilded obsidian blacksmith cathedral backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, "#0b0d15");
      bg.addColorStop(0.45, "#191c29");
      bg.addColorStop(0.78, "#26171a");
      bg.addColorStop(1, "#3b130a");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Large dressed stone blocks with subtle warm brass mortar glints
      const rowH = 44;
      for (let row = 0; row < Math.ceil(floorY / rowH); row += 1) {
        const y = row * rowH;
        const offset = (row % 2) * 48;
        for (let x = -offset; x < width + 96; x += 96) {
          const t = rand();
          ctx.fillStyle = `rgb(${24 + Math.floor(t * 16)}, ${26 + Math.floor(t * 14)}, ${36 + Math.floor(t * 18)})`;
          ctx.fillRect(x + 2, y + 2, 92, rowH - 4);
          ctx.fillStyle = "rgba(255, 224, 175, 0.032)";
          ctx.fillRect(x + 3, y + 3, 90, 3);
        }
      }

      // Grand central golden rose-window behind the Theodolite Throne
      const roseY = 440;
      const roseGlow = ctx.createRadialGradient(midX, roseY, 24, midX, roseY, 280);
      roseGlow.addColorStop(0, "rgba(255, 214, 112, 0.22)");
      roseGlow.addColorStop(0.45, "rgba(78, 205, 196, 0.08)");
      roseGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = roseGlow;
      ctx.beginPath();
      ctx.arc(midX, roseY, 280, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(217, 164, 65, 0.34)";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(midX, roseY, 178, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(midX, roseY, 132, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 12; i += 1) {
        const a = (i * Math.PI * 2) / 12;
        ctx.beginPath();
        ctx.moveTo(midX + Math.cos(a) * 48, roseY + Math.sin(a) * 48);
        ctx.lineTo(midX + Math.cos(a) * 178, roseY + Math.sin(a) * 178);
        ctx.stroke();
      }

      // Flanking tall gothic moonlit windows
      this.drawWindow(ctx, 512, 136, 132, 190);
      this.drawWindow(ctx, width - 644, 136, 132, 190);

      // Twin colossal Master Forges framing West & East walls
      this.drawBlastFurnace(ctx, 112, 232, floorY);
      this.drawBlastFurnace(ctx, width - 344, 232, floorY);

      // Heavy iron & gilded-brass cathedral columns dividing the 4 sections
      [460, 760, 1040, 1340].forEach((px) => {
        ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
        ctx.fillRect(px - 8, ceilingY, 40, floorY - ceilingY);
        ctx.fillStyle = "#222633";
        ctx.fillRect(px - 4, ceilingY, 24, floorY - ceilingY);
        ctx.fillStyle = "rgba(217, 164, 65, 0.25)";
        ctx.fillRect(px - 4, ceilingY, 3, floorY - ceilingY);
      });

      // Stenciled section headers across the Final Chamber
      ctx.font = "800 13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
      ctx.textAlign = "center";
      [
        { x: 230, label: "SECTION I · EMBER FORGE" },
        { x: 610, label: "SECTION II · MIRROR CHASM" },
        { x: 900, label: "SECTION III · CLOCKWORK CORE" },
        { x: 1520, label: "SECTION IV · GRAND EXIT" }
      ].forEach((s) => {
        ctx.fillStyle = "rgba(242, 201, 107, 0.28)";
        ctx.fillText(s.label, s.x, ceilingY + 34);
      });

      // Vaulted iron ceiling & walls
      ctx.fillStyle = "#0e1017";
      ctx.fillRect(0, 0, width, ceilingY);
      ctx.fillStyle = "#b88935";
      ctx.fillRect(0, ceilingY - 5, width, 5);
      ctx.fillStyle = "#18151d";
      ctx.fillRect(0, 0, leftWall - 2, floorY);
      ctx.fillRect(rightWall + 2, 0, width - rightWall, floorY);

      // Massive basalt-and-brass rock islands hovering above the lava chasms
      (floorSegments || []).forEach((seg) => {
        const cliff = ctx.createLinearGradient(0, seg.y, 0, height);
        cliff.addColorStop(0, "#35313b");
        cliff.addColorStop(0.28, "#221c22");
        cliff.addColorStop(0.75, "#191114");
        cliff.addColorStop(1, "#33120b");
        ctx.fillStyle = cliff;
        ctx.fillRect(seg.x, seg.y, seg.w, seg.h);

        // Stone seam courses
        ctx.strokeStyle = "rgba(8, 8, 12, 0.5)";
        ctx.lineWidth = 2;
        for (let ry = seg.y + 30; ry < height; ry += 34) {
          ctx.beginPath();
          ctx.moveTo(seg.x, ry);
          ctx.lineTo(seg.x + seg.w, ry);
          ctx.stroke();
        }

        // Gilded brass & caution top walking surface
        ctx.fillStyle = "#4d4544";
        ctx.fillRect(seg.x, seg.y, seg.w, 9);
        ctx.fillStyle = "rgba(242, 201, 107, 0.42)";
        ctx.fillRect(seg.x, seg.y, seg.w, 2.5);
      });
    }

    drawFinalAstrolabe(ctx) {
      const midX = this.world.width / 2;
      const midY = 440;
      ctx.save();
      ctx.translate(midX, midY);

      // Outer counter-rotating bronze astrolabe ring
      ctx.save();
      ctx.rotate(this.time * 0.14);
      ctx.strokeStyle = "rgba(217, 164, 65, 0.16)";
      ctx.lineWidth = 8;
      ctx.setLineDash([28, 16]);
      ctx.beginPath();
      ctx.arc(0, 0, 224, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Inner rotating cyan-brass sighting ring
      ctx.save();
      ctx.rotate(-this.time * 0.22);
      ctx.strokeStyle = "rgba(78, 205, 196, 0.14)";
      ctx.lineWidth = 4;
      ctx.setLineDash([16, 12]);
      ctx.beginPath();
      ctx.arc(0, 0, 152, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      ctx.restore();
    }

    drawForgeFire(ctx) {
      const flicker =
        Math.sin(this.time * 10.5) * 0.08 +
        Math.sin(this.time * 23.1) * 0.04;
      const cx = this.config.background.forgeGlow.x;
      const baseY = this.world.floorY - 88;

      // Ambient radial firelight glow
      const glowRadius = this.config.background.forgeGlow.radius * (1 + flicker);
      const glow = ctx.createRadialGradient(cx, baseY - 26, 16, cx, baseY - 26, glowRadius);
      glow.addColorStop(0, "rgba(255, 170, 60, 0.50)");
      glow.addColorStop(0.36, "rgba(255, 102, 24, 0.22)");
      glow.addColorStop(1, "rgba(255, 80, 10, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 100, 620, this.world.floorY - 40);

      // Glowing bed of coals
      const coals = ctx.createRadialGradient(cx, baseY - 6, 8, cx, baseY - 6, 68);
      coals.addColorStop(0, "#fff0a6");
      coals.addColorStop(0.38, "#ff922b");
      coals.addColorStop(0.8, "#a62a0b");
      coals.addColorStop(1, "rgba(60, 14, 4, 0)");
      ctx.fillStyle = coals;
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 8, 66, 20, 0, 0, Math.PI * 2);
      ctx.fill();

      // Layered animated flame tongues
      const tongues = [
        { dx: -32, h: 48, w: 22, speed: 9.2, color: "#ff5a1f" },
        { dx: -12, h: 68, w: 28, speed: 12.1, color: "#ff7e29" },
        { dx: 8, h: 74, w: 30, speed: 10.6, color: "#ff9d2e" },
        { dx: 30, h: 46, w: 20, speed: 13.4, color: "#ff6624" },
        { dx: 0, h: 42, w: 22, speed: 15.2, color: "#ffe07a" }
      ];
      tongues.forEach((t, idx) => {
        const sway = Math.sin(this.time * t.speed + idx * 1.4) * 7;
        const height = t.h * (0.9 + Math.sin(this.time * (t.speed * 0.8) + idx) * 0.14);
        ctx.fillStyle = t.color;
        ctx.globalAlpha = idx === 4 ? 0.92 : 0.82;
        ctx.beginPath();
        ctx.moveTo(cx + t.dx - t.w * 0.5, baseY - 6);
        ctx.quadraticCurveTo(
          cx + t.dx - t.w * 0.3 + sway * 0.5,
          baseY - height * 0.65,
          cx + t.dx + sway,
          baseY - height
        );
        ctx.quadraticCurveTo(
          cx + t.dx + t.w * 0.3 + sway * 0.5,
          baseY - height * 0.65,
          cx + t.dx + t.w * 0.5,
          baseY - 6
        );
        ctx.closePath();
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    }

    drawSmoke(ctx) {
      for (let i = 0; i < this.smoke.length; i += 1) {
        const s = this.smoke[i];
        const fade = Math.sin(s.life * Math.PI);
        ctx.fillStyle = `rgba(38, 34, 38, ${s.alpha * fade})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawEmbers(ctx) {
      for (let i = 0; i < this.embers.length; i += 1) {
        const e = this.embers[i];
        const t = e.life / e.maxLife;
        const alpha = Math.max(0, 1 - t);
        ctx.fillStyle = `rgba(255, ${Math.floor(215 - t * 120)}, ${Math.floor(90 - t * 70)}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size * (1 - t * 0.35), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawLanterns(ctx) {
      this.config.background.lanterns.forEach((lantern, idx) => {
        const sway = Math.sin(this.time * 1.4 + idx * 2.1) * 4;
        const lx = lantern.x + sway;
        const ly = lantern.y;

        // Iron hanging chain
        ctx.strokeStyle = "#1c202a";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(lantern.x, 66);
        ctx.lineTo(lx, ly - 18);
        ctx.stroke();

        // Warm ambient halo
        const pulse = 1 + Math.sin(this.time * 6.4 + idx * 3) * 0.04;
        const halo = ctx.createRadialGradient(lx, ly, 4, lx, ly, lantern.radius * pulse);
        halo.addColorStop(0, "rgba(255, 214, 112, 0.42)");
        halo.addColorStop(0.45, "rgba(255, 162, 66, 0.14)");
        halo.addColorStop(1, "rgba(255, 140, 40, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(lx, ly, lantern.radius * pulse, 0, Math.PI * 2);
        ctx.fill();

        // Lantern metal cap, glass & base
        ctx.fillStyle = "#222631";
        ctx.beginPath();
        ctx.moveTo(lx - 13, ly - 10);
        ctx.lineTo(lx + 13, ly - 10);
        ctx.lineTo(lx + 6, ly - 20);
        ctx.lineTo(lx - 6, ly - 20);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#ffd97d";
        ctx.fillRect(lx - 8, ly - 10, 16, 20);
        ctx.fillStyle = "#fff8d6";
        ctx.fillRect(lx - 3, ly - 5, 6, 10);
        ctx.strokeStyle = "#222631";
        ctx.lineWidth = 2.5;
        ctx.strokeRect(lx - 9, ly - 10, 18, 20);
        ctx.fillStyle = "#222631";
        ctx.fillRect(lx - 11, ly + 10, 22, 5);
      });
    }

    drawBarrelShimmer(ctx) {
      const shimmer = 0.25 + Math.sin(this.time * 3.1) * 0.12;
      ctx.strokeStyle = `rgba(170, 232, 245, ${shimmer})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(766, this.world.floorY - 80, 16 + Math.sin(this.time * 2.2) * 3, 2.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    drawDust(ctx) {
      for (let i = 0; i < this.dust.length; i += 1) {
        const d = this.dust[i];
        const twinkle = 0.65 + Math.sin(this.time * 2.2 + d.phase) * 0.35;
        const nearForge = d.x < 460;
        ctx.fillStyle = nearForge
          ? `rgba(255, 210, 130, ${d.alpha * twinkle})`
          : `rgba(210, 226, 248, ${d.alpha * twinkle * 0.85})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawForgeFloorBounce(ctx) {
      const flicker = 0.92 + Math.sin(this.time * 9.5) * 0.08;
      const fx = this.config.background.forgeGlow.x;
      const g = ctx.createRadialGradient(
        fx,
        this.world.floorY + 12,
        10,
        fx,
        this.world.floorY + 18,
        240 * flicker
      );
      g.addColorStop(0, "rgba(255, 132, 42, 0.22)");
      g.addColorStop(1, "rgba(255, 100, 20, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(Math.max(0, fx - 260), this.world.floorY - 2, 520, this.world.height - this.world.floorY + 2);
    }
  }

  window.EmberGame = window.EmberGame || {};
  window.EmberGame.BlacksmithBackground = BlacksmithBackground;
})();
