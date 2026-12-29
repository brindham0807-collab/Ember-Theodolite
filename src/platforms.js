/**
 * Blacksmith Workshop Platforms Renderer
 *
 * Draws elevated iron/timber catwalks, a subtle highlight on the aligned
 * drafting workbench, and the solid iron-banded supply crate on the floor.
 */
(function () {
  "use strict";

  function drawPlatforms(ctx, platforms, floorY) {
    for (let i = 0; i < platforms.length; i += 1) {
      const p = platforms[i];
      if (p.style === "crate") {
        drawSupplyCrate(ctx, p, floorY);
      } else if (p.style === "workbench") {
        drawWorkbenchDeckHighlight(ctx, p);
      } else if (p.style === "iron") {
        drawIronLedge(ctx, p);
      } else {
        drawTimberBridge(ctx, p);
      }
    }
  }

  function drawSupplyCrate(ctx, p, floorY) {
    ctx.save();
    // Ground contact shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.beginPath();
    ctx.ellipse(p.x + p.w / 2, floorY + 2, p.w * 0.62, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wooden box body
    const wood = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
    wood.addColorStop(0, "#6d462b");
    wood.addColorStop(1, "#442a18");
    ctx.fillStyle = wood;
    ctx.fillRect(p.x, p.y, p.w, p.h);

    // Diagonal brace slat
    ctx.strokeStyle = "#3a2314";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(p.x + 10, p.y + p.h - 10);
    ctx.lineTo(p.x + p.w - 10, p.y + 10);
    ctx.stroke();

    // Horizontal plank seams
    ctx.strokeStyle = "rgba(24, 14, 8, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(p.x + 6, p.y + p.h * 0.36);
    ctx.lineTo(p.x + p.w - 6, p.y + p.h * 0.36);
    ctx.moveTo(p.x + 6, p.y + p.h * 0.68);
    ctx.lineTo(p.x + p.w - 6, p.y + p.h * 0.68);
    ctx.stroke();

    // Dark iron corner bands & brass rivets
    ctx.strokeStyle = "#222631";
    ctx.lineWidth = 5;
    ctx.strokeRect(p.x + 2.5, p.y + 2.5, p.w - 5, p.h - 5);

    ctx.fillStyle = "#c9973b";
    const corners = [
      [p.x + 8, p.y + 8],
      [p.x + p.w - 8, p.y + 8],
      [p.x + 8, p.y + p.h - 8],
      [p.x + p.w - 8, p.y + p.h - 8]
    ];
    corners.forEach(([cx, cy]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Crisp top bevel highlight so players know it's standable
    ctx.fillStyle = "rgba(255, 226, 178, 0.32)";
    ctx.fillRect(p.x + 2, p.y, p.w - 4, 3);
    ctx.restore();
  }

  function drawWorkbenchDeckHighlight(ctx, p) {
    // The workbench itself is already painted in background.js at exact matching coords;
    // draw a crisp subtle edge glint & corner bolts so it reads as an active platform.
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

    // Soft cast shadow on wall below platform
    ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
    ctx.fillRect(p.x + 6, p.y + p.h, p.w - 12, 10);

    // Wall bracket triangles underneath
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

    // Main riveted iron beam
    const iron = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
    iron.addColorStop(0, "#4c5669");
    iron.addColorStop(0.35, "#323947");
    iron.addColorStop(1, "#1e232c");
    ctx.fillStyle = iron;
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, p.h, 3);
    ctx.fill();

    // Top warm ember/brass edge highlight for readability
    ctx.fillStyle = "rgba(255, 198, 130, 0.38)";
    ctx.fillRect(p.x + 2, p.y + 1, p.w - 4, 2.5);

    // Dark outline
    ctx.strokeStyle = "#14171f";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, p.h, 3);
    ctx.stroke();

    // Grate rivets along beam face
    ctx.fillStyle = "#8a97b0";
    for (let rx = p.x + 14; rx <= p.x + p.w - 14; rx += 28) {
      ctx.beginPath();
      ctx.arc(rx, p.y + p.h * 0.56, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawTimberBridge(ctx, p) {
    ctx.save();

    // Drop shadow underneath
    ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
    ctx.fillRect(p.x + 8, p.y + p.h, p.w - 16, 10);

    // Hanging iron tie-rods up to the ceiling beam
    ctx.strokeStyle = "rgba(22, 26, 36, 0.78)";
    ctx.lineWidth = 3;
    const rodXs = [p.x + 24, p.x + p.w - 24];
    rodXs.forEach((rx) => {
      ctx.beginPath();
      ctx.moveTo(rx, 64);
      ctx.lineTo(rx, p.y + 2);
      ctx.stroke();
      // Small brass collar clamp
      ctx.fillStyle = "#c9973b";
      ctx.fillRect(rx - 4, p.y - 3, 8, 5);
    });

    // Heavy oak plank beam
    const oak = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
    oak.addColorStop(0, "#6e472c");
    oak.addColorStop(0.5, "#4f321e");
    oak.addColorStop(1, "#332013");
    ctx.fillStyle = oak;
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, p.h, 3);
    ctx.fill();

    // Plank notch divisions
    ctx.strokeStyle = "rgba(22, 13, 8, 0.55)";
    ctx.lineWidth = 1.5;
    for (let sx = p.x + 48; sx < p.x + p.w - 16; sx += 52) {
      ctx.beginPath();
      ctx.moveTo(sx, p.y + 2);
      ctx.lineTo(sx, p.y + p.h - 2);
      ctx.stroke();
    }

    // Iron end caps
    ctx.fillStyle = "#262b36";
    ctx.fillRect(p.x, p.y, 10, p.h);
    ctx.fillRect(p.x + p.w - 10, p.y, 10, p.h);
    ctx.fillStyle = "#d9a441";
    ctx.fillRect(p.x + 3, p.y + p.h * 0.48 - 1.5, 4, 3);
    ctx.fillRect(p.x + p.w - 7, p.y + p.h * 0.48 - 1.5, 4, 3);

    // Crisp top walking-surface highlight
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
})();
