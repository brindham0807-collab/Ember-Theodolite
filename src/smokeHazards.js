/**
 * Moving Charcoal Smoke Draft Hazards (Phase 15)
 *
 * Volumetric billowing charcoal smoke banks filled with swirling embers
 * and wind-draft streaks that patrol across puzzle zones:
 *   - Players standing inside a draft take periodic choking/burn damage
 *     (`damagePerSec` applied in crisp damage ticks)
 *   - Emits dark floating soot puffs & hot glowing cinders
 *   - Draws clear directional draft streaks so movement is easy to read
 */
(function () {
  "use strict";

  class CharcoalDraftSystem {
    constructor(drafts) {
      this.drafts = (drafts || []).map((d, idx) => ({
        ...d,
        baseX: d.x,
        baseY: d.y,
        dx: 0,
        dy: 0,
        damagePerTick: d.damagePerTick || 10,
        tickInterval: d.tickInterval || 0.42,
        seed: idx * 37.3 + 11.7,
        puffs: this.buildPuffs(d.w, d.h)
      }));

      this.time = 0;
      this.cinders = [];
      this.tickCooldowns = new Map();
    }

    buildPuffs(w, h) {
      const puffs = [];
      const count = 9;
      for (let i = 0; i < count; i += 1) {
        const frac = i / (count - 1);
        puffs.push({
          ox: (frac - 0.5) * (w * 0.78),
          oy: (Math.sin(i * 2.1) * 0.28) * h,
          r: (0.28 + (i % 3) * 0.09) * h,
          speed: 0.9 + (i % 4) * 0.28,
          phase: i * 1.15
        });
      }
      return puffs;
    }

    reset() {
      this.time = 0;
      this.cinders.length = 0;
      this.tickCooldowns.clear();
      for (let i = 0; i < this.drafts.length; i += 1) {
        const d = this.drafts[i];
        d.x = d.baseX;
        d.y = d.baseY;
        d.dx = 0;
        d.dy = 0;
      }
    }

    update(dt, players, onDamage) {
      this.time += dt;

      // Move drafts smoothly along their wind patrol path
      for (let i = 0; i < this.drafts.length; i += 1) {
        const d = this.drafts[i];
        const prevX = d.x;
        const prevY = d.y;
        const m = d.motion || { axis: "x", range: 120, speed: 0.85, phase: 0 };
        const offset = Math.sin(this.time * m.speed + (m.phase || 0)) * m.range;

        if (m.axis === "x") {
          d.x = d.baseX + offset;
        } else {
          d.y = d.baseY + offset;
        }
        d.dx = d.x - prevX;
        d.dy = d.y - prevY;

        // Emit swirling charcoal embers inside the moving draft
        if (Math.random() < dt * 10) {
          this.cinders.push({
            x: d.x + (Math.random() - 0.5) * d.w * 0.85,
            y: d.y + (Math.random() - 0.5) * d.h * 0.7,
            vx: d.dx * 25 + (Math.random() - 0.5) * 45,
            vy: -(16 + Math.random() * 34),
            size: 1.5 + Math.random() * 2.5,
            isEmber: Math.random() < 0.45,
            life: 0,
            maxLife: 0.55 + Math.random() * 0.5
          });
        }
      }

      // Update swirling cinder/soot particles
      for (let i = this.cinders.length - 1; i >= 0; i -= 1) {
        const c = this.cinders[i];
        c.life += dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        if (c.life >= c.maxLife) {
          this.cinders.splice(i, 1);
        }
      }

      // Decay per-player damage tick cooldowns & test smoke overlap
      for (let pIdx = 0; pIdx < players.length; pIdx += 1) {
        const p = players[pIdx];
        const prevCd = this.tickCooldowns.get(p.id) || 0;
        const cd = Math.max(0, prevCd - dt);
        this.tickCooldowns.set(p.id, cd);

        const pX = p.x;
        const pY = p.y - p.height * 0.48;
        let insideDraft = null;

        for (let i = 0; i < this.drafts.length; i += 1) {
          const d = this.drafts[i];
          const nx = (pX - d.x) / (d.w * 0.5);
          const ny = (pY - d.y) / (d.h * 0.52);
          if (nx * nx + ny * ny <= 1) {
            insideDraft = d;
            break;
          }
        }

        if (insideDraft && cd <= 0) {
          const dealt = p.takeDamage(insideDraft.damagePerTick, "CHARCOAL DRAFT");
          if (dealt) {
            this.tickCooldowns.set(p.id, insideDraft.tickInterval);
            if (typeof onDamage === "function") {
              onDamage(p, insideDraft.damagePerTick, "CHARCOAL DRAFT");
            }
          }
        }
      }
    }

    draw(ctx) {
      if (this.drafts.length === 0) return;

      for (let i = 0; i < this.drafts.length; i += 1) {
        const d = this.drafts[i];
        ctx.save();

        // Subtle wind direction streak lines trailing the charcoal cloud
        const moveDir = d.dx >= 0 ? 1 : -1;
        ctx.strokeStyle = "rgba(180, 165, 160, 0.22)";
        ctx.lineWidth = 1.6;
        ctx.lineCap = "round";
        for (let s = -1; s <= 1; s += 1) {
          const sy = d.y + s * (d.h * 0.22);
          const sx = d.x - moveDir * (d.w * 0.52 + ((this.time * 40 + s * 19) % 24));
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx - moveDir * 24, sy);
          ctx.stroke();
        }

        // Faint fiery core glow inside the toxic soot bank
        const coreGlow = ctx.createRadialGradient(d.x, d.y, 4, d.x, d.y, d.w * 0.55);
        coreGlow.addColorStop(0, "rgba(255, 112, 42, 0.22)");
        coreGlow.addColorStop(0.55, "rgba(72, 24, 18, 0.14)");
        coreGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = coreGlow;
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, d.w * 0.62, d.h * 0.64, 0, 0, Math.PI * 2);
        ctx.fill();

        // Billowing volumetric charcoal smoke puffs
        for (let k = 0; k < d.puffs.length; k += 1) {
          const pf = d.puffs[k];
          const px = d.x + pf.ox + Math.sin(this.time * pf.speed + pf.phase + d.seed) * 7;
          const py = d.y + pf.oy + Math.cos(this.time * pf.speed * 0.8 + pf.phase) * 5;
          const r = pf.r * (0.9 + Math.sin(this.time * 2.1 + pf.phase) * 0.1);

          const smokeGrad = ctx.createRadialGradient(px, py, r * 0.15, px, py, r);
          smokeGrad.addColorStop(0, "rgba(38, 30, 32, 0.86)");
          smokeGrad.addColorStop(0.6, "rgba(22, 18, 22, 0.66)");
          smokeGrad.addColorStop(1, "rgba(14, 12, 16, 0)");
          ctx.fillStyle = smokeGrad;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Subtle warning badge above draft so players know to avoid it
        ctx.font = "700 8.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
        const label = "CHARCOAL DRAFT";
        const tw = ctx.measureText(label).width + 10;
        const ly = d.y - d.h * 0.56;
        ctx.fillStyle = "rgba(28, 16, 16, 0.72)";
        ctx.strokeStyle = "rgba(255, 118, 66, 0.5)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(d.x - tw / 2, ly - 7, tw, 14, 999);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ffcfb5";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, d.x, ly + 0.5);

        ctx.restore();
      }

      // Draw swirling soot & ember cinders
      for (let i = 0; i < this.cinders.length; i += 1) {
        const c = this.cinders[i];
        const t = c.life / c.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - t);
        ctx.fillStyle = c.isEmber ? "#ff922b" : "#443a3c";
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.size * (1 - t * 0.35), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  window.EmberGame = window.EmberGame || {};
  window.EmberGame.CharcoalDraftSystem = CharcoalDraftSystem;
})();
