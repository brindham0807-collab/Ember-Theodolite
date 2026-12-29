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
      this.enforceSequence = Boolean(spec.enforceSequence);
      this.requireSimultaneous = Boolean(spec.requireSimultaneous);
      this.syncCharge = 0;
      this.targets = (spec.targets || []).map((t, idx) => ({
        ...t,
        baseX: t.x,
        baseY: t.y,
        order: t.order !== undefined ? t.order : idx + 1,
        accent: t.accent || "#4ecdc4",
        charge: 0,
        isBeingHit: false,
        active: false
      }));

      this.time = 0;
      this.errorFlash = 0;
      this.errorMessage = "";
      this.particles = [];
      this.reset();
    }

    reset() {
      this.targets.forEach((t) => {
        t.x = t.baseX;
        t.y = t.baseY;
        t.charge = 0;
        t.isBeingHit = false;
        t.active = false;
      });
      this.nextOrder = 1;
      this.syncCharge = 0;
      this.solved = false;
      this.doorOpen = 0;
      this.completed = false;
      this.completedBy = null;
      this.errorFlash = 0;
      this.errorMessage = "";
      this.particles.length = 0;
    }

    resetSequence(wrongTarget) {
      this.targets.forEach((t) => {
        t.charge = 0;
        t.active = false;
      });
      this.nextOrder = 1;
      this.syncCharge = 0;
      this.solved = false;
      this.errorFlash = 1.6;
      this.errorMessage = `WRONG ORDER! RESET — HIT #1 FIRST`;
      if (wrongTarget) {
        this.spawnBurst(wrongTarget.x, wrongTarget.y, "#ff5c40", 22, 195);
        this.spawnBurst(wrongTarget.x, wrongTarget.y, "#ffd166", 10, 140);
      }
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

    update(dt, theodoliteOrHitSet, players, externalReady) {
      this.time += dt;
      if (this.errorFlash > 0) {
        this.errorFlash = Math.max(0, this.errorFlash - dt);
      }

      const hitSet =
        theodoliteOrHitSet instanceof Set
          ? theodoliteOrHitSet
          : new Set(
              theodoliteOrHitSet && theodoliteOrHitSet.laserOn && theodoliteOrHitSet.ray.hitTargetId
                ? [theodoliteOrHitSet.ray.hitTargetId]
                : []
            );

      // Move oscillating gear-node targets (e.g. Level 3's moving SEQ 2 gear!)
      for (let i = 0; i < this.targets.length; i += 1) {
        const t = this.targets[i];
        if (!t.motion) continue;
        const offset = Math.sin(this.time * t.motion.speed + (t.motion.phase || 0)) * t.motion.range;
        if (t.motion.axis === "x") {
          t.x = t.baseX + offset;
        } else if (t.motion.axis === "y") {
          t.y = t.baseY + offset;
        }
      }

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

      // Update every laser target (supports simultaneous multi-source OR sequential 1→2→3!)
      let simultaneousHitCount = 0;
      for (let i = 0; i < this.targets.length; i += 1) {
        const t = this.targets[i];
        t.isBeingHit = hitSet.has(t.id);
        if (t.isBeingHit) simultaneousHitCount += 1;

        if (this.requireSimultaneous) {
          if (!this.solved && t.isBeingHit && Math.random() < dt * 12) {
            this.spawnBurst(t.x, t.y, t.accent, 1, 70);
          }
          continue;
        }

        if (!t.active) {
          if (t.isBeingHit) {
            if (this.enforceSequence && !this.solved && t.order > this.nextOrder) {
              if (this.errorFlash < 0.85) {
                this.resetSequence(t);
              }
              break;
            }

            t.charge = Math.min(1, t.charge + dt / t.chargeTime);
            if (Math.random() < dt * 18) {
              this.spawnBurst(t.x, t.y, t.accent, 1, 80);
            }
            if (t.charge >= 1) {
              t.active = true;
              if (this.enforceSequence && t.order === this.nextOrder) {
                this.nextOrder += 1;
              }
              this.spawnBurst(t.x, t.y, t.accent, 18, 175);
              this.spawnBurst(t.x, t.y, "#f2c96b", 12, 130);
            }
          } else {
            t.charge = Math.max(0, t.charge - dt * 0.85);
          }
        }
      }

      // Charge ALL targets together when every target is illuminated simultaneously!
      if (this.requireSimultaneous && !this.solved && this.targets.length > 0) {
        if (simultaneousHitCount === this.targets.length) {
          this.syncCharge = Math.min(1, this.syncCharge + dt / 0.65);
          for (let i = 0; i < this.targets.length; i += 1) {
            this.targets[i].charge = this.syncCharge;
          }
          if (this.syncCharge >= 1) {
            this.targets.forEach((t) => {
              t.active = true;
              t.charge = 1;
              this.spawnBurst(t.x, t.y, t.accent, 20, 185);
              this.spawnBurst(t.x, t.y, "#f2c96b", 12, 140);
            });
          }
        } else {
          this.syncCharge = Math.max(0, this.syncCharge - dt * 0.8);
          for (let i = 0; i < this.targets.length; i += 1) {
            this.targets[i].charge = this.syncCharge;
          }
        }
      }

      if (!this.solved && this.doorOpen > 0) {
        this.doorOpen = Math.max(0, this.doorOpen - dt * 1.4);
      }

      // Unlock exit once ALL targets (and any required bridges/gears) are active!
      const mechanismsOk = typeof externalReady === "function" ? Boolean(externalReady()) : true;
      if (!this.solved && this.getActiveCount() === this.targets.length && this.targets.length > 0 && mechanismsOk) {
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
        if (t.motion) {
          this.drawMotionTrack(ctx, t);
        }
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

      if (this.errorFlash > 0) {
        const alpha = Math.min(1, this.errorFlash);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = "800 13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
        const tw = ctx.measureText(this.errorMessage).width + 26;
        const cx = this.exit.x > 1550 ? 900 : this.exit.x > 1300 ? 800 : 640;
        const cy = 112;
        ctx.fillStyle = "rgba(44, 14, 12, 0.92)";
        ctx.strokeStyle = "#ff5c40";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(cx - tw / 2, cy - 16, tw, 32, 999);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ffd8c7";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(this.errorMessage, cx, cy + 0.5);
        ctx.restore();
      }
    }

    drawMotionTrack(ctx, t) {
      const m = t.motion;
      ctx.save();
      ctx.strokeStyle = "rgba(24, 28, 38, 0.9)";
      ctx.lineWidth = 8;
      ctx.lineCap = "round";
      ctx.beginPath();
      if (m.axis === "x") {
        ctx.moveTo(t.baseX - m.range - 12, t.baseY);
        ctx.lineTo(t.baseX + m.range + 12, t.baseY);
      } else {
        ctx.moveTo(t.baseX, t.baseY - m.range - 12);
        ctx.lineTo(t.baseX, t.baseY + m.range + 12);
      }
      ctx.stroke();
      ctx.strokeStyle = "rgba(242, 201, 107, 0.48)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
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

      const isNext = this.enforceSequence && !t.active && t.order === this.nextOrder;
      const isWrongFlash = this.errorFlash > 0.7 && !t.active;

      if (!t.active) {
        const auraR = radius + 12 + pulse * 8;
        ctx.strokeStyle = isWrongFlash
          ? "rgba(255, 92, 64, 0.95)"
          : t.isBeingHit
            ? t.accent
            : isNext
              ? `rgba(255, 224, 102, ${0.55 + pulse * 0.4})`
              : `rgba(255, 179, 71, ${0.22 + pulse * 0.25})`;
        ctx.lineWidth = isNext ? 2.8 : 2;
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

      if (this.enforceSequence) {
        ctx.fillStyle = t.active ? "#0d262b" : "#f4e9d6";
        ctx.font = "800 18px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(t.order), x, y + 1);
      }

      const label = t.active
        ? `${t.label} ✓`
        : t.isBeingHit
          ? `${t.label} ${Math.round(t.charge * 100)}%`
          : isNext
            ? `▶ ${t.label}`
            : t.label;
      this.drawPill(ctx, x, y - radius - 22, label, t.active ? t.accent : isNext ? "#ffd166" : "#b89f72");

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

      const isFurnace = Boolean(this.exit.isFurnace);
      const portal = ctx.createRadialGradient(cx, y + h * 0.55, 6, cx, y + h * 0.55, h * 0.72);
      if (this.solved) {
        if (isFurnace) {
          portal.addColorStop(0, "#ffffff");
          portal.addColorStop(0.32, "#ffe07a");
          portal.addColorStop(0.72, "#ff7e29");
          portal.addColorStop(1, "#4d180a");
        } else {
          portal.addColorStop(0, "#fff8d6");
          portal.addColorStop(0.35, "#7ef9ee");
          portal.addColorStop(0.75, "#238b87");
          portal.addColorStop(1, "#0d2e33");
        }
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
      const lockedText = this.exit.lockedLabel || "LOCKED";
      const openText = this.exit.openLabel || "EXIT OPEN";
      const badgeText = this.solved
        ? openText
        : total > 1
          ? `${lockedText} ${activeCount}/${total}`
          : lockedText;
      this.drawPill(ctx, cx, y - 36, badgeText, this.solved ? (isFurnace ? "#ffd166" : "#4ecdc4") : "#ff8a3d");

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
