/**
 * Players & Starting Positions
 *
 * Defines both Phase 1 characters standing in the blacksmith workshop:
 *   - P1 Ember      (Apprentice Blacksmith) — starts left at (250, 586)
 *   - P2 Theodolite (Master Surveyor)       — starts right at (1030, 586)
 *
 * Coordinates `(x, y)` represent each player's bottom-center feet position.
 */
(function () {
  "use strict";

  class Player {
    constructor(spec) {
      this.id = spec.id;
      this.code = spec.code;
      this.name = spec.name;
      this.role = spec.role;
      this.startX = spec.startX;
      this.startY = spec.startY;
      this.defaultFacing = spec.facing;

      this.width = spec.width;
      this.height = spec.height;
      this.palette = spec.palette;
      this.controls = spec.controls;

      this.resetToStart();
      this.animTime = spec.id === "p1" ? 0 : 1.7;
      this.walkCycle = 0;
      this.spawnFlash = 0;
    }

    resetToStart() {
      this.x = this.startX;
      this.y = this.startY;
      this.vx = 0;
      this.vy = 0;
      this.facing = this.defaultFacing;
      this.onGround = true;
      this.spawnFlash = 1;
    }

    update(dt, input, world, physics) {
      this.animTime += dt;
      if (this.spawnFlash > 0) {
        this.spawnFlash = Math.max(0, this.spawnFlash - dt * 1.9);
      }

      // Horizontal input direction (-1, 0, or 1)
      let dir = 0;
      if (input.isDown(this.controls.left)) dir -= 1;
      if (input.isDown(this.controls.right)) dir += 1;

      const accel = this.onGround ? physics.groundAccel : physics.airAccel;
      if (dir !== 0) {
        this.vx += dir * accel * dt;
        this.facing = dir;
        if (Math.abs(this.vx) > physics.moveSpeed) {
          this.vx = dir * physics.moveSpeed;
        }
      } else if (this.onGround) {
        const drop = physics.friction * dt;
        if (Math.abs(this.vx) <= drop) {
          this.vx = 0;
        } else {
          this.vx -= Math.sign(this.vx) * drop;
        }
      }

      // Jump when standing on the floor
      if (this.onGround && input.wasPressed(this.controls.jump)) {
        this.vy = -physics.jumpVelocity;
        this.onGround = false;
      }

      // Gravity
      this.vy += physics.gravity * dt;

      // Integrate position
      this.x += this.vx * dt;
      this.y += this.vy * dt;

      // Clamp to room walls
      const halfW = this.width / 2;
      if (this.x - halfW < world.leftWall) {
        this.x = world.leftWall + halfW;
        if (this.vx < 0) this.vx = 0;
      } else if (this.x + halfW > world.rightWall) {
        this.x = world.rightWall - halfW;
        if (this.vx > 0) this.vx = 0;
      }

      // Clamp to workshop floor
      if (this.y >= world.floorY) {
        this.y = world.floorY;
        this.vy = 0;
        this.onGround = true;
      }

      // Walk animation clock
      if (this.onGround && Math.abs(this.vx) > 8) {
        this.walkCycle += dt * (Math.abs(this.vx) / 28);
      } else {
        this.walkCycle = 0;
      }
    }

    getBounds() {
      return {
        left: this.x - this.width / 2,
        right: this.x + this.width / 2,
        top: this.y - this.height,
        bottom: this.y
      };
    }

    drawSpawnPad(ctx, time, emphasize) {
      const x = this.startX;
      const y = this.startY;
      const pulse = 0.5 + 0.5 * Math.sin(time * 3 + (this.id === "p1" ? 0 : Math.PI));
      const baseAlpha = emphasize ? 0.88 : 0.42;

      ctx.save();
      // Subtle floor ring under the starting position
      ctx.strokeStyle = this.palette.accent;
      ctx.globalAlpha = baseAlpha * (0.65 + pulse * 0.35);
      ctx.lineWidth = emphasize ? 2.5 : 1.75;
      ctx.beginPath();
      ctx.ellipse(x, y + 3, 38 + pulse * 3, 8.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Inner brass medallion fill
      ctx.globalAlpha = emphasize ? 0.24 : 0.12;
      ctx.fillStyle = this.palette.accent;
      ctx.beginPath();
      ctx.ellipse(x, y + 3, 30, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crisp side ticks pointing to exact spawn center
      ctx.globalAlpha = baseAlpha;
      ctx.strokeStyle = this.palette.trim;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 46, y + 3);
      ctx.lineTo(x - 36, y + 3);
      ctx.moveTo(x + 36, y + 3);
      ctx.lineTo(x + 46, y + 3);
      ctx.stroke();
      ctx.restore();
    }

    draw(ctx, floorY) {
      // Dynamic ground shadow shrinks softly when jumping
      const heightAboveFloor = Math.max(0, floorY - this.y);
      const shadowScale = Math.max(0.45, 1 - heightAboveFloor / 260);
      ctx.save();
      ctx.fillStyle = `rgba(0, 0, 0, ${0.42 * shadowScale})`;
      ctx.beginPath();
      ctx.ellipse(this.x, floorY + 3, 28 * shadowScale, 7 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Subtle motion bob & idle breathing
      const isMoving = this.onGround && Math.abs(this.vx) > 8;
      const breathe = Math.sin(this.animTime * 3.1) * 1.6;
      const walkBob = isMoving ? Math.abs(Math.sin(this.walkCycle)) * 4.5 : 0;
      const stride = isMoving ? Math.sin(this.walkCycle) * 9 : 0;

      // Subtle reset ring burst
      if (this.spawnFlash > 0) {
        ctx.save();
        ctx.strokeStyle = this.palette.accent;
        ctx.globalAlpha = this.spawnFlash * 0.85;
        ctx.lineWidth = 3 * this.spawnFlash;
        const radius = 26 + (1 - this.spawnFlash) * 44;
        ctx.beginPath();
        ctx.ellipse(this.x, this.y - 12, radius, radius * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(this.x, this.y - walkBob);
      ctx.scale(this.facing, 1);

      // Gentle squash/stretch on jump or land
      if (!this.onGround) {
        const stretch = Math.min(0.08, Math.abs(this.vy) / 5500);
        ctx.scale(1 - stretch * 0.6, 1 + stretch);
      }

      if (this.id === "p1") {
        this.drawEmberSprite(ctx, breathe, stride, isMoving);
      } else {
        this.drawTheodoliteSprite(ctx, breathe, stride, isMoving);
      }

      ctx.restore();

      // Crisp floating player badge above head
      this.drawNameplate(ctx, this.x, this.y - this.height - 14 - walkBob);
    }

    drawEmberSprite(ctx, breathe, stride, isMoving) {
      const p = this.palette;

      // Legs & sturdy blacksmith boots
      ctx.fillStyle = "#2b2428";
      ctx.beginPath();
      ctx.roundRect(-13 - stride * 0.6, -24, 11, 19, 4);
      ctx.roundRect(2 + stride * 0.6, -24, 11, 19, 4);
      ctx.fill();

      ctx.fillStyle = p.boots;
      ctx.beginPath();
      ctx.roundRect(-15 - stride * 0.6, -9, 15, 9, 4);
      ctx.roundRect(1 + stride * 0.6, -9, 16, 9, 4);
      ctx.fill();

      // Back arm holding resting smithing hammer
      ctx.save();
      ctx.translate(-12, -52 + breathe * 0.6);
      ctx.rotate(-0.45 + (isMoving ? -stride * 0.04 : 0));
      ctx.fillStyle = p.primary;
      ctx.beginPath();
      ctx.roundRect(-4, 0, 9, 24, 4);
      ctx.fill();
      ctx.restore();

      // Torso: Terracotta tunic
      ctx.fillStyle = p.primary;
      ctx.beginPath();
      ctx.roundRect(-16, -60 + breathe * 0.5, 32, 38, 10);
      ctx.fill();
      ctx.strokeStyle = "#1c1311";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Heavy leather smithing apron
      ctx.fillStyle = p.secondary;
      ctx.beginPath();
      ctx.roundRect(-12, -52 + breathe * 0.5, 24, 34, 6);
      ctx.fill();
      // Apron neck strap & brass belt buckle
      ctx.fillRect(-3, -60 + breathe * 0.5, 6, 10);
      ctx.fillStyle = "#2b1c12";
      ctx.fillRect(-15, -36 + breathe * 0.5, 30, 5);
      ctx.fillStyle = p.trim;
      ctx.fillRect(-4, -37 + breathe * 0.5, 8, 7);

      // Front arm + Smithing hammer
      ctx.save();
      ctx.translate(10, -52 + breathe * 0.5);
      ctx.rotate(isMoving ? stride * 0.05 : Math.sin(this.animTime * 2.2) * 0.05);
      ctx.fillStyle = p.skin;
      ctx.beginPath();
      ctx.roundRect(-4, 2, 9, 20, 4);
      ctx.fill();
      // Glove cuff
      ctx.fillStyle = p.secondary;
      ctx.fillRect(-5, 16, 11, 7);
      // Hammer handle & head
      ctx.save();
      ctx.translate(2, 18);
      ctx.rotate(-0.62);
      ctx.fillStyle = "#9b6d41";
      ctx.fillRect(-2.5, -24, 5, 32);
      ctx.fillStyle = "#5c667a";
      ctx.beginPath();
      ctx.roundRect(-11, -30, 22, 11, 2);
      ctx.fill();
      ctx.fillStyle = "#8a97b0";
      ctx.fillRect(-9, -28, 18, 3);
      ctx.restore();
      ctx.restore();

      // Head
      ctx.fillStyle = p.skin;
      ctx.beginPath();
      ctx.arc(1, -70 + breathe * 0.7, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#1c1311";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Hair tuft & ember bandana
      ctx.fillStyle = p.hair;
      ctx.beginPath();
      ctx.arc(-1, -74 + breathe * 0.7, 15, Math.PI * 0.9, Math.PI * 2.02);
      ctx.fill();
      ctx.fillStyle = p.accent;
      ctx.fillRect(-14, -79 + breathe * 0.7, 30, 6);
      // Bandana tail fluttering behind
      ctx.beginPath();
      ctx.moveTo(-14, -76 + breathe * 0.7);
      ctx.lineTo(-24, -72 + breathe + Math.sin(this.animTime * 5) * 2);
      ctx.lineTo(-21, -67 + breathe + Math.sin(this.animTime * 5) * 2);
      ctx.lineTo(-14, -73 + breathe * 0.7);
      ctx.closePath();
      ctx.fill();

      // Brass goggles resting on forehead
      ctx.fillStyle = "#2b211a";
      ctx.fillRect(-10, -83 + breathe * 0.7, 24, 7);
      ctx.fillStyle = p.trim;
      ctx.beginPath();
      ctx.arc(-2, -80 + breathe * 0.7, 5, 0, Math.PI * 2);
      ctx.arc(9, -80 + breathe * 0.7, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#7dd3fc";
      ctx.beginPath();
      ctx.arc(-2, -80 + breathe * 0.7, 3, 0, Math.PI * 2);
      ctx.arc(9, -80 + breathe * 0.7, 3, 0, Math.PI * 2);
      ctx.fill();

      // Friendly determined eyes & warm blush
      ctx.fillStyle = "#241914";
      ctx.beginPath();
      ctx.arc(5, -69 + breathe * 0.7, 2, 0, Math.PI * 2);
      ctx.arc(11, -69 + breathe * 0.7, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 130, 90, 0.35)";
      ctx.beginPath();
      ctx.arc(2, -65 + breathe * 0.7, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    drawTheodoliteSprite(ctx, breathe, stride, isMoving) {
      const p = this.palette;

      // Boots & dark slate trousers
      ctx.fillStyle = "#242733";
      ctx.beginPath();
      ctx.roundRect(-13 - stride * 0.6, -24, 11, 19, 4);
      ctx.roundRect(2 + stride * 0.6, -24, 11, 19, 4);
      ctx.fill();

      ctx.fillStyle = p.boots;
      ctx.beginPath();
      ctx.roundRect(-15 - stride * 0.6, -9, 15, 9, 4);
      ctx.roundRect(1 + stride * 0.6, -9, 16, 9, 4);
      ctx.fill();

      // Coat tails swinging slightly
      ctx.fillStyle = "#224f56";
      ctx.beginPath();
      ctx.moveTo(-15, -34 + breathe * 0.5);
      ctx.lineTo(-19, -18 + breathe * 0.3);
      ctx.lineTo(-4, -22 + breathe * 0.4);
      ctx.closePath();
      ctx.fill();

      // Torso: Deep teal-slate surveyor coat
      ctx.fillStyle = p.primary;
      ctx.beginPath();
      ctx.roundRect(-16, -62 + breathe * 0.5, 32, 40, 10);
      ctx.fill();
      ctx.strokeStyle = "#142026";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Cream collar & brass buttons
      ctx.fillStyle = "#f0e6d2";
      ctx.beginPath();
      ctx.moveTo(-7, -61 + breathe * 0.5);
      ctx.lineTo(7, -61 + breathe * 0.5);
      ctx.lineTo(0, -50 + breathe * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = p.trim;
      ctx.beginPath();
      ctx.arc(0, -42 + breathe * 0.5, 2, 0, Math.PI * 2);
      ctx.arc(0, -34 + breathe * 0.5, 2, 0, Math.PI * 2);
      ctx.fill();

      // Cross-body leather satchel strap & belt
      ctx.strokeStyle = p.secondary;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-13, -58 + breathe * 0.5);
      ctx.lineTo(13, -32 + breathe * 0.5);
      ctx.stroke();
      ctx.fillStyle = "#2d211a";
      ctx.fillRect(-15, -34 + breathe * 0.5, 30, 5);
      ctx.fillStyle = p.trim;
      ctx.fillRect(-4, -35 + breathe * 0.5, 8, 7);

      // Front arm carrying the gleaming brass theodolite instrument
      ctx.save();
      ctx.translate(10, -52 + breathe * 0.5);
      ctx.rotate(isMoving ? stride * 0.04 : Math.sin(this.animTime * 2.1) * 0.03);
      ctx.fillStyle = p.primary;
      ctx.beginPath();
      ctx.roundRect(-4, 0, 9, 18, 4);
      ctx.fill();
      ctx.fillStyle = p.secondary;
      ctx.beginPath();
      ctx.arc(1, 18, 5, 0, Math.PI * 2);
      ctx.fill();

      // Brass theodolite scope & protractor arc
      ctx.save();
      ctx.translate(10, 12);
      // Mounting yoke
      ctx.strokeStyle = p.trim;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-6, 8);
      ctx.lineTo(-6, -4);
      ctx.lineTo(2, -4);
      ctx.stroke();
      // Telescopic brass barrel
      ctx.fillStyle = p.trim;
      ctx.beginPath();
      ctx.roundRect(-12, -10, 26, 9, 3);
      ctx.fill();
      ctx.fillStyle = "#b5852e";
      ctx.fillRect(-3, -10, 5, 9);
      // Glowing cyan glass objective lens
      ctx.fillStyle = p.accent;
      ctx.beginPath();
      ctx.arc(14, -5.5, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(13.2, -6.5, 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.restore();

      // Head
      ctx.fillStyle = p.skin;
      ctx.beginPath();
      ctx.arc(1, -72 + breathe * 0.7, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#142026";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Hair
      ctx.fillStyle = p.hair;
      ctx.beginPath();
      ctx.arc(-1, -75 + breathe * 0.7, 15, Math.PI * 0.88, Math.PI * 1.98);
      ctx.fill();

      // Surveyor peaked cap with brass emblem
      ctx.fillStyle = "#22464e";
      ctx.beginPath();
      ctx.arc(0, -79 + breathe * 0.7, 15, Math.PI, 0, false);
      ctx.fill();
      ctx.fillStyle = "#192d33";
      ctx.fillRect(-15, -80 + breathe * 0.7, 34, 5);
      ctx.fillStyle = p.trim;
      ctx.beginPath();
      ctx.arc(3, -84 + breathe * 0.7, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Eyes & brass monocle
      ctx.fillStyle = "#1d222b";
      ctx.beginPath();
      ctx.arc(5, -71 + breathe * 0.7, 1.8, 0, Math.PI * 2);
      ctx.arc(11, -71 + breathe * 0.7, 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = p.trim;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(11, -71 + breathe * 0.7, 4.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(78, 205, 196, 0.28)";
      ctx.beginPath();
      ctx.arc(11, -71 + breathe * 0.7, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }

    drawNameplate(ctx, x, y) {
      const label = `${this.code} · ${this.name}`;
      ctx.save();
      ctx.font = "700 11.5px 'Segoe UI', system-ui, sans-serif";
      const metrics = ctx.measureText(label);
      const padX = 8;
      const boxW = metrics.width + padX * 2;
      const boxH = 21;
      const bx = x - boxW / 2;
      const by = y - boxH;

      ctx.fillStyle = "rgba(15, 19, 28, 0.8)";
      ctx.strokeStyle = this.palette.accent;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 999);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#f7eedb";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, x, by + boxH / 2 + 0.5);
      ctx.restore();
    }
  }

  function createPlayers(config) {
    return config.players.map((spec) => new Player(spec));
  }

  window.EmberGame = window.EmberGame || {};
  window.EmberGame.Player = Player;
  window.EmberGame.createPlayers = createPlayers;
})();
