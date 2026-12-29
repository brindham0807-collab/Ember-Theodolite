/**
 * Workshop & Foundry Platforms, Walls & Obstacles Renderer
 *
 * Supports:
 *   - "iron"       — riveted wrought-iron catwalk with wall brackets
 *   - "timber"     — heavy oak beam bridge with hanging iron tie-rods
 *   - "workbench"  — crisp top highlight aligned with the Level 1 workbench
 *   - "crate"      — solid iron-banded wooden supply crate
 *   - "wall"       — solid coursed brick/stone divider wall with iron cap
 *   - "baffle"     — suspended iron/slate ceiling baffle obstacle
 *   - "anvilBlock" — solid oak-stump forging block with iron anvil on top
 *   - "ingotBlock" — solid timber pallet stacked with bronze & iron ingots
 */
(function () {
  "use strict";

  function updateMovingPlatforms(platforms, time) {
    for (let i = 0; i < platforms.length; i += 1) {
      const p = platforms[i];
      if (!p.motion) continue;

      if (p.baseX === undefined) {
        p.baseX = p.x;
        p.baseY = p.y;
      }

      const prevX = p.x;
      const prevY = p.y;
      const offset = Math.sin(time * p.motion.speed + (p.motion.phase || 0)) * p.motion.range;

      if (p.motion.axis === "x") {
        p.x = p.baseX + offset;
      } else if (p.motion.axis === "y") {
        p.y = p.baseY + offset;
      }

      p.dx = p.x - prevX;
      p.dy = p.y - prevY;
    }
  }

  function resetMovingPlatforms(platforms) {
    for (let i = 0; i < platforms.length; i += 1) {
      const p = platforms[i];
      if (!p.motion) continue;
      if (p.baseX !== undefined) {
        p.x = p.baseX;
        p.y = p.baseY;
      }
      p.dx = 0;
      p.dy = 0;
    }
  }

  function drawPlatforms(ctx, platforms, floorY, ceilingY) {
    const ceil = ceilingY || 64;
    for (let i = 0; i < platforms.length; i += 1) {
      const p = platforms[i];
      switch (p.style) {
        case "laserBridge":
          // Rendered dynamically by LaserBridgeSystem with hard-light glow & pylons
          break;
        case "moving":
          drawMovingPlatform(ctx, p);
          break;
        case "crate":
          drawSupplyCrate(ctx, p, floorY);
          break;
        case "workbench":
          drawWorkbenchDeckHighlight(ctx, p);
          break;
        case "wall":
          drawBrickWall(ctx, p, floorY);
          break;
        case "gearGate":
          drawGearGate(ctx, p, floorY);
          break;
        case "baffle":
          drawIronBaffle(ctx, p, ceil);
          break;
        case "anvilBlock":
          drawAnvilBlock(ctx, p, floorY);
          break;
        case "ingotBlock":
          drawIngotBlock(ctx, p, floorY);
          break;
        case "iron":
          drawIronLedge(ctx, p);
          break;
        default:
          drawTimberBridge(ctx, p, ceil);
          break;
      }
    }
  }

  function drawBrickWall(ctx, p, floorY) {
    ctx.save();
    // Base contact shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
    ctx.fillRect(p.x - 4, floorY - 4, p.w + 8, 8);

    // Stone masonry body
    const g = ctx.createLinearGradient(p.x, p.y, p.x + p.w, p.y);
    g.addColorStop(0, "#2d313d");
    g.addColorStop(0.45, "#424655");
    g.addColorStop(1, "#232630");
    ctx.fillStyle = g;
    ctx.fillRect(p.x, p.y, p.w, p.h);

    // Brick courses
    ctx.strokeStyle = "rgba(15, 17, 24, 0.65)";
    ctx.lineWidth = 1.6;
    for (let y = p.y + 20; y < p.y + p.h; y += 20) {
      ctx.beginPath();
      ctx.moveTo(p.x, y);
      ctx.lineTo(p.x + p.w, y);
      ctx.stroke();
    }

    // Iron clamp bands
    ctx.fillStyle = "#1b1f29";
    ctx.fillRect(p.x - 2, p.y + 42, p.w + 4, 8);
    ctx.fillRect(p.x - 2, p.y + p.h - 44, p.w + 4, 8);

    // Top stone capstone
    ctx.fillStyle = "#565d70";
    ctx.fillRect(p.x - 4, p.y, p.w + 8, 12);
    ctx.fillStyle = "rgba(255, 224, 180, 0.25)";
    ctx.fillRect(p.x - 4, p.y, p.w + 8, 2.5);

    ctx.strokeStyle = "#14171f";
    ctx.lineWidth = 2;
    ctx.strokeRect(p.x, p.y, p.w, p.h);
    ctx.restore();
  }

  function drawMovingPlatform(ctx, p) {
    const baseX = p.baseX !== undefined ? p.baseX : p.x;
    const baseY = p.baseY !== undefined ? p.baseY : p.y;
    const m = p.motion;

    ctx.save();

    // Draw visible bolted guide rail showing the platform's exact travel path
    if (m) {
      ctx.strokeStyle = "rgba(22, 24, 34, 0.85)";
      ctx.lineWidth = 8;
      ctx.lineCap = "round";
      ctx.beginPath();
      if (m.axis === "x") {
        const y = baseY + p.h / 2;
        ctx.moveTo(baseX + p.w * 0.25 - m.range, y);
        ctx.lineTo(baseX + p.w * 0.75 + m.range, y);
      } else {
        const x = baseX + p.w / 2;
        ctx.moveTo(x, baseY - m.range + 4);
        ctx.lineTo(x, baseY + m.range + p.h - 4);
      }
      ctx.stroke();

      ctx.strokeStyle = "rgba(217, 164, 65, 0.35)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.stroke();
      ctx.setLineDash([]);

      // End bumper stops
      ctx.fillStyle = "#5c482c";
      if (m.axis === "x") {
        const y = baseY + p.h / 2;
        ctx.beginPath();
        ctx.arc(baseX + p.w * 0.25 - m.range, y, 5, 0, Math.PI * 2);
        ctx.arc(baseX + p.w * 0.75 + m.range, y, 5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const x = baseX + p.w / 2;
        ctx.beginPath();
        ctx.arc(x, baseY - m.range + 4, 5, 0, Math.PI * 2);
        ctx.arc(x, baseY + m.range + p.h - 4, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Soft glowing magma rim underneath ferry/elevator
    ctx.fillStyle = "rgba(255, 138, 61, 0.22)";
    ctx.fillRect(p.x + 6, p.y + p.h, p.w - 12, 6);

    // Heavy riveted iron & brass carrier deck
    const grad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
    grad.addColorStop(0, "#5c667a");
    grad.addColorStop(0.45, "#343b4a");
    grad.addColorStop(1, "#1c202a");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, p.h, 4);
    ctx.fill();

    // Brass safety end caps
    ctx.fillStyle = "#d9a441";
    ctx.fillRect(p.x + 1, p.y + 1, 9, p.h - 2);
    ctx.fillRect(p.x + p.w - 10, p.y + 1, 9, p.h - 2);

    // Top warm walking-surface highlight
    ctx.fillStyle = "rgba(255, 224, 150, 0.45)";
    ctx.fillRect(p.x + 2, p.y + 1, p.w - 4, 3);

    // Amber directional chevron indicator in center
    ctx.fillStyle = "#ff9b42";
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2 + 1;
    if (m && m.axis === "x") {
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy);
      ctx.lineTo(cx - 6, cy - 4);
      ctx.lineTo(cx - 6, cy + 4);
      ctx.moveTo(cx + 12, cy);
      ctx.lineTo(cx + 6, cy - 4);
      ctx.lineTo(cx + 6, cy + 4);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 5);
      ctx.lineTo(cx - 4.5, cy);
      ctx.lineTo(cx + 4.5, cy);
      ctx.moveTo(cx, cy + 6);
      ctx.lineTo(cx - 4.5, cy + 1);
      ctx.lineTo(cx + 4.5, cy + 1);
      ctx.fill();
    }

    ctx.strokeStyle = "#14171f";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, p.h, 4);
    ctx.stroke();

    ctx.restore();
  }

  function drawGearGate(ctx, p, floorY) {
    const closedY = p.closedY !== undefined ? p.closedY : p.y;
    const closedH = p.closedH !== undefined ? p.closedH : p.h;
    const open = p.openAmount || 0;
    const accent = p.accent || "#d9a441";

    ctx.save();

    // Dark recessed iron guide channel behind the sliding portcullis
    ctx.fillStyle = "rgba(12, 15, 22, 0.45)";
    ctx.fillRect(p.x + 6, closedY, p.w - 12, closedH);

    // Draw the iron portcullis bars extending down to current `p.h`
    if (p.h > 4) {
      const gateBottom = p.y + p.h;
      const iron = ctx.createLinearGradient(p.x, p.y, p.x + p.w, p.y);
      iron.addColorStop(0, "#3d4454");
      iron.addColorStop(0.5, "#252b36");
      iron.addColorStop(1, "#181c24");
      ctx.fillStyle = iron;
      ctx.fillRect(p.x + 3, p.y, p.w - 6, p.h);

      // Vertical heavy iron bars
      ctx.strokeStyle = "#5b657a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x + 11, p.y + 2);
      ctx.lineTo(p.x + 11, gateBottom - 2);
      ctx.moveTo(p.x + p.w - 11, p.y + 2);
      ctx.lineTo(p.x + p.w - 11, gateBottom - 2);
      ctx.stroke();

      // Horizontal lock crossbars
      ctx.fillStyle = "#1c202a";
      for (let by = p.y + 24; by < gateBottom - 10; by += 34) {
        ctx.fillRect(p.x + 1, by, p.w - 2, 7);
      }

      // Glowing bottom tooth edge & lock stripe
      ctx.fillStyle = open > 0.08 ? accent : "#ff6b4a";
      ctx.fillRect(p.x + 2, gateBottom - 6, p.w - 4, 4);

      ctx.strokeStyle = "#11141a";
      ctx.lineWidth = 1.6;
      ctx.strokeRect(p.x + 3, p.y, p.w - 6, p.h);
    }

    // Small status indicator lamp mounted on the stone lintel right above the gate
    ctx.fillStyle = "#1c202a";
    ctx.beginPath();
    ctx.roundRect(p.x + p.w / 2 - 8, closedY - 14, 16, 10, 3);
    ctx.fill();
    ctx.fillStyle = p.gateOpen ? accent : open > 0.05 ? "#ffd166" : "#ff6b4a";
    ctx.beginPath();
    ctx.arc(p.x + p.w / 2, closedY - 9, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Floor threshold strip marking the gate slot (skip for elevated shutters)
    if (closedY + closedH >= floorY - 4) {
      ctx.fillStyle = p.gateOpen ? "rgba(78, 205, 196, 0.35)" : "rgba(255, 107, 74, 0.3)";
      ctx.fillRect(p.x, floorY - 3, p.w, 3);
    }

    // Optional compact shutter badge for connected puzzle gates
    if (p.badge && !p.gateOpen) {
      ctx.font = "700 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
      const text = p.badge;
      const tw = ctx.measureText(text).width + 10;
      const bx = p.x + p.w / 2 - tw / 2;
      const by = closedY + closedH + 6;
      ctx.fillStyle = "rgba(12, 16, 24, 0.88)";
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(bx, by, tw, 16, 999);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffe9c6";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, p.x + p.w / 2, by + 8.5);
    }

    ctx.restore();
  }

  function drawIronBaffle(ctx, p, ceilingY) {
    ctx.save();
    // Hanging iron chains from ceiling beam
    ctx.strokeStyle = "#1b1f28";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(p.x + p.w * 0.5, ceilingY);
    ctx.lineTo(p.x + p.w * 0.5, p.y + 4);
    ctx.stroke();

    // Heavy riveted iron plate
    const g = ctx.createLinearGradient(p.x, p.y, p.x + p.w, p.y);
    g.addColorStop(0, "#3b4252");
    g.addColorStop(0.5, "#252b36");
    g.addColorStop(1, "#181c24");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, p.h, 4);
    ctx.fill();
    ctx.strokeStyle = "#11141a";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Brass warning band at bottom tip (shows laser-blocking face clearly)
    ctx.fillStyle = "#c9973b";
    ctx.fillRect(p.x + 2, p.y + p.h - 14, p.w - 4, 8);

    // Side rivets
    ctx.fillStyle = "#7c879c";
    for (let y = p.y + 18; y < p.y + p.h - 22; y += 26) {
      ctx.beginPath();
      ctx.arc(p.x + p.w * 0.5, y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawAnvilBlock(ctx, p, floorY) {
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.beginPath();
    ctx.ellipse(p.x + p.w / 2, floorY + 2, p.w * 0.58, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Oak stump lower block
    const wood = ctx.createLinearGradient(p.x, p.y, p.x + p.w, p.y);
    wood.addColorStop(0, "#5c3b24");
    wood.addColorStop(0.5, "#472c1a");
    wood.addColorStop(1, "#2f1c11");
    ctx.fillStyle = wood;
    ctx.fillRect(p.x + 6, p.y + 28, p.w - 12, p.h - 28);

    // Iron bands around stump
    ctx.fillStyle = "#222631";
    ctx.fillRect(p.x + 4, p.y + 42, p.w - 8, 8);
    ctx.fillRect(p.x + 4, p.y + p.h - 18, p.w - 8, 8);

    // Forged steel anvil body filling top surface cleanly
    const anvil = ctx.createLinearGradient(p.x, p.y, p.x, p.y + 30);
    anvil.addColorStop(0, "#626d82");
    anvil.addColorStop(0.4, "#363d4d");
    anvil.addColorStop(1, "#212630");
    ctx.fillStyle = anvil;
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, 16, 3);
    ctx.fill();
    ctx.fillRect(p.x + 16, p.y + 14, p.w - 32, 16);

    // Highlight top edge
    ctx.fillStyle = "rgba(220, 232, 248, 0.35)";
    ctx.fillRect(p.x + 3, p.y + 1, p.w - 6, 3);
    ctx.strokeStyle = "#151921";
    ctx.lineWidth = 1.6;
    ctx.strokeRect(p.x, p.y, p.w, 16);
    ctx.restore();
  }

  function drawIngotBlock(ctx, p, floorY) {
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.beginPath();
    ctx.ellipse(p.x + p.w / 2, floorY + 2, p.w * 0.58, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Heavy framed pallet crate base
    const box = ctx.createLinearGradient(p.x, p.y + 16, p.x, p.y + p.h);
    box.addColorStop(0, "#5c3c26");
    box.addColorStop(1, "#332013");
    ctx.fillStyle = box;
    ctx.fillRect(p.x, p.y + 16, p.w, p.h - 16);
    ctx.strokeStyle = "#222631";
    ctx.lineWidth = 4;
    ctx.strokeRect(p.x + 2, p.y + 18, p.w - 4, p.h - 20);

    // Stacked bronze & iron ingots along the top surface
    const ingotW = (p.w - 8) / 3;
    for (let i = 0; i < 3; i += 1) {
      const ix = p.x + 4 + i * ingotW;
      ctx.fillStyle = i === 1 ? "#94a0b5" : "#d4984a";
      ctx.beginPath();
      ctx.roundRect(ix + 1, p.y, ingotW - 2, 16, 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 244, 214, 0.36)";
      ctx.fillRect(ix + 3, p.y + 1.5, ingotW - 6, 3);
      ctx.strokeStyle = "#1c1815";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(ix + 1, p.y, ingotW - 2, 16);
    }

    ctx.restore();
  }

  function drawSupplyCrate(ctx, p, floorY) {
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.beginPath();
    ctx.ellipse(p.x + p.w / 2, floorY + 2, p.w * 0.62, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    const wood = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
    wood.addColorStop(0, "#6d462b");
    wood.addColorStop(1, "#442a18");
    ctx.fillStyle = wood;
    ctx.fillRect(p.x, p.y, p.w, p.h);

    ctx.strokeStyle = "#3a2314";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(p.x + 10, p.y + p.h - 10);
    ctx.lineTo(p.x + p.w - 10, p.y + 10);
    ctx.stroke();

    ctx.strokeStyle = "rgba(24, 14, 8, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(p.x + 6, p.y + p.h * 0.36);
    ctx.lineTo(p.x + p.w - 6, p.y + p.h * 0.36);
    ctx.moveTo(p.x + 6, p.y + p.h * 0.68);
    ctx.lineTo(p.x + p.w - 6, p.y + p.h * 0.68);
    ctx.stroke();

    ctx.strokeStyle = "#222631";
    ctx.lineWidth = 5;
    ctx.strokeRect(p.x + 2.5, p.y + 2.5, p.w - 5, p.h - 5);

    ctx.fillStyle = "#c9973b";
    [
      [p.x + 8, p.y + 8],
      [p.x + p.w - 8, p.y + 8],
      [p.x + 8, p.y + p.h - 8],
      [p.x + p.w - 8, p.y + p.h - 8]
    ].forEach(([cx, cy]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = "rgba(255, 226, 178, 0.32)";
    ctx.fillRect(p.x + 2, p.y, p.w - 4, 3);
    ctx.restore();
  }

  function drawWorkbenchDeckHighlight(ctx, p) {
    ctx.save();
    ctx.fillStyle = "rgba(255, 226, 170, 0.22)";
    ctx.fillRect(p.x + 4, p.y, p.w - 8, 3);
    ctx.strokeStyle = "rgba(230, 185, 92, 0.38)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + 0.5);
    ctx.lineTo(p.x + p.w, p.y + 0.5);
    ctx.stroke();
    ctx.restore();
  }

  function drawIronLedge(ctx, p) {
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
    ctx.fillRect(p.x + 6, p.y + p.h, p.w - 12, 10);

    const brackets = [p.x + 22, p.x + p.w - 22];
    ctx.strokeStyle = "#1c202a";
    ctx.lineWidth = 5;
    brackets.forEach((bx) => {
      const dir = bx < p.x + p.w / 2 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(bx, p.y + p.h - 2);
      ctx.lineTo(bx, p.y + p.h + 24);
      ctx.moveTo(bx, p.y + p.h + 20);
      ctx.lineTo(bx + dir * 24, p.y + p.h - 1);
      ctx.stroke();
    });

    const iron = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
    iron.addColorStop(0, "#4c5669");
    iron.addColorStop(0.35, "#323947");
    iron.addColorStop(1, "#1e232c");
    ctx.fillStyle = iron;
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, p.h, 3);
    ctx.fill();

    ctx.fillStyle = "rgba(255, 198, 130, 0.38)";
    ctx.fillRect(p.x + 2, p.y + 1, p.w - 4, 2.5);

    ctx.strokeStyle = "#14171f";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, p.h, 3);
    ctx.stroke();

    ctx.fillStyle = "#8a97b0";
    for (let rx = p.x + 14; rx <= p.x + p.w - 14; rx += 28) {
      ctx.beginPath();
      ctx.arc(rx, p.y + p.h * 0.56, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawTimberBridge(ctx, p, ceilingY) {
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
    ctx.fillRect(p.x + 8, p.y + p.h, p.w - 16, 10);

    ctx.strokeStyle = "rgba(22, 26, 36, 0.78)";
    ctx.lineWidth = 3;
    const rodXs = [p.x + 24, p.x + p.w - 24];
    rodXs.forEach((rx) => {
      ctx.beginPath();
      ctx.moveTo(rx, ceilingY);
      ctx.lineTo(rx, p.y + 2);
      ctx.stroke();
      ctx.fillStyle = "#c9973b";
      ctx.fillRect(rx - 4, p.y - 3, 8, 5);
    });

    const oak = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
    oak.addColorStop(0, "#6e472c");
    oak.addColorStop(0.5, "#4f321e");
    oak.addColorStop(1, "#332013");
    ctx.fillStyle = oak;
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, p.h, 3);
    ctx.fill();

    ctx.strokeStyle = "rgba(22, 13, 8, 0.55)";
    ctx.lineWidth = 1.5;
    for (let sx = p.x + 48; sx < p.x + p.w - 16; sx += 52) {
      ctx.beginPath();
      ctx.moveTo(sx, p.y + 2);
      ctx.lineTo(sx, p.y + p.h - 2);
      ctx.stroke();
    }

    ctx.fillStyle = "#262b36";
    ctx.fillRect(p.x, p.y, 10, p.h);
    ctx.fillRect(p.x + p.w - 10, p.y, 10, p.h);
    ctx.fillStyle = "#d9a441";
    ctx.fillRect(p.x + 3, p.y + p.h * 0.48 - 1.5, 4, 3);
    ctx.fillRect(p.x + p.w - 7, p.y + p.h * 0.48 - 1.5, 4, 3);

    ctx.fillStyle = "rgba(255, 224, 178, 0.34)";
    ctx.fillRect(p.x + 2, p.y + 1, p.w - 4, 2.5);

    ctx.strokeStyle = "#1c130d";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, p.h, 3);
    ctx.stroke();
    ctx.restore();
  }

  window.EmberGame = window.EmberGame || {};
  window.EmberGame.drawPlatforms = drawPlatforms;
  window.EmberGame.updateMovingPlatforms = updateMovingPlatforms;
  window.EmberGame.resetMovingPlatforms = resetMovingPlatforms;
})();
