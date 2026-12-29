/**
 * Rotating Gear Mechanism & Gear-Driven Blocked Doors (Phase 7)
 *
 * Connects Laser Targets → Meshing Brass/Iron Gear Trains → Blocked Gate Doors:
 *   - Laser activation spins up the driver gear with smooth inertia
 *   - Child gears auto-snap to exact pitch distance (r1 + r2) and counter-rotate
 *     at true gear ratio:  ω2 = -ω1 * (z1 / z2)
 *   - Teeth interlock accurately using phase-matched offsets
 *   - Spinning winch gears physically raise linked blocked gate doors open
 */
(function () {
  "use strict";

  class GearSystem {
    constructor(gearTrains) {
      this.trains = (gearTrains || []).map((spec) => this.buildTrain(spec));
      this.time = 0;
    }

    buildTrain(spec) {
      const gears = [];
      for (let i = 0; i < spec.gears.length; i += 1) {
        const g = spec.gears[i];
        const gear = {
          x: g.x,
          y: g.y,
          radius: g.radius,
          teeth: g.teeth,
          toothDepth: g.toothDepth || 8,
          spokes: g.spokes || 4,
          color: g.color || spec.accent || "#d9a441",
          rimColor: g.rimColor || "#2f3542",
          angle: 0,
          direction: i % 2 === 0 ? 1 : -1,
          ratio: 1,
          parentAngleOffset: 0
        };

        if (i > 0) {
          // Snap child gear to exact meshing pitch distance (r1 + r2)
          const parent = gears[i - 1];
          const dx = gear.x - parent.x;
          const dy = gear.y - parent.y;
          const dist = Math.hypot(dx, dy) || 1;
          const ideal = parent.radius + gear.radius;
          gear.x = parent.x + (dx / dist) * ideal;
          gear.y = parent.y + (dy / dist) * ideal;
          gear.ratio = parent.ratio * (parent.teeth / gear.teeth);
          gear.parentAngleOffset = Math.atan2(gear.y - parent.y, gear.x - parent.x);

          // Exact initial tooth-to-gap mesh phase
          gear.angle =
            Math.PI +
            gear.parentAngleOffset -
            (parent.teeth / gear.teeth) * (parent.angle - gear.parentAngleOffset) +
            Math.PI / gear.teeth;
        }

        gears.push(gear);
      }

      return {
        id: spec.id,
        linkedTargetId: spec.linkedTargetId,
        gateIds: spec.gateIds || (spec.gateId ? [spec.gateId] : []),
        accent: spec.accent || "#d9a441",
        speed: spec.speed || 1.75, // Driver rad/s at full spin
        winchAnchor: spec.winchAnchor || null,
        followTargetId: spec.followTargetId || null,
        gears: gears.map((g) => ({ ...g, baseX: g.x, baseY: g.y })),
        spin: 0,         // 0 = stopped, 1 = full speed
        active: false,
        driverAngle: 0,
        openAmount: 0    // 0 = gate closed, 1 = gate fully raised
      };
    }

    reset(platforms) {
      for (let i = 0; i < this.trains.length; i += 1) {
        const train = this.trains[i];
        train.spin = 0;
        train.active = false;
        train.driverAngle = 0;
        train.openAmount = 0;
        this.syncGearAngles(train);
      }
      this.syncGates(platforms);
    }

    syncGearAngles(train) {
      const gears = train.gears;
      for (let i = 0; i < gears.length; i += 1) {
        const g = gears[i];
        if (i === 0) {
          g.angle = train.driverAngle;
        } else {
          const parent = gears[i - 1];
          g.angle =
            Math.PI +
            g.parentAngleOffset -
            (parent.teeth / g.teeth) * (parent.angle - g.parentAngleOffset) +
            Math.PI / g.teeth;
        }
      }
    }

    syncGates(platforms) {
      if (!platforms) return;
      for (let i = 0; i < platforms.length; i += 1) {
        const p = platforms[i];
        if (p.style !== "gearGate") continue;
        if (p.closedH === undefined) {
          p.closedH = p.h;
          p.closedY = p.y;
        }
        const train = this.trains.find((tr) => tr.gateIds.includes(p.id));
        const open = train ? train.openAmount : 0;
        p.openAmount = open;
        // Bottom edge rises cleanly from floorY up into the stone lintel slot
        const remainingH = Math.max(0, p.closedH * (1 - open));
        p.h = remainingH;
        p.y = p.closedY;
        p.gateOpen = open > 0.72;
        p.type = p.gateOpen ? "openGate" : "solid";
      }
    }

    update(dt, puzzle, platforms) {
      this.time += dt;

      for (let i = 0; i < this.trains.length; i += 1) {
        const train = this.trains[i];
        const target = puzzle
          ? puzzle.targets.find((t) => t.id === train.linkedTargetId)
          : null;

        // If attached to a moving gear node, shift the entire meshing cluster with it!
        if (target && train.followTargetId && target.id === train.followTargetId) {
          const shiftX = target.x - target.baseX;
          const shiftY = target.y - target.baseY;
          for (let g = 0; g < train.gears.length; g += 1) {
            train.gears[g].x = train.gears[g].baseX + shiftX;
            train.gears[g].y = train.gears[g].baseY + shiftY;
          }
        }

        // Spin gently while target charges, full speed once target latches ACTIVE
        const desiredSpin = !target
          ? 0
          : target.active
            ? 1
            : target.isBeingHit
              ? 0.3 + target.charge * 0.6
              : 0;

        const accel = desiredSpin > train.spin ? 3.2 : 2.1;
        train.spin += (desiredSpin - train.spin) * Math.min(1, dt * accel);
        if (train.spin < 0.005) train.spin = 0;

        train.active = Boolean(target && target.active);
        // Reverse-unwind when a sequence resets back to unactivated!
        if (puzzle && puzzle.errorFlash > 0.2 && !train.active && train.spin > 0) {
          train.driverAngle -= train.speed * 1.4 * dt;
        } else {
          train.driverAngle += train.speed * train.spin * dt;
        }
        this.syncGearAngles(train);

        // Raise linked blocked gate door once laser activates the target/gears
        if (train.active) {
          train.openAmount = Math.min(1, train.openAmount + dt * 0.95);
        } else if (train.openAmount > 0) {
          train.openAmount = Math.max(0, train.openAmount - dt * 0.65);
        }
      }

      this.syncGates(platforms);
    }

    draw(ctx, platforms) {
      // Draw iron winch chains from the final gear down to each blocked gate
      for (let i = 0; i < this.trains.length; i += 1) {
        const train = this.trains[i];
        this.drawWinchChain(ctx, train, platforms);
      }

      // Draw every meshing gear in each train
      for (let i = 0; i < this.trains.length; i += 1) {
        const train = this.trains[i];
        for (let g = 0; g < train.gears.length; g += 1) {
          this.drawGear(ctx, train.gears[g], train.active, train.spin, train.accent);
        }
      }
    }

    drawWinchChain(ctx, train, platforms) {
      if (!train.winchAnchor || train.gears.length === 0) return;
      const last = train.gears[train.gears.length - 1];
      const primaryGateId = train.gateIds[0];
      const gate = platforms ? platforms.find((p) => p.id === primaryGateId) : null;
      const pulley = train.winchAnchor;
      const chainEndY = gate ? gate.y + Math.max(6, gate.h) : pulley.y + 40;

      ctx.save();
      // Dashed scrolling chain links moving as the gear turns
      ctx.strokeStyle = "#1a1e28";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(pulley.x, pulley.y);
      ctx.lineTo(pulley.x, chainEndY);
      ctx.stroke();

      ctx.strokeStyle = train.active ? train.accent : "#786952";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 5]);
      ctx.lineDashOffset = train.driverAngle * 14;
      ctx.stroke();
      ctx.setLineDash([]);

      // Small iron guide pulley wheel at the lintel edge
      ctx.fillStyle = "#2b313e";
      ctx.beginPath();
      ctx.arc(pulley.x, pulley.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = train.active ? train.accent : "#8a7554";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    drawGear(ctx, g, isActive, spin, accent) {
      const { x, y, radius, teeth, toothDepth, spokes, angle } = g;
      const innerR = radius - toothDepth * 0.5;
      const outerR = radius + toothDepth * 0.5;
      const step = (Math.PI * 2) / teeth;

      ctx.save();
      ctx.translate(x, y);

      // Soft ambient glow behind spinning gear
      if (spin > 0.08) {
        const glow = ctx.createRadialGradient(0, 0, radius * 0.4, 0, 0, outerR + 12);
        glow.addColorStop(0, "rgba(255, 214, 112, 0.2)");
        glow.addColorStop(0.65, isActive ? "rgba(78, 205, 196, 0.14)" : "rgba(255, 180, 80, 0.1)");
        glow.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, outerR + 12, 0, Math.PI * 2);
        ctx.fill();
      }

      // Drop shadow onto masonry wall
      ctx.save();
      ctx.translate(3, 4);
      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.beginPath();
      ctx.arc(0, 0, outerR - 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.rotate(angle);

      // Gear teeth polygon
      ctx.beginPath();
      for (let i = 0; i < teeth; i += 1) {
        const a0 = i * step;
        const a1 = a0 + step * 0.18;
        const a2 = a0 + step * 0.34;
        const a3 = a0 + step * 0.66;
        const a4 = a0 + step * 0.82;
        if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
        else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
        ctx.lineTo(Math.cos(a1) * innerR, Math.sin(a1) * innerR);
        ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
        ctx.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
        ctx.lineTo(Math.cos(a4) * innerR, Math.sin(a4) * innerR);
      }
      ctx.closePath();

      const rimGrad = ctx.createRadialGradient(-radius * 0.25, -radius * 0.25, 2, 0, 0, outerR);
      rimGrad.addColorStop(0, isActive ? "#fff0c4" : "#b89c6c");
      rimGrad.addColorStop(0.55, g.color);
      rimGrad.addColorStop(1, "#5c421c");
      ctx.fillStyle = rimGrad;
      ctx.fill();
      ctx.strokeStyle = "#1a150f";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Recessed inner cutout ring
      ctx.fillStyle = "#1d212b";
      ctx.beginPath();
      ctx.arc(0, 0, innerR * 0.72, 0, Math.PI * 2);
      ctx.fill();

      // Spokes
      ctx.strokeStyle = g.color;
      ctx.lineWidth = Math.max(4, radius * 0.18);
      for (let s = 0; s < spokes; s += 1) {
        const sa = (s * Math.PI * 2) / spokes;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(sa) * innerR * 0.75, Math.sin(sa) * innerR * 0.75);
        ctx.stroke();
      }

      // Inner rim bezel
      ctx.strokeStyle = isActive ? accent : "#3b4252";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, innerR * 0.72, 0, Math.PI * 2);
      ctx.stroke();

      // Center brass hub & axle bolt
      ctx.fillStyle = "#2b2f3b";
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(6, radius * 0.26), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isActive ? "#eaffff" : "#f2c96b";
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(3, radius * 0.11), 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  window.EmberGame = window.EmberGame || {};
  window.EmberGame.GearSystem = GearSystem;
})();
