/**
 * Phase 1 Setup Overlay (Toggle with `G`)
 *
 * Helps beginners visually inspect the 2D coordinate system:
 *   - Logical 1280x720 grid lines
 *   - Playable left/right wall boundaries
 *   - Floor plane (`floorY = 586`)
 *   - Player starting position crosshairs & live (x, y) bounding boxes
 */
(function () {
  "use strict";

  function drawSetupOverlay(ctx, world, players) {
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

    // Ground plane highlight line
    ctx.strokeStyle = "rgba(78, 205, 196, 0.9)";
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.lineTo(width, floorY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Labels for walls & floor plane
    drawTag(ctx, leftWall + 8, 128, `leftWall = ${leftWall}`, "rgba(255, 138, 61, 0.9)", false);
    drawTag(ctx, rightWall - 8, 128, `rightWall = ${rightWall}`, "rgba(255, 138, 61, 0.9)", "right");
    drawTag(ctx, width / 2, floorY + 14, `floorY = ${floorY}`, "rgba(78, 205, 196, 0.95)", "center");

    // Starting position crosshairs & live bounding boxes
    players.forEach((player) => {
      // Starting position crosshair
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
      ctx.strokeStyle = "rgba(244, 233, 214, 0.8)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(b.left, b.top, player.width, player.height);
      ctx.setLineDash([]);

      // Live coordinate readout cleanly above nameplate
      drawTag(
        ctx,
        player.x,
        b.top - 64,
        `(${Math.round(player.x)}, ${Math.round(player.y)})`,
        "#f2c96b",
        "center"
      );
    });

    ctx.restore();
  }

  function drawTag(ctx, x, y, text, borderColor, align) {
    ctx.save();
    ctx.font = "600 10.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    const w = ctx.measureText(text).width + 12;
    const h = 19;
    let drawX = x;
    if (align === "center") drawX = x - w / 2;
    else if (align === "right") drawX = x - w;

    ctx.fillStyle = "rgba(12, 16, 24, 0.84)";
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
