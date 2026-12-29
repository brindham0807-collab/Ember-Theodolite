/**
 * Movable & Rotatable Laser Mirrors (Phase 6)
 *
 * Teaches the Law of Reflection (`θi = θr`):
 *   - Players can DRAG any mirror body to reposition it freely inside the room
 *   - Players can DRAG the brass rotation knob (or select + press `Z` / `C`
 *     or use mouse wheel) to rotate the mirror smoothly
 *   - Double-sided silvered glass reflects laser beams from either side
 *   - Exact reflection formula:  r = d - 2 * dot(d, n) * n
 */
(function () {
  "use strict";

  function normalizeDeg(deg) {
    let d = deg % 360;
    if (d < 0) d += 360;
    return d;
  }

  class LaserMirror {
    constructor(spec) {
      this.id = spec.id;
      this.label = spec.label || "M1";
      this.homeX = spec.x;
      this.homeY = spec.y;
      this.startX = spec.x;
      this.startY = spec.y;
      this.startAngleDeg = normalizeDeg(spec.angleDeg);
      this.length = spec.length || 84;
      this.halfLen = this.length / 2;
      this.knobDist = this.halfLen + 18;
      this.accent = spec.accent || "#f2c96b";
      this.gearRing = Boolean(spec.gearRing);
      this.motion = spec.motion || null;
      this.ringAngle = 0;

      this.reset();
      this.hovered = false;
      this.selected = false;
    }

    reset() {
      this.startX = this.homeX;
      this.startY = this.homeY;
      this.x = this.homeX;
      this.y = this.homeY;
      this.angleDeg = this.startAngleDeg;
      this.ringAngle = 0;
    }

    update(dt, time, isReflecting) {
      if (this.gearRing) {
        this.ringAngle += dt * (isReflecting ? 2.4 : 0.75);
      }
      if (this.motion) {
        const offset = Math.sin(time * this.motion.speed + (this.motion.phase || 0)) * this.motion.range;
        if (this.motion.axis === "y") {
          this.y = this.startY + offset;
        } else if (this.motion.axis === "x") {
          this.x = this.startX + offset;
        }
      }
    }

    getCanvasRad() {
      return (-this.angleDeg * Math.PI) / 180;
    }

    getEndpoints() {
      const rad = this.getCanvasRad();
      const tx = Math.cos(rad);
      const ty = Math.sin(rad);
      return {
        x1: this.x - tx * this.halfLen,
        y1: this.y - ty * this.halfLen,
        x2: this.x + tx * this.halfLen,
        y2: this.y + ty * this.halfLen,
        tx,
        ty,
        nx: -ty,
        ny: tx
      };
    }

    getKnobPosition() {
      const rad = this.getCanvasRad();
      return {
        x: this.x + Math.cos(rad) * this.knobDist,
        y: this.y + Math.sin(rad) * this.knobDist
      };
    }

    clampToWorld(world) {
      const pad = 42;
      this.x = Math.max(world.leftWall + pad, Math.min(world.rightWall - pad, this.x));
      this.y = Math.max(world.ceilingY + pad, Math.min(world.floorY - pad, this.y));
    }

    rotateBy(deltaDeg) {
      this.angleDeg = normalizeDeg(this.angleDeg + deltaDeg);
    }

    aimAngleToward(worldX, worldY) {
      const dx = worldX - this.x;
      const dy = worldY - this.y;
      if (Math.hypot(dx, dy) < 10) return;
      this.angleDeg = normalizeDeg((Math.atan2(-dy, dx) * 180) / Math.PI);
    }

    // Distance from point to mirror line segment for crisp grab hit-testing
    hitTest(worldX, worldY) {
      const knob = this.getKnobPosition();
      if (Math.hypot(worldX - knob.x, worldY - knob.y) <= 15) {
        return "rotate";
      }

      const { x1, y1, x2, y2 } = this.getEndpoints();
      const abx = x2 - x1;
      const aby = y2 - y1;
      const abLenSq = abx * abx + aby * aby || 1;
      const t = Math.max(0, Math.min(1, ((worldX - x1) * abx + (worldY - y1) * aby) / abLenSq));
      const cx = x1 + t * abx;
      const cy = y1 + t * aby;
      if (Math.hypot(worldX - cx, worldY - cy) <= 18) {
        return "move";
      }

      return null;
    }

    // Exact ray vs finite mirror segment intersection (double-sided)
    intersectRay(ox, oy, dx, dy) {
      const { x1, y1, x2, y2, nx, ny } = this.getEndpoints();
      const sx = x2 - x1;
      const sy = y2 - y1;
      const denom = dx * sy - dy * sx;
      if (Math.abs(denom) < 1e-8) return null;

      const qx = x1 - ox;
      const qy = y1 - oy;
      const t = (qx * sy - qy * sx) / denom;
      const u = (qx * dy - qy * dx) / denom;

      // Avoid self-intersection at bounce origin
      if (t < 2.0 || u < 0 || u > 1) return null;

      // Flip normal so whichever side the laser strikes reflects accurately
      let rnx = nx;
      let rny = ny;
      if (dx * rnx + dy * rny > 0) {
        rnx = -rnx;
        rny = -rny;
      }

      return { t, nx: rnx, ny: rny };
    }

    draw(ctx, time, isReflecting) {
      const rad = this.getCanvasRad();
      const knob = this.getKnobPosition();
      const highlighted = this.selected || this.hovered;

      ctx.save();

      // Subtle vertical/horizontal rail & rotating toothed gear bezel for gear-coupled mirrors (Phase 18)
      if (this.motion) {
        ctx.strokeStyle = "rgba(24, 28, 38, 0.72)";
        ctx.lineWidth = 6;
        ctx.beginPath();
        if (this.motion.axis === "y") {
          ctx.moveTo(this.startX, this.startY - this.motion.range - 16);
          ctx.lineTo(this.startX, this.startY + this.motion.range + 16);
        } else {
          ctx.moveTo(this.startX - this.motion.range - 16, this.startY);
          ctx.lineTo(this.startX + this.motion.range + 16, this.startY);
        }
        ctx.stroke();
        ctx.strokeStyle = "rgba(217, 164, 65, 0.35)";
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (this.gearRing) {
        const r = this.halfLen + 6;
        const teeth = 16;
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.ringAngle);
        ctx.strokeStyle = isReflecting ? "rgba(126, 249, 238, 0.55)" : "rgba(217, 164, 65, 0.42)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = isReflecting ? "#7ef9ee" : "#b88935";
        for (let i = 0; i < teeth; i += 1) {
          const a = (i * Math.PI * 2) / teeth;
          ctx.save();
          ctx.rotate(a);
          ctx.fillRect(r + 1, -2.5, 5, 5);
          ctx.restore();
        }
        ctx.restore();
      }

      // Subtle glowing halo behind selected/hovered or active reflecting mirror
      if (highlighted || isReflecting) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 4.5);
        ctx.strokeStyle = this.selected
          ? `rgba(242, 201, 107, ${0.52 + pulse * 0.3})`
          : isReflecting
            ? "rgba(78, 205, 196, 0.35)"
            : "rgba(242, 201, 107, 0.32)";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.halfLen + 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Rotating mirror bar assembly
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(rad);

      // Ornate brass frame housing
      ctx.fillStyle = "#26201a";
      ctx.beginPath();
      ctx.roundRect(-this.halfLen - 4, -8, this.length + 8, 16, 5);
      ctx.fill();

      const brass = ctx.createLinearGradient(0, -8, 0, 8);
      brass.addColorStop(0, "#fff0b3");
      brass.addColorStop(0.5, "#d9a441");
      brass.addColorStop(1, "#7c561b");
      ctx.strokeStyle = brass;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Double-sided gleaming reflective silvered glass faces
      const glassGrad = ctx.createLinearGradient(-this.halfLen, 0, this.halfLen, 0);
      glassGrad.addColorStop(0, isReflecting ? "#b8fff8" : "#89b7c4");
      glassGrad.addColorStop(0.5, isReflecting ? "#ffffff" : "#d8f0f6");
      glassGrad.addColorStop(1, isReflecting ? "#7ef9ee" : "#7faab8");
      ctx.fillStyle = glassGrad;
      ctx.fillRect(-this.halfLen, -5, this.length, 3.2);
      ctx.fillRect(-this.halfLen, 1.8, this.length, 3.2);

      // Brass end caps
      ctx.fillStyle = "#c9973b";
      ctx.fillRect(-this.halfLen - 4, -7, 6, 14);
      ctx.fillRect(this.halfLen - 2, -7, 6, 14);

      // Center pivot mount nut
      ctx.fillStyle = "#1c1f29";
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = highlighted ? "#fff2b2" : "#d9a441";
      ctx.beginPath();
      ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Brass arm & draggable rotation knob
      ctx.strokeStyle = highlighted ? "#fff0b3" : "rgba(217, 164, 65, 0.72)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(this.x + Math.cos(rad) * (this.halfLen + 4), this.y + Math.sin(rad) * (this.halfLen + 4));
      ctx.lineTo(knob.x, knob.y);
      ctx.stroke();

      ctx.fillStyle = highlighted ? "#fff0b3" : "#d9a441";
      ctx.beginPath();
      ctx.arc(knob.x, knob.y, highlighted ? 6.5 : 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#1c150a";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Compact label pill (shows angle when selected or hovered)
      const labelText = highlighted
        ? `${this.label} · ${Math.round(this.angleDeg)}°`
        : this.label;
      ctx.font = "700 9.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
      const tw = ctx.measureText(labelText).width + 10;
      const th = 16;
      const ly = this.y + this.halfLen + 14;
      ctx.fillStyle = "rgba(12, 16, 24, 0.86)";
      ctx.strokeStyle = this.selected ? "#f2c96b" : "rgba(217, 164, 65, 0.5)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(this.x - tw / 2, ly - th / 2, tw, th, 999);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f4e9d6";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(labelText, this.x, ly + 0.5);

      ctx.restore();
    }
  }

  function createMirrors(specs) {
    return (specs || []).map((s) => new LaserMirror(s));
  }

  window.EmberGame = window.EmberGame || {};
  window.EmberGame.LaserMirror = LaserMirror;
  window.EmberGame.createMirrors = createMirrors;
})();
