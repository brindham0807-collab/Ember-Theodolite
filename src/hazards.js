/**
 * Lava Pits & Chasm Hazards Renderer (Phase 9: Underground Forge)
 *
 * Draws bubbling animated magma pools inside deep volcanic chasms, checks
 * player contact with lethal lava, spawns molten splash bursts, triggers a
 * brief screen shake, and smoothly respawns players back on their safe ledge.
 */
(function () {
  "use strict";

  class LavaHazardSystem {
    constructor(pits) {
      this.pits = (pits || []).map((pit) => ({ ...pit }));
      this.time = 0;
      this.bubbles = [];
      this.splashes = [];
      this.shakeTimer = 0;
      this.shakeIntensity = 0;
      this.falls = 0;

      // Seed ambient bubbling magma blisters
      for (let i = 0; i < this.pits.length; i += 1) {
        const pit = this.pits[i];
        for (let b = 0; b < 6; b += 1) {
          this.bubbles.push(this.createBubble(pit, true));
        }
      }
    }

    createBubble(pit, randomize) {
      return {
        pit,
        x: pit.x + 18 + Math.random() * Math.max(12, pit.w - 36),
        size: 4 + Math.random() * 7,
        life: randomize ? Math.random() : 0,
        speed: 0.45 + Math.random() * 0.55
      };
    }

    spawnSplash(x, y) {
      for (let i = 0; i < 20; i += 1) {
        const angle = -Math.PI * (0.12 + Math.random() * 0.76);
        const speed = 130 + Math.random() * 240;
        this.splashes.push({
          x: x + (Math.random() - 0.5) * 26,
          y: y + 4,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 2.5 + Math.random() * 4.5,
          color: i % 2 === 0 ? "#ff922b" : "#ffe07a",
          life: 0,
          maxLife: 0.45 + Math.random() * 0.45
        });
      }
    }

    reset() {
      this.splashes.length = 0;
      this.shakeTimer = 0;
      this.shakeIntensity = 0;
      this.falls = 0;
    }

    getShakeOffset() {
      if (this.shakeTimer <= 0) return { x: 0, y: 0 };
      const amp = this.shakeIntensity * (this.shakeTimer / 0.32);
      return {
        x: (Math.random() - 0.5) * 2 * amp,
        y: (Math.random() - 0.5) * 2 * amp
      };
    }

    update(dt, players, onDamage) {
      this.time += dt;
      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      }

      // Animate bubbling lava blisters
      for (let i = 0; i < this.bubbles.length; i += 1) {
        const b = this.bubbles[i];
        b.life += dt * b.speed;
        if (b.life >= 1) {
          this.bubbles[i] = this.createBubble(b.pit, false);
        }
      }

      // Animate lava splash droplets
      for (let i = this.splashes.length - 1; i >= 0; i -= 1) {
        const s = this.splashes[i];
        s.life += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 680 * dt;
        if (s.life >= s.maxLife) {
          this.splashes.splice(i, 1);
        }
      }

      // Check player immersion into any lava pit
      if (this.pits.length === 0) return;
      for (let i = 0; i < players.length; i += 1) {
        const p = players[i];
        for (let j = 0; j < this.pits.length; j += 1) {
          const pit = this.pits[j];
          if (p.x > pit.x + 6 && p.x < pit.x + pit.w - 6 && p.y >= pit.y + 10) {
            this.spawnSplash(p.x, pit.y);
            this.shakeTimer = 0.32;
            this.shakeIntensity = 7;
            this.falls += 1;
            const dealt = p.takeDamage(50, "LAVA PIT", { ignoreInvuln: true, invulnDuration: 0.9 });
            if (dealt && typeof onDamage === "function") {
              onDamage(p, 50, "LAVA PIT");
            }
            if (p.hp > 0) {
              p.resetToStart();
            }
            break;
          }
        }
      }
    }

    draw(ctx, worldHeight) {
      if (this.pits.length === 0) return;

      for (let i = 0; i < this.pits.length; i += 1) {
        const pit = this.pits[i];
        ctx.save();

        // Upward molten heat glow illuminating the chasm walls
        const heat = ctx.createLinearGradient(0, pit.y - 110, 0, pit.y + 14);
        heat.addColorStop(0, "rgba(255, 86, 18, 0)");
        heat.addColorStop(0.65, "rgba(255, 92, 20, 0.2)");
        heat.addColorStop(1, "rgba(255, 146, 40, 0.42)");
        ctx.fillStyle = heat;
        ctx.fillRect(pit.x, pit.y - 110, pit.w, 124);

        // Deep glowing magma wave body
        const magma = ctx.createLinearGradient(0, pit.y, 0, worldHeight);
        magma.addColorStop(0, "#fff0a6");
        magma.addColorStop(0.18, "#ff922b");
        magma.addColorStop(0.5, "#d94112");
        magma.addColorStop(1, "#5c1206");
        ctx.fillStyle = magma;

        ctx.beginPath();
        ctx.moveTo(pit.x, worldHeight);
        const steps = Math.max(8, Math.round(pit.w / 22));
        for (let s = 0; s <= steps; s += 1) {
          const sx = pit.x + (s / steps) * pit.w;
          const wave =
            Math.sin(this.time * 2.8 + sx * 0.045) * 4.2 +
            Math.sin(this.time * 5.1 + sx * 0.09) * 1.8;
          ctx.lineTo(sx, pit.y + wave);
        }
        ctx.lineTo(pit.x + pit.w, worldHeight);
        ctx.closePath();
        ctx.fill();

        // Bright white-gold crust highlight along wave crest
        ctx.strokeStyle = "rgba(255, 244, 180, 0.85)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let s = 0; s <= steps; s += 1) {
          const sx = pit.x + (s / steps) * pit.w;
          const wave =
            Math.sin(this.time * 2.8 + sx * 0.045) * 4.2 +
            Math.sin(this.time * 5.1 + sx * 0.09) * 1.8;
          if (s === 0) ctx.moveTo(sx, pit.y + wave);
          else ctx.lineTo(sx, pit.y + wave);
        }
        ctx.stroke();

        // Dark cooled basalt crust streaks drifting slowly
        ctx.fillStyle = "rgba(62, 16, 8, 0.48)";
        for (let c = 0; c < 3; c += 1) {
          const cx = pit.x + ((this.time * 16 + c * 98) % Math.max(40, pit.w - 40)) + 16;
          ctx.beginPath();
          ctx.ellipse(cx, pit.y + 18 + c * 8, 22, 4.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      // Draw rising lava bubbles
      for (let i = 0; i < this.bubbles.length; i += 1) {
        const b = this.bubbles[i];
        const pop = Math.sin(b.life * Math.PI);
        ctx.save();
        ctx.fillStyle = "#ffcf70";
        ctx.strokeStyle = "#fff5cc";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(b.x, b.pit.y + 2 - b.life * 6, b.size * pop, Math.PI, 0, false);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Draw molten splash droplets
      for (let i = 0; i < this.splashes.length; i += 1) {
        const s = this.splashes[i];
        const t = s.life / s.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - t);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * (1 - t * 0.4), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  window.EmberGame = window.EmberGame || {};
  window.EmberGame.LavaHazardSystem = LavaHazardSystem;
})();
