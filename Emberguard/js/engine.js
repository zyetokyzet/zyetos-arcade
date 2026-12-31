(function () {
  const W = 480;
  const H = 270;
  const FLOOR_Y = 232;
  const GRAVITY = 680;

  class GameEngine {
    constructor(opts) {
      this.canvas = opts.canvas;
      this.ctx = this.canvas.getContext("2d");
      this.ctx.imageSmoothingEnabled = false;
      this.input = opts.input;
      this.sound = opts.sound;
      this.moves = opts.moves;
      this.enemyDefs = opts.enemyDefs;
      this.charDefs = opts.charDefs;
      this.save = opts.save;
      this.onHudUpdate = opts.onHudUpdate;
      this.onSaveChange = opts.onSaveChange;
      this.onWaveBanner = opts.onWaveBanner;
      this.onPlayerFallInWave = opts.onPlayerFallInWave;
      this.onBossEnded = opts.onBossEnded;
      this.onBossPhase2 = opts.onBossPhase2 || null;
      this.onChapterCleared = opts.onChapterCleared;

      this.platforms = [
        { x: 118, y: 178, w: 66 },
        { x: 356, y: 172, w: 66 }
      ];

      this.chapter = null;
      this.heroId = "elara";
      this.waveIndex = 0;
      this.phase = "idle";
      this.phaseTimer = 0;
      this.spawnQueue = [];
      this.enemies = [];
      this.projectiles = [];
      this.particles = [];
      this.floats = [];
      this.afterimages = [];
      this.nextEnemyId = 1;
      this.hitstop = 0;
      this.shake = 0;
      this.time = 0;
      this.kills = 0;
      this.xpEarned = 0;
      this.player = null;
      this.activeMoves = new Set();
      this.isoldeSummon = null;
    }

    startChapter(chapterData) {
      this.chapter = chapterData;
      this.heroId = chapterData.playableCharacter || "elara";
      const charDef = this.charDefs[this.heroId];
      const movesList = [...(charDef.startingMoves || ["light", "heavy", "block", "dodge"])];
      // Add story-unlocked specials for Rowan
      if (this.heroId === "rowan" && Array.isArray(this.save.unlockedMoves)) {
        for (const m of this.save.unlockedMoves) movesList.push(m);
      }
      if (chapterData.unlockIsoldeAssist || chapterData.number >= 21 || (Array.isArray(this.save.unlockedMoves) && this.save.unlockedMoves.includes("isoldeAssist"))) {
        movesList.push("isoldeAssist");
      }
      this.activeMoves = new Set(movesList);
      this.kills = 0;
      this.xpEarned = 0;
      this.sandGustTimer = 5.5;
      this.sandGustPulse = 0;
      this.isoldeSummon = null;
      this.resetPlayer(charDef);
      this.startWave(0);
    }

    getMaxHp() {
      const base = this.charDefs[this.heroId || "elara"].baseStats.maxHp;
      return base + (this.save.stats.health || 0) * 20;
    }

    getDamageMult() {
      const base = this.charDefs[this.heroId || "elara"].baseStats.damage;
      return base * (1 + (this.save.stats.damage || 0) * 0.15);
    }

    getMoveSpeed() {
      const base = this.charDefs[this.heroId || "elara"].baseStats.speed;
      return base * (1 + (this.save.stats.speed || 0) * 0.08);
    }

    applyStatsToPlayer(healBonus = false) {
      if (!this.player) return;
      const oldMax = this.player.maxHp;
      this.player.maxHp = this.getMaxHp();
      if (healBonus && this.player.maxHp > oldMax) {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + (this.player.maxHp - oldMax));
      } else {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp);
      }
      this.player.speed = this.getMoveSpeed();
      this.player.damageMult = this.getDamageMult();
      this.emitHud();
    }

    resetPlayer(charDef) {
      const maxHp = this.getMaxHp();
      this.player = {
        name: charDef.name,
        x: 164, y: FLOOR_Y, vx: 0, vy: 0,
        width: 16, height: 32, facing: 1, grounded: true,
        hp: maxHp, maxHp,
        speed: this.getMoveSpeed(),
        damageMult: this.getDamageMult(),
        jumpVelocity: charDef.baseStats.jumpVelocity || 248,
        state: "idle", statePhase: "none", stateTimer: 0,
        hitIds: new Set(), invulnTimer: 0, hitFlash: 0, grabTimer: 0,
        cold: 100, maxCold: 100, coldDmgTimer: 0,
        cooldowns: { light: 0, heavy: 0, dodge: 0, emberSlash: 0, lanternBurst: 0, isoldeAssist: 0 },
        burstRing: null
      };
    }

    retryCurrentWave() {
      this.player.hp = this.player.maxHp;
      this.player.x = 164; this.player.y = FLOOR_Y; this.player.vx = 0; this.player.vy = 0;
      this.player.state = "idle"; this.player.invulnTimer = 1.0;
      this.enemies = []; this.projectiles = []; this.spawnQueue = [];
      this.sandGustTimer = 5.5;
      this.sandGustPulse = 0;
      this.isoldeSummon = null;
      if (this.phase === "boss") this.startBoss();
      else this.startWave(this.waveIndex);
    }

    startWave(index) {
      this.waveIndex = index;
      this.enemies = []; this.projectiles = []; this.spawnQueue = [];
      const wave = this.chapter.waves[index];
      if (!wave) {
        if (this.chapter.boss) this.startBoss();
        else { this.phase = "finished"; this.onChapterCleared(); }
        return;
      }
      this.phase = "wave";
      let t = 0.3;
      for (const group of wave.spawns) {
        let gt = t;
        for (let i = 0; i < group.count; i++) {
          this.spawnQueue.push({ enemy: group.enemy, side: group.side || "right", time: gt });
          gt += group.interval || 1.0;
        }
        t += 0.6;
      }
      this.spawnQueue.sort((a, b) => a.time - b.time);
      this.phaseTimer = 0;
      this.sound.play("waveStart");
      this.onWaveBanner(wave.banner || wave.label, 2.0);
      this.emitHud();
    }

    startBoss() {
      this.phase = "boss";
      this.enemies = []; this.projectiles = []; this.spawnQueue = [];
      this.player.hp = Math.min(this.player.maxHp, Math.round(this.player.hp + this.player.maxHp * 0.45));
      const bossCfg = this.chapter.boss;
      this.spawnEnemy(bossCfg.enemy, "right", 390);
      this.sound.play("waveStart");
      this.onWaveBanner(bossCfg.banner || "BOSS", 2.4);
      this.emitHud();
    }

    spawnEnemy(typeId, side, forceX = null) {
      const def = this.enemyDefs[typeId];
      if (!def) return;
      const x = forceX !== null ? forceX : (side === "left" ? 26 : W - 26);
      this.enemies.push({
        id: this.nextEnemyId++,
        type: def.id, name: def.name, behavior: def.behavior,
        x, y: FLOOR_Y, vx: 0, vy: 0,
        width: def.width, height: def.height,
        facing: x > this.player.x ? -1 : 1,
        hp: def.hp, maxHp: def.hp,
        damage: def.damage, speed: def.speed,
        attackRange: def.attackRange || 26,
        preferredRange: def.preferredRange || 140,
        attackCooldown: def.attackCooldown || 1.2,
        windup: def.windup || 0.4,
        projectileSpeed: def.projectileSpeed || 165,
        grabDuration: def.grabDuration || 0.9,
        burrowTime: def.burrowTime || 1.1,
        healAmount: def.healAmount || 18,
        healRadius: def.healRadius || 120,
        healCooldown: def.healCooldown || 3.8,
        burrowed: false,
        xp: def.xp || 10,
        shieldActive: !!def.shielded, shieldBrokenTimer: 0,
        knockbackResist: def.knockbackResist || 0,
        state: "chase", stateTimer: 0, cdTimer: 0.4 + Math.random() * 0.5,
        hitFlash: 0, didHit: false, attackType: "sweep",
        attacks: def.attacks ? JSON.parse(JSON.stringify(def.attacks)) : null
      });
    }

    update(dt) {
      this.time += dt;
      if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 28);
      if (this.hitstop > 0) { this.hitstop -= dt; return; }

      if (this.phase === "wave") {
        this.phaseTimer += dt;
        while (this.spawnQueue.length && this.spawnQueue[0].time <= this.phaseTimer) {
          const s = this.spawnQueue.shift();
          this.spawnEnemy(s.enemy, s.side);
        }
        if (this.spawnQueue.length === 0 && this.enemies.length === 0) {
          this.phase = "wave_delay";
          this.phaseTimer = 1.4;
          this.onWaveBanner("WAVE CLEARED!", 1.2);
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + Math.round(this.player.maxHp * 0.25));
        }
      } else if (this.phase === "wave_delay") {
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          if (this.waveIndex + 1 < this.chapter.waves.length) this.startWave(this.waveIndex + 1);
          else if (this.chapter.boss) this.startBoss();
          else { this.phase = "finished"; this.onChapterCleared(); }
        }
      }

      this.updatePlayer(dt);
      this.updateEnemies(dt);
      this.updateProjectiles(dt);
      this.updateParticles(dt);
      this.updateFloats(dt);
      this.updateAfterimages(dt);
      if (this.isoldeSummon) {
        this.isoldeSummon.t += dt;
        const targetX = this.isoldeSummon.startX + this.isoldeSummon.facing * 42;
        this.isoldeSummon.x += (targetX - this.isoldeSummon.x) * Math.min(1, dt * 11);
        if (this.isoldeSummon.t >= this.isoldeSummon.duration) this.isoldeSummon = null;
      }
      this.emitHud();
    }

    updatePlayer(dt) {
      const p = this.player;
      for (const k of Object.keys(p.cooldowns)) {
        if (p.cooldowns[k] > 0) p.cooldowns[k] = Math.max(0, p.cooldowns[k] - dt);
      }
      if (p.invulnTimer > 0) p.invulnTimer -= dt;
      if (p.hitFlash > 0) p.hitFlash -= dt;
      if (p.grabTimer > 0) p.grabTimer = Math.max(0, p.grabTimer - dt);
      if (p.burstRing) {
        p.burstRing.r += dt * 320;
        p.burstRing.life -= dt;
        if (p.burstRing.life <= 0) p.burstRing = null;
      }

      if (this.chapter && this.chapter.timeOfDay === "night") {
        const lanterns = (this.chapter.lanterns && this.chapter.lanterns.length) ? this.chapter.lanterns : [110, 240, 370];
        const nearLantern = lanterns.some((lx) => Math.abs(p.x - lx) <= 58);
        if (nearLantern) {
          p.cold = Math.min(p.maxCold, p.cold + 24 * dt);
          p.coldDmgTimer = 0;
        } else {
          p.cold = Math.max(0, p.cold - 6.5 * dt);
          if (p.cold <= 0) {
            p.coldDmgTimer += dt;
            if (p.coldDmgTimer >= 1.25) {
              p.coldDmgTimer = 0;
              this.damagePlayer(4, p.x, 0);
              this.spawnFloat(p.x, p.y - 46, "FREEZING", "#8cd8ff");
            }
          }
        }
      }

      if (this.chapter && this.chapter.sandGust && this.phase !== "cutscene") {
        if (typeof this.sandGustTimer !== "number") {
          this.sandGustTimer = 5.5;
          this.sandGustPulse = 0;
        }
        if (this.sandGustPulse > 0) this.sandGustPulse = Math.max(0, this.sandGustPulse - dt);
        this.sandGustTimer -= dt;
        if (this.sandGustTimer <= 0) {
          this.sandGustTimer = 5.5;
          this.sandGustPulse = 0.9;
          this.shake = Math.max(this.shake, 2.5);
          if (p.invulnTimer <= 0) {
            this.damagePlayer(5, p.x + 20, 40);
            this.spawnFloat(p.x, p.y - 52, "SAND GUST -5", "#f0c270");
          } else {
            this.spawnFloat(p.x, p.y - 52, "DODGED GUST", "#ffe085");
          }
        }
      }

      const dir = (this.input.isHeld("right") ? 1 : 0) - (this.input.isHeld("left") ? 1 : 0);

      if (p.state === "idle" || p.state === "block") {
        if (this.input.wasPressed("dodge") && p.cooldowns.dodge <= 0 && this.activeMoves.has("dodge")) {
          const mv = this.moves.dodge;
          p.grabTimer = 0;
          p.state = "dodge"; p.stateTimer = mv.duration;
          p.invulnTimer = Math.max(p.invulnTimer, mv.iframeDuration);
          p.cooldowns.dodge = mv.cooldown;
          if (dir !== 0) p.facing = dir;
          p.vx = p.facing * mv.speed;
          this.sound.play("dodge");
        } else if (this.input.wasPressed("isoldeAssist") && p.cooldowns.isoldeAssist <= 0 && this.activeMoves.has("isoldeAssist")) {
          this.beginAttack("isoldeAssist");
          if (dir !== 0) p.facing = dir;
        } else if (this.input.wasPressed("emberSlash") && p.cooldowns.emberSlash <= 0 && this.activeMoves.has("emberSlash")) {
          this.beginAttack("emberSlash");
          if (dir !== 0) p.facing = dir;
        } else if (this.input.wasPressed("lanternBurst") && p.cooldowns.lanternBurst <= 0 && this.activeMoves.has("lanternBurst")) {
          this.beginAttack("lanternBurst");
        } else if (this.input.wasPressed("heavy") && p.cooldowns.heavy <= 0 && this.activeMoves.has("heavy")) {
          this.beginAttack("heavy");
          if (dir !== 0) p.facing = dir;
        } else if (this.input.wasPressed("light") && p.cooldowns.light <= 0 && this.activeMoves.has("light")) {
          this.beginAttack("light");
          if (dir !== 0) p.facing = dir;
        } else if (this.input.isHeld("block") && this.activeMoves.has("block") && p.grounded) {
          p.state = "block"; p.vx = 0;
          if (dir !== 0) p.facing = dir;
        } else {
          p.state = "idle"; p.vx = p.grabTimer > 0 ? 0 : dir * p.speed;
          if (dir !== 0) p.facing = dir;
        }

        if (this.input.wasPressed("jump") && p.grounded && p.grabTimer <= 0) {
          p.vy = -p.jumpVelocity; p.grounded = false; p.state = "idle";
          this.sound.play("jump");
        }
      } else if (p.state === "dodge") {
        p.stateTimer -= dt;
        this.afterimages.push({ x: p.x, y: p.y, facing: p.facing, life: 0.16 });
        if (p.stateTimer <= 0) { p.state = "idle"; p.vx *= 0.35; }
      } else {
        const mv = this.moves[p.state];
        p.stateTimer -= dt;
        p.vx *= 0.82;
        if (p.statePhase === "startup" && p.stateTimer <= 0) {
          p.statePhase = "active"; p.stateTimer = mv.active;
          this.onAttackActiveStart(p.state, mv);
        } else if (p.statePhase === "active") {
          if (p.state === "light" || p.state === "heavy") this.checkMeleeHit(mv);
          if (p.stateTimer <= 0) { p.statePhase = "recovery"; p.stateTimer = mv.recovery; }
        } else if (p.statePhase === "recovery" && p.stateTimer <= 0) {
          p.state = "idle"; p.statePhase = "none";
        }
      }

      const dropThrough = this.input.isHeld("down");
      const prevY = p.y;
      p.x += p.vx * dt; p.vy += GRAVITY * dt; p.y += p.vy * dt;

      p.grounded = false;
      if (p.vy >= 0 && !dropThrough) {
        for (const pl of this.platforms) {
          if (p.x >= pl.x - 6 && p.x <= pl.x + pl.w + 6 && prevY <= pl.y + 4 && p.y >= pl.y) {
            p.y = pl.y; p.vy = 0; p.grounded = true; break;
          }
        }
      }
      if (p.y >= FLOOR_Y) { p.y = FLOOR_Y; p.vy = 0; p.grounded = true; }
      p.x = Math.max(18, Math.min(W - 18, p.x));
    }

    beginAttack(moveId) {
      const p = this.player, mv = this.moves[moveId];
      p.state = moveId; p.statePhase = "startup"; p.stateTimer = mv.startup;
      p.hitIds.clear(); p.cooldowns[moveId] = mv.cooldown;
    }

    onAttackActiveStart(moveId, mv) {
      const p = this.player;
      if (moveId === "light") this.sound.play("light");
      else if (moveId === "heavy") this.sound.play("heavy");
      else if (moveId === "emberSlash") {
        this.sound.play("emberSlash"); this.shake = Math.max(this.shake, 3);
        this.projectiles.push({
          kind: "emberWave", fromPlayer: true,
          x: p.x + p.facing * 16, y: p.y - 16, startX: p.x + p.facing * 16,
          vx: p.facing * mv.projectileSpeed, vy: 0, maxDist: mv.maxDistance,
          damage: Math.round(mv.damage * p.damageMult), knockback: mv.knockback,
          breaksShield: mv.breaksShield, pierces: true, hitIds: new Set(), w: 16, h: 26, life: 1.5
        });
      } else if (moveId === "lanternBurst") {
        this.sound.play("lanternBurst"); this.shake = Math.max(this.shake, 6);
        p.burstRing = { x: p.x, y: p.y - 16, r: 8, life: 0.28 };
        for (let i = 0; i < 22; i++) {
          const a = (Math.PI * 2 * i) / 22;
          this.particles.push({
            x: p.x, y: p.y - 16,
            vx: Math.cos(a) * (110 + Math.random() * 80), vy: Math.sin(a) * (110 + Math.random() * 80),
            color: i % 2 === 0 ? "#ffd98a" : "#e86b2c", size: 3, life: 0.35
          });
        }
        for (const en of this.enemies) {
          const dist = Math.hypot(en.x - p.x, (en.y - en.height / 2) - (p.y - 16));
          if (dist <= mv.radius) {
            this.damageEnemy(en, Math.round(mv.damage * p.damageMult), mv.knockback, en.x >= p.x ? 1 : -1, true, mv.hitstop);
          }
        }
      } else if (moveId === "isoldeAssist") {
        this.sound.play("shieldBreak"); this.shake = Math.max(this.shake, 5);
        this.isoldeSummon = {
          startX: p.x - p.facing * 8,
          x: p.x - p.facing * 8,
          y: p.y,
          facing: p.facing,
          t: 0,
          duration: 0.85
        };
        this.spawnFloat(p.x + p.facing * 24, p.y - 46, "TWIN SLASH!", "#8cd8ff");
        this.spawnSparks(p.x + p.facing * 36, p.y - 20, "#9be2ff", 16);
        const hx1 = p.facing === 1 ? p.x - 10 : p.x - mv.rangeX;
        const hx2 = p.facing === 1 ? p.x + mv.rangeX : p.x + 10;
        for (const en of this.enemies) {
          const ex1 = en.x - en.width / 2, ex2 = en.x + en.width / 2;
          if (hx1 < ex2 && hx2 > ex1 && Math.abs(en.y - p.y) <= mv.rangeY) {
            this.damageEnemy(en, Math.round(mv.damage * p.damageMult), mv.knockback, p.facing, true, mv.hitstop);
          }
        }
      }
    }

    checkMeleeHit(mv) {
      const p = this.player;
      const hx1 = p.facing === 1 ? p.x : p.x - mv.rangeX;
      const hx2 = p.facing === 1 ? p.x + mv.rangeX : p.x;
      const hy1 = p.y - mv.rangeY, hy2 = p.y + 4;
      for (const en of this.enemies) {
        if (p.hitIds.has(en.id)) continue;
        const ex1 = en.x - en.width / 2, ex2 = en.x + en.width / 2, ey1 = en.y - en.height, ey2 = en.y;
        if (hx1 < ex2 && hx2 > ex1 && hy1 < ey2 && hy2 > ey1) {
          p.hitIds.add(en.id);
          this.damageEnemy(en, Math.round(mv.damage * p.damageMult), mv.knockback, p.facing, mv.breaksShield, mv.hitstop);
        }
      }
    }

    damageEnemy(en, amount, knockback, dir, breaksShield, hitstop) {
      if (en.burrowed) return;
      const hitsFront = (dir === 1 && en.facing === -1) || (dir === -1 && en.facing === 1);
      if (en.shieldActive && hitsFront && !breaksShield) {
        this.sound.play("block"); en.hitFlash = 0.08; en.vx = dir * 28;
        this.spawnFloat(en.x, en.y - en.height - 6, "BLOCKED!", "#9ad1f5");
        this.spawnSparks(en.x + en.facing * 8, en.y - 16, "#bce6ff", 6);
        return;
      }
      if (en.shieldActive && breaksShield) {
        en.shieldActive = false; en.shieldBrokenTimer = 3.2; en.state = "stagger"; en.stateTimer = 0.7;
        this.sound.play("shieldBreak"); this.shake = Math.max(this.shake, 5);
        this.spawnFloat(en.x, en.y - en.height - 14, "SHIELD BROKEN!", "#ffd266");
        this.spawnSparks(en.x, en.y - 16, "#ffd266", 12);
      } else {
        this.sound.play("hit");
      }

      en.hp -= amount; en.hitFlash = 0.12;
      en.vx = dir * knockback * (1 - en.knockbackResist);
      this.hitstop = Math.max(this.hitstop, hitstop || 0.03);
      this.shake = Math.max(this.shake, 2.5);
      this.spawnFloat(en.x + (Math.random() * 10 - 5), en.y - en.height - 4, `${amount}`, "#fff2c9");
      this.spawnSparks(en.x, en.y - en.height / 2, "#ffae52", 6);

      if ((en.type === "sir_aldric" || en.type === "cinder_warden") && en.hp > 0 && (en.phase || 1) < 2 && en.hp <= en.maxHp * 0.5) {
        const isWarden = en.type === "cinder_warden";
        en.phase = 2;
        en.speed = Math.round(en.speed * 1.15);
        en.attackCooldown = Math.max(0.65, en.attackCooldown * 0.82);
        if (en.attacks) {
          for (const atk of Object.values(en.attacks)) {
            if (atk.damage) atk.damage = Math.round(atk.damage * 1.2);
            if (atk.waveDamage) atk.waveDamage = Math.round(atk.waveDamage * 1.2);
            if (isWarden && atk.waveSpeed) atk.waveSpeed = Math.round(atk.waveSpeed * 1.32);
            if (atk.windup) atk.windup = Math.max(isWarden ? 0.32 : 0.26, atk.windup * 0.88);
          }
        }
        en.state = "stagger";
        en.stateTimer = 0.65;
        en.vx = -en.facing * 65;
        this.hitstop = 0.14;
        this.shake = Math.max(this.shake, 8);
        this.sound.play("shieldBreak");
        this.spawnFloat(en.x, en.y - en.height - 14, isWarden ? "ARMOR CRACKED!" : "HELM SHATTERED!", isWarden ? "#ffd266" : "#8cd8ff");
        this.spawnSparks(en.x, en.y - en.height * 0.72, isWarden ? "#ffbe55" : "#bce6ff", 22);
        if (this.onBossPhase2 && this.chapter && Array.isArray(this.chapter.phase2Cutscene) && this.chapter.phase2Cutscene.length > 0) {
          this.onBossPhase2(en);
        }
      }

      if (en.hp <= 0) {
        this.kills++; this.grantXp(en.xp);
        const sparkColor = en.type === "sir_aldric" ? "#8cd8ff" : (en.type === "cinder_warden" ? "#ffbe55" : "#d94f1e");
        this.spawnSparks(en.x, en.y - en.height / 2, sparkColor, 16);
        if (en.type === "sir_aldric" || en.type === "ser_isolde" || en.type === "cinder_warden") {
          this.phase = "finished"; this.enemies = []; this.projectiles = [];
          this.onBossEnded(true);
        }
      }
    }

    grantXp(amount) {
      this.xpEarned += amount; this.save.xp += amount;
      let leveled = false;
      while (this.save.xp >= this.save.xpToNext) {
        this.save.xp -= this.save.xpToNext;
        this.save.level += 1;
        this.save.statPoints += 2;
        this.save.xpToNext = Math.round(this.save.xpToNext * 1.45);
        leveled = true;
      }
      if (leveled) {
        this.sound.play("levelUp");
        if (this.player) {
          this.player.hp = this.player.maxHp;
          this.spawnFloat(this.player.x, this.player.y - 42, `LEVEL ${this.save.level}!`, "#ffd98a");
        }
        this.onSaveChange();
      }
    }

    damagePlayer(amount, fromX, knockback = 120) {
      const p = this.player;
      if (p.invulnTimer > 0) return;
      const dir = p.x >= fromX ? 1 : -1;
      const blockingFront = p.state === "block" && p.facing !== dir;
      let dmg = amount;
      if (blockingFront) {
        dmg = Math.max(1, Math.round(amount * (1 - this.moves.block.damageReduction)));
        knockback *= (1 - this.moves.block.knockbackReduction);
        this.sound.play("block");
        this.spawnFloat(p.x, p.y - 36, `GUARD -${dmg}`, "#94d4ff");
        this.spawnSparks(p.x + p.facing * 8, p.y - 18, "#94d4ff", 7);
      } else {
        this.sound.play("hurt");
        this.spawnFloat(p.x, p.y - 36, `-${dmg}`, "#ff6b61");
        this.spawnSparks(p.x, p.y - 16, "#ff6b61", 8);
      }
      p.hp -= dmg; p.hitFlash = 0.16; p.invulnTimer = blockingFront ? 0.25 : 0.45;
      p.vx = dir * knockback; this.shake = Math.max(this.shake, blockingFront ? 2 : 5);
      if (p.hp <= 0) {
        p.hp = 0;
        if (this.phase === "boss" && this.chapter.boss && this.chapter.boss.noRetryOnDefeat) {
          this.phase = "finished"; this.projectiles = []; this.onBossEnded(false);
        } else {
          this.onPlayerFallInWave();
        }
      }
    }

    updateEnemies(dt) {
      const p = this.player;
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const en = this.enemies[i];
        if (en.hp <= 0) { this.enemies.splice(i, 1); continue; }
        if (en.hitFlash > 0) en.hitFlash -= dt;
        if (en.cdTimer > 0) en.cdTimer -= dt;
        if (en.shieldBrokenTimer > 0) {
          en.shieldBrokenTimer -= dt;
          if (en.shieldBrokenTimer <= 0 && this.enemyDefs[en.type].shielded) en.shieldActive = true;
        }
        const dx = p.x - en.x, absDx = Math.abs(dx);

        if (en.state === "stagger") {
          en.stateTimer -= dt; en.vx *= 0.85;
          if (en.stateTimer <= 0) en.state = "chase";
        } else if (en.behavior === "boss_aldric") this.updateAldricAI(en, dt, dx, absDx);
        else if (en.behavior === "boss_isolde") this.updateIsoldeAI(en, dt, dx, absDx);
        else if (en.behavior === "archer") this.updateArcherAI(en, dt, dx, absDx);
        else if (en.behavior === "glass_archer") this.updateGlassArcherAI(en, dt, dx, absDx);
        else if (en.behavior === "husk") this.updateHuskAI(en, dt, dx, absDx);
        else if (en.behavior === "stalker") this.updateStalkerAI(en, dt, dx, absDx);
        else if (en.behavior === "priest") this.updatePriestAI(en, dt, dx, absDx);
        else if (en.behavior === "wolf") this.updateWolfAI(en, dt, dx, absDx);
        else this.updateMeleeEnemyAI(en, dt, dx, absDx);

        en.x += en.vx * dt;
        en.x = Math.max(20, Math.min(W - 20, en.x));
      }
    }

    updateWolfAI(en, dt, dx, absDx) {
      const p = this.player;
      if (en.state === "chase") {
        en.facing = dx >= 0 ? 1 : -1;
        en.vx = en.facing * en.speed;
        if (absDx <= en.attackRange && en.cdTimer <= 0) {
          en.state = "windup"; en.stateTimer = en.windup; en.vx = -en.facing * 20; en.didHit = false;
        }
      } else if (en.state === "windup") {
        en.stateTimer -= dt; en.vx *= 0.8;
        if (en.stateTimer <= 0) {
          en.state = "active"; en.stateTimer = 0.24; en.vx = en.facing * 210; en.y = FLOOR_Y - 10;
          this.sound.play("dodge");
        }
      } else if (en.state === "active") {
        en.stateTimer -= dt;
        if (!en.didHit && Math.abs(p.x - en.x) <= 26 && Math.abs(p.y - en.y) <= 28) {
          en.didHit = true; this.damagePlayer(en.damage, en.x, 125);
        }
        if (en.stateTimer <= 0) { en.y = FLOOR_Y; en.state = "recovery"; en.stateTimer = 0.42; en.cdTimer = en.attackCooldown; }
      } else if (en.state === "recovery") {
        en.stateTimer -= dt; en.vx *= 0.78;
        if (en.stateTimer <= 0) en.state = "chase";
      }
    }

    updateIsoldeAI(en, dt, dx, absDx) {
      const p = this.player, attacks = en.attacks;
      if (en.state === "chase") {
        en.facing = dx >= 0 ? 1 : -1;
        en.vx = en.facing * en.speed;
        if (en.cdTimer <= 0 && absDx <= 115) {
          en.attackType = absDx < 52 ? "slash" : "lunge";
          en.state = "windup"; en.stateTimer = attacks[en.attackType].windup; en.didHit = false; en.vx = 0;
        }
      } else if (en.state === "windup") {
        en.stateTimer -= dt;
        if (en.stateTimer <= 0) {
          const atk = attacks[en.attackType];
          en.state = "active"; en.stateTimer = atk.active;
          if (en.attackType === "lunge") en.vx = en.facing * atk.speed;
          this.sound.play("light");
        }
      } else if (en.state === "active") {
        const atk = attacks[en.attackType];
        en.stateTimer -= dt;
        if (!en.didHit && Math.abs(p.x - en.x) <= (atk.range || 32) && Math.abs(p.y - en.y) <= 30) {
          en.didHit = true; this.damagePlayer(atk.damage, en.x, atk.knockback);
        }
        if (en.stateTimer <= 0) { en.state = "recovery"; en.stateTimer = atk.recovery; en.vx = 0; en.cdTimer = en.attackCooldown; }
      } else if (en.state === "recovery") {
        en.stateTimer -= dt;
        if (en.stateTimer <= 0) en.state = "chase";
      }
    }

    updateMeleeEnemyAI(en, dt, dx, absDx) {
      const p = this.player;
      if (en.state === "chase") {
        en.facing = dx >= 0 ? 1 : -1;
        if (absDx <= en.attackRange && en.cdTimer <= 0) {
          en.state = "windup"; en.stateTimer = en.windup; en.vx = 0; en.didHit = false;
        } else if (absDx > en.attackRange - 4) en.vx = en.facing * en.speed;
        else en.vx *= 0.7;
      } else if (en.state === "windup") {
        en.stateTimer -= dt; en.vx *= 0.75;
        if (en.stateTimer <= 0) { en.state = "active"; en.stateTimer = 0.16; en.vx = en.facing * 65; }
      } else if (en.state === "active") {
        en.stateTimer -= dt;
        if (!en.didHit && Math.abs(p.x - en.x) <= en.attackRange + 8 && Math.abs(p.y - en.y) <= 24) {
          en.didHit = true; this.damagePlayer(en.damage, en.x, 110);
        }
        if (en.stateTimer <= 0) { en.state = "recovery"; en.stateTimer = 0.35; en.cdTimer = en.attackCooldown; }
      } else if (en.state === "recovery") {
        en.stateTimer -= dt; en.vx *= 0.8;
        if (en.stateTimer <= 0) en.state = "chase";
      }
    }

    updateArcherAI(en, dt, dx, absDx) {
      if (en.state === "chase") {
        en.facing = dx >= 0 ? 1 : -1;
        if (absDx < 90) en.vx = -en.facing * en.speed;
        else if (absDx > en.preferredRange + 25) en.vx = en.facing * en.speed;
        else en.vx *= 0.75;
        if (en.cdTimer <= 0 && absDx > 60) { en.state = "windup"; en.stateTimer = en.windup; en.vx = 0; }
      } else if (en.state === "windup") {
        en.stateTimer -= dt;
        if (en.stateTimer <= 0) {
          this.sound.play("arrow");
          this.projectiles.push({
            kind: "frostArrow", fromPlayer: false,
            x: en.x + en.facing * 12, y: en.y - 18, vx: en.facing * en.projectileSpeed, vy: 0,
            damage: en.damage, knockback: 80, w: 12, h: 4, life: 2.5
          });
          en.state = "recovery"; en.stateTimer = 0.4; en.cdTimer = en.attackCooldown;
        }
      } else if (en.state === "recovery") {
        en.stateTimer -= dt;
        if (en.stateTimer <= 0) en.state = "chase";
      }
    }

    updateGlassArcherAI(en, dt, dx, absDx) {
      if (en.state === "chase") {
        en.facing = dx >= 0 ? 1 : -1;
        if (absDx < 90) en.vx = -en.facing * en.speed;
        else if (absDx > en.preferredRange + 25) en.vx = en.facing * en.speed;
        else en.vx *= 0.75;
        if (en.cdTimer <= 0 && absDx > 58) { en.state = "windup"; en.stateTimer = en.windup; en.vx = 0; }
      } else if (en.state === "windup") {
        en.stateTimer -= dt;
        if (en.stateTimer <= 0) {
          this.sound.play("arrow");
          this.projectiles.push({
            kind: "glassBolt", fromPlayer: false,
            x: en.x + en.facing * 12, y: en.y - 18, vx: en.facing * en.projectileSpeed, vy: 0,
            damage: en.damage, knockback: 85, w: 12, h: 5, life: 2.6, hitIds: new Set()
          });
          en.state = "recovery"; en.stateTimer = 0.42; en.cdTimer = en.attackCooldown;
        }
      } else if (en.state === "recovery") {
        en.stateTimer -= dt;
        if (en.stateTimer <= 0) en.state = "chase";
      }
    }

    updateHuskAI(en, dt, dx, absDx) {
      const p = this.player;
      if (en.state === "chase") {
        en.facing = dx >= 0 ? 1 : -1;
        if (absDx <= en.attackRange && en.cdTimer <= 0) {
          en.state = "windup"; en.stateTimer = en.windup; en.vx = 0; en.didHit = false;
        } else if (absDx > en.attackRange - 4) en.vx = en.facing * en.speed;
        else en.vx *= 0.7;
      } else if (en.state === "windup") {
        en.stateTimer -= dt; en.vx *= 0.75;
        if (en.stateTimer <= 0) { en.state = "active"; en.stateTimer = 0.22; en.vx = en.facing * 48; }
      } else if (en.state === "active") {
        en.stateTimer -= dt;
        if (!en.didHit && Math.abs(p.x - en.x) <= en.attackRange + 8 && Math.abs(p.y - en.y) <= 24) {
          en.didHit = true;
          this.damagePlayer(en.damage, en.x, 40);
          if (p.state !== "dodge" && p.invulnTimer <= 0) {
            p.grabTimer = en.grabDuration;
            this.spawnFloat(p.x, p.y - 46, "HELD!", "#e8cf9d");
          }
        }
        if (en.stateTimer <= 0) { en.state = "recovery"; en.stateTimer = 0.45; en.cdTimer = en.attackCooldown; }
      } else if (en.state === "recovery") {
        en.stateTimer -= dt; en.vx *= 0.8;
        if (en.stateTimer <= 0) en.state = "chase";
      }
    }

    updateStalkerAI(en, dt, dx, absDx) {
      const p = this.player;
      if (en.state === "chase") {
        en.facing = dx >= 0 ? 1 : -1;
        en.burrowed = false;
        if (en.cdTimer <= 0 && absDx > 52) {
          en.state = "burrow"; en.stateTimer = en.burrowTime; en.burrowed = true; en.vx = en.facing * (en.speed * 1.35);
          this.spawnSparks(en.x, en.y - 4, "#c7a470", 8);
        } else if (absDx <= en.attackRange && en.cdTimer <= 0) {
          en.state = "windup"; en.stateTimer = en.windup; en.vx = 0; en.didHit = false;
        } else en.vx = en.facing * en.speed;
      } else if (en.state === "burrow") {
        en.stateTimer -= dt;
        en.facing = dx >= 0 ? 1 : -1;
        en.vx = absDx > 16 ? en.facing * (en.speed * 1.4) : 0;
        if (en.stateTimer <= 0 || absDx <= 18) {
          en.burrowed = false; en.state = "windup"; en.stateTimer = en.windup; en.vx = 0; en.didHit = false;
          this.spawnSparks(en.x, en.y - 4, "#e8cf9d", 10);
        }
      } else if (en.state === "windup") {
        en.stateTimer -= dt; en.vx = 0;
        if (en.stateTimer <= 0) { en.state = "active"; en.stateTimer = 0.2; en.didHit = false; }
      } else if (en.state === "active") {
        en.stateTimer -= dt;
        if (!en.didHit && Math.abs(p.x - en.x) <= en.attackRange + 8 && Math.abs(p.y - en.y) <= 28) {
          en.didHit = true; this.damagePlayer(en.damage, en.x, 125);
        }
        if (en.stateTimer <= 0) { en.state = "recovery"; en.stateTimer = 0.4; en.cdTimer = en.attackCooldown; }
      } else if (en.state === "recovery") {
        en.stateTimer -= dt; en.vx *= 0.8;
        if (en.stateTimer <= 0) en.state = "chase";
      }
    }

    updatePriestAI(en, dt, dx, absDx) {
      if (en.state === "chase") {
        en.facing = dx >= 0 ? 1 : -1;
        if (absDx < 90) en.vx = -en.facing * en.speed;
        else if (absDx > en.preferredRange + 30) en.vx = en.facing * en.speed;
        else en.vx *= 0.75;
        const wounded = this.enemies.some((o) => o.id !== en.id && o.hp > 0 && o.hp < o.maxHp && Math.abs(o.x - en.x) <= en.healRadius);
        if (en.cdTimer <= 0 && wounded) { en.state = "windup"; en.stateTimer = en.windup; en.vx = 0; }
      } else if (en.state === "windup") {
        en.stateTimer -= dt;
        if (en.stateTimer <= 0) {
          let healedAny = false;
          for (const ally of this.enemies) {
            if (ally.id !== en.id && ally.hp > 0 && ally.hp < ally.maxHp && Math.abs(ally.x - en.x) <= en.healRadius) {
              const gain = Math.min(ally.maxHp - ally.hp, en.healAmount);
              if (gain > 0) {
                ally.hp += gain; healedAny = true;
                this.spawnFloat(ally.x, ally.y - ally.height - 6, `+${gain}`, "#7ad8ff");
                this.spawnSparks(ally.x, ally.y - ally.height / 2, "#7ad8ff", 6);
              }
            }
          }
          if (healedAny) this.sound.play("lanternBurst");
          en.state = "recovery"; en.stateTimer = 0.5; en.cdTimer = en.healCooldown;
        }
      } else if (en.state === "recovery") {
        en.stateTimer -= dt;
        if (en.stateTimer <= 0) en.state = "chase";
      }
    }

    updateAldricAI(en, dt, dx, absDx) {
      const p = this.player, attacks = en.attacks;
      if (en.state === "chase") {
        en.facing = dx >= 0 ? 1 : -1; en.vx = en.facing * en.speed;
        if (en.cdTimer <= 0) {
          if (absDx < 62) en.attackType = Math.random() < 0.65 ? "sweep" : "slam";
          else if (absDx < 160) en.attackType = Math.random() < 0.55 ? "lunge" : "slam";
          else en.attackType = "lunge";
          en.state = "windup"; en.stateTimer = attacks[en.attackType].windup; en.didHit = false; en.vx = 0;
        }
      } else if (en.state === "windup") {
        en.stateTimer -= dt; en.vx *= 0.8;
        if (en.stateTimer <= 0) {
          const atk = attacks[en.attackType];
          en.state = "active"; en.stateTimer = atk.active;
          if (en.attackType === "lunge") { en.vx = en.facing * atk.speed; this.sound.play("heavy"); }
          else if (en.attackType === "slam") {
            this.sound.play("bossSlam"); this.shake = Math.max(this.shake, 7);
            const waveKind = en.type === "cinder_warden" ? "flameWave" : "ashWave";
            for (const dir of [-1, 1]) {
              this.projectiles.push({
                kind: waveKind, fromPlayer: false,
                x: en.x + dir * 16, y: FLOOR_Y - 12, vx: dir * atk.waveSpeed, vy: 0,
                damage: atk.waveDamage, knockback: 130, w: 16, h: 18, life: 2.0
              });
            }
          } else this.sound.play("heavy");
        }
      } else if (en.state === "active") {
        const atk = attacks[en.attackType];
        en.stateTimer -= dt;
        if (en.attackType === "sweep" && !en.didHit && Math.abs(p.x - en.x) <= atk.range && Math.abs(p.y - en.y) <= 34) {
          en.didHit = true; this.damagePlayer(atk.damage, en.x, atk.knockback);
        } else if (en.attackType === "lunge" && !en.didHit && Math.abs(p.x - en.x) <= 28 && Math.abs(p.y - en.y) <= 34) {
          en.didHit = true; this.damagePlayer(atk.damage, en.x, atk.knockback);
        } else if (en.attackType === "slam" && !en.didHit && Math.abs(p.x - en.x) <= 38 && Math.abs(p.y - en.y) <= 26) {
          en.didHit = true; this.damagePlayer(atk.damage, en.x, 160);
        }
        if (en.stateTimer <= 0) { en.state = "recovery"; en.stateTimer = atk.recovery; en.vx = 0; en.cdTimer = en.attackCooldown; }
      } else if (en.state === "recovery") {
        en.stateTimer -= dt;
        if (en.stateTimer <= 0) en.state = "chase";
      }
    }

    updateProjectiles(dt) {
      const p = this.player;
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
        if (pr.kind === "emberWave") {
          if (Math.abs(pr.x - pr.startX) >= pr.maxDist || pr.life <= 0) { this.projectiles.splice(i, 1); continue; }
          for (const en of this.enemies) {
            if (pr.hitIds.has(en.id)) continue;
            if (Math.abs(pr.x - en.x) < en.width / 2 + 10 && Math.abs(pr.y - (en.y - en.height / 2)) < en.height / 2 + 12) {
              pr.hitIds.add(en.id);
              this.damageEnemy(en, pr.damage, pr.knockback, pr.vx >= 0 ? 1 : -1, pr.breaksShield, 0.03);
            }
          }
          if (Math.random() < 0.7) {
            this.particles.push({ x: pr.x, y: pr.y + (Math.random() * 14 - 7), vx: -pr.vx * 0.15, vy: -20 - Math.random() * 20, color: "#ffb84d", size: 2, life: 0.22 });
          }
        } else if (pr.kind === "glassBolt") {
          if (pr.x < -20 || pr.x > W + 20 || pr.life <= 0) { this.projectiles.splice(i, 1); continue; }
          if (pr.fromPlayer) {
            for (const en of this.enemies) {
              if (pr.hitIds && pr.hitIds.has(en.id)) continue;
              if (Math.abs(pr.x - en.x) < en.width / 2 + pr.w / 2 && Math.abs(pr.y - (en.y - en.height / 2)) < en.height / 2 + pr.h / 2) {
                if (pr.hitIds) pr.hitIds.add(en.id);
                this.damageEnemy(en, pr.damage, pr.knockback, pr.vx >= 0 ? 1 : -1, true, 0.04);
                this.projectiles.splice(i, 1);
                break;
              }
            }
          } else if (Math.abs(pr.x - p.x) < p.width / 2 + pr.w / 2 && Math.abs(pr.y - (p.y - p.height / 2)) < p.height / 2 + pr.h / 2) {
            const dir = p.x >= pr.x ? 1 : -1;
            const blockingFront = p.state === "block" && p.facing !== dir;
            if (blockingFront) {
              pr.fromPlayer = true; pr.vx = -pr.vx * 1.35; pr.damage = Math.round(pr.damage * 1.5); pr.life = 2.4;
              this.sound.play("block"); this.shake = Math.max(this.shake, 3);
              this.spawnFloat(p.x, p.y - 40, "DEFLECT!", "#ffe085");
              this.spawnSparks(pr.x, pr.y, "#9be2ff", 10);
            } else {
              this.damagePlayer(pr.damage, pr.x, pr.knockback);
              this.projectiles.splice(i, 1);
            }
          }
        } else {
          if (pr.x < -20 || pr.x > W + 20 || pr.life <= 0) { this.projectiles.splice(i, 1); continue; }
          if (Math.abs(pr.x - p.x) < p.width / 2 + pr.w / 2 && Math.abs(pr.y - (p.y - p.height / 2)) < p.height / 2 + pr.h / 2) {
            this.damagePlayer(pr.damage, pr.x, pr.knockback);
            this.projectiles.splice(i, 1);
          }
        }
      }
    }

    spawnSparks(x, y, color, count = 8) {
      for (let i = 0; i < count; i++) {
        this.particles.push({ x, y, vx: (Math.random() - 0.5) * 140, vy: (Math.random() - 0.8) * 120, color, size: Math.random() < 0.5 ? 2 : 3, life: 0.28 + Math.random() * 0.16 });
      }
    }
    spawnFloat(x, y, text, color) { this.floats.push({ x, y, text, color, life: 0.78 }); }
    updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 180 * dt; pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
    }
    updateFloats(dt) {
      for (let i = this.floats.length - 1; i >= 0; i--) {
        const f = this.floats[i]; f.y -= 28 * dt; f.life -= dt;
        if (f.life <= 0) this.floats.splice(i, 1);
      }
    }
    updateAfterimages(dt) {
      for (let i = this.afterimages.length - 1; i >= 0; i--) {
        this.afterimages[i].life -= dt;
        if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
      }
    }

    emitHud() {
      const boss = this.enemies.find((e) => e.type === "sir_aldric" || e.type === "ser_isolde" || e.type === "cinder_warden");
      let waveLabel = "";
      if (this.phase === "boss") waveLabel = this.chapter.boss.label || "BOSS";
      else if (this.chapter.waves[this.waveIndex]) waveLabel = this.chapter.waves[this.waveIndex].label;
      else waveLabel = "CLEARED";

      this.onHudUpdate({
        charName: this.player.name.toUpperCase(),
        heroId: this.heroId,
        hp: this.player.hp, maxHp: this.player.maxHp,
        level: this.save.level, xp: this.save.xp, xpToNext: this.save.xpToNext,
        statPoints: this.save.statPoints,
        waveLabel, chapterSub: this.chapter.title,
        guarding: this.player.state === "block",
        cooldowns: this.player.cooldowns,
        activeMoves: this.activeMoves,
        boss: boss ? { name: boss.name.toUpperCase(), hp: boss.hp, maxHp: boss.maxHp } : null
      });
    }

    render() {
      const ctx = this.ctx;
      ctx.save();
      if (this.shake > 0) ctx.translate(Math.round((Math.random() - 0.5) * this.shake), Math.round((Math.random() - 0.5) * this.shake));

      const emberPower = this.phase === "boss" ? 0.72 : 1.0;
      Sprites.drawSanctuary(ctx, W, H, FLOOR_Y, this.time, emberPower, this.platforms, this.chapter.scene || "sanctuary");

      for (const a of this.afterimages) {
        ctx.save(); ctx.globalAlpha = a.life * 2.4;
        Sprites.drawHero(ctx, { x: a.x, y: a.y, facing: a.facing, grounded: true, state: "idle" }, this.time, this.heroId);
        ctx.restore();
      }
      if (this.player.burstRing) {
        const r = this.player.burstRing;
        ctx.strokeStyle = `rgba(255, 224, 128, ${Math.min(1, r.life * 4)})`; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke();
      }
      for (const en of this.enemies) {
        if (en.type === "cinder_warden" && en.state === "windup" && en.attackType === "slam") {
          const pulse = 0.35 + 0.35 * Math.sin(this.time * 28);
          ctx.fillStyle = `rgba(255, 196, 72, ${pulse})`;
          ctx.fillRect(0, FLOOR_Y - 3, W, 3);
          ctx.font = "bold 8px monospace"; ctx.textAlign = "center";
          ctx.fillStyle = "#ffe085";
          ctx.fillText("FLAME WAVE!", Math.round(en.x), Math.round(en.y - en.height - 16));
        }
        Sprites.drawEnemy(ctx, en, this.time);
      }
      Sprites.drawHero(ctx, this.player, this.time, this.heroId);

      if (this.isoldeSummon) {
        const s = this.isoldeSummon;
        const lifePct = Math.max(0, 1 - s.t / s.duration);
        const alpha = s.t < 0.1 ? s.t / 0.1 : Math.min(1, lifePct * 2.2);
        const img = Sprites.getAsset("sprite_isolde_attack") || Sprites.getAsset("sprite_ser_isolde");
        ctx.save();
        ctx.globalAlpha = alpha;
        if (img) {
          const drawH = 50;
          const drawW = Math.round(drawH * (img.width / img.height));
          ctx.translate(Math.round(s.x), Math.round(s.y));
          ctx.scale(s.facing, 1);
          ctx.drawImage(img, -Math.round(drawW / 2), -drawH, drawW, drawH);
        } else {
          Sprites.drawEnemy(ctx, { id: 999, type: "ser_isolde", x: s.x, y: s.y, width: 22, height: 34, facing: s.facing, hp: 100, maxHp: 100, state: "active", hitFlash: 0 }, this.time);
        }
        ctx.restore();

        // Crisp twin-slash arc flash in front of Isolde
        if (s.t < 0.42) {
          const slashAlpha = Math.max(0, 1 - s.t / 0.42);
          ctx.save();
          ctx.globalAlpha = slashAlpha;
          ctx.translate(Math.round(s.x + s.facing * 26), Math.round(s.y - 24));
          ctx.scale(s.facing, 1);
          ctx.strokeStyle = "#5cc8ff";
          ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(0, 0, 32, -0.9, 0.9); ctx.stroke();
          ctx.strokeStyle = "#e8fcff";
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(8, -2, 36, -0.75, 0.75); ctx.stroke();
          ctx.restore();
        }
      }

      for (const pr of this.projectiles) {
        if (pr.kind === "emberWave") {
          const dir = pr.vx >= 0 ? 1 : -1;
          const img = Sprites.getAsset("sprite_ember_wave");
          ctx.save(); ctx.translate(Math.round(pr.x), Math.round(pr.y)); ctx.scale(dir, 1);
          if (img) ctx.drawImage(img, -18, -18, 36, 36);
          else {
            ctx.fillStyle = "#e86b2c"; ctx.fillRect(-8, -13, 14, 26);
            ctx.fillStyle = "#ffbe55"; ctx.fillRect(-4, -10, 10, 20);
            ctx.fillStyle = "#fff5cc"; ctx.fillRect(0, -6, 6, 12);
          }
          ctx.restore();
        } else if (pr.kind === "frostArrow") {
          const dir = pr.vx >= 0 ? 1 : -1;
          const img = Sprites.getAsset("sprite_frost_arrow");
          ctx.save(); ctx.translate(Math.round(pr.x), Math.round(pr.y)); ctx.scale(dir, 1);
          if (img) ctx.drawImage(img, -14, -5, 28, 10);
          else {
            ctx.fillStyle = "#a6e1ff"; ctx.fillRect(-6, -1, 12, 2);
            ctx.fillStyle = "#ffffff"; ctx.fillRect(4, -2, 3, 4);
          }
          ctx.restore();
        } else if (pr.kind === "glassBolt") {
          const dir = pr.vx >= 0 ? 1 : -1;
          const img = Sprites.getAsset("sprite_glass_bolt");
          ctx.save(); ctx.translate(Math.round(pr.x), Math.round(pr.y)); ctx.scale(dir, 1);
          if (img) ctx.drawImage(img, -16, -6, 32, 12);
          else {
            ctx.fillStyle = pr.fromPlayer ? "#ffe085" : "#5cc8ff";
            ctx.fillRect(-7, -2, 14, 4);
            ctx.fillStyle = "#e8fcff";
            ctx.fillRect(4, -3, 4, 6);
          }
          ctx.restore();
        } else if (pr.kind === "flameWave") {
          const dir = pr.vx >= 0 ? 1 : -1;
          const img = Sprites.getAsset("sprite_flame_wave");
          ctx.save(); ctx.translate(Math.round(pr.x), Math.round(pr.y)); ctx.scale(dir, 1);
          if (img) ctx.drawImage(img, -18, -22, 36, 36);
          else {
            ctx.fillStyle = "#d95b1e"; ctx.fillRect(-9, -10, 18, 22);
            ctx.fillStyle = "#ffbe44"; ctx.fillRect(-5, -14, 12, 24);
            ctx.fillStyle = "#fff5c2"; ctx.fillRect(-2, -8, 7, 14);
          }
          ctx.restore();
        } else if (pr.kind === "ashWave") {
          const spikeImg = Sprites.getAsset("sprite_ice_spike");
          if (spikeImg) {
            ctx.drawImage(spikeImg, Math.round(pr.x - 16), Math.round(pr.y - 20), 32, 32);
          } else {
            ctx.fillStyle = "#6ac5f5"; ctx.fillRect(Math.round(pr.x - 8), Math.round(pr.y - 6), 16, 18);
            ctx.fillStyle = "#dff4ff"; ctx.fillRect(Math.round(pr.x - 4), Math.round(pr.y - 10), 8, 12);
          }
        }
      }
      if (this.chapter && this.chapter.timeOfDay === "night") {
        const bx = 12, by = 40, bw = 82, bh = 7;
        const pct = Math.max(0, Math.min(1, this.player.cold / this.player.maxCold));
        ctx.fillStyle = "#0c121f"; ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
        ctx.fillStyle = "#1d2d45"; ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = pct > 0.3 ? "#6ed0ff" : "#ff6b61"; ctx.fillRect(bx, by, Math.round(bw * pct), bh);
        ctx.font = "bold 7px monospace"; ctx.textAlign = "left";
        ctx.fillStyle = "#e6f6ff"; ctx.fillText("WARMTH", bx + 2, by - 3);
      }
      if (this.chapter && this.chapter.sandGust && this.phase !== "cutscene") {
        const intense = (this.sandGustPulse || 0) > 0;
        const warning = !intense && typeof this.sandGustTimer === "number" && this.sandGustTimer <= 1.0;
        ctx.fillStyle = intense ? "rgba(218, 168, 92, 0.24)" : "rgba(218, 168, 92, 0.13)";
        ctx.fillRect(0, 0, W, H);
        const count = intense ? 34 : 22;
        const speed = intense ? 520 : 320;
        for (let i = 0; i < count; i++) {
          const sx = ((W + 60) - ((this.time * speed + i * 73) % (W + 80)));
          const sy = (i * 37 + Math.sin(this.time * 6 + i) * 6) % (FLOOR_Y + 6);
          ctx.fillStyle = i % 2 === 0 ? "#f0cf8c" : "#c79a52";
          ctx.fillRect(Math.round(sx), Math.round(sy), intense ? 22 : 14, intense ? 2 : 1);
        }
        if (warning) {
          ctx.font = "bold 9px monospace"; ctx.textAlign = "center";
          ctx.fillStyle = "#ffe09a";
          ctx.fillText("SAND GUST!", Math.round(W / 2), 26);
        }
      }
      for (const pt of this.particles) { ctx.fillStyle = pt.color; ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size); }
      ctx.font = "bold 9px monospace"; ctx.textAlign = "center";
      for (const f of this.floats) {
        ctx.fillStyle = "#000000"; ctx.fillText(f.text, Math.round(f.x) + 1, Math.round(f.y) + 1);
        ctx.fillStyle = f.color; ctx.fillText(f.text, Math.round(f.x), Math.round(f.y));
      }
      ctx.restore();
    }
  }

  window.GameEngine = GameEngine;
  window.GAME_CONSTANTS = { W, H, FLOOR_Y };
})();
