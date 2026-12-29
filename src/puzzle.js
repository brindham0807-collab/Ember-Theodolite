/**
 * Phase 4: First Laser Puzzle & Exit Door
 *
 * Flow:
 *   1. Aim the theodolite laser at the brass Prism Target on the upper-right wall.
 *   2. Hold the beam on target for `chargeTime` seconds to fill the charge ring.
 *   3. Once charged, energy races down the conduit pipe and unlocks the Exit Door.
 *   4. Walk either player into the open glowing doorway to complete Level 1!
 */
(function () {
  "use strict";

  class LaserPuzzle {
    constructor(spec) {
      this.spec = spec;
      this.target = spec.target;
      this.exit = spec.exit;
      this.conduit = spec.conduit;

      this.time = 0;
      this.particles = [];
      this.reset();
    }

    reset() {
      this.charge = 0;         // 0..1 target lock-on progress
      this.isBeingHit = false;
      this.solved = false;     // Latches true once charged
      this.doorOpen = 0;       // 0 = closed, 1 = fully open
      this.completed = false;  // True once a player steps through the open exit
      this.completedBy = null;
      this.particles.length = 0;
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

      // Update spark/celebration particles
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

      // Check if the theodolite laser is currently hitting the prism target
      this.isBeingHit = theodolite.laserOn && theodolite.ray.hitTarget;

      if (!this.solved) {
        if (this.isBeingHit) {
          this.charge = Math.min(1, this.charge + dt / this.target.chargeTime);
          if (Math.random() < dt * 18) {
            this.spawnBurst(this.target.x, this.target.y, "#7ef9ee", 1, 80);
          }
          if (this.charge >= 1) {
            this.solved = true;
            this.spawnBurst(this.target.x, this.target.y, "#7ef9ee", 18, 175);
            this.spawnBurst(this.target.x, this.target.y, "#f2c96b", 12, 130);
            this.spawnBurst(
              this.exit.x + this.exit.w / 2,
              this.exit.y + this.exit.h / 2,
              "#ffd97d",
              16,
              140
            );
          }
        } else {
          // Gentle decay if the beam moves off before locking
          this.charge = Math.max(0, this.charge - dt * 0.9);
        }
      } else {
        // Slide the iron-and-oak door smoothly open
        this.doorOpen = Math.min(1, this.doorOpen + dt * 1.45);
      }

      // Check if either player walks into the open exit doorway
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
            this.spawnBurst(
              ex.x + ex.w / 2,
              ex.y + ex.h * 0.5,
              "#ffd97d",
              28,
              200
            );
            this.spawnBurst(
              ex.x + ex.w / 2,
              ex.y + ex.h * 0.5,
              "#4ecdc4",
              22,
              180
            );
            break;
          }
        }
      }
    }

    draw(ctx) {
      this.drawConduit(ctx);
      this.drawExitDoor(ctx);
      this.drawTarget(ctx);
      this.drawParticles(ctx);
    }

    drawConduit(ctx) {
      const pts = this.conduit;
      if (!pts || pts.length < 2) return;

      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Dark iron outer pipe
      ctx.strokeStyle = "#1c202a";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i += 1) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();

      // Brass pipe body
      ctx.strokeStyle = "#5c4a2b";
      ctx.lineWidth = 5;
      ctx.stroke();

      // Glowing energy core when charging or solved
      const glow = this.solved ? 1 : this.charge;
      if (glow > 0.02) {
        ctx.strokeStyle = this.solved
          ? `rgba(78, 205, 196, ${0.78 + Math.sin(this.time * 6) * 0.2})`
          : `rgba(78, 205, 196, ${glow * 0.7})`;
        ctx.lineWidth = this.solved ? 4 : 3;
        ctx.stroke();

        // Traveling pulse dot along conduit once unlocked
        if (this.solved) {
          const totalSegs = pts.length - 1;
          const phase = (this.time * 1.4) % totalSegs;
          const idx = Math.floor(phase);
          const frac = phase - idx;
          const px = pts[idx].x + (pts[idx + 1].x - pts[idx].x) * frac;
          const py = pts[idx].y + (pts[idx + 1].y - pts[idx].y) * frac;
          ctx.fillStyle = "#eaffff";
          ctx.beginPath();
          ctx.arc(px, py, 3.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    drawTarget(ctx) {
      const { x, y, radius } = this.target;
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 3.8);

      ctx.save();

      // Subtle guide aura when still unsolved so beginners immediately spot it
      if (!this.solved) {
        const auraR = radius + 12 + pulse * 8;
        ctx.strokeStyle = this.isBeingHit
          ? "rgba(126, 249, 238, 0.85)"
          : `rgba(255, 179, 71, ${0.28 + pulse * 0.35})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(x, y, auraR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        const glow = ctx.createRadialGradient(x, y, 4, x, y, 54);
        glow.addColorStop(0, "rgba(126, 249, 238, 0.55)");
        glow.addColorStop(1, "rgba(78, 205, 196, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, 54, 0, Math.PI * 2);
        ctx.fill();
      }

      // Iron wall mount backing plate
      ctx.fillStyle = "#222631";
      ctx.beginPath();
      ctx.arc(x, y, radius + 5, 0, Math.PI * 2);
      ctx.fill();

      // Ornate brass rim
      const rim = ctx.createLinearGradient(x - radius, y - radius, x + radius, y + radius);
      rim.addColorStop(0, "#fff0b3");
      rim.addColorStop(0.5, "#d9a441");
      rim.addColorStop(1, "#7c561b");
      ctx.strokeStyle = rim;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.stroke();

      // Inner crystal dish
      const dish = ctx.createRadialGradient(x - 4, y - 4, 2, x, y, radius - 3);
      if (this.solved) {
        dish.addColorStop(0, "#ffffff");
        dish.addColorStop(0.45, "#7ef9ee");
        dish.addColorStop(1, "#1e6f73");
      } else if (this.isBeingHit) {
        dish.addColorStop(0, "#eaffff");
        dish.addColorStop(0.5, "#4ecdc4");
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

      // Concentric target crosshairs
      ctx.strokeStyle = this.solved || this.isBeingHit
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

      // Charge progress ring sweeping clockwise as laser locks on
      if (this.charge > 0.01) {
        ctx.strokeStyle = this.solved ? "#7ef9ee" : "#ffd166";
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(x, y, radius + 9, -Math.PI / 2, -Math.PI / 2 + this.charge * Math.PI * 2);
        ctx.stroke();
      }

      // Small crisp label above target
      const label = this.solved
        ? "ACTIVE"
        : this.isBeingHit
          ? `${Math.round(this.charge * 100)}%`
          : "TARGET";
      this.drawPill(ctx, x, y - radius - 22, label, this.solved ? "#4ecdc4" : "#f2c96b");

      ctx.restore();
    }

    drawExitDoor(ctx) {
      const { x, y, w, h } = this.exit;
      const cx = x + w / 2;

      ctx.save();

      // Heavy stone doorframe arch
      ctx.fillStyle = "#353c4c";
      ctx.beginPath();
      ctx.roundRect(x - 10, y - 12, w + 20, h + 12, [16, 16, 0, 0]);
      ctx.fill();
      ctx.strokeStyle = "#171b24";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Clip interior doorway
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, [10, 10, 0, 0]);
      ctx.clip();

      // Glowing open portal interior behind doors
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

      // Subtle rising glow shimmer inside open doorway
      if (this.doorOpen > 0.15) {
        ctx.fillStyle = `rgba(255, 248, 214, ${0.14 + Math.sin(this.time * 4) * 0.06})`;
        for (let i = 0; i < 3; i += 1) {
          const sy = y + h - ((this.time * 42 + i * 44) % h);
          ctx.fillRect(x + 8, sy, w - 16, 4);
        }
      }

      // Sliding double iron-and-oak door panels
      const halfW = w / 2;
      const slide = this.doorOpen * (halfW - 4);

      const drawDoorLeaf = (lx) => {
        const wood = ctx.createLinearGradient(lx, y, lx + halfW, y);
        wood.addColorStop(0, "#4e3320");
        wood.addColorStop(0.5, "#3b2517");
        wood.addColorStop(1, "#2a190f");
        ctx.fillStyle = wood;
        ctx.fillRect(lx, y, halfW, h);

        // Iron strap hinges & rivets
        ctx.fillStyle = "#222631";
        ctx.fillRect(lx, y + 22, halfW, 9);
        ctx.fillRect(lx, y + h - 32, halfW, 9);
        ctx.strokeStyle = "#171a22";
        ctx.lineWidth = 2;
        ctx.strokeRect(lx, y, halfW, h);
      };

      drawDoorLeaf(x - slide);
      drawDoorLeaf(x + halfW + slide);

      // Center brass lock seal (fades as doors slide open)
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

      // Status lamp above the doorway arch
      const lampY = y - 16;
      ctx.fillStyle = "#222631";
      ctx.fillRect(cx - 10, lampY - 5, 20, 10);
      ctx.fillStyle = this.solved ? "#7ef9ee" : "#ff6b4a";
      ctx.beginPath();
      ctx.arc(cx, lampY, 4, 0, Math.PI * 2);
      ctx.fill();

      if (this.solved) {
        const glow = ctx.createRadialGradient(cx, lampY, 2, cx, lampY, 28);
        glow.addColorStop(0, "rgba(126, 249, 238, 0.7)");
        glow.addColorStop(1, "rgba(78, 205, 196, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, lampY, 28, 0, Math.PI * 2);
        ctx.fill();
      }

      // Sign badge above the exit
      const badgeText = this.solved ? "EXIT OPEN" : "LOCKED";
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
