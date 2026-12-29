/**
 * Multi-Target Laser Puzzle & Exit Door (Phases 4 & 5)
 *
 * Supports 1 or more wall-mounted Prism Targets:
 *   - Level 1: 1 target  (Blacksmith Workshop)
 *   - Level 2: 2 targets (Grand Foundry Hall — Target A & Target B)
 *
 * Each target charges independently when struck by the theodolite laser and
 * latches ACTIVE once filled. When ALL targets are active, the Exit Door
 * unlocks and slides open so either player can walk through to complete the level.
 */
(function () {
  "use strict";

  class LaserPuzzle {
    constructor(spec) {
      this.spec = spec;
      this.exit = spec.exit;
      this.targets = (spec.targets || []).map((t) => ({
        ...t,
        accent: t.accent || "#4ecdc4",
        charge: 0,
        isBeingHit: false,
        active: false
      }));

      this.time = 0;
      this.particles = [];
      this.reset();
    }

    reset() {
      this.targets.forEach((t) => {
        t.charge = 0;
        t.isBeingHit = false;
        t.active = false;
      });
      this.solved = false;
      this.doorOpen = 0;
      this.completed = false;
      this.completedBy = null;
      this.particles.length = 0;
    }

    getActiveCount() {
      let count = 0;
      for (let i = 0; i < this.targets.length; i += 1) {
        if (this.targets[i].active) count += 1;
      }
      return count;
    }

    spawnBurst(x, y, color, count, speed) {
      for (let i = 0; i < count; i += 1) {
        const a = Math.random() * Math.PI * 2;
        const v = (0.35 + Math.random() * 0.85) * speed;
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - 20,
          size: 2 + Math.random() * 3,
          color,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.4
        });
      }
    }

    update(dt, theodolite, players) {
      this.time += dt;

      // Update spark particles
      for (let i = this.particles.length - 1; i >= 0; i -= 1) {
        const p = this.particles[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 120 * dt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
        }
      }

      // Update every laser target
      const hitId = theodolite.laserOn ? theodolite.ray.hitTargetId : null;
      for (let i = 0; i < this.targets.length; i += 1) {
        const t = this.targets[i];
        t.isBeingHit = hitId === t.id;

        if (!t.active) {
          if (t.isBeingHit) {
            t.charge = Math.min(1, t.charge + dt / t.chargeTime);
            if (Math.random() < dt * 18) {
              this.spawnBurst(t.x, t.y, t.accent, 1, 80);
            }
            if (t.charge >= 1) {
              t.active = true;
              this.spawnBurst(t.x, t.y, t.accent, 18, 175);
              this.spawnBurst(t.x, t.y, "#f2c96b", 12, 130);
            }
          } else {
            t.charge = Math.max(0, t.charge - dt * 0.85);
          }
        }
      }

      // Unlock exit once ALL targets are active
      if (!this.solved && this.getActiveCount() === this.targets.length && this.targets.length > 0) {
        this.solved = true;
        this.spawnBurst(
          this.exit.x + this.exit.w / 2,
          this.exit.y + this.exit.h / 2,
          "#ffd97d",
          20,
          165
        );
        this.spawnBurst(
          this.exit.x + this.exit.w / 2,
          this.exit.y + this.exit.h / 2,
          "#7ef9ee",
          16,
          145
        );
      }

      if (this.solved) {
        this.doorOpen = Math.min(1, this.doorOpen + dt * 1.45);
      }

      // Check if either player steps through the open Exit Door
      if (this.solved && this.doorOpen > 0.72 && !this.completed) {
        const ex = this.exit;
        for (let i = 0; i < players.length; i += 1) {
          const p = players[i];
          const footX = p.x;
          const centerY = p.y - p.height * 0.4;
          if (
            footX >= ex.x + 8 &&
            footX <= ex.x + ex.w - 8 &&
            centerY >= ex.y &&
            centerY <= ex.y + ex.h
          ) {
            this.completed = true;
            this.completedBy = `${p.code} · ${p.name}`;
            this.spawnBurst(ex.x + ex.w / 2, ex.y + ex.h * 0.5, "#ffd97d", 28, 200);
            this.spawnBurst(ex.x + ex.w / 2, ex.y + ex.h * 0.5, "#4ecdc4", 22, 180);
            break;
          }
        }
      }
    }

    draw(ctx) {
      for (let i = 0; i < this.targets.length; i += 1) {
        const t = this.targets[i];
        this.drawConduit(ctx, t, t.conduit);
        if (t.extraConduit) {
          this.drawConduit(ctx, t, t.extraConduit);
        }
      }
      this.drawExitDoor(ctx);
      for (let i = 0; i < this.targets.length; i += 1) {
        this.drawTarget(ctx, this.targets[i]);
      }
      this.drawParticles(ctx);
    }

    drawConduit(ctx, target, points) {
      const pts = points || target.conduit;
      if (!pts || pts.length < 2) return;

      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      ctx.strokeStyle = "#1c202a";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i += 1) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();

      ctx.strokeStyle = "#5c4a2b";
      ctx.lineWidth = 5;
      ctx.stroke();

      const glow = target.active ? 1 : target.charge;
      if (glow > 0.02) {
        ctx.strokeStyle = target.active ? target.accent : "rgba(78, 205, 196, 0.72)";
        ctx.globalAlpha = target.active ? 0.76 + Math.sin(this.time * 6) * 0.18 : glow * 0.7;
        ctx.lineWidth = target.active ? 4 : 3;
        ctx.stroke();
        ctx.globalAlpha = 1;

        if (target.active) {
          const totalSegs = pts.length - 1;
          const phase = (this.time * 1.45) % totalSegs;
          const idx = Math.floor(phase);
          const frac = phase - idx;
          const px = pts[idx].x + (pts[idx + 1].x - pts[idx].x) * frac;
          const py = pts[idx].y + (pts[idx + 1].y - pts[idx].y) * frac;
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(px, py, 3.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    drawTarget(ctx, t) {
      const { x, y, radius } = t;
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 3.8 + x * 0.01);

      ctx.save();

      if (!t.active) {
        const auraR = radius + 12 + pulse * 8;
        ctx.strokeStyle = t.isBeingHit
          ? t.accent
          : `rgba(255, 179, 71, ${0.3 + pulse * 0.35})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(x, y, auraR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        const glow = ctx.createRadialGradient(x, y, 4, x, y, 58);
        glow.addColorStop(0, "rgba(255, 255, 255, 0.55)");
        glow.addColorStop(0.35, t.accent);
        glow.addColorStop(1, "rgba(78, 205, 196, 0)");
        ctx.globalAlpha = 0.65;
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, 58, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = "#222631";
      ctx.beginPath();
      ctx.arc(x, y, radius + 5, 0, Math.PI * 2);
      ctx.fill();

      const rim = ctx.createLinearGradient(x - radius, y - radius, x + radius, y + radius);
      rim.addColorStop(0, "#fff0b3");
      rim.addColorStop(0.5, "#d9a441");
      rim.addColorStop(1, "#7c561b");
      ctx.strokeStyle = rim;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.stroke();

      const dish = ctx.createRadialGradient(x - 4, y - 4, 2, x, y, radius - 3);
      if (t.active) {
        dish.addColorStop(0, "#ffffff");
        dish.addColorStop(0.48, t.accent);
        dish.addColorStop(1, "#1e3a42");
      } else if (t.isBeingHit) {
        dish.addColorStop(0, "#eaffff");
        dish.addColorStop(0.55, t.accent);
        dish.addColorStop(1, "#1f3e4a");
      } else {
        dish.addColorStop(0, "#5e4326");
        dish.addColorStop(0.6, "#2c2420");
        dish.addColorStop(1, "#171417");
      }
      ctx.fillStyle = dish;
      ctx.beginPath();
      ctx.arc(x, y, radius - 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = t.active || t.isBeingHit
        ? "rgba(255, 255, 255, 0.72)"
        : "rgba(242, 201, 107, 0.45)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(x, y, radius * 0.52, 0, Math.PI * 2);
      ctx.moveTo(x - radius + 7, y);
      ctx.lineTo(x + radius - 7, y);
      ctx.moveTo(x, y - radius + 7);
      ctx.lineTo(x, y + radius - 7);
      ctx.stroke();

      if (t.charge > 0.01) {
        ctx.strokeStyle = t.active ? t.accent : "#ffd166";
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(x, y, radius + 9, -Math.PI / 2, -Math.PI / 2 + t.charge * Math.PI * 2);
        ctx.stroke();
      }

      const label = t.active
        ? `${t.label} ✓`
        : t.isBeingHit
          ? `${t.label} ${Math.round(t.charge * 100)}%`
          : t.label;
      this.drawPill(ctx, x, y - radius - 22, label, t.active ? t.accent : "#f2c96b");

      ctx.restore();
    }

    drawExitDoor(ctx) {
      const { x, y, w, h } = this.exit;
      const cx = x + w / 2;

      ctx.save();

      ctx.fillStyle = "#353c4c";
      ctx.beginPath();
      ctx.roundRect(x - 10, y - 12, w + 20, h + 12, [16, 16, 0, 0]);
      ctx.fill();
      ctx.strokeStyle = "#171b24";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, [10, 10, 0, 0]);
      ctx.clip();

      const portal = ctx.createRadialGradient(cx, y + h * 0.55, 6, cx, y + h * 0.55, h * 0.72);
      if (this.solved) {
        portal.addColorStop(0, "#fff8d6");
        portal.addColorStop(0.35, "#7ef9ee");
        portal.addColorStop(0.75, "#238b87");
        portal.addColorStop(1, "#0d2e33");
      } else {
        portal.addColorStop(0, "#1d222c");
        portal.addColorStop(1, "#0d0f14");
      }
      ctx.fillStyle = portal;
      ctx.fillRect(x, y, w, h);

      if (this.doorOpen > 0.15) {
        ctx.fillStyle = `rgba(255, 248, 214, ${0.14 + Math.sin(this.time * 4) * 0.06})`;
        for (let i = 0; i < 3; i += 1) {
          const sy = y + h - ((this.time * 42 + i * 44) % h);
          ctx.fillRect(x + 8, sy, w - 16, 4);
        }
      }

      const halfW = w / 2;
      const slide = this.doorOpen * (halfW - 4);
      const drawDoorLeaf = (lx) => {
        const wood = ctx.createLinearGradient(lx, y, lx + halfW, y);
        wood.addColorStop(0, "#4e3320");
        wood.addColorStop(0.5, "#3b2517");
        wood.addColorStop(1, "#2a190f");
        ctx.fillStyle = wood;
        ctx.fillRect(lx, y, halfW, h);
        ctx.fillStyle = "#222631";
        ctx.fillRect(lx, y + 22, halfW, 9);
        ctx.fillRect(lx, y + h - 32, halfW, 9);
        ctx.strokeStyle = "#171a22";
        ctx.lineWidth = 2;
        ctx.strokeRect(lx, y, halfW, h);
      };
      drawDoorLeaf(x - slide);
      drawDoorLeaf(x + halfW + slide);

      if (this.doorOpen < 0.65) {
        ctx.globalAlpha = 1 - this.doorOpen / 0.65;
        ctx.fillStyle = this.solved ? "#4ecdc4" : "#d9a441";
        ctx.beginPath();
        ctx.arc(cx, y + h * 0.52, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1b1f29";
        ctx.beginPath();
        ctx.arc(cx, y + h * 0.52 - 1, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(cx - 2, y + h * 0.52 + 1, 4, 5);
        ctx.globalAlpha = 1;
      }
      ctx.restore();

      // Status lock lamps (1 lamp for Level 1, 2 lamps for Level 2!)
      const lampY = y - 16;
      const total = this.targets.length;
      const spacing = 18;
      const startX = cx - ((total - 1) * spacing) / 2;
      ctx.fillStyle = "#222631";
      ctx.beginPath();
      ctx.roundRect(startX - 10, lampY - 6, (total - 1) * spacing + 20, 12, 4);
      ctx.fill();

      for (let i = 0; i < total; i += 1) {
        const t = this.targets[i];
        const lx = startX + i * spacing;
        ctx.fillStyle = t.active ? t.accent : "#ff6b4a";
        ctx.beginPath();
        ctx.arc(lx, lampY, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      const activeCount = this.getActiveCount();
      const badgeText = this.solved
        ? "EXIT OPEN"
        : total > 1
          ? `LOCKED ${activeCount}/${total}`
          : "LOCKED";
      this.drawPill(ctx, cx, y - 36, badgeText, this.solved ? "#4ecdc4" : "#ff8a3d");

      ctx.restore();
    }

    drawParticles(ctx) {
      for (let i = 0; i < this.particles.length; i += 1) {
        const p = this.particles[i];
        const t = p.life / p.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - t);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 - t * 0.4), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    drawPill(ctx, x, y, text, borderColor) {
      ctx.save();
      ctx.font = "700 9.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
      const w = ctx.measureText(text).width + 12;
      const h = 17;
      ctx.fillStyle = "rgba(12, 16, 24, 0.88)";
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y - h / 2, w, h, 999);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f4e9d6";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, x, y + 0.5);
      ctx.restore();
    }
  }

  window.EmberGame = window.EmberGame || {};
  window.EmberGame.LaserPuzzle = LaserPuzzle;
})();
