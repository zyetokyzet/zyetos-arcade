(function () {
  class CutscenePlayer {
    constructor(ui, sound) {
      this.ui = ui;
      this.sound = sound;
      this.active = false;
      this.lines = [];
      this.index = 0;
      this.charIndex = 0;
      this.typeTimer = 0;
      this.onComplete = null;
      this.currentStage = "calm_chapel";
      this.locationText = "";
      this.scene = "sanctuary";

      this.ui.dialogueBox.addEventListener("click", () => this.advance());
      this.ui.skipBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.skip();
      });
    }

    start(rawLines, locationText, flags, onComplete, scene = "sanctuary", heroId = "elara") {
      this.scene = scene || "sanctuary";
      this.heroId = heroId || "elara";
      this.currentStage = this.heroId === "rowan" ? "rowan_maren" : "calm_chapel";
      this.lines = rawLines.filter((line) => {
        if (!line.condition) return true;
        if (line.condition.startsWith("!")) return !flags[line.condition.slice(1)];
        return !!flags[line.condition];
      });
      this.index = 0;
      this.charIndex = 0;
      this.typeTimer = 0;
      this.onComplete = onComplete;
      this.locationText = locationText || "The Ember's Sanctuary";
      this.active = true;

      this.ui.root.classList.remove("hidden");
      this.ui.location.textContent = this.locationText;

      if (this.lines.length === 0) {
        this.finish();
        return;
      }
      this.showLine(0);
    }

    showLine(idx) {
      const line = this.lines[idx];
      this.currentStage = line.stage || this.currentStage;
      this.ui.speaker.textContent = (line.speaker || "").toUpperCase();
      this.ui.text.textContent = "";
      this.charIndex = 0;
      this.typeTimer = 0;
      Sprites.drawPortrait(this.ui.portraitCanvas, line.portrait || this.heroId || "elara");
    }

    update(dt) {
      if (!this.active || !this.lines[this.index]) return;
      const full = this.lines[this.index].text || "";
      if (this.charIndex < full.length) {
        this.typeTimer += dt;
        const speed = 0.022;
        while (this.typeTimer >= speed && this.charIndex < full.length) {
          this.typeTimer -= speed;
          this.charIndex++;
          if (this.charIndex % 4 === 0) this.sound.play("blip");
        }
        this.ui.text.textContent = full.slice(0, this.charIndex);
      }
    }

    advance() {
      if (!this.active || !this.lines[this.index]) return;
      const full = this.lines[this.index].text || "";
      if (this.charIndex < full.length) {
        this.charIndex = full.length;
        this.ui.text.textContent = full;
        return;
      }
      if (this.index + 1 < this.lines.length) {
        this.index++;
        this.showLine(this.index);
      } else {
        this.finish();
      }
    }

    skip() {
      if (!this.active) return;
      this.finish();
    }

    finish() {
      this.active = false;
      this.ui.root.classList.add("hidden");
      const cb = this.onComplete;
      this.onComplete = null;
      if (cb) cb();
    }

    drawStage(ctx, W, H, floorY, time) {
      const stage = this.currentStage;
      const emberPower = (stage === "arm_lost" || stage === "aldric_flees") ? 0.62 : (stage === "aftermath_crest" ? 0.78 : 1.0);
      Sprites.drawSanctuary(ctx, W, H, floorY, time, emberPower, [], this.scene);

      if (stage === "calm_chapel") {
        Sprites.drawElara(ctx, { x: 112, y: floorY, facing: -1, grounded: true, state: "idle" }, time);
      } else if (stage === "alert_altar") {
        Sprites.drawElara(ctx, { x: 185, y: floorY, facing: 1, grounded: true, state: "idle" }, time);
      } else if (stage === "aldric_enters") {
        Sprites.drawElara(ctx, { x: 168, y: floorY, facing: 1, grounded: true, state: "idle" }, time);
        Sprites.drawEnemy(ctx, { id: 900, type: "sir_aldric", x: 368, y: floorY, width: 26, height: 38, facing: -1, hp: 100, maxHp: 100, state: "idle", hitFlash: 0 }, time);
      } else if (stage === "climax_win") {
        Sprites.drawElara(ctx, { x: 205, y: floorY, facing: 1, grounded: true, state: "light", statePhase: "recovery" }, time);
        Sprites.drawEnemy(ctx, { id: 901, type: "sir_aldric", x: 325, y: floorY, width: 26, height: 38, facing: -1, hp: 10, maxHp: 100, state: "idle", hitFlash: Math.sin(time * 24) > 0.3 ? 1 : 0 }, time);
      } else if (stage === "climax_lose") {
        Sprites.drawElara(ctx, { x: 215, y: floorY, facing: 1, grounded: true, state: "idle", hitFlash: 0.2 }, time);
        Sprites.drawEnemy(ctx, { id: 902, type: "sir_aldric", x: 300, y: floorY, width: 26, height: 38, facing: -1, hp: 100, maxHp: 100, state: "windup", attackType: "sweep", hitFlash: 0 }, time);
      } else if (stage === "arm_lost") {
        const flash = 0.22 + 0.16 * Math.sin(time * 18);
        ctx.fillStyle = `rgba(255, 220, 180, ${flash})`; ctx.fillRect(0, 0, W, H);
        Sprites.drawElara(ctx, { x: 238, y: floorY, facing: 1, grounded: true, state: "idle", oneArmed: true, hitFlash: 0.4 }, time);
        Sprites.drawEnemy(ctx, { id: 903, type: "sir_aldric", x: 328, y: floorY, width: 26, height: 38, facing: -1, hp: 100, maxHp: 100, state: "idle", hitFlash: 0 }, time);
      } else if (stage === "maren_arrives") {
        Sprites.drawMaren(ctx, 136, floorY, 1, time);
        Sprites.drawElara(ctx, { x: 238, y: floorY, facing: 1, grounded: true, state: "idle", oneArmed: true }, time);
        Sprites.drawEnemy(ctx, { id: 904, type: "sir_aldric", x: 342, y: floorY, width: 26, height: 38, facing: -1, hp: 100, maxHp: 100, state: "idle", hitFlash: 0 }, time);
      } else if (stage === "aldric_flees") {
        Sprites.drawMaren(ctx, 168, floorY, 1, time);
        Sprites.drawElara(ctx, { x: 238, y: floorY, facing: 1, grounded: true, state: "idle", oneArmed: true }, time);
        const fleeX = 370 + ((time * 14) % 90);
        ctx.save(); ctx.globalAlpha = Math.max(0.2, 1 - ((time * 14) % 90) / 100);
        Sprites.drawEnemy(ctx, { id: 905, type: "sir_aldric", x: Math.min(462, fleeX), y: floorY, width: 26, height: 38, facing: 1, hp: 100, maxHp: 100, state: "idle", hitFlash: 0 }, time);
        ctx.restore();
      } else if (stage === "aftermath_crest") {
        Sprites.drawMaren(ctx, 198, floorY, 1, time);
        Sprites.drawElara(ctx, { x: 248, y: floorY, facing: -1, grounded: true, state: "idle", oneArmed: true }, time);
        Sprites.drawCrestOnGround(ctx, 224, floorY, time);
      } else if (stage === "rowan_elara") {
        Sprites.drawHero(ctx, { x: 180, y: floorY, facing: 1, grounded: true, state: "idle" }, time, "rowan");
        Sprites.drawElara(ctx, { x: 300, y: floorY, facing: -1, grounded: true, state: "idle", oneArmed: true }, time);
      } else if (stage === "rowan_maren") {
        Sprites.drawHero(ctx, { x: 175, y: floorY, facing: 1, grounded: true, state: "idle" }, time, "rowan");
        Sprites.drawMaren(ctx, 305, floorY, -1, time);
      } else if (stage === "rowan_pip") {
        Sprites.drawHero(ctx, { x: 175, y: floorY, facing: 1, grounded: true, state: "idle" }, time, "rowan");
        Sprites.drawPip(ctx, 305, floorY, -1, time);
      } else if (stage === "rowan_isolde") {
        Sprites.drawHero(ctx, { x: 168, y: floorY, facing: 1, grounded: true, state: "idle" }, time, "rowan");
        Sprites.drawEnemy(ctx, { id: 906, type: "ser_isolde", x: 325, y: floorY, width: 22, height: 34, facing: -1, hp: 100, maxHp: 100, state: "idle", hitFlash: 0 }, time);
      } else if (stage === "rowan_cinder_warden") {
        Sprites.drawHero(ctx, { x: 164, y: floorY, facing: 1, grounded: true, state: "idle" }, time, "rowan");
        Sprites.drawEnemy(ctx, { id: 910, type: "cinder_warden", x: 364, y: floorY, width: 28, height: 40, facing: -1, hp: 100, maxHp: 100, phase: 1, state: "idle", hitFlash: 0 }, time);
      } else if (stage === "rowan_cinder_warden_p2") {
        Sprites.drawHero(ctx, { x: 164, y: floorY, facing: 1, grounded: true, state: "idle" }, time, "rowan");
        Sprites.drawEnemy(ctx, { id: 911, type: "cinder_warden", x: 364, y: floorY, width: 28, height: 40, facing: -1, hp: 50, maxHp: 100, phase: 2, state: "idle", hitFlash: 0 }, time);
      } else if (stage === "rowan_aldric") {
        Sprites.drawHero(ctx, { x: 168, y: floorY, facing: 1, grounded: true, state: "idle" }, time, "rowan");
        Sprites.drawEnemy(ctx, { id: 907, type: "sir_aldric", x: 368, y: floorY, width: 26, height: 38, facing: -1, hp: 100, maxHp: 100, state: "idle", hitFlash: 0 }, time);
      } else if (stage === "rowan_aldric_p2") {
        Sprites.drawHero(ctx, { x: 168, y: floorY, facing: 1, grounded: true, state: "idle" }, time, "rowan");
        Sprites.drawEnemy(ctx, { id: 907, type: "sir_aldric", x: 356, y: floorY, width: 26, height: 38, facing: -1, hp: 50, maxHp: 100, phase: 2, state: "idle", hitFlash: 0 }, time);
      } else if (stage === "rowan_aldric_unmasked") {
        Sprites.drawHero(ctx, { x: 174, y: floorY, facing: 1, grounded: true, state: "idle" }, time, "rowan");
        Sprites.drawEnemy(ctx, { id: 909, type: "sir_aldric", x: 342, y: floorY, width: 26, height: 38, facing: -1, hp: 10, maxHp: 100, phase: 2, unmasked: true, state: "idle", hitFlash: 0 }, time);
      } else if (stage === "rowan_aldric_flees") {
        Sprites.drawMaren(ctx, 138, floorY, 1, time);
        Sprites.drawHero(ctx, { x: 226, y: floorY, facing: 1, grounded: true, state: "idle" }, time, "rowan");
        const fleeX = 360 + ((time * 14) % 95);
        ctx.save(); ctx.globalAlpha = Math.max(0.2, 1 - ((time * 14) % 95) / 105);
        Sprites.drawEnemy(ctx, { id: 908, type: "sir_aldric", x: Math.min(462, fleeX), y: floorY, width: 26, height: 38, facing: 1, hp: 10, maxHp: 100, phase: 2, state: "idle", hitFlash: 0 }, time);
        ctx.restore();
      }
    }
  }

  window.CutscenePlayer = CutscenePlayer;
})();
