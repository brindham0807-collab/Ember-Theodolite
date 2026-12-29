/**
 * Laser-Powered Hard-Light Bridges (Phase 10)
 *
 * Bridges deep volcanic lava chasms safely when energized by the theodolite:
 *   - Each bridge has a glowing brass Emitter Node on the chasm rim
 *   - Aim the theodolite laser directly at the Emitter Node (hold 0.45s) OR
 *     activate its linked Prism Target (TARGET A / TARGET B) to latch it ON
 *   - Once energized (`power >= 0.7`), the bridge becomes a solid walkable
 *     one-way platform spanning the chasm safely above the bubbling magma!
 */
(function () {
  "use strict";

  // Check if any laser segment passes through the circular emitter node
  function rayHitsCircle(seg, cx, cy, r) {
    const abx = seg.endX - seg.ox;
    const aby = seg.endY - seg.oy;
    const lenSq = abx * abx + aby * aby || 1;
    const t = Math.max(0, Math.min(1, ((cx - seg.ox) * abx + (cy - seg.oy) * aby) / lenSq));
    const px = seg.ox + abx * t;
    const py = seg.oy + aby * t;
    return Math.hypot(cx - px, cy - py) <= r;
  }

  class LaserBridgeSystem {
    constructor(specs) {
      this.bridges = (specs || []).map((b) => ({
        ...b,
        color: b.color || "#4ecdc4",
        chargeTime: b.chargeTime || 0.45,
        power: 0,           // 0 = unpowered, 1 = fully materialized hard-light deck
        isBeingHit: false,
        latched: false,
        walkable: false
      }));
      this.time = 0;
    }

    reset(platforms) {
      for (let i = 0; i < this.bridges.length; i += 1) {
        const b = this.bridges[i];
        b.power = 0;
        b.isBeingHit = false;
        b.latched = false;
        b.walkable = false;
      }
      this.syncPlatforms(platforms);
    }

    syncPlatforms(platforms) {
      if (!platforms) return;
      for (let i = 0; i < this.bridges.length; i += 1) {
        const b = this.bridges[i];
        const plat = platforms.find((p) => p.id === b.platformId);
        if (!plat) continue;
        plat.type = b.walkable ? "oneWay" : "inactiveBridge";
        plat.power = b.power;
      }
    }

    update(dt, theodolite, puzzle, platforms) {
      this.time += dt;
      const segments = theodolite && theodolite.laserOn ? theodolite.segments || [] : [];

      for (let i = 0; i < this.bridges.length; i += 1) {
        const b = this.bridges[i];

        // Check direct theodolite beam contact on the brass emitter node
        b.isBeingHit = false;
        if (b.emitter) {
          for (let s = 0; s < segments.length; s += 1) {
            if (rayHitsCircle(segments[s], b.emitter.x, b.emitter.y, b.emitter.radius || 22)) {
              b.isBeingHit = true;
              break;
            }
          }
        }

        // Also activates automatically when its linked Prism Target is solved!
        const linkedTarget =
          puzzle && b.linkedTargetId
            ? puzzle.targets.find((t) => t.id === b.linkedTargetId)
            : null;
        if (linkedTarget && linkedTarget.active) {
          b.latched = true;
        }

        if (b.latched) {
          b.power = Math.min(1, b.power + dt * 2.2);
        } else if (b.isBeingHit) {
          b.power = Math.min(1, b.power + dt / b.chargeTime);
          if (b.power >= 1) {
            b.latched = true;
          }
        } else {
          b.power = Math.max(0, b.power - dt * 0.75);
        }

        b.walkable = b.power >= 0.7;
      }

      this.syncPlatforms(platforms);
    }

    draw(ctx) {
      for (let i = 0; i < this.bridges.length; i += 1) {
        this.drawBridge(ctx, this.bridges[i]);
      }
    }

    drawBridge(ctx, b) {
      const { x, y, w, h, color, power, emitter } = b;
      const pulse = 0.88 + Math.sin(this.time * 6 + x * 0.01) * 0.12;

      ctx.save();

      // 1. Anchored brass emitter/receiver pylons at both chasm edges
      const drawPylon = (px, py, isEmitterSide) => {
        ctx.fillStyle = "#1f232e";
        ctx.beginPath();
        ctx.roundRect(px - 8, py - 12, 16, h + 24, 4);
        ctx.fill();
        ctx.strokeStyle = "#b88935";
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Core crystal lens inside pylon
        ctx.fillStyle = b.walkable ? "#eaffff" : isEmitterSide ? color : "#454c5e";
        ctx.beginPath();
        ctx.arc(px, py + h / 2, 4, 0, Math.PI * 2);
        ctx.fill();
      };
      drawPylon(x + 2, y, b.growFrom !== "right");
      drawPylon(x + w - 2, y, b.growFrom === "right");

      // 2. Unpowered hologram guide line (shows where the laser bridge will appear)
      if (power < 0.99) {
        ctx.strokeStyle = b.isBeingHit ? color : "rgba(217, 164, 65, 0.34)";
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.moveTo(x + 10, y + h / 2);
        ctx.lineTo(x + w - 10, y + h / 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // 3. Materialized hard-light laser bridge deck
      if (power > 0.02) {
        const activeW = Math.max(0, (w - 12) * power);
        const bx = b.growFrom === "right" ? x + w - 6 - activeW : x + 6;

        // Soft glowing energy aura above & below the deck
        const aura = ctx.createLinearGradient(0, y - 18, 0, y + h + 18);
        aura.addColorStop(0, "rgba(0, 0, 0, 0)");
        aura.addColorStop(0.5, b.color === "#ff9b42" ? `rgba(255, 155, 66, ${0.34 * pulse})` : `rgba(78, 205, 196, ${0.34 * pulse})`);
        aura.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = aura;
        ctx.fillRect(bx, y - 18, activeW, h + 36);

        // Translucent hard-light deck slab
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.56 * power;
        ctx.beginPath();
        ctx.roundRect(bx, y, activeW, h, 3);
        ctx.fill();
        ctx.globalAlpha = 1;

        // Segmented energy plank ribs across the bridge
        ctx.strokeStyle = "rgba(255, 255, 255, 0.42)";
        ctx.lineWidth = 1.5;
        const slatGap = 28;
        const shift = (this.time * 28 * (b.growFrom === "right" ? -1 : 1)) % slatGap;
        ctx.save();
        ctx.beginPath();
        ctx.rect(bx, y, activeW, h);
        ctx.clip();
        for (let sx = bx - slatGap + shift; sx < bx + activeW + slatGap; sx += slatGap) {
          ctx.beginPath();
          ctx.moveTo(sx, y + 1);
          ctx.lineTo(sx + 8, y + h - 1);
          ctx.stroke();
        }
        ctx.restore();

        // Crisp bright white-hot top walking beam
        ctx.fillStyle = "#f4ffff";
        ctx.fillRect(bx, y, activeW, 3);

        // Bottom structural energy rail
        ctx.fillStyle = color;
        ctx.fillRect(bx, y + h - 2.5, activeW, 2.5);
      }

      // 4. Interactive Brass Emitter Node (aim theodolite laser directly here!)
      if (emitter) {
        const er = emitter.radius || 20;
        const glowPulse = 0.5 + 0.5 * Math.sin(this.time * 4.2 + emitter.x * 0.01);

        if (!b.latched) {
          ctx.strokeStyle = b.isBeingHit
            ? color
            : `rgba(255, 209, 102, ${0.32 + glowPulse * 0.35})`;
          ctx.lineWidth = 1.8;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(emitter.x, emitter.y, er + 6 + glowPulse * 3, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Outer ring
        ctx.fillStyle = "#1b202b";
        ctx.beginPath();
        ctx.arc(emitter.x, emitter.y, er, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = b.latched ? color : "#d9a441";
        ctx.lineWidth = 3;
        ctx.stroke();

        // Inner crystal core
        ctx.fillStyle = b.latched ? "#eaffff" : b.isBeingHit ? color : "#4d3a24";
        ctx.beginPath();
        ctx.arc(emitter.x, emitter.y, er * 0.52, 0, Math.PI * 2);
        ctx.fill();

        // Charge progress arc around emitter
        if (power > 0.01 && !b.latched) {
          ctx.strokeStyle = "#ffd166";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(emitter.x, emitter.y, er + 4, -Math.PI / 2, -Math.PI / 2 + power * Math.PI * 2);
          ctx.stroke();
        }

        // Tiny pill label
        const label = b.latched
          ? `${b.shortLabel} ON`
          : b.isBeingHit
            ? `${Math.round(power * 100)}%`
            : b.shortLabel;
        ctx.font = "700 8.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
        const tw = ctx.measureText(label).width + 9;
        const ly = emitter.y - er - 14;
        ctx.fillStyle = "rgba(12, 16, 24, 0.88)";
        ctx.strokeStyle = b.latched ? color : "#d9a441";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(emitter.x - tw / 2, ly - 7.5, tw, 15, 999);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#f4e9d6";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, emitter.x, ly + 0.5);
      }

      ctx.restore();
    }
  }

  window.EmberGame = window.EmberGame || {};
  window.EmberGame.LaserBridgeSystem = LaserBridgeSystem;
})();
