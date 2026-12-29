/**
 * Fire Traps & Moving Mechanical Obstacles (Phase 13: Dark Mechanical Chamber)
 *
 * Cyclic Fire Traps:
 *   - 3 clear phases for fair timing: IDLE → WARNING (pilot telegraph) → ACTIVE (flame jet)
 *   - Recessed iron nozzle grate with caution stripes & roaring layered flames
 *
 * Moving Obstacles:
 *   - Heavy riveted piston blocks / sliding hazard rams on visible iron tracks
 *   - Painted with amber-black industrial hazard stripes & glowing crimson bumpers
 *   - Touching an active flame jet or moving obstacle sparks, shakes & respawns the player
 */
(function () {
  "use strict";

  class ChamberTrapSystem {
    constructor(fireTraps, movingObstacles) {
      this.fireTraps = (fireTraps || []).map((t) => ({
        ...t,
        idleTime: t.idleTime || 1.4,
        warnTime: t.warnTime || 0.65,
        activeTime: t.activeTime || 1.2,
        phaseOffset: t.phaseOffset || 0,
        state: "idle",
        intensity: 0
      }));

      this.obstacles = (movingObstacles || []).map((o) => ({
        ...o,
        baseX: o.x,
        baseY: o.y,
        dx: 0,
        dy: 0
      }));

      this.time = 0;
      this.particles = [];
      this.shakeTimer = 0;
      this.shakeIntensity = 0;
    }

    reset() {
      this.time = 0;
      this.particles.length = 0;
      this.shakeTimer = 0;
      this.shakeIntensity = 0;
      for (let i = 0; i < this.obstacles.length; i += 1) {
        const o = this.obstacles[i];
        o.x = o.baseX;
        o.y = o.baseY;
        o.dx = 0;
        o.dy = 0;
      }
    }

    getShakeOffset() {
      if (this.shakeTimer <= 0) return { x: 0, y: 0 };
      const amp = this.shakeIntensity * (this.shakeTimer / 0.28);
      return {
        x: (Math.random() - 0.5) * 2 * amp,
        y: (Math.random() - 0.5) * 2 * amp
      };
    }

    spawnSparks(x, y, color, count) {
      for (let i = 0; i < count; i += 1) {
        const a = Math.random() * Math.PI * 2;
        const speed = 90 + Math.random() * 210;
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed - 60,
          size: 2.2 + Math.random() * 3.8,
          color,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.35
        });
      }
    }

    update(dt, players, onDamage) {
      this.time += dt;
      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      }

      // 1. Update cyclic fire traps
      for (let i = 0; i < this.fireTraps.length; i += 1) {
        const t = this.fireTraps[i];
        const cycle = t.idleTime + t.warnTime + t.activeTime;
        const pos = ((this.time + t.phaseOffset) % cycle + cycle) % cycle;

        if (pos < t.idleTime) {
          t.state = "idle";
          t.intensity = Math.max(0, t.intensity - dt * 6);
        } else if (pos < t.idleTime + t.warnTime) {
          t.state = "warning";
          const local = (pos - t.idleTime) / t.warnTime;
          t.intensity = 0.2 + local * 0.25;
        } else {
          t.state = "active";
          t.intensity = Math.min(1, t.intensity + dt * 9);
          if (Math.random() < dt * 16) {
            this.particles.push({
              x: t.x + t.w * (0.2 + Math.random() * 0.6),
              y: t.y - t.height * (0.4 + Math.random() * 0.5),
              vx: (Math.random() - 0.5) * 40,
              vy: -(60 + Math.random() * 90),
              size: 1.8 + Math.random() * 2.4,
              color: "#ffe07a",
              life: 0,
              maxLife: 0.25 + Math.random() * 0.2
            });
          }
        }
      }

      // 2. Update moving mechanical obstacles
      for (let i = 0; i < this.obstacles.length; i += 1) {
        const o = this.obstacles[i];
        const prevX = o.x;
        const prevY = o.y;
        const offset = Math.sin(this.time * o.motion.speed + (o.motion.phase || 0)) * o.motion.range;
        if (o.motion.axis === "x") {
          o.x = o.baseX + offset;
        } else {
          o.y = o.baseY + offset;
        }
        o.dx = o.x - prevX;
        o.dy = o.y - prevY;
      }

      // 3. Update spark particles
      for (let i = this.particles.length - 1; i >= 0; i -= 1) {
        const p = this.particles[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 320 * dt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
        }
      }

      // 4. Player collision against active fire jets & moving obstacles
      for (let pIdx = 0; pIdx < players.length; pIdx += 1) {
        const p = players[pIdx];
        // Slight generous inner hitbox for fair dodging
        const pLeft = p.x - p.width * 0.36;
        const pRight = p.x + p.width * 0.36;
        const pTop = p.y - p.height + 10;
        const pBottom = p.y - 4;

        let hit = false;

        for (let i = 0; i < this.fireTraps.length; i += 1) {
          const t = this.fireTraps[i];
          if (t.state !== "active" || t.intensity < 0.6) continue;
          const jetH = t.height * t.intensity;
          const fLeft = t.x + 6;
          const fRight = t.x + t.w - 6;
          const fTop = t.y - jetH;
          const fBottom = t.y;
          if (pRight > fLeft && pLeft < fRight && pBottom > fTop && pTop < fBottom) {
            this.spawnSparks(p.x, p.y - p.height * 0.5, "#ff7e29", 18);
            this.spawnSparks(p.x, p.y - p.height * 0.5, "#ffe07a", 10);
            hit = "fire";
            break;
          }
        }

        if (!hit) {
          for (let i = 0; i < this.obstacles.length; i += 1) {
            const o = this.obstacles[i];
            if (pRight > o.x + 3 && pLeft < o.x + o.w - 3 && pBottom > o.y + 3 && pTop < o.y + o.h - 3) {
              this.spawnSparks(p.x, p.y - p.height * 0.5, "#ff5c40", 16);
              this.spawnSparks(p.x, p.y - p.height * 0.5, "#ffd166", 12);
              hit = "obstacle";
              break;
            }
          }
        }

        if (hit) {
          const isFire = hit === "fire";
          const dmg = isFire ? 35 : 30;
          const label = isFire ? "FIRE TRAP" : "PISTON OBSTACLE";
          const dealt = p.takeDamage(dmg, label, { knockback: true, invulnDuration: 1.05 });
          if (dealt) {
            this.shakeTimer = 0.28;
            this.shakeIntensity = 6;
            if (typeof onDamage === "function") {
              onDamage(p, dmg, label);
            }
          }
        }
      }
    }

    draw(ctx) {
      // Moving obstacle tracks first
      for (let i = 0; i < this.obstacles.length; i += 1) {
        this.drawObstacleTrack(ctx, this.obstacles[i]);
      }

      // Fire trap nozzle grates & flame jets
      for (let i = 0; i < this.fireTraps.length; i += 1) {
        this.drawFireTrap(ctx, this.fireTraps[i]);
      }

      // Moving mechanical obstacle bodies
      for (let i = 0; i < this.obstacles.length; i += 1) {
        this.drawObstacle(ctx, this.obstacles[i]);
      }

      // Sparks
      for (let i = 0; i < this.particles.length; i += 1) {
        const p = this.particles[i];
        const t = p.life / p.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - t);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 - t * 0.35), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    drawFireTrap(ctx, t) {
      const cx = t.x + t.w / 2;
      ctx.save();

      // Flame jet glow & layered tongues
      if (t.state === "warning" || t.state === "active") {
        const jetH =
          t.state === "warning"
            ? 24 + Math.sin(this.time * 28) * 6
            : t.height * t.intensity;

        const glow = ctx.createRadialGradient(cx, t.y - jetH * 0.35, 6, cx, t.y - jetH * 0.4, jetH * 0.95);
        glow.addColorStop(0, t.state === "active" ? "rgba(255, 160, 48, 0.55)" : "rgba(255, 140, 40, 0.25)");
        glow.addColorStop(1, "rgba(255, 60, 10, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(cx - jetH, t.y - jetH - 24, jetH * 2, jetH + 30);

        const layers = [
          { w: t.w * 0.92, h: jetH, color: "#ff4d1a", alpha: 0.85 },
          { w: t.w * 0.66, h: jetH * 0.84, color: "#ff9b30", alpha: 0.92 },
          { w: t.w * 0.38, h: jetH * 0.62, color: "#fff2a8", alpha: 0.96 }
        ];
        layers.forEach((l, idx) => {
          const sway = Math.sin(this.time * (18 + idx * 5) + t.x * 0.1) * (t.state === "active" ? 6 : 2.5);
          ctx.fillStyle = l.color;
          ctx.globalAlpha = l.alpha;
          ctx.beginPath();
          ctx.moveTo(cx - l.w / 2, t.y);
          ctx.quadraticCurveTo(cx - l.w * 0.35 + sway * 0.4, t.y - l.h * 0.6, cx + sway, t.y - l.h);
          ctx.quadraticCurveTo(cx + l.w * 0.35 + sway * 0.4, t.y - l.h * 0.6, cx + l.w / 2, t.y);
          ctx.closePath();
          ctx.fill();
        });
        ctx.globalAlpha = 1;
      }

      // Recessed hazard floor nozzle grate
      ctx.fillStyle = "#171a22";
      ctx.beginPath();
      ctx.roundRect(t.x - 4, t.y - 4, t.w + 8, 12, 3);
      ctx.fill();
      ctx.strokeStyle = t.state === "warning" ? "#ffd166" : t.state === "active" ? "#ff5c40" : "#5c4a2e";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Glowing ember vents inside grate
      for (let gx = t.x + 6; gx < t.x + t.w - 4; gx += 11) {
        ctx.fillStyle =
          t.state === "active"
            ? "#fff0a6"
            : t.state === "warning"
              ? "#ff9b42"
              : "rgba(255, 92, 40, 0.38)";
        ctx.fillRect(gx, t.y - 1, 6, 5);
      }

      ctx.restore();
    }

    drawObstacleTrack(ctx, o) {
      const m = o.motion;
      ctx.save();
      ctx.strokeStyle = "rgba(18, 20, 28, 0.9)";
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.beginPath();
      if (m.axis === "x") {
        const y = o.baseY + o.h / 2;
        ctx.moveTo(o.baseX - m.range + 6, y);
        ctx.lineTo(o.baseX + o.w + m.range - 6, y);
      } else {
        const x = o.baseX + o.w / 2;
        ctx.moveTo(x, o.baseY - m.range + 6);
        ctx.lineTo(x, o.baseY + o.h + m.range - 6);
      }
      ctx.stroke();

      ctx.strokeStyle = "rgba(255, 107, 74, 0.34)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    drawObstacle(ctx, o) {
      ctx.save();

      // Crimson danger aura rim
      ctx.fillStyle = "rgba(255, 76, 48, 0.16)";
      ctx.beginPath();
      ctx.roundRect(o.x - 4, o.y - 4, o.w + 8, o.h + 8, 6);
      ctx.fill();

      // Heavy dark-iron piston body
      const body = ctx.createLinearGradient(o.x, o.y, o.x, o.y + o.h);
      body.addColorStop(0, "#434b5c");
      body.addColorStop(0.5, "#262b36");
      body.addColorStop(1, "#161922");
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.roundRect(o.x, o.y, o.w, o.h, 4);
      ctx.fill();

      // Clipped diagonal amber-black industrial hazard stripes
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(o.x + 2, o.y + 2, o.w - 4, o.h - 4, 3);
      ctx.clip();
      ctx.fillStyle = "rgba(255, 155, 66, 0.72)";
      for (let sx = -o.h; sx < o.w + o.h; sx += 18) {
        ctx.beginPath();
        ctx.moveTo(o.x + sx, o.y);
        ctx.lineTo(o.x + sx + 8, o.y);
        ctx.lineTo(o.x + sx + 8 - o.h * 0.45, o.y + o.h);
        ctx.lineTo(o.x + sx - o.h * 0.45, o.y + o.h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Dark center steel plate & glowing red warning core
      ctx.fillStyle = "#1c202a";
      ctx.fillRect(o.x + 8, o.y + 8, o.w - 16, o.h - 16);
      const glowPulse = 0.65 + Math.sin(this.time * 8 + o.baseX) * 0.35;
      ctx.fillStyle = `rgba(255, 92, 64, ${glowPulse})`;
      ctx.beginPath();
      ctx.arc(o.x + o.w / 2, o.y + o.h / 2, Math.min(7, Math.min(o.w, o.h) * 0.2), 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#ff6b4a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(o.x, o.y, o.w, o.h, 4);
      ctx.stroke();

      ctx.restore();
    }
  }

  window.EmberGame = window.EmberGame || {};
  window.EmberGame.ChamberTrapSystem = ChamberTrapSystem;
})();
