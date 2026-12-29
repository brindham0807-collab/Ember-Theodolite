/**
 * Setup & Collision Overlay (Toggle with `G`)
 *
 * Helps beginners visually inspect:
 *   - Logical 1280x720 grid lines
 *   - Playable wall boundaries & floor plane (`floorY = 586`)
 *   - Platform collision boxes (`SOLID` amber / `ONE-WAY` teal)
 *   - Starting position crosshairs & live player (x, y) + velocity (vx, vy)
 */
(function () {
  "use strict";

  function drawSetupOverlay(ctx, world, platforms, players, theodolite, puzzle, mirrors, traps) {
    const { width, height, floorY, leftWall, rightWall, gridSize } = world;

    ctx.save();

    // Faint coordinate grid
    ctx.strokeStyle = "rgba(242, 201, 107, 0.14)";
    ctx.lineWidth = 1;
    ctx.font = "600 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    ctx.fillStyle = "rgba(242, 201, 107, 0.62)";

    for (let x = 0; x <= width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
      if (x > 0 && x < width) {
        ctx.fillText(String(x), x + 4, 92);
      }
    }

    for (let y = 0; y <= height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
      if (y > 80 && y < height) {
        ctx.fillText(String(y), 8, y - 4);
      }
    }

    // Playable wall boundary lines
    ctx.strokeStyle = "rgba(255, 138, 61, 0.65)";
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(leftWall, 0);
    ctx.lineTo(leftWall, floorY);
    ctx.moveTo(rightWall, 0);
    ctx.lineTo(rightWall, floorY);
    ctx.stroke();

    // Lava chasm danger boxes (Level 3 Underground Forge)
    if (world.lavaPits && world.lavaPits.length > 0) {
      for (let i = 0; i < world.lavaPits.length; i += 1) {
        const pit = world.lavaPits[i];
        ctx.strokeStyle = "rgba(255, 107, 74, 0.9)";
        ctx.fillStyle = "rgba(255, 86, 34, 0.14)";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.fillRect(pit.x, pit.y, pit.w, height - pit.y);
        ctx.strokeRect(pit.x, pit.y, pit.w, height - pit.y);
        ctx.setLineDash([]);
        drawTag(ctx, pit.x + pit.w / 2, pit.y - 22, `LAVA HAZARD (${pit.x}..${pit.x + pit.w})`, "#ff6b4a", "center");
      }
    }

    // Ground plane highlight line (or basalt island top lines)
    if (world.floorSegments && world.floorSegments.length > 0) {
      ctx.strokeStyle = "rgba(78, 205, 196, 0.9)";
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2.5;
      for (let i = 0; i < world.floorSegments.length; i += 1) {
        const seg = world.floorSegments[i];
        ctx.beginPath();
        ctx.moveTo(seg.x, seg.y);
        ctx.lineTo(seg.x + seg.w, seg.y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    } else {
      ctx.strokeStyle = "rgba(78, 205, 196, 0.9)";
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, floorY);
      ctx.lineTo(width, floorY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Platform collision boxes (skip retracted open gear gates)
    for (let i = 0; i < platforms.length; i += 1) {
      const p = platforms[i];
      if (p.style === "gearGate" && p.gateOpen) continue;
      if (p.style === "laserBridge") {
        const active = p.type === "oneWay";
        ctx.save();
        ctx.strokeStyle = active ? "rgba(78, 205, 196, 0.95)" : "rgba(255, 179, 71, 0.45)";
        ctx.fillStyle = active ? "rgba(78, 205, 196, 0.16)" : "rgba(255, 179, 71, 0.06)";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.strokeRect(p.x, p.y, p.w, p.h);
        ctx.setLineDash([]);
        // Fire trap & moving obstacle hazard hitboxes
    if (traps) {
      ctx.strokeStyle = "rgba(255, 92, 64, 0.9)";
      ctx.fillStyle = "rgba(255, 92, 64, 0.14)";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      for (let i = 0; i < traps.fireTraps.length; i += 1) {
        const t = traps.fireTraps[i];
        const h = t.state === "active" ? t.height * t.intensity : t.height;
        ctx.strokeRect(t.x + 6, t.y - h, t.w - 12, h);
      }
      for (let i = 0; i < traps.obstacles.length; i += 1) {
        const o = traps.obstacles[i];
        ctx.fillRect(o.x, o.y, o.w, o.h);
        ctx.strokeRect(o.x, o.y, o.w, o.h);
      }
      ctx.setLineDash([]);
    }

    ctx.restore();
        drawTag(
          ctx,
          p.x + p.w / 2,
          p.y - 22,
          `${p.label} · ${active ? "ON" : "OFF"}`,
          active ? "#4ecdc4" : "#ffd166",
          "center"
        );
        continue;
      }
      const isSolid = p.type === "solid";
      ctx.save();
      ctx.fillStyle = isSolid
        ? "rgba(255, 155, 66, 0.16)"
        : "rgba(78, 205, 196, 0.14)";
      ctx.strokeStyle = isSolid
        ? "rgba(255, 155, 66, 0.95)"
        : "rgba(78, 205, 196, 0.92)";
      ctx.lineWidth = 2;
      if (!isSolid) {
        ctx.setLineDash([6, 4]);
      }
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.strokeRect(p.x, p.y, p.w, p.h);

      // Bold top edge for landing surface
      ctx.setLineDash([]);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + p.w, p.y);
      ctx.stroke();
      ctx.restore();

      const kind = isSolid ? "SOLID" : "1-WAY";
      const tagY = isSolid ? p.y - 24 : p.y + p.h + 5;
      drawTag(
        ctx,
        p.x + p.w / 2,
        tagY,
        `${p.label} · ${kind} (${p.x},${p.y})`,
        isSolid ? "rgba(255, 155, 66, 0.95)" : "rgba(78, 205, 196, 0.92)",
        "center"
      );
    }

    // Labels for walls & floor plane
    drawTag(ctx, leftWall + 8, 128, `leftWall = ${leftWall}`, "rgba(255, 138, 61, 0.9)", false);
    drawTag(ctx, rightWall - 8, 128, `rightWall = ${rightWall}`, "rgba(255, 138, 61, 0.9)", "right");
    drawTag(ctx, width / 2, floorY + 14, `floorY = ${floorY}`, "rgba(78, 205, 196, 0.95)", "center");

    // Starting position crosshairs & live player telemetry
    players.forEach((player) => {
      ctx.strokeStyle = player.palette.accent;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(player.startX - 10, player.startY);
      ctx.lineTo(player.startX + 10, player.startY);
      ctx.moveTo(player.startX, player.startY - 12);
      ctx.lineTo(player.startX, player.startY + 12);
      ctx.stroke();

      drawTag(
        ctx,
        player.startX,
        player.startY + 34,
        `START ${player.code} (${player.startX}, ${player.startY})`,
        player.palette.accent,
        "center"
      );

      // Live player bounding box
      const b = player.getBounds();
      ctx.strokeStyle = "rgba(244, 233, 214, 0.85)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(b.left, b.top, player.width, player.height);
      ctx.setLineDash([]);

      const stateText = `${Math.round(player.x)},${Math.round(player.y)} | v(${Math.round(player.vx)},${Math.round(player.vy)})`;
      drawTag(
        ctx,
        player.x,
        Math.max(76, b.top - 64),
        stateText,
        "#f2c96b",
        "center"
      );
    });

    // Theodolite pivot, unit direction vector & raycast hit readout
    if (theodolite) {
      const r = theodolite.ray;
      ctx.strokeStyle = "#f2c96b";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(theodolite.pivotX, theodolite.pivotY, 6, 0, Math.PI * 2);
      ctx.stroke();

      // Drawn unit-vector indicator scaled up for readability (80px = length 1.0)
      const vecLen = 80;
      const vxEnd = theodolite.pivotX + r.dx * vecLen;
      const vyEnd = theodolite.pivotY + r.dy * vecLen;
      ctx.strokeStyle = "#4ecdc4";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(theodolite.pivotX, theodolite.pivotY);
      ctx.lineTo(vxEnd, vyEnd);
      ctx.stroke();

      const t = theodolite.getTelemetry();
      drawTag(
        ctx,
        theodolite.pivotX,
        theodolite.pivotY - 98,
        `PIVOT (${theodolite.pivotX},${theodolite.pivotY}) | dir(${t.dirX.toFixed(2)}, ${t.dirY.toFixed(2)})`,
        "#4ecdc4",
        "center"
      );

      if (theodolite.laserOn) {
        const hitX = Math.max(88, Math.min(width - 110, r.endX));
        const hitY = Math.max(84, Math.min(height - 54, r.endY - 26));
        drawTag(
          ctx,
          hitX,
          hitY,
          `HIT ${r.target} (${Math.round(r.endX)},${Math.round(r.endY)}) · ${t.distance}px`,
          "#4ecdc4",
          "center"
        );
      }
    }

    // Laser Targets & Exit Door debug bounds (supports 1 or 2+ targets)
    if (puzzle) {
      const targets = puzzle.targets || [];
      for (let i = 0; i < targets.length; i += 1) {
        const tgt = targets[i];
        ctx.strokeStyle = tgt.active ? tgt.accent : "#ffd166";
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(tgt.x, tgt.y, tgt.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        drawTag(
          ctx,
          tgt.x,
          tgt.y + tgt.radius + 10,
          `${tgt.label} r=${tgt.radius} (${tgt.x},${tgt.y})`,
          tgt.active ? tgt.accent : "#ffd166",
          "center"
        );
      }

      const ex = puzzle.exit;
      ctx.strokeStyle = puzzle.solved ? "#4ecdc4" : "#ff8a3d";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(ex.x, ex.y, ex.w, ex.h);
      ctx.setLineDash([]);

      drawTag(
        ctx,
        ex.x + ex.w / 2,
        ex.y - 62,
        `EXIT · ${puzzle.solved ? "OPEN" : `${puzzle.getActiveCount()}/${targets.length}`}`,
        puzzle.solved ? "#4ecdc4" : "#ff8a3d",
        "center"
      );
    }

    // Movable mirror normals & exact angle readouts
    if (mirrors && mirrors.length > 0) {
      for (let i = 0; i < mirrors.length; i += 1) {
        const m = mirrors[i];
        const e = m.getEndpoints();
        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 1.4;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(m.x - e.nx * 36, m.y - e.ny * 36);
        ctx.lineTo(m.x + e.nx * 36, m.y + e.ny * 36);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Fire trap & moving obstacle hazard hitboxes
    if (traps) {
      ctx.strokeStyle = "rgba(255, 92, 64, 0.9)";
      ctx.fillStyle = "rgba(255, 92, 64, 0.14)";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      for (let i = 0; i < traps.fireTraps.length; i += 1) {
        const t = traps.fireTraps[i];
        const h = t.state === "active" ? t.height * t.intensity : t.height;
        ctx.strokeRect(t.x + 6, t.y - h, t.w - 12, h);
      }
      for (let i = 0; i < traps.obstacles.length; i += 1) {
        const o = traps.obstacles[i];
        ctx.fillRect(o.x, o.y, o.w, o.h);
        ctx.strokeRect(o.x, o.y, o.w, o.h);
      }
      ctx.setLineDash([]);
    }

    ctx.restore();
  }

  function drawTag(ctx, x, y, text, borderColor, align) {
    ctx.save();
    ctx.font = "600 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    const w = ctx.measureText(text).width + 12;
    const h = 18;
    let drawX = x;
    if (align === "center") drawX = x - w / 2;
    else if (align === "right") drawX = x - w;

    ctx.fillStyle = "rgba(12, 16, 24, 0.86)";
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(drawX, y, w, h, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f4e9d6";
    ctx.textBaseline = "middle";
    ctx.fillText(text, drawX + 6, y + h / 2 + 0.5);
    ctx.restore();
  }

  window.EmberGame = window.EmberGame || {};
  window.EmberGame.drawSetupOverlay = drawSetupOverlay;
})();
