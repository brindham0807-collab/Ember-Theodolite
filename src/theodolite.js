/**
 * Theodolite Sighting Instrument & Laser Direction System (Phase 3)
 *
 * Mounted on the Center Bridge at (640, 392):
 *   - Rotatable brass tripod theodolite with leveling plate & spirit bubble
 *   - Graduated 360° degree ring + live angle arc around the pivot
 *   - Smooth keyboard rotation (`Q`/`E`, hold `Shift` for fine precision)
 *   - Click or drag anywhere on the canvas to aim directly at the cursor
 *   - Toggleable laser beam (`F`) with true 2D ray-AABB raycasting against
 *     room walls, ceiling, floor, and solid platforms (Supply Crate)
 *   - Animated direction chevrons & origin vector arrow so laser direction
 *     is crystal clear at a glance
 *
 * Angle Convention (beginner-friendly standard math angles):
 *   -   0° = Right (+1,  0)
 *   -  90° = Up    ( 0, +1)  [note: canvas Y grows downward, so dy = -sin(θ)]
 *   - 180° = Left  (-1,  0)
 *   - 270° = Down  ( 0, -1)
 */
(function () {
  "use strict";

  function normalizeDeg(deg) {
    let d = deg % 360;
    if (d < 0) d += 360;
    return d;
  }

  // Exact ray-vs-axis-aligned-box intersection (slab method)
  function intersectRayAABB(ox, oy, dx, dy, box) {
    let tmin = -Infinity;
    let tmax = Infinity;
    let nx = 0;
    let ny = 0;
    let hitNormalX = 0;
    let hitNormalY = 0;

    if (Math.abs(dx) < 1e-8) {
      if (ox < box.x || ox > box.x + box.w) return null;
    } else {
      const invX = 1 / dx;
      let t1 = (box.x - ox) * invX;
      let t2 = (box.x + box.w - ox) * invX;
      let n1 = -1;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
        n1 = 1;
      }
      if (t1 > tmin) {
        tmin = t1;
        nx = n1;
        ny = 0;
      }
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return null;
    }

    if (Math.abs(dy) < 1e-8) {
      if (oy < box.y || oy > box.y + box.h) return null;
    } else {
      const invY = 1 / dy;
      let t1 = (box.y - oy) * invY;
      let t2 = (box.y + box.h - oy) * invY;
      let n1 = -1;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
        n1 = 1;
      }
      if (t1 > tmin) {
        tmin = t1;
        nx = 0;
        ny = n1;
      }
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return null;
    }

    if (tmin < 0) return null;
    hitNormalX = nx;
    hitNormalY = ny;
    return { t: tmin, nx: hitNormalX, ny: hitNormalY };
  }

  // Ray-vs-circle intersection (for hitting the circular Laser Target)
  function intersectRayCircle(ox, oy, dx, dy, cx, cy, r) {
    const fx = ox - cx;
    const fy = oy - cy;
    const b = 2 * (fx * dx + fy * dy);
    const c = fx * fx + fy * fy - r * r;
    const disc = b * b - 4 * c;
    if (disc < 0) return null;
    const sqrtD = Math.sqrt(disc);
    let t = (-b - sqrtD) / 2;
    if (t < 0) t = (-b + sqrtD) / 2;
    if (t < 0) return null;
    const hx = ox + dx * t;
    const hy = oy + dy * t;
    const len = Math.hypot(hx - cx, hy - cy) || 1;
    return { t, nx: (hx - cx) / len, ny: (hy - cy) / len };
  }

  function hexToRgba(hex, alpha) {
    if (!hex || hex[0] !== "#" || hex.length !== 7) {
      return `rgba(78, 205, 196, ${alpha})`;
    }
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  class Theodolite {
    constructor(spec) {
      this.spec = spec;
      this.id = spec.id || "main";
      this.label = spec.label || "T1";
      this.isAuxiliary = Boolean(spec.isAuxiliary);
      this.selected = spec.selected !== undefined ? spec.selected : !this.isAuxiliary;
      this.baseX = spec.baseX;
      this.baseY = spec.baseY;
      this.pivotX = spec.baseX;
      this.pivotY = this.isAuxiliary ? spec.baseY : spec.baseY - spec.pivotHeight;
      this.lensOffset = spec.lensOffset || (this.isAuxiliary ? 24 : 34);

      this.angleDeg = normalizeDeg(spec.defaultAngleDeg);
      this.laserOn = spec.laserOn;
      this.time = 0;
      this.isPointerAiming = false;
      this.operatorNear = false;

      // Multi-bounce raycast state cached for rendering, puzzle & HUD
      this.maxBounces = spec.maxBounces || 6;
      this.segments = [];
      this.reflections = [];
      this.ray = {
        ox: this.pivotX,
        oy: this.pivotY,
        dx: -1,
        dy: 0,
        endX: this.pivotX - 100,
        endY: this.pivotY,
        nx: 1,
        ny: 0,
        distance: 0,
        totalDistance: 0,
        target: "NONE",
        hitTarget: false,
        hitTargetId: null
      };
    }

    reset() {
      this.angleDeg = normalizeDeg(this.spec.defaultAngleDeg);
      this.laserOn = this.spec.laserOn;
    }

    toggleLaser() {
      this.laserOn = !this.laserOn;
    }

    aimAt(worldX, worldY) {
      const dx = worldX - this.pivotX;
      const dy = worldY - this.pivotY;
      if (Math.hypot(dx, dy) < 8) return;
      // Convert canvas angle (Y-down) to standard math angle (Y-up)
      const mathRad = Math.atan2(-dy, dx);
      this.angleDeg = normalizeDeg((mathRad * 180) / Math.PI);
    }

    getCanvasRad() {
      // Canvas Y grows downward, so negate standard math angle
      return (-this.angleDeg * Math.PI) / 180;
    }

    getDirection() {
      const rad = this.getCanvasRad();
      return { dx: Math.cos(rad), dy: Math.sin(rad) };
    }

    getCardinalLabel() {
      const a = this.angleDeg;
      if (a >= 337.5 || a < 22.5) return "E";
      if (a < 67.5) return "NE";
      if (a < 112.5) return "N";
      if (a < 157.5) return "NW";
      if (a < 202.5) return "W";
      if (a < 247.5) return "SW";
      if (a < 292.5) return "S";
      return "SE";
    }

    update(dt, input, world, platforms, players, puzzleTargets, mirrors, allowKeyboard) {
      this.time += dt;
      const canUseKeys = allowKeyboard !== false;

      // Toggle laser ON / OFF (only when this emitter is active or main)
      if (canUseKeys && input.wasPressed(this.spec.controls.toggleLaser)) {
        this.toggleLaser();
      }

      // Keyboard rotation (Q = CCW / increase math angle, E = CW / decrease math angle)
      if (canUseKeys) {
        const fine = input.isDown(this.spec.controls.fine)
          ? this.spec.fineMultiplier
          : 1;
        let turnDir = 0;
        if (input.isDown(this.spec.controls.rotateCCW)) turnDir += 1;
        if (input.isDown(this.spec.controls.rotateCW)) turnDir -= 1;

        if (turnDir !== 0) {
          this.angleDeg = normalizeDeg(
            this.angleDeg + turnDir * this.spec.rotateSpeedDeg * fine * dt
          );
        }
      }

      // Check if either player is standing near the instrument (subtle visual cue)
      this.operatorNear = false;
      for (let i = 0; i < players.length; i += 1) {
        const p = players[i];
        const dist = Math.hypot(p.x - this.pivotX, p.y - p.height * 0.5 - this.pivotY);
        if (dist < 108) {
          this.operatorNear = true;
          break;
        }
      }

      // Compute multi-bounce raycast from the telescope objective lens
      this.castRay(world, platforms, puzzleTargets, mirrors || []);
    }

    castRay(world, platforms, puzzleTargets, mirrors) {
      const initDir = this.getDirection();
      let ox = this.pivotX + initDir.dx * this.lensOffset;
      let oy = this.pivotY + initDir.dy * this.lensOffset;
      let dx = initDir.dx;
      let dy = initDir.dy;
      let remaining = this.spec.maxRange;

      this.segments = [];
      this.reflections = [];
      let totalDistance = 0;

      const targets = Array.isArray(puzzleTargets)
        ? puzzleTargets
        : puzzleTargets
          ? [puzzleTargets]
          : [];

      let finalHit = {
        ox,
        oy,
        dx,
        dy,
        endX: ox,
        endY: oy,
        nx: -dx,
        ny: -dy,
        distance: 0,
        target: "NONE",
        hitTarget: false,
        hitTargetId: null
      };

      for (let bounce = 0; bounce <= this.maxBounces; bounce += 1) {
        let bestT = remaining;
        let bestNx = -dx;
        let bestNy = -dy;
        let bestTarget = "RANGE";
        let hitKind = "end";
        let hitTargetId = null;
        let hitMirror = null;

        // Room walls, ceiling & floor
        if (dx < -1e-8) {
          const t = (world.leftWall - ox) / dx;
          if (t >= 0 && t < bestT) {
            bestT = t;
            bestNx = 1;
            bestNy = 0;
            bestTarget = "WEST WALL";
          }
        } else if (dx > 1e-8) {
          const t = (world.rightWall - ox) / dx;
          if (t >= 0 && t < bestT) {
            bestT = t;
            bestNx = -1;
            bestNy = 0;
            bestTarget = "EAST WALL";
          }
        }

        if (dy < -1e-8) {
          const t = (this.spec.ceilingY - oy) / dy;
          if (t >= 0 && t < bestT) {
            bestT = t;
            bestNx = 0;
            bestNy = 1;
            bestTarget = "CEILING";
          }
        } else if (dy > 1e-8) {
          const t = (world.floorY - oy) / dy;
          if (t >= 0 && t < bestT) {
            bestT = t;
            bestNx = 0;
            bestNy = -1;
            bestTarget = "FLOOR";
          }
        }

        // Solid walls, baffles, crates & obstacles block the laser cleanly
        for (let i = 0; i < platforms.length; i += 1) {
          const plat = platforms[i];
          if (plat.type !== "solid") continue;
          const hit = intersectRayAABB(ox, oy, dx, dy, plat);
          if (hit && hit.t >= 0 && hit.t < bestT) {
            bestT = hit.t;
            bestNx = hit.nx;
            bestNy = hit.ny;
            bestTarget = plat.label.toUpperCase();
          }
        }

        // Check laser targets
        for (let i = 0; i < targets.length; i += 1) {
          const tgt = targets[i];
          const hit = intersectRayCircle(ox, oy, dx, dy, tgt.x, tgt.y, tgt.radius);
          if (hit && hit.t >= 0 && hit.t < bestT) {
            bestT = hit.t;
            bestNx = hit.nx;
            bestNy = hit.ny;
            bestTarget = tgt.label.toUpperCase();
            hitKind = "target";
            hitTargetId = tgt.id;
          }
        }

        // Check movable laser mirrors
        for (let i = 0; i < mirrors.length; i += 1) {
          const m = mirrors[i];
          const hit = m.intersectRay(ox, oy, dx, dy);
          if (hit && hit.t < bestT) {
            bestT = hit.t;
            bestNx = hit.nx;
            bestNy = hit.ny;
            bestTarget = m.label.toUpperCase();
            hitKind = "mirror";
            hitTargetId = null;
            hitMirror = m;
          }
        }

        const endX = ox + dx * bestT;
        const endY = oy + dy * bestT;
        this.segments.push({ ox, oy, dx, dy, endX, endY, distance: bestT, bounce });
        totalDistance += bestT;
        remaining -= bestT;

        finalHit = {
          ox,
          oy,
          dx,
          dy,
          endX,
          endY,
          nx: bestNx,
          ny: bestNy,
          distance: totalDistance,
          totalDistance,
          target: bestTarget,
          hitTarget: hitKind === "target",
          hitTargetId
        };

        if (hitKind === "mirror" && hitMirror && bounce < this.maxBounces && remaining > 8) {
          // Exact Law of Reflection: r = d - 2(d · n)n
          const dot = dx * bestNx + dy * bestNy;
          const rdx = dx - 2 * dot * bestNx;
          const rdy = dy - 2 * dot * bestNy;
          const cosInc = Math.max(0, Math.min(1, -dot));
          const incidenceDeg = (Math.acos(cosInc) * 180) / Math.PI;

          this.reflections.push({
            mirrorId: hitMirror.id,
            x: endX,
            y: endY,
            nx: bestNx,
            ny: bestNy,
            inDx: -dx,
            inDy: -dy,
            outDx: rdx,
            outDy: rdy,
            angleDeg: incidenceDeg
          });

          // Advance slightly along reflected ray to prevent self-hit
          ox = endX + rdx * 2.2;
          oy = endY + rdy * 2.2;
          dx = rdx;
          dy = rdy;
        } else {
          break;
        }
      }

      this.ray = finalHit;
    }

    hitTest(worldX, worldY) {
      return Math.hypot(worldX - this.pivotX, worldY - this.pivotY) <= (this.isAuxiliary ? 28 : 34);
    }

    drawInstrument(ctx) {
      if (this.isAuxiliary) {
        this.drawTurret(ctx);
        return;
      }
      const { baseX, baseY, pivotX, pivotY } = this;
      const rad = this.getCanvasRad();

      ctx.save();

      // Active emitter highlight ring when multiple laser sources are present
      if (this.selected) {
        ctx.strokeStyle = hexToRgba(this.spec.color, 0.35);
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(pivotX, pivotY, 50, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Contact shadow on Center Bridge
      ctx.fillStyle = "rgba(0, 0, 0, 0.44)";
      ctx.beginPath();
      ctx.ellipse(baseX, baseY + 2, 34, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle glowing "OPERATOR READY" ring when a player stands beside it
      if (this.operatorNear) {
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 5);
        ctx.strokeStyle = `rgba(242, 201, 107, ${0.42 + pulse * 0.35})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(baseX, baseY + 2, 39 + pulse * 3, 7, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // --- Tripod wooden legs with brass collars & foot ferrules ---
      const legs = [
        { fx: baseX - 24, fy: baseY + 1, color: "#6a4326" },
        { fx: baseX, fy: baseY + 2, color: "#4d2f1a" },
        { fx: baseX + 24, fy: baseY + 1, color: "#6a4326" }
      ];
      legs.forEach((leg) => {
        ctx.strokeStyle = "#1c130d";
        ctx.lineWidth = 7;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(baseX, pivotY + 22);
        ctx.lineTo(leg.fx, leg.fy - 2);
        ctx.stroke();

        ctx.strokeStyle = leg.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(baseX, pivotY + 22);
        ctx.lineTo(leg.fx, leg.fy - 2);
        ctx.stroke();

        // Brass ferrule foot
        ctx.fillStyle = "#d9a441";
        ctx.beginPath();
        ctx.arc(leg.fx, leg.fy - 1, 2.8, 0, Math.PI * 2);
        ctx.fill();
      });

      // --- Brass tribrach leveling plate & spirit bubble ---
      ctx.fillStyle = "#9d722c";
      ctx.beginPath();
      ctx.roundRect(baseX - 18, pivotY + 16, 36, 8, 3);
      ctx.fill();
      ctx.fillStyle = "#f2c96b";
      ctx.fillRect(baseX - 15, pivotY + 17, 30, 2.5);

      // Spirit level bubble vial
      ctx.fillStyle = "#1b3a3a";
      ctx.beginPath();
      ctx.roundRect(baseX - 7, pivotY + 19, 14, 4, 2);
      ctx.fill();
      ctx.fillStyle = "#7ef9ee";
      const bubbleOffset = Math.sin(this.time * 1.6) * 0.9;
      ctx.beginPath();
      ctx.arc(baseX + bubbleOffset, pivotY + 21, 1.6, 0, Math.PI * 2);
      ctx.fill();

      // Central U-yoke standards holding the optical pivot
      ctx.fillStyle = "#b5852e";
      ctx.fillRect(baseX - 12, pivotY - 2, 4, 20);
      ctx.fillRect(baseX + 8, pivotY - 2, 4, 20);
      ctx.fillStyle = "#f2c96b";
      ctx.fillRect(baseX - 11, pivotY, 2, 16);
      ctx.fillRect(baseX + 9, pivotY, 2, 16);

      // --- Graduated 360° brass protractor ring around pivot ---
      const ringR = 44;
      ctx.save();
      ctx.strokeStyle = "rgba(242, 201, 107, 0.32)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, ringR, 0, Math.PI * 2);
      ctx.stroke();

      // Degree tick marks every 15°, taller every 45°
      for (let d = 0; d < 360; d += 15) {
        const a = (-d * Math.PI) / 180;
        const major = d % 90 === 0;
        const mid = d % 45 === 0;
        const inner = ringR - (major ? 8 : mid ? 5.5 : 3.5);
        ctx.strokeStyle = major
          ? "rgba(242, 201, 107, 0.85)"
          : "rgba(242, 201, 107, 0.4)";
        ctx.lineWidth = major ? 1.8 : 1;
        ctx.beginPath();
        ctx.moveTo(pivotX + Math.cos(a) * inner, pivotY + Math.sin(a) * inner);
        ctx.lineTo(pivotX + Math.cos(a) * ringR, pivotY + Math.sin(a) * ringR);
        ctx.stroke();
      }

      // Dashed horizontal 0° reference line
      ctx.strokeStyle = "rgba(242, 201, 107, 0.42)";
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.lineTo(pivotX + ringR + 18, pivotY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Swept angle arc from 0° to current laser angle (counter-clockwise in math space)
      if (this.angleDeg > 0.5 && this.angleDeg < 359.5) {
        ctx.strokeStyle = this.laserOn
          ? "rgba(78, 205, 196, 0.82)"
          : "rgba(242, 201, 107, 0.5)";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(pivotX, pivotY, 26, 0, rad, true);
        ctx.stroke();
      }
      ctx.restore();

      // --- Rotating telescopic brass sighting tube ---
      ctx.save();
      ctx.translate(pivotX, pivotY);
      ctx.rotate(rad);

      // Eyepiece (rear)
      ctx.fillStyle = "#262b36";
      ctx.beginPath();
      ctx.roundRect(-24, -6, 9, 12, 2);
      ctx.fill();

      // Main stepped brass optical barrel
      const barrelGrad = ctx.createLinearGradient(0, -9, 0, 9);
      barrelGrad.addColorStop(0, "#fff0b3");
      barrelGrad.addColorStop(0.45, "#d9a441");
      barrelGrad.addColorStop(1, "#7c561b");
      ctx.fillStyle = barrelGrad;
      ctx.beginPath();
      ctx.roundRect(-16, -7, 36, 14, 3);
      ctx.fill();
      ctx.strokeStyle = "#291c09";
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Wider objective bell housing (front)
      ctx.fillStyle = barrelGrad;
      ctx.beginPath();
      ctx.roundRect(16, -10, 17, 20, 3);
      ctx.fill();
      ctx.stroke();

      // Focus knob ring
      ctx.fillStyle = "#9c6f25";
      ctx.fillRect(-3, -9, 6, 18);

      // Objective lens glow
      ctx.fillStyle = this.laserOn ? this.spec.color : "#354952";
      ctx.beginPath();
      ctx.ellipse(33, 0, 3.2, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      if (this.laserOn) {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.ellipse(34, 0, 1.8, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Center pivot pin
      ctx.fillStyle = "#261b0a";
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f2c96b";
      ctx.beginPath();
      ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
      ctx.restore();
    }

    drawTurret(ctx) {
      const { pivotX, pivotY } = this;
      const rad = this.getCanvasRad();
      const col = this.spec.color || "#ff9b42";

      ctx.save();
      // Selected halo ring
      if (this.selected) {
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 5);
        ctx.strokeStyle = hexToRgba(col, 0.55 + pulse * 0.35);
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(pivotX, pivotY, 28, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Wall mount armored housing
      ctx.fillStyle = "#1d222e";
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#b88935";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Rotating emitter barrel
      ctx.save();
      ctx.translate(pivotX, pivotY);
      ctx.rotate(rad);
      ctx.fillStyle = "#d9a441";
      ctx.beginPath();
      ctx.roundRect(-8, -7, 30, 14, 3);
      ctx.fill();
      ctx.strokeStyle = "#1b1409";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = this.laserOn ? col : "#3e4656";
      ctx.beginPath();
      ctx.ellipse(22, 0, 3, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(22.5, 0, 1.5, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Compact emitter badge
      ctx.font = "700 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
      const tw = ctx.measureText(this.label).width + 10;
      ctx.fillStyle = "rgba(12, 16, 24, 0.88)";
      ctx.strokeStyle = col;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(pivotX - tw / 2, pivotY + 24, tw, 15, 999);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f4e9d6";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(this.label, pivotX, pivotY + 32);
      ctx.restore();
    }

    drawLaser(ctx) {
      if (!this.laserOn || this.segments.length === 0) return;

      const rad = this.getCanvasRad();
      const pulse = 0.9 + Math.sin(this.time * 16) * 0.1;

      ctx.save();
      ctx.lineCap = "round";

      // Draw every laser segment (primary + reflected bounces!)
      for (let s = 0; s < this.segments.length; s += 1) {
        const seg = this.segments[s];
        const segRad = Math.atan2(seg.dy, seg.dx);
        const isBounce = seg.bounce > 0;

        // Soft wide additive laser halo (uses each source's own beam hue!)
        const primaryColor = this.spec.color || "#4ecdc4";
        ctx.strokeStyle = isBounce
          ? hexToRgba(this.isAuxiliary ? primaryColor : "#ffd166", 0.24 * pulse)
          : hexToRgba(primaryColor, 0.24 * pulse);
        ctx.lineWidth = isBounce ? 13 : 14;
        ctx.beginPath();
        ctx.moveTo(seg.ox, seg.oy);
        ctx.lineTo(seg.endX, seg.endY);
        ctx.stroke();

        // Medium glowing beam
        ctx.strokeStyle = isBounce
          ? hexToRgba(this.isAuxiliary ? primaryColor : "#ffe082", 0.66 * pulse)
          : hexToRgba(primaryColor, 0.68 * pulse);
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(seg.ox, seg.oy);
        ctx.lineTo(seg.endX, seg.endY);
        ctx.stroke();

        // Razor-crisp bright core
        ctx.strokeStyle = isBounce ? "#fffdf2" : this.spec.coreColor || "#eaffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(seg.ox, seg.oy);
        ctx.lineTo(seg.endX, seg.endY);
        ctx.stroke();

        // Animated direction chevrons along each segment
        const spacing = 54;
        const travel = (this.time * 92) % spacing;
        ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
        ctx.lineWidth = 1.8;
        for (let dist = travel + 22; dist < seg.distance - 18; dist += spacing) {
          const cx = seg.ox + seg.dx * dist;
          const cy = seg.oy + seg.dy * dist;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(segRad);
          ctx.beginPath();
          ctx.moveTo(-5, -5.5);
          ctx.lineTo(3, 0);
          ctx.lineTo(-5, 5.5);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Origin direction arrow tip just beyond the protractor ring
      const first = this.segments[0];
      if (first.distance > 38) {
        const ax = first.ox + first.dx * 30;
        const ay = first.oy + first.dy * 30;
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(rad);
        ctx.fillStyle = "#f2c96b";
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(-3, -5);
        ctx.lineTo(-1, 0);
        ctx.lineTo(-3, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Educational Reflection Diagrams: normal line + θi = θr angle arcs!
      for (let i = 0; i < this.reflections.length; i += 1) {
        const ref = this.reflections[i];

        // Dashed normal line perpendicular to the mirror surface
        ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(ref.x, ref.y);
        ctx.lineTo(ref.x + ref.nx * 46, ref.y + ref.ny * 46);
        ctx.stroke();
        ctx.setLineDash([]);

        // Bright bounce flare
        const bGlow = ctx.createRadialGradient(ref.x, ref.y, 1, ref.x, ref.y, 20);
        bGlow.addColorStop(0, "rgba(255, 255, 255, 0.95)");
        bGlow.addColorStop(0.4, "rgba(255, 209, 102, 0.7)");
        bGlow.addColorStop(1, "rgba(255, 209, 102, 0)");
        ctx.fillStyle = bGlow;
        ctx.beginPath();
        ctx.arc(ref.x, ref.y, 20, 0, Math.PI * 2);
        ctx.fill();

        // Law of reflection readout badge: θi = θr
        const theta = ref.angleDeg.toFixed(0);
        const tag = `θi=${theta}° = θr=${theta}°`;
        const lx = ref.x + ref.nx * 58;
        const ly = ref.y + ref.ny * 58;
        ctx.font = "700 9.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
        const tw = ctx.measureText(tag).width + 10;
        const th = 16;
        ctx.fillStyle = "rgba(12, 16, 24, 0.88)";
        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.roundRect(lx - tw / 2, ly - th / 2, tw, th, 999);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fff4d4";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(tag, lx, ly + 0.5);
      }

      // Glowing impact reticle at final endpoint
      const { endX, endY, nx, ny } = this.ray;
      const sparkR = 7 + Math.sin(this.time * 22) * 2;
      const glow = ctx.createRadialGradient(endX, endY, 1, endX, endY, 26);
      glow.addColorStop(0, "rgba(255, 255, 255, 0.95)");
      glow.addColorStop(0.28, this.reflections.length > 0 ? "rgba(255, 209, 102, 0.8)" : "rgba(78, 205, 196, 0.8)");
      glow.addColorStop(1, "rgba(78, 205, 196, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(endX, endY, 26, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#eaffff";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(endX, endY, sparkR, 0, Math.PI * 2);
      ctx.stroke();

      // Normal arrow where final beam terminates
      ctx.strokeStyle = "rgba(242, 201, 107, 0.8)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(endX, endY);
      ctx.lineTo(endX + nx * 18, endY + ny * 18);
      ctx.stroke();

      // Compact floating angle label near the instrument (omit on compact wall turrets)
      if (!this.isAuxiliary || this.selected) {
        const labelDist = this.isAuxiliary ? 44 : 66;
        const lx = this.pivotX + Math.cos(rad) * labelDist;
        const ly = this.pivotY + Math.sin(rad) * labelDist;
        const angleLabel = `${this.angleDeg.toFixed(1)}° ${this.getCardinalLabel()}`;
        ctx.font = "700 10.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
        const tw = ctx.measureText(angleLabel).width + 10;
        const th = 18;
        ctx.fillStyle = "rgba(12, 16, 24, 0.84)";
        ctx.strokeStyle = this.spec.color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(lx - tw / 2, ly - th / 2, tw, th, 999);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#eaffff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(angleLabel, lx, ly + 0.5);
      }

      ctx.restore();
    }

    getTelemetry() {
      const mathDx = Math.cos((this.angleDeg * Math.PI) / 180);
      const mathDy = Math.sin((this.angleDeg * Math.PI) / 180);
      return {
        angleDeg: this.angleDeg,
        cardinal: this.getCardinalLabel(),
        laserOn: this.laserOn,
        dirX: mathDx,
        dirY: mathDy,
        distance: Math.round(this.ray.distance),
        bounces: this.reflections.length,
        target: this.ray.target
      };
    }
  }

  window.EmberGame = window.EmberGame || {};
  window.EmberGame.Theodolite = Theodolite;
})();
