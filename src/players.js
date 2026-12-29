/**
 * Players, Smooth Movement Physics & Platform Collision
 *
 * Phase 2 upgrades:
 *   - Smooth acceleration, ground friction, turn-around boost & air control
 *   - Coyote time (jump just after leaving a ledge)
 *   - Jump buffering (press jump slightly before touching down)
 *   - Variable jump height (release jump early for a short hop)
 *   - One-way platform landing & drop-through (`S` for P1, `ArrowDown` for P2)
 *   - Full 4-sided solid AABB collision (e.g. the center Supply Crate)
 *   - Subtle squash/stretch and warm dust puffs on jump, land & sharp turns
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
      this.maxHp = spec.maxHp || 100;

      this.dustPuffs = [];
      this.damageNumbers = [];
      this.resetToStart();
      this.hp = this.maxHp;
      this.invulnTimer = 0;
      this.damageFlash = 0;
      this.lastDamageSource = "";
      this.animTime = spec.id === "p1" ? 0 : 1.7;
      this.walkCycle = 0;
      this.spawnFlash = 0;
    }

    resetAll() {
      this.hp = this.maxHp;
      this.invulnTimer = 0;
      this.damageFlash = 0;
      this.lastDamageSource = "";
      this.damageNumbers.length = 0;
      this.resetToStart();
    }

    takeDamage(amount, source, opts) {
      const ignoreInvuln = Boolean(opts && opts.ignoreInvuln);
      if (!ignoreInvuln && this.invulnTimer > 0) return false;
      if (this.hp <= 0) return false;

      this.hp = Math.max(0, this.hp - amount);
      this.damageFlash = 1;
      this.lastDamageSource = source || "HAZARD";
      if (!opts || !opts.noInvuln) {
        this.invulnTimer = opts && opts.invulnDuration !== undefined ? opts.invulnDuration : 0.9;
      }

      // Pop floating damage number above the player
      this.damageNumbers.push({
        x: this.x + (Math.random() - 0.5) * 16,
        y: this.y - this.height - 20,
        vy: -56,
        text: `-${Math.round(amount)}`,
        life: 0,
        maxLife: 0.78
      });

      // Small upward recoil hop on sharp impacts
      if (opts && opts.knockback) {
        this.vy = -300;
        this.onGround = false;
        this.vx = -this.facing * 150;
      }

      return true;
    }

    resetToStart() {
      this.x = this.startX;
      this.y = this.startY;
      this.vx = 0;
      this.vy = 0;
      this.facing = this.defaultFacing;
      this.onGround = true;
      this.standingOn = "floor";
      this.standingPlatform = null;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.dropThroughTimer = 0;
      this.squashX = 1;
      this.squashY = 1;
      this.spawnFlash = 1;
      this.dustPuffs.length = 0;
    }

    spawnDust(x, y, count, speedScale) {
      for (let i = 0; i < count; i += 1) {
        this.dustPuffs.push({
          x: x + (Math.random() - 0.5) * 18,
          y: y - 2,
          vx: (Math.random() - 0.5) * 85 * speedScale,
          vy: -(18 + Math.random() * 44) * speedScale,
          size: 2.5 + Math.random() * 3.5,
          life: 0,
          maxLife: 0.28 + Math.random() * 0.22
        });
      }
    }

    update(dt, input, world, physics, platforms) {
      this.animTime += dt;
      if (this.spawnFlash > 0) {
        this.spawnFlash = Math.max(0, this.spawnFlash - dt * 1.9);
      }
      if (this.invulnTimer > 0) {
        this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      }
      if (this.damageFlash > 0) {
        this.damageFlash = Math.max(0, this.damageFlash - dt * 3.2);
      }

      // Float & fade damage numbers
      for (let i = this.damageNumbers.length - 1; i >= 0; i -= 1) {
        const dn = this.damageNumbers[i];
        dn.life += dt;
        dn.y += dn.vy * dt;
        dn.vy *= 0.94;
        if (dn.life >= dn.maxLife) {
          this.damageNumbers.splice(i, 1);
        }
      }

      // Recover squash & stretch smoothly back toward (1, 1)
      const recover = Math.min(1, dt * 14);
      this.squashX += (1 - this.squashX) * recover;
      this.squashY += (1 - this.squashY) * recover;

      // Update local dust puff particles
      for (let i = this.dustPuffs.length - 1; i >= 0; i -= 1) {
        const d = this.dustPuffs[i];
        d.life += dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.vx *= 0.92;
        if (d.life >= d.maxLife) {
          this.dustPuffs.splice(i, 1);
        }
      }

      // Carry player smoothly when riding a moving platform!
      if (this.onGround && this.standingPlatform && this.standingPlatform.motion) {
        this.x += this.standingPlatform.dx || 0;
        this.y += this.standingPlatform.dy || 0;
      }

      // Countdown forgiving movement timers
      if (this.onGround) {
        this.coyoteTimer = physics.coyoteTime;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }

      if (input.wasPressed(this.controls.jump)) {
        this.jumpBufferTimer = physics.jumpBufferTime;
      } else {
        this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      }

      if (this.dropThroughTimer > 0) {
        this.dropThroughTimer = Math.max(0, this.dropThroughTimer - dt);
      }

      // Allow dropping cleanly through one-way platforms with Down (`S` / `ArrowDown`)
      if (
        this.onGround &&
        this.standingOn === "oneWay" &&
        input.isDown(this.controls.down)
      ) {
        this.dropThroughTimer = physics.dropThroughTime;
        this.y += 4;
        this.vy = Math.max(this.vy, 90);
        this.onGround = false;
        this.coyoteTimer = 0;
        this.standingOn = "air";
      }

      // --- 1. Smooth horizontal movement ---
      let dir = 0;
      if (input.isDown(this.controls.left)) dir -= 1;
      if (input.isDown(this.controls.right)) dir += 1;

      if (dir !== 0) {
        const reversing = this.vx !== 0 && Math.sign(this.vx) !== dir;
        const accel = this.onGround
          ? physics.groundAccel * (reversing ? physics.turnBoost : 1)
          : physics.airAccel * (reversing ? 1.35 : 1);

        // Kick up a tiny puff when sharply reversing at speed on the ground
        if (this.onGround && reversing && Math.abs(this.vx) > 190) {
          this.spawnDust(this.x - dir * 8, this.y, 3, 0.75);
        }

        this.vx += dir * accel * dt;
        this.facing = dir;

        if (Math.abs(this.vx) > physics.moveSpeed) {
          this.vx = dir * physics.moveSpeed;
        }
      } else {
        const drag = this.onGround ? physics.groundFriction : physics.airDrag;
        const drop = drag * dt;
        if (Math.abs(this.vx) <= drop) {
          this.vx = 0;
        } else {
          this.vx -= Math.sign(this.vx) * drop;
        }
      }

      // --- 2. Buffered + Coyote-time Jump ---
      if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
        this.vy = -physics.jumpVelocity;
        this.onGround = false;
        this.standingOn = "air";
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.squashX = 0.84;
        this.squashY = 1.18;
        this.spawnDust(this.x, this.y, 5, 1.0);
      }

      // Variable jump height when jump button is released mid-ascent
      if (this.vy < -140 && !input.isDown(this.controls.jump)) {
        this.vy *= Math.pow(physics.jumpCutMultiplier, dt * 16);
      }

      // --- 3. Gravity ---
      this.vy = Math.min(physics.maxFallSpeed, this.vy + physics.gravity * dt);

      const wasOnGround = this.onGround;
      const prevBottom = this.y;
      const prevTop = this.y - this.height;
      const halfW = this.width / 2;

      // --- 4. Integrate X & resolve solid wall / solid platform collisions ---
      this.x += this.vx * dt;

      // Room boundaries
      if (this.x - halfW < world.leftWall) {
        this.x = world.leftWall + halfW;
        if (this.vx < 0) this.vx = 0;
      } else if (this.x + halfW > world.rightWall) {
        this.x = world.rightWall - halfW;
        if (this.vx > 0) this.vx = 0;
      }

      // Horizontal push-out against solid platforms (e.g. Supply Crate, Gates)
      for (let i = 0; i < platforms.length; i += 1) {
        const plat = platforms[i];
        if (plat.type !== "solid") continue;

        const overlapsY = this.y > plat.y + 4 && this.y - this.height < plat.y + plat.h - 2;
        if (!overlapsY) continue;

        if (this.x + halfW > plat.x && this.x - halfW < plat.x + plat.w) {
          if (this.vx > 0) {
            this.x = plat.x - halfW;
            this.vx = 0;
          } else if (this.vx < 0) {
            this.x = plat.x + plat.w + halfW;
            this.vx = 0;
          }
        }
      }

      // Horizontal push-out against basalt chasm cliff sides
      if (world.floorSegments && world.floorSegments.length > 0) {
        for (let i = 0; i < world.floorSegments.length; i += 1) {
          const seg = world.floorSegments[i];
          const overlapsY = this.y > seg.y + 10 && this.y - this.height < seg.y + seg.h;
          if (!overlapsY) continue;
          if (this.x + halfW > seg.x && this.x - halfW < seg.x + seg.w) {
            if (this.x < seg.x + seg.w / 2) {
              this.x = seg.x - halfW;
              if (this.vx > 0) this.vx = 0;
            } else {
              this.x = seg.x + seg.w + halfW;
              if (this.vx < 0) this.vx = 0;
            }
          }
        }
      }

      // --- 5. Integrate Y & resolve vertical floor / platform collisions ---
      this.y += this.vy * dt;
      this.onGround = false;
      this.standingOn = "air";
      this.standingPlatform = null;

      const pLeft = this.x - halfW + 2;
      const pRight = this.x + halfW - 2;

      for (let i = 0; i < platforms.length; i += 1) {
        const plat = platforms[i];
        const overlapsX = pRight > plat.x && pLeft < plat.x + plat.w;
        if (!overlapsX) continue;

        if (plat.type === "solid") {
          // Landing on top of solid platform
          if (this.vy >= 0 && prevBottom <= plat.y + 8 && this.y >= plat.y) {
            this.y = plat.y;
            this.onGround = true;
            this.standingOn = "solid";
            this.standingPlatform = plat;
          } else if (
            this.vy < 0 &&
            prevTop >= plat.y + plat.h - 8 &&
            this.y - this.height <= plat.y + plat.h
          ) {
            // Head bump against underside of solid platform
            this.y = plat.y + plat.h + this.height;
            this.vy = 0;
          }
        } else if (plat.type === "oneWay") {
          // One-way top landing (skipped briefly when dropping through; generous tolerance for downward elevators!)
          const topMargin = plat.motion && plat.dy ? Math.max(8, Math.abs(plat.dy) + 8) : 8;
          if (
            this.dropThroughTimer <= 0 &&
            this.vy >= 0 &&
            prevBottom <= plat.y + topMargin &&
            this.y >= plat.y
          ) {
            this.y = plat.y;
            this.onGround = true;
            this.standingOn = "oneWay";
            this.standingPlatform = plat;
          }
        }
      }

      // Main floor — supports either solid basalt floorSegments (with chasms!) or single flat floorY
      if (world.floorSegments && world.floorSegments.length > 0) {
        for (let i = 0; i < world.floorSegments.length; i += 1) {
          const seg = world.floorSegments[i];
          const overlapsX = pRight > seg.x && pLeft < seg.x + seg.w;
          if (!overlapsX) continue;
          if (this.vy >= 0 && prevBottom <= seg.y + 12 && this.y >= seg.y) {
            this.y = seg.y;
            this.onGround = true;
            this.standingOn = "floor";
            this.standingPlatform = null;
          }
        }
      } else if (this.y >= world.floorY) {
        this.y = world.floorY;
        this.onGround = true;
        this.standingOn = "floor";
        this.standingPlatform = null;
      }

      // Touchdown squash & dust puff
      if (this.onGround) {
        if (!wasOnGround && this.vy > 180) {
          const impact = Math.min(1, this.vy / 720);
          this.squashX = 1 + 0.18 * impact;
          this.squashY = 1 - 0.16 * impact;
          this.spawnDust(this.x, this.y, 4 + Math.round(impact * 3), 0.7 + impact * 0.6);
        }
        this.vy = 0;
      }

      // Walk animation clock
      if (this.onGround && Math.abs(this.vx) > 12) {
        this.walkCycle += dt * (Math.abs(this.vx) / 26);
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
      ctx.strokeStyle = this.palette.accent;
      ctx.globalAlpha = baseAlpha * (0.65 + pulse * 0.35);
      ctx.lineWidth = emphasize ? 2.5 : 1.75;
      ctx.beginPath();
      ctx.ellipse(x, y + 3, 38 + pulse * 3, 8.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = emphasize ? 0.24 : 0.12;
      ctx.fillStyle = this.palette.accent;
      ctx.beginPath();
      ctx.ellipse(x, y + 3, 30, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();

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

    draw(ctx, floorY, platforms, floorSegments) {
      // Cast shadow onto the nearest surface directly underneath the player
      let shadowY = floorSegments && floorSegments.length > 0 ? 1200 : floorY;
      const halfW = this.width / 2;
      if (floorSegments && floorSegments.length > 0) {
        for (let i = 0; i < floorSegments.length; i += 1) {
          const seg = floorSegments[i];
          if (this.x + halfW * 0.5 > seg.x && this.x - halfW * 0.5 < seg.x + seg.w) {
            if (seg.y >= this.y - 2 && seg.y < shadowY) {
              shadowY = seg.y;
            }
          }
        }
      }
      for (let i = 0; i < platforms.length; i += 1) {
        const plat = platforms[i];
        if (plat.type === "openGate" || plat.type === "inactiveBridge") continue;
        if (this.x + halfW * 0.6 > plat.x && this.x - halfW * 0.6 < plat.x + plat.w) {
          if (plat.y >= this.y - 2 && plat.y < shadowY) {
            shadowY = plat.y;
          }
        }
      }

      if (shadowY < 1000) {
        const heightAboveSurface = Math.max(0, shadowY - this.y);
        const shadowScale = Math.max(0.42, 1 - heightAboveSurface / 220);
        ctx.save();
        ctx.fillStyle = `rgba(0, 0, 0, ${0.42 * shadowScale})`;
        ctx.beginPath();
        ctx.ellipse(this.x, shadowY + 2.5, 26 * shadowScale, 6 * shadowScale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Warm workshop dust puffs from jump, land, and sharp turns
      for (let i = 0; i < this.dustPuffs.length; i += 1) {
        const d = this.dustPuffs[i];
        const t = d.life / d.maxLife;
        ctx.save();
        ctx.fillStyle = `rgba(232, 212, 180, ${(1 - t) * 0.55})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.size * (0.7 + t * 0.9), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Subtle motion bob & idle breathing
      const isMoving = this.onGround && Math.abs(this.vx) > 12;
      const breathe = Math.sin(this.animTime * 3.1) * 1.6;
      const walkBob = isMoving ? Math.abs(Math.sin(this.walkCycle)) * 4.5 : 0;
      const stride = isMoving ? Math.sin(this.walkCycle) * 9.5 : 0;
      const lean = Math.max(-0.09, Math.min(0.09, this.vx / 3400));

      // Reset burst ring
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
      // Subtle invulnerability blink when recently hurt
      if (this.invulnTimer > 0 && Math.floor(this.animTime * 18) % 2 === 0) {
        ctx.globalAlpha = 0.62;
      }
      ctx.translate(this.x, this.y - walkBob);
      ctx.rotate(lean);
      ctx.scale(this.facing * this.squashX, this.squashY);

      if (this.id === "p1") {
        this.drawEmberSprite(ctx, breathe, stride, isMoving);
      } else {
        this.drawTheodoliteSprite(ctx, breathe, stride, isMoving);
      }

      ctx.restore();

      // Brief red/white hit flash ring on damage
      if (this.damageFlash > 0.05) {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 92, 64, ${this.damageFlash * 0.85})`;
        ctx.lineWidth = 3 * this.damageFlash;
        ctx.beginPath();
        ctx.ellipse(this.x, this.y - this.height * 0.5, 30, 46, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Floating player badge above head (never mirrored)
      const plateY = this.y - this.height * this.squashY - 14 - walkBob;
      this.drawNameplate(ctx, this.x, plateY);

      // Show sleek mini health bar above nameplate when damaged
      if (this.hp < this.maxHp) {
        const bw = 54;
        const bh = 5;
        const bx = this.x - bw / 2;
        const by = plateY - 30;
        const pct = Math.max(0, this.hp / this.maxHp);
        ctx.save();
        ctx.fillStyle = "rgba(12, 16, 24, 0.88)";
        ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
        ctx.fillStyle = pct > 0.5 ? this.palette.accent : pct > 0.25 ? "#ff9b42" : "#ff4d3b";
        ctx.fillRect(bx, by, bw * pct, bh);
        ctx.restore();
      }

      // Draw rising floating damage numbers
      for (let i = 0; i < this.damageNumbers.length; i += 1) {
        const dn = this.damageNumbers[i];
        const t = dn.life / dn.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - t);
        ctx.font = "800 15px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.strokeStyle = "#180a08";
        ctx.lineWidth = 3.5;
        ctx.strokeText(dn.text, dn.x, dn.y);
        ctx.fillStyle = "#ff8566";
        ctx.fillText(dn.text, dn.x, dn.y);
        ctx.restore();
      }
    }

    drawEmberSprite(ctx, breathe, stride, isMoving) {
      const p = this.palette;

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

      ctx.save();
      ctx.translate(-12, -52 + breathe * 0.6);
      ctx.rotate(-0.45 + (isMoving ? -stride * 0.04 : 0));
      ctx.fillStyle = p.primary;
      ctx.beginPath();
      ctx.roundRect(-4, 0, 9, 24, 4);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = p.primary;
      ctx.beginPath();
      ctx.roundRect(-16, -60 + breathe * 0.5, 32, 38, 10);
      ctx.fill();
      ctx.strokeStyle = "#1c1311";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = p.secondary;
      ctx.beginPath();
      ctx.roundRect(-12, -52 + breathe * 0.5, 24, 34, 6);
      ctx.fill();
      ctx.fillRect(-3, -60 + breathe * 0.5, 6, 10);
      ctx.fillStyle = "#2b1c12";
      ctx.fillRect(-15, -36 + breathe * 0.5, 30, 5);
      ctx.fillStyle = p.trim;
      ctx.fillRect(-4, -37 + breathe * 0.5, 8, 7);

      ctx.save();
      ctx.translate(10, -52 + breathe * 0.5);
      ctx.rotate(isMoving ? stride * 0.05 : Math.sin(this.animTime * 2.2) * 0.05);
      ctx.fillStyle = p.skin;
      ctx.beginPath();
      ctx.roundRect(-4, 2, 9, 20, 4);
      ctx.fill();
      ctx.fillStyle = p.secondary;
      ctx.fillRect(-5, 16, 11, 7);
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

      ctx.fillStyle = p.skin;
      ctx.beginPath();
      ctx.arc(1, -70 + breathe * 0.7, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#1c1311";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = p.hair;
      ctx.beginPath();
      ctx.arc(-1, -74 + breathe * 0.7, 15, Math.PI * 0.9, Math.PI * 2.02);
      ctx.fill();
      ctx.fillStyle = p.accent;
      ctx.fillRect(-14, -79 + breathe * 0.7, 30, 6);
      ctx.beginPath();
      ctx.moveTo(-14, -76 + breathe * 0.7);
      ctx.lineTo(-24, -72 + breathe + Math.sin(this.animTime * 5) * 2);
      ctx.lineTo(-21, -67 + breathe + Math.sin(this.animTime * 5) * 2);
      ctx.lineTo(-14, -73 + breathe * 0.7);
      ctx.closePath();
      ctx.fill();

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

      ctx.fillStyle = "#224f56";
      ctx.beginPath();
      ctx.moveTo(-15, -34 + breathe * 0.5);
      ctx.lineTo(-19, -18 + breathe * 0.3);
      ctx.lineTo(-4, -22 + breathe * 0.4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = p.primary;
      ctx.beginPath();
      ctx.roundRect(-16, -62 + breathe * 0.5, 32, 40, 10);
      ctx.fill();
      ctx.strokeStyle = "#142026";
      ctx.lineWidth = 2;
      ctx.stroke();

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

      ctx.save();
      ctx.translate(10, 12);
      ctx.strokeStyle = p.trim;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-6, 8);
      ctx.lineTo(-6, -4);
      ctx.lineTo(2, -4);
      ctx.stroke();
      ctx.fillStyle = p.trim;
      ctx.beginPath();
      ctx.roundRect(-12, -10, 26, 9, 3);
      ctx.fill();
      ctx.fillStyle = "#b5852e";
      ctx.fillRect(-3, -10, 5, 9);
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

      ctx.fillStyle = p.skin;
      ctx.beginPath();
      ctx.arc(1, -72 + breathe * 0.7, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#142026";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = p.hair;
      ctx.beginPath();
      ctx.arc(-1, -75 + breathe * 0.7, 15, Math.PI * 0.88, Math.PI * 1.98);
      ctx.fill();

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
