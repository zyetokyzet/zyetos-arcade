(function () {
  window.Tickfall = window.Tickfall || {};

  const ROMAN = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];

  function drawGear(ctx, x, y, outerR, innerR, teeth, angle, fill, stroke, holeR) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    const step = (Math.PI * 2) / teeth;
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.22;
      const a2 = a0 + step * 0.32;
      const a3 = a0 + step * 0.62;
      const a4 = a0 + step * 0.72;
      if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      ctx.lineTo(Math.cos(a1) * innerR, Math.sin(a1) * innerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
      ctx.lineTo(Math.cos(a4) * innerR, Math.sin(a4) * innerR);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
    const rimR = innerR * 0.72;
    ctx.beginPath(); ctx.arc(0, 0, rimR, 0, Math.PI * 2);
    ctx.strokeStyle = stroke || "rgba(242,193,78,0.2)"; ctx.lineWidth = 1.8; ctx.stroke();
    if (holeR > 0) {
      ctx.beginPath(); ctx.arc(0, 0, holeR, 0, Math.PI * 2);
      ctx.fillStyle = "#080b10"; ctx.fill();
      if (stroke) ctx.stroke();
    }
    ctx.restore();
  }

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.width = 0; this.height = 0; this.dpr = 1;
      this.bgGears = [
        { x: -460, y: -260, r: 170, teeth: 18, speed: 0.08, dir: 1 },
        { x: 470, y: 240, r: 210, teeth: 22, speed: 0.055, dir: -1 },
        { x: 490, y: -270, r: 120, teeth: 14, speed: 0.12, dir: -1 },
        { x: -490, y: 290, r: 135, teeth: 16, speed: 0.095, dir: 1 },
        { x: 0, y: 0, r: 360, teeth: 32, speed: 0.025, dir: 1 }
      ];
      this.resize();
    }

    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      this.width = window.innerWidth; this.height = window.innerHeight;
      this.viewScale = (this.width < 920 || this.height < 600)
        ? Math.max(0.42, Math.min(1, Math.min(this.width / 1060, this.height / 680)))
        : 1;
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    render(state) {
      const ctx = this.ctx;
      const w = this.width, h = this.height;
      const { room, hazards, player, camera, time, timeLeft, enemies, bullets, enemyBullets, gears, popups, particles, afterimages, ripples, dust, mines = [], lightningArcs = [], freezeTime = 0, bufferReady = false, mouseScreen, started, gameOver, settings } = state;

      const isBeyond = !!(room && room.isBeyond);
      const bgKey = `${w}x${h}:${isBeyond ? 1 : 0}`;
      if (this._bgKey !== bgKey) {
        this._bgKey = bgKey;
        const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, 60, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
        if (isBeyond) {
          bgGrad.addColorStop(0, "#f9fafb"); bgGrad.addColorStop(0.58, "#e8edf5"); bgGrad.addColorStop(1, "#cbd5e1");
        } else {
          bgGrad.addColorStop(0, "#141a24"); bgGrad.addColorStop(0.55, "#0b0e14"); bgGrad.addColorStop(1, "#05070a");
        }
        this._bgGrad = bgGrad;
      }
      ctx.fillStyle = this._bgGrad; ctx.fillRect(0, 0, w, h);

      const scale = this.viewScale || 1;
      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      if (scale !== 1) ctx.scale(scale, scale);
      ctx.translate(-camera.x * 0.25, -camera.y * 0.25);
      const urgency = started && !gameOver ? Math.max(0, Math.min(1, (15 - timeLeft) / 15)) : 0;
      for (const g of this.bgGears) {
        drawGear(ctx, g.x, g.y, g.r, g.r * 0.86, g.teeth, time * g.speed * (1 + urgency * 2.2) * (freezeTime > 0 ? 0.1 : 1) * g.dir,
          isBeyond ? "rgba(203, 213, 225, 0.48)" : "rgba(24, 30, 42, 0.55)", isBeyond ? "rgba(30, 41, 59, 0.18)" : (urgency > 0.3 ? `rgba(255, ${Math.round(193 - urgency * 90)}, 78, 0.16)` : "rgba(242, 193, 78, 0.14)"), g.r * 0.28);
      }
      ctx.restore();

      ctx.save();
      const shakeX = settings.shake ? camera.shakeX || 0 : 0;
      const shakeY = settings.shake ? camera.shakeY || 0 : 0;
      ctx.translate(w * 0.5, h * 0.5);
      if (scale !== 1) ctx.scale(scale, scale);
      ctx.translate(-camera.x + shakeX, -camera.y + shakeY);

      this.drawRoom(ctx, room, time, timeLeft, started && !gameOver);
      this.drawHazards(ctx, hazards, time);
      this.drawRipples(ctx, ripples);
      this.drawMines(ctx, mines, time);
      this.drawGears(ctx, gears, time);
      this.drawAfterimages(ctx, afterimages);
      this.drawEnemies(ctx, enemies, time, isBeyond);
      this.drawPlayer(ctx, player, time, bufferReady);
      if (state.activeBeam && state.activeBeam.life > 0) {
        const bm = state.activeBeam;
        const alpha = Math.max(0, bm.life / bm.maxLife);
        ctx.save();
        ctx.lineCap = "round";
        ctx.strokeStyle = `rgba(124, 247, 255, ${(0.28 * alpha).toFixed(3)})`;
        ctx.lineWidth = bm.width * 2.2;
        ctx.beginPath(); ctx.moveTo(bm.x1, bm.y1); ctx.lineTo(bm.x2, bm.y2); ctx.stroke();
        ctx.strokeStyle = `rgba(255, 250, 220, ${(0.9 * alpha).toFixed(3)})`;
        ctx.lineWidth = Math.max(3, bm.width * 0.72);
        ctx.beginPath(); ctx.moveTo(bm.x1, bm.y1); ctx.lineTo(bm.x2, bm.y2); ctx.stroke();
        ctx.restore();
      }
      if (state.mods && state.mods.orbitingCogs > 0) {
        const count = Math.min(6, state.mods.orbitingCogs + 1);
        const orbitR = player.radius + 44;
        const baseA = state.orbitAngle || 0;
        for (let i = 0; i < count; i++) {
          const a = baseA + (i * Math.PI * 2) / count;
          const cx = player.x + Math.cos(a) * orbitR;
          const cy = player.y + Math.sin(a) * orbitR;
          drawGear(ctx, cx, cy, 12, 8.5, 8, time * 5 + i, "rgba(255, 159, 104, 0.28)", "#ff9f68", 3);
        }
      }
      this.drawBullets(ctx, bullets, enemyBullets);
      this.drawLightningArcs(ctx, lightningArcs);
      this.drawParticles(ctx, particles);
      this.drawRoomLighting(ctx, room, time);
      this.drawPopups(ctx, popups);
      ctx.restore();

      this.drawDust(ctx, dust, w, h);

      if (isBeyond) {
        const pulse = Math.sin(time * 3.7) * Math.cos(time * 11.3);
        if (pulse > 0.72) {
          ctx.save();
          const sy = ((Math.sin(time * 29.1) * 0.5 + 0.5) * h) | 0;
          const sh = 2 + (((Math.cos(time * 17.7) * 0.5 + 0.5) * 6) | 0);
          ctx.fillStyle = "rgba(15, 23, 42, 0.08)";
          ctx.fillRect(0, sy, w, sh);
          ctx.fillStyle = "rgba(255, 30, 86, 0.08)";
          ctx.fillRect(8, sy + sh + 2, w - 16, 1.5);
          ctx.fillStyle = "rgba(2, 132, 199, 0.08)";
          ctx.fillRect(0, Math.max(0, sy - 3), w, 1.5);
          ctx.restore();
        }
      }

      if (state.parallaxFreezeTime > 0) {
        const pf = Math.min(0.24, state.parallaxFreezeTime * 0.14 + 0.08);
        ctx.fillStyle = `rgba(225, 29, 72, ${(pf * 0.45).toFixed(3)})`;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = `rgba(225, 29, 72, ${Math.min(0.65, pf * 2.1).toFixed(3)})`;
        ctx.lineWidth = 10;
        ctx.strokeRect(0, 0, w, h);
      }

      if (freezeTime > 0) {
        const fAlpha = Math.min(0.22, freezeTime * 0.18 + 0.06);
        const fGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.22, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
        fGrad.addColorStop(0, "rgba(46, 230, 197, 0.03)");
        fGrad.addColorStop(1, `rgba(46, 230, 197, ${fAlpha})`);
        ctx.fillStyle = fGrad;
        ctx.fillRect(0, 0, w, h);
      }

      const lowPulse = settings.vignette && urgency > 0.2 && freezeTime <= 0 ? (0.5 + 0.5 * Math.sin(time * (4 + urgency * 8))) * urgency * 0.24 : 0;
      if (lowPulse > 0) {
        const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.28, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
        vig.addColorStop(0, "rgba(0,0,0,0)");
        vig.addColorStop(1, `rgba(${Math.round(110 + lowPulse * 240)}, 14, 22, ${0.68 + lowPulse * 0.5})`);
        ctx.fillStyle = vig;
      } else {
        if (this._vigKey !== bgKey) {
          this._vigKey = bgKey;
          const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.28, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
          vig.addColorStop(0, "rgba(0,0,0,0)");
          vig.addColorStop(1, isBeyond ? "rgba(15, 23, 42, 0.18)" : "rgba(4,6,10,0.68)");
          this._vigGrad = vig;
        }
        ctx.fillStyle = this._vigGrad;
      }
      ctx.fillRect(0, 0, w, h);

      if (started && !gameOver && !state.paused && state.lastInputMode !== "touch") {
        this.drawReticle(ctx, mouseScreen.x, mouseScreen.y, time, player.dashCooldown <= 0);
      }
    }

    drawRoom(ctx, room, time, timeLeft, active) {
      const halfW = room.width * 0.5, halfH = room.height * 0.5, wall = room.wallThickness;
      ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
      ctx.fillRect(-halfW - wall + 12, -halfH - wall + 22, room.width + wall * 2, room.height + wall * 2);

      const isB = !!room.isBeyond;
      const wallGrad = ctx.createLinearGradient(0, -halfH - wall, 0, halfH + wall);
      if (isB) { wallGrad.addColorStop(0, "#cbd5e1"); wallGrad.addColorStop(1, "#94a3b8"); }
      else { wallGrad.addColorStop(0, "#242a38"); wallGrad.addColorStop(1, "#141822"); }
      ctx.fillStyle = wallGrad; ctx.fillRect(-halfW - wall, -halfH - wall, room.width + wall * 2, room.height + wall * 2);

      const themePal = {
        brass: ["#1d2432", "#151a25", "#10141d"],
        ember: ["#2e1b18", "#1d1312", "#120c0c"],
        frost: ["#172833", "#111c26", "#0b1218"],
        storm: ["#1d1b36", "#131326", "#0c0c18"],
        void: ["#2b1629", "#1a101e", "#100a14"],
        obsidian: ["#222228", "#15151b", "#0d0d12"],
        sovereign: ["#2e1e1c", "#181524", "#0e0c16"],
        beyond: ["#ffffff", "#f1f5f9", "#e2e8f0"]
      }[room.theme || "brass"] || ["#1d2432", "#151a25", "#10141d"];
      const floorGrad = ctx.createRadialGradient(0, 0, 30, 0, 0, Math.max(halfW, halfH) * 1.1);
      floorGrad.addColorStop(0, isB ? "#ffffff" : (room.isEliteFloor ? "#241d2e" : themePal[0]));
      floorGrad.addColorStop(0.6, isB ? "#f1f5f9" : (room.isEliteFloor ? "#171422" : themePal[1]));
      floorGrad.addColorStop(1, isB ? "#dce3ee" : themePal[2]);
      ctx.fillStyle = floorGrad; ctx.fillRect(-halfW, -halfH, room.width, room.height);

      ctx.strokeStyle = isB ? "rgba(15, 23, 42, 0.075)" : "rgba(242, 193, 78, 0.045)"; ctx.lineWidth = 1;
      for (let x = -halfW + 64; x < halfW; x += 64) { ctx.beginPath(); ctx.moveTo(x, -halfH); ctx.lineTo(x, halfH); ctx.stroke(); }
      for (let y = -halfH + 64; y < halfH; y += 64) { ctx.beginPath(); ctx.moveTo(-halfW, y); ctx.lineTo(halfW, y); ctx.stroke(); }

      ctx.save();
      const dialR = Math.min(halfW, halfH) * 0.72;
      ctx.beginPath(); ctx.arc(0, 0, dialR, 0, Math.PI * 2);
      ctx.strokeStyle = room.isEliteFloor ? "rgba(255, 130, 92, 0.28)" : "rgba(242, 193, 78, 0.28)"; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, dialR * 0.84, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(46, 230, 197, 0.16)"; ctx.lineWidth = 1.5; ctx.stroke();
      drawGear(ctx, 0, 0, dialR * 0.44, dialR * 0.38, 16, time * 0.14, "rgba(242, 193, 78, 0.05)", "rgba(242, 193, 78, 0.22)", dialR * 0.12);

      const pulse = 0.5 + 0.5 * Math.sin(time * 2.2);
      ctx.strokeStyle = `rgba(46, 230, 197, ${0.18 + pulse * 0.16})`; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-halfW + 18, 0); ctx.lineTo(-dialR, 0);
      ctx.moveTo(dialR, 0); ctx.lineTo(halfW - 18, 0);
      ctx.moveTo(0, -halfH + 18); ctx.lineTo(0, -dialR);
      ctx.moveTo(0, dialR); ctx.lineTo(0, halfH - 18);
      ctx.stroke();

      ctx.font = "700 18px Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = isB ? "rgba(15, 23, 42, 0.48)" : "rgba(242, 193, 78, 0.45)";
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
        ctx.fillText(ROMAN[i], Math.cos(a) * (dialR * 0.92), Math.sin(a) * (dialR * 0.92));
      }

      const handAngle = active ? ((60 - Math.min(60, Math.max(0, timeLeft))) / 60) * Math.PI * 2 - Math.PI * 0.5 : time * 0.35 - Math.PI * 0.5;
      ctx.strokeStyle = "rgba(242, 193, 78, 0.15)"; ctx.lineWidth = 5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(time * 0.06 - Math.PI * 0.5) * dialR * 0.45, Math.sin(time * 0.06 - Math.PI * 0.5) * dialR * 0.45);
      ctx.stroke();
      ctx.strokeStyle = timeLeft < 10 && active ? "rgba(255, 91, 91, 0.28)" : "rgba(46, 230, 197, 0.2)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(handAngle) * dialR * 0.72, Math.sin(handAngle) * dialR * 0.72);
      ctx.stroke();
      ctx.restore();

      const gateW = room.gateWidth || 118, gateH = 26;
      const gp = 0.65 + 0.35 * Math.sin(time * 5);
      const drawExitGate = (side) => {
        ctx.save();
        if (side === "west") {
          ctx.translate(-halfW, 0);
          ctx.rotate(-Math.PI * 0.5);
        } else if (side === "east") {
          ctx.translate(halfW, 0);
          ctx.rotate(Math.PI * 0.5);
        } else {
          ctx.translate(0, -halfH);
        }
        if (room.gateOpen) {
          const portalGlow = ctx.createRadialGradient(0, 8, 8, 0, 14, 90);
          portalGlow.addColorStop(0, `rgba(46, 230, 197, ${0.55 * gp})`);
          portalGlow.addColorStop(1, "rgba(46, 230, 197, 0)");
          ctx.fillStyle = portalGlow; ctx.beginPath(); ctx.arc(0, 12, 90, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#082924"; ctx.fillRect(-gateW * 0.5, -gateH, gateW, gateH + 8);
          ctx.strokeStyle = "#2ee6c5"; ctx.lineWidth = 3; ctx.strokeRect(-gateW * 0.5, -gateH, gateW, gateH + 8);
          const arrowY = 22 + Math.sin(time * 6) * 5;
          ctx.fillStyle = "#ffe18a"; ctx.font = "700 13px Segoe UI, sans-serif"; ctx.textAlign = "center";
          ctx.fillText("▲ NEXT FLOOR ▲", 0, arrowY);
        } else {
          ctx.fillStyle = "#0a0e14"; ctx.fillRect(-gateW * 0.5, -gateH, gateW, gateH + 2);
          ctx.strokeStyle = "#f2c14e"; ctx.lineWidth = 2.5; ctx.strokeRect(-gateW * 0.5, -gateH, gateW, gateH + 2);
          for (let i = -2; i <= 2; i++) {
            ctx.fillStyle = i === 0 ? "rgba(46, 230, 197, 0.55)" : "rgba(242, 193, 78, 0.35)";
            ctx.fillRect(i * 20 - 3, -gateH + 4, 6, gateH - 6);
          }
        }
        ctx.restore();
      };
      const exitList = room.exits || ["north"];
      for (const side of exitList) drawExitGate(side);

      ctx.strokeStyle = isB ? "rgba(15, 23, 42, 0.65)" : (room.isEliteFloor ? "rgba(255, 136, 92, 0.72)" : "rgba(242, 193, 78, 0.65)"); ctx.lineWidth = 3;
      ctx.strokeRect(-halfW, -halfH, room.width, room.height);
      ctx.strokeStyle = "rgba(242, 193, 78, 0.25)"; ctx.lineWidth = 2;
      ctx.strokeRect(-halfW - wall, -halfH - wall, room.width + wall * 2, room.height + wall * 2);

      ctx.fillStyle = "#b88c32";
      for (let x = -halfW + 32; x <= halfW - 32; x += 96) { this.drawRivet(ctx, x, -halfH - wall * 0.5); this.drawRivet(ctx, x, halfH + wall * 0.5); }
      for (let y = -halfH + 32; y <= halfH - 32; y += 96) { this.drawRivet(ctx, -halfW - wall * 0.5, y); this.drawRivet(ctx, halfW + wall * 0.5, y); }
      for (const p of room.pillars) this.drawPillar(ctx, p, time);
    }

    drawHazards(ctx, hazards, time) {
      for (const h of hazards) {
        if (h.type === "saw") {
          ctx.save();
          ctx.strokeStyle = "rgba(242, 193, 78, 0.22)"; ctx.lineWidth = 6;
          const tx2 = h.axis === "y" ? h.x : h.x2, ty2 = h.axis === "y" ? h.y2 : h.y;
          const tx1 = h.axis === "y" ? h.x : h.x1, ty1 = h.axis === "y" ? h.y1 : h.y;
          ctx.beginPath(); ctx.moveTo(tx1, ty1); ctx.lineTo(tx2, ty2); ctx.stroke();
          ctx.strokeStyle = "rgba(255, 91, 91, 0.25)"; ctx.lineWidth = 2; ctx.setLineDash([8, 8]);
          ctx.beginPath(); ctx.moveTo(tx1, ty1); ctx.lineTo(tx2, ty2); ctx.stroke(); ctx.setLineDash([]);
          const glow = ctx.createRadialGradient(h.x, h.y, 4, h.x, h.y, h.radius + 14);
          glow.addColorStop(0, "rgba(255, 91, 91, 0.42)"); glow.addColorStop(1, "rgba(255, 91, 91, 0)");
          ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(h.x, h.y, h.radius + 14, 0, Math.PI * 2); ctx.fill();
          drawGear(ctx, h.x, h.y, h.radius + 3, h.radius - 7, 12, h.spin, "#342226", "#ff776b", 6);
          ctx.fillStyle = "#ffe18a"; ctx.beginPath(); ctx.arc(h.x, h.y, 4, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        } else if (h.type === "vent") {
          ctx.save(); ctx.translate(h.x, h.y);
          ctx.beginPath(); ctx.arc(0, 0, h.radius, 0, Math.PI * 2);
          ctx.fillStyle = h.state === "active" ? "rgba(255, 82, 66, 0.34)" : h.state === "warn" ? "rgba(255, 168, 66, 0.22)" : "rgba(18, 22, 30, 0.72)";
          ctx.fill();
          ctx.strokeStyle = h.state === "active" ? "#ff5b5b" : h.state === "warn" ? "#ffae42" : "rgba(242, 193, 78, 0.32)";
          ctx.lineWidth = h.state === "active" ? 3 : 2; ctx.stroke();
          ctx.strokeStyle = "rgba(15, 19, 26, 0.85)"; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(-h.radius * 0.7, 0); ctx.lineTo(h.radius * 0.7, 0); ctx.moveTo(0, -h.radius * 0.7); ctx.lineTo(0, h.radius * 0.7); ctx.stroke();
          if (h.state === "active") {
            const burstR = h.radius * (0.75 + 0.2 * Math.sin(time * 28));
            const g = ctx.createRadialGradient(0, 0, 2, 0, 0, burstR);
            g.addColorStop(0, "rgba(255, 220, 140, 0.8)"); g.addColorStop(0.5, "rgba(255, 91, 91, 0.45)"); g.addColorStop(1, "rgba(255, 91, 91, 0)");
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, burstR, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }
      }
    }

    drawRivet(ctx, x, y) {
      ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255, 232, 160, 0.5)"; ctx.beginPath(); ctx.arc(x - 1, y - 1, 1.1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#b88c32";
    }

    drawPillar(ctx, p, time) {
      const pulse = 0.65 + 0.35 * Math.sin(time * 2.4 + p.x * 0.01 + p.y * 0.01);
      ctx.fillStyle = "rgba(0, 0, 0, 0.52)"; ctx.fillRect(p.x + 6, p.y + 8, p.w, p.h);
      const grad = ctx.createLinearGradient(p.x, p.y, p.x + p.w, p.y + p.h);
      grad.addColorStop(0, "#2f3749"); grad.addColorStop(1, "#181d29");
      ctx.fillStyle = grad; ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = "#222938"; ctx.fillRect(p.x + 6, p.y + 6, p.w - 12, p.h - 12);
      ctx.strokeStyle = "#d9a93d"; ctx.lineWidth = 2; ctx.strokeRect(p.x + 1, p.y + 1, p.w - 2, p.h - 2);
      const cx = p.x + p.w * 0.5, cy = p.y + p.h * 0.5;
      const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 34);
      glow.addColorStop(0, `rgba(46, 230, 197, ${0.42 * pulse})`); glow.addColorStop(1, "rgba(46, 230, 197, 0)");
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fillStyle = "#0e1520"; ctx.fill();
      ctx.strokeStyle = "#f2c14e"; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, 4.2, 0, Math.PI * 2); ctx.fillStyle = `rgba(46, 230, 197, ${0.8 + 0.2 * pulse})`; ctx.fill();
    }

    drawRoomLighting(ctx, room, time) {
      const halfW = room.width * 0.5, halfH = room.height * 0.5;
      const flicker = 0.85 + 0.15 * Math.sin(time * 5.3) * Math.cos(time * 3.1);
      [[-halfW + 18, -halfH + 18], [halfW - 18, -halfH + 18], [-halfW + 18, halfH - 18], [halfW - 18, halfH - 18]].forEach(([cx, cy]) => {
        const g = ctx.createRadialGradient(cx, cy, 3, cx, cy, 96);
        g.addColorStop(0, `rgba(242, 193, 78, ${0.26 * flicker})`); g.addColorStop(0.5, `rgba(242, 193, 78, ${0.06 * flicker})`); g.addColorStop(1, "rgba(242, 193, 78, 0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 96, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx, cy, 5.5, 0, Math.PI * 2); ctx.fillStyle = "#ffe18a"; ctx.fill();
        ctx.strokeStyle = "#8a6720"; ctx.lineWidth = 1.5; ctx.stroke();
      });
    }

    drawGears(ctx, gears, time) {
      for (const g of gears) {
        const bob = Math.sin(time * 5 + g.phase) * 2;
        ctx.save(); ctx.translate(g.x, g.y + bob);
        const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 15);
        glow.addColorStop(0, "rgba(242, 193, 78, 0.55)"); glow.addColorStop(1, "rgba(242, 193, 78, 0)");
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
        drawGear(ctx, 0, 0, 8.5, 6.2, 7, time * 2.8 + g.phase, "#f2c14e", "#ffe8a3", 2.4);
        ctx.restore();
      }
    }

    drawMines(ctx, mines, time) {
      for (const m of mines) {
        const pulse = 0.65 + 0.35 * Math.sin(time * (m.fuse < 0.7 ? 20 : 8));
        ctx.save(); ctx.translate(m.x, m.y);
        ctx.beginPath(); ctx.arc(0, 0, m.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(46, 230, 197, ${0.14 + pulse * 0.14})`;
        ctx.lineWidth = 1.5; ctx.setLineDash([5, 5]); ctx.stroke(); ctx.setLineDash([]);
        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
        glow.addColorStop(0, `rgba(242, 193, 78, ${0.55 * pulse})`);
        glow.addColorStop(1, "rgba(46, 230, 197, 0)");
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill();
        drawGear(ctx, 0, 0, 12, 8.5, 8, time * 3.5, "#1c2633", m.fuse < 0.7 ? "#ff6b6b" : "#f2c14e", 4);
        ctx.fillStyle = m.fuse < 0.7 ? "#ff6b6b" : "#2ee6c5";
        ctx.beginPath(); ctx.arc(0, 0, 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    drawLightningArcs(ctx, arcs) {
      for (const arc of arcs) {
        const alpha = Math.max(0, arc.life / arc.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.moveTo(arc.x1, arc.y1);
        const segs = 4;
        for (let i = 1; i < segs; i++) {
          const t = i / segs;
          const jx = (Math.random() - 0.5) * 18;
          const jy = (Math.random() - 0.5) * 18;
          ctx.lineTo(arc.x1 + (arc.x2 - arc.x1) * t + jx, arc.y1 + (arc.y2 - arc.y1) * t + jy);
        }
        ctx.lineTo(arc.x2, arc.y2);
        ctx.strokeStyle = "rgba(46, 230, 197, 0.35)";
        ctx.lineWidth = 6.5 * alpha + 1.5;
        ctx.stroke();
        ctx.strokeStyle = "#a6fff1";
        ctx.lineWidth = 2.2 * alpha + 0.6;
        ctx.stroke();
        ctx.restore();
      }
    }

    drawEnemies(ctx, enemies, time, isBeyond = false) {
      for (const e of enemies) {
        ctx.save(); ctx.translate(e.x, e.y);
        if (e.spawnTimer > 0) {
          const p = 1 - e.spawnTimer / 0.55;
          ctx.beginPath(); ctx.arc(0, 0, e.radius + (1 - p) * 20, 0, Math.PI * 2);
          ctx.strokeStyle = isBeyond ? `rgba(15, 23, 42, ${0.28 + p * 0.65})` : `rgba(242, 193, 78, ${0.3 + p * 0.7})`;
          ctx.lineWidth = 2.5;
          ctx.setLineDash([6, 4]); ctx.stroke(); ctx.setLineDash([]);
          ctx.globalAlpha = 0.25 + p * 0.65;
        }
        ctx.fillStyle = isBeyond ? "rgba(15, 23, 42, 0.16)" : "rgba(0, 0, 0, 0.44)";
        ctx.beginPath(); ctx.ellipse(0, 9, e.radius * 0.9, e.radius * 0.52, 0, 0, Math.PI * 2); ctx.fill();
        const flash = e.hitFlash > 0;
        const flashBody = isBeyond ? "#0f172a" : "#ffffff";
        const flashRim = isBeyond ? "#0284c7" : "#ffe18a";

        if (e.type === "cogwalker") {
          drawGear(ctx, 0, 0, e.radius + 4, e.radius - 2, 10, e.spin + time * 1.4,
            flash ? flashBody : (isBeyond ? "#e2e8f0" : "#2b251c"),
            flash ? flashRim : (isBeyond ? "#1e293b" : "#d9a93d"), 6);
          ctx.fillStyle = flash ? (isBeyond ? "#38bdf8" : "#fff7d6") : (isBeyond ? "#0284c7" : "#ff9c42");
          ctx.beginPath(); ctx.arc(0, 0, 6.2, 0, Math.PI * 2); ctx.fill();
        } else if (e.type === "springskitter") {
          ctx.rotate(e.angle);
          ctx.strokeStyle = flash ? flashBody : (isBeyond ? "#be123c" : "#2ee6c5");
          ctx.lineWidth = 2.2;
          for (const side of [-1, 1]) {
            for (let i = -1; i <= 1; i++) {
              const swing = Math.sin(time * 18 + i * 2 + side) * 3;
              ctx.beginPath(); ctx.moveTo(i * 4, side * 5); ctx.lineTo(i * 6 + swing, side * (e.radius + 5)); ctx.stroke();
            }
          }
          ctx.fillStyle = flash ? flashBody : (isBeyond ? "#f1f5f9" : "#15252b");
          ctx.strokeStyle = flash ? flashRim : (isBeyond ? "#be123c" : "#2ee6c5");
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(0, 0, e.radius - 1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = flash ? flashBody : (isBeyond ? "#0f172a" : "#ff6b6b");
          ctx.beginPath(); ctx.arc(4, 0, 4.2, 0, Math.PI * 2); ctx.fill();
        } else if (e.type === "brute") {
          if (e.charging) {
            const chargePct = 1 - Math.max(0, e.fireTimer / e.telegraphTime);
            ctx.beginPath(); ctx.arc(0, 0, e.radius + 10 + (1 - chargePct) * 10, 0, Math.PI * 2);
            ctx.strokeStyle = isBeyond ? `rgba(2, 132, 199, ${0.45 + chargePct * 0.55})` : `rgba(255, 110, 72, ${0.4 + chargePct * 0.6})`;
            ctx.lineWidth = 3; ctx.stroke();
          }
          drawGear(ctx, 0, 0, e.radius + 5, e.radius - 3, 12, e.spin + time * 0.7,
            flash ? flashBody : (isBeyond ? "#dce4f0" : "#2e2018"),
            flash ? flashRim : (isBeyond ? "#0f172a" : "#f2c14e"), 10);
          ctx.fillStyle = flash ? flashBody : (isBeyond ? "#0369a1" : "#ff4e4e");
          ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.fill();
        } else if (e.type === "wisp") {
          ctx.fillStyle = isBeyond ? "rgba(190, 18, 60, 0.14)" : "rgba(46, 230, 197, 0.18)";
          ctx.beginPath(); ctx.arc(0, 0, e.radius + 14, 0, Math.PI * 2); ctx.fill();
          ctx.save(); ctx.rotate(time * 2.6 + e.spin);
          ctx.strokeStyle = flash ? flashBody : (isBeyond ? "#be123c" : "#2ee6c5");
          ctx.lineWidth = 2; ctx.strokeRect(-9, -9, 18, 18); ctx.restore();
          ctx.fillStyle = flash ? flashBody : (isBeyond ? "#0f172a" : "#a6fff1");
          ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
        } else if (e.type === "boss_warden" || e.type === "sub_warden") {
          const p2 = e.phase === 2;
          const auraR = e.radius + (p2 ? 26 : 16) + Math.sin(time * (p2 ? 8 : 4)) * 5;
          ctx.fillStyle = isBeyond
            ? (p2 ? "rgba(2, 132, 199, 0.18)" : "rgba(15, 23, 42, 0.12)")
            : (p2 ? "rgba(255, 78, 78, 0.22)" : "rgba(242, 193, 78, 0.14)");
          ctx.beginPath(); ctx.arc(0, 0, auraR, 0, Math.PI * 2); ctx.fill();
          if (e.charging) {
            const chargePct = 1 - Math.max(0, e.fireTimer / e.telegraphTime);
            ctx.beginPath(); ctx.arc(0, 0, e.radius + 14 + (1 - chargePct) * 14, 0, Math.PI * 2);
            ctx.strokeStyle = isBeyond ? `rgba(2, 132, 199, ${0.5 + chargePct * 0.5})` : `rgba(255, 110, 72, ${0.5 + chargePct * 0.5})`;
            ctx.lineWidth = 3.5; ctx.stroke();
          }
          drawGear(ctx, 0, 0, e.radius + 8, e.radius - 4, 16, time * (p2 ? 1.5 : 0.7),
            flash ? flashBody : (isBeyond ? "#e2e8f0" : "#281b18"),
            flash ? flashRim : (isBeyond ? (p2 ? "#0284c7" : "#0f172a") : (p2 ? "#ff6b6b" : "#f2c14e")), 18);
          drawGear(ctx, 0, 0, e.radius - 10, e.radius - 18, 12, -time * (p2 ? 2.2 : 1.1),
            isBeyond ? "#f8fafc" : "#141822", isBeyond ? "#334155" : "#d9a93d", 8);
          ctx.save(); ctx.rotate(time * (p2 ? 2.4 : 1.1));
          ctx.strokeStyle = isBeyond ? "#0f172a" : "#ffe18a"; ctx.lineWidth = 4; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(e.radius - 12, 0); ctx.stroke();
          ctx.rotate(-time * 0.65);
          ctx.strokeStyle = isBeyond ? "#0284c7" : "#ff5b5b"; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(e.radius - 4, 0); ctx.stroke();
          ctx.restore();
          ctx.fillStyle = flash ? flashBody : (isBeyond ? (p2 ? "#0369a1" : "#1e293b") : (p2 ? "#ff3b3b" : "#ff6b4a"));
          ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = isBeyond ? "#f8fafc" : "#ffe18a"; ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill();
        } else if (e.type === "boss_pendulum" || e.type === "sub_pendulum") {
          const p2 = e.phase === 2;
          const auraR = e.radius + (p2 ? 28 : 18) + Math.sin(time * (p2 ? 9 : 4.5)) * 5;
          ctx.fillStyle = isBeyond
            ? (p2 ? "rgba(190, 18, 60, 0.18)" : "rgba(190, 18, 60, 0.11)")
            : (p2 ? "rgba(46, 230, 197, 0.24)" : "rgba(46, 230, 197, 0.14)");
          ctx.beginPath(); ctx.arc(0, 0, auraR, 0, Math.PI * 2); ctx.fill();
          if (e.charging) {
            const chargePct = 1 - Math.max(0, e.fireTimer / e.telegraphTime);
            ctx.beginPath(); ctx.arc(0, 0, e.radius + 14 + (1 - chargePct) * 14, 0, Math.PI * 2);
            ctx.strokeStyle = isBeyond ? `rgba(190, 18, 60, ${0.5 + chargePct * 0.5})` : `rgba(142, 255, 240, ${0.5 + chargePct * 0.5})`;
            ctx.lineWidth = 3.5; ctx.stroke();
          }
          ctx.save(); ctx.rotate(Math.sin(time * (p2 ? 3.8 : 2.1)) * 0.9);
          ctx.strokeStyle = isBeyond ? "#0f172a" : "#f2c14e"; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(-e.radius - 16, 0); ctx.lineTo(e.radius + 16, 0); ctx.stroke();
          ctx.fillStyle = isBeyond ? "#be123c" : "#2ee6c5";
          ctx.beginPath(); ctx.arc(-e.radius - 16, 0, 9, 0, Math.PI * 2); ctx.arc(e.radius + 16, 0, 9, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          drawGear(ctx, 0, 0, e.radius + 5, e.radius - 5, 14, -time * (p2 ? 1.8 : 0.9),
            flash ? flashBody : (isBeyond ? "#e2e8f0" : "#13262b"),
            flash ? flashRim : (isBeyond ? "#be123c" : "#2ee6c5"), 16);
          drawGear(ctx, 0, 0, e.radius - 12, e.radius - 20, 10, time * 1.9,
            isBeyond ? "#f8fafc" : "#1c222e", isBeyond ? "#0f172a" : "#f2c14e", 8);
          ctx.fillStyle = flash ? flashBody : (isBeyond ? "#0f172a" : (p2 ? "#ffffff" : "#a6fff1"));
          ctx.beginPath(); ctx.arc(0, 0, 11.5, 0, Math.PI * 2); ctx.fill();
        } else if (e.type === "boss_parallax") {
          const ph = e.parallaxPhase || 1;
          const pal = [
            { body: "#e2e8f0", rim: "#0f172a", core: "#0284c7", aura: "rgba(2, 132, 199, 0.16)", accent: "#38bdf8" },
            { body: "#ffe4e6", rim: "#881337", core: "#e11d48", aura: "rgba(225, 29, 72, 0.18)", accent: "#fb7185" },
            { body: "#fef3c7", rim: "#78350f", core: "#d97706", aura: "rgba(217, 119, 6, 0.18)", accent: "#f59e0b" },
            { body: "#ede9fe", rim: "#2e1065", core: "#7c3aed", aura: "rgba(124, 58, 237, 0.18)", accent: "#a78bfa" },
            { body: "#0f172a", rim: "#0284c7", core: "#ff1e56", aura: "rgba(15, 23, 42, 0.22)", accent: "#22d3ee" }
          ][Math.min(4, Math.max(0, ph - 1))];
          const auraR = e.radius + 18 + Math.sin(time * (6 + ph)) * 4;
          ctx.fillStyle = pal.aura;
          ctx.beginPath(); ctx.arc(0, 0, auraR, 0, Math.PI * 2); ctx.fill();
          if (e.charging) {
            const chargePct = 1 - Math.max(0, e.fireTimer / Math.max(0.05, e.telegraphTime));
            ctx.beginPath(); ctx.arc(0, 0, e.radius + 12 + (1 - chargePct) * 10, 0, Math.PI * 2);
            ctx.strokeStyle = pal.core; ctx.lineWidth = 3; ctx.stroke();
          }
          // Distinct phase silhouette
          if (ph === 1) {
            drawGear(ctx, 0, 0, e.radius + 6, e.radius - 2, 10, time * 2.4, flash ? flashBody : pal.body, flash ? flashRim : pal.rim, 7);
          } else if (ph === 2) {
            drawGear(ctx, 0, 0, e.radius + 8, e.radius - 3, 12, -time * 3.1, flash ? flashBody : pal.body, flash ? flashRim : pal.rim, 8);
            ctx.strokeStyle = pal.core; ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.arc(0, 0, e.radius + 13, time * 2.2, time * 2.2 + Math.PI * 0.9); ctx.stroke();
            ctx.beginPath(); ctx.arc(0, 0, e.radius + 13, time * 2.2 + Math.PI, time * 2.2 + Math.PI * 1.9); ctx.stroke();
          } else if (ph === 3) {
            drawGear(ctx, 0, 0, e.radius + 10, e.radius - 6, 8, time * 2.8, flash ? flashBody : pal.body, flash ? flashRim : pal.rim, 9);
            ctx.strokeStyle = pal.core; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(0, 0, e.radius + 15, -time * 1.9, -time * 1.9 + Math.PI * 1.4); ctx.stroke();
          } else if (ph === 4) {
            ctx.save(); ctx.rotate(Math.sin(time * 3.4) * 1.1);
            ctx.strokeStyle = pal.rim; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.moveTo(-e.radius - 16, 0); ctx.lineTo(e.radius + 16, 0); ctx.stroke();
            ctx.fillStyle = pal.core;
            ctx.beginPath(); ctx.arc(-e.radius - 16, 0, 6.5, 0, Math.PI * 2); ctx.arc(e.radius + 16, 0, 6.5, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
            drawGear(ctx, 0, 0, e.radius + 7, e.radius - 4, 14, -time * 2.6, flash ? flashBody : pal.body, flash ? flashRim : pal.rim, 8);
          } else {
            drawGear(ctx, 0, 0, e.radius + 9, e.radius - 4, 16, time * 3.5, flash ? "#ffffff" : pal.body, pal.rim, 8);
            ctx.strokeStyle = pal.accent; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.arc(0, 0, e.radius + 14, time * 2.4, time * 2.4 + Math.PI * 1.2); ctx.stroke();
            ctx.strokeStyle = pal.core;
            ctx.beginPath(); ctx.arc(0, 0, e.radius + 20, -time * 2.0, -time * 2.0 + Math.PI * 1.1); ctx.stroke();
          }
          // Mirror barrel mimicking the player
          ctx.save(); ctx.rotate(e.angle);
          ctx.fillStyle = flash ? flashRim : pal.rim;
          ctx.fillRect(6, -5.5, e.radius + 9, 11);
          ctx.fillStyle = pal.accent;
          ctx.fillRect(e.radius + 7, -3.5, 6, 7);
          ctx.restore();
          ctx.fillStyle = flash ? flashRim : pal.core;
          ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = ph === 5 ? "#f8fafc" : "#0f172a";
          ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
          // Orbiting cogs mirrored if player has orbitingCogs
          if (e.mirrorCogs > 0) {
            const cCount = Math.min(4, e.mirrorCogs + 1);
            for (let ci = 0; ci < cCount; ci++) {
              const ca = time * 4.2 + (ci * Math.PI * 2) / cCount;
              drawGear(ctx, Math.cos(ca) * (e.radius + 28), Math.sin(ca) * (e.radius + 28), 8.5, 5.8, 6, -time * 5 + ci, pal.body, pal.core, 2);
            }
          }
        } else if (e.isBoss || e.isSubBoss) {
          const p2 = e.phase === 2;
          const col = isBeyond ? (p2 ? "#e11d48" : "#0f172a") : (e.color || "#ff9f68");
          const core = isBeyond ? (p2 ? "#0f172a" : "#0284c7") : (e.coreColor || "#ffe18a");
          const auraR = e.radius + (p2 ? 26 : 16) + Math.sin(time * (p2 ? 8 : 4.5)) * 5;
          ctx.fillStyle = isBeyond
            ? (p2 ? "rgba(225, 29, 72, 0.16)" : "rgba(15, 23, 42, 0.10)")
            : (p2 ? "rgba(255, 91, 91, 0.22)" : "rgba(124, 247, 255, 0.14)");
          ctx.beginPath(); ctx.arc(0, 0, auraR, 0, Math.PI * 2); ctx.fill();
          if (e.charging) {
            const chargePct = 1 - Math.max(0, e.fireTimer / e.telegraphTime);
            ctx.beginPath(); ctx.arc(0, 0, e.radius + 14 + (1 - chargePct) * 14, 0, Math.PI * 2);
            ctx.strokeStyle = core; ctx.lineWidth = 3.2; ctx.stroke();
          }
          const teeth = e.type.includes("sovereign") ? 20 : e.type.includes("monolith") ? 18 : 14;
          drawGear(ctx, 0, 0, e.radius + 9, e.radius - 4, teeth, time * (p2 ? 1.6 : 0.8),
            flash ? flashBody : (isBeyond ? "#e2e8f0" : "#181822"),
            flash ? flashRim : col, Math.max(10, e.radius * 0.38));
          drawGear(ctx, 0, 0, e.radius * 0.72, e.radius * 0.52, 10, -time * (p2 ? 2.4 : 1.25),
            isBeyond ? "#f8fafc" : "#0f111a", core, Math.max(6, e.radius * 0.2));
          ctx.fillStyle = flash ? flashBody : core;
          ctx.beginPath(); ctx.arc(0, 0, Math.max(7, e.radius * 0.24), 0, Math.PI * 2); ctx.fill();
          if (e.type === "boss_sovereign") {
            ctx.strokeStyle = isBeyond ? "#0284c7" : "#7cf7ff"; ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.arc(0, 0, e.radius + 16, time * 1.4, time * 1.4 + Math.PI * 1.3); ctx.stroke();
            ctx.strokeStyle = isBeyond ? "#e11d48" : "#ff9f68";
            ctx.beginPath(); ctx.arc(0, 0, e.radius + 22, -time * 1.1, -time * 1.1 + Math.PI * 1.1); ctx.stroke();
          }
        } else {
          if (e.charging) {
            const chargePct = 1 - Math.max(0, e.fireTimer / e.telegraphTime);
            ctx.beginPath(); ctx.arc(0, 0, e.radius + 10 + (1 - chargePct) * 8, 0, Math.PI * 2);
            ctx.strokeStyle = isBeyond ? `rgba(2, 132, 199, ${0.45 + chargePct * 0.55})` : `rgba(255, 91, 91, ${0.45 + chargePct * 0.55})`;
            ctx.lineWidth = 2.5; ctx.stroke();
          }
          drawGear(ctx, 0, 0, e.radius + 3, e.radius - 3, 8, -time * 0.9 + e.spin,
            flash ? flashBody : (isBeyond ? "#e2e8f0" : "#261d1c"),
            flash ? flashRim : (isBeyond ? "#334155" : "#b98448"), 7);
          ctx.save(); ctx.rotate(e.angle);
          ctx.fillStyle = flash ? flashBody : (isBeyond ? "#0f172a" : "#d9a93d");
          ctx.fillRect(4, -3.5, e.radius + 6, 7); ctx.restore();
          ctx.fillStyle = flash ? flashBody : (isBeyond ? (e.charging ? "#e11d48" : "#0284c7") : (e.charging ? "#ff8a8a" : "#ff5b5b"));
          ctx.beginPath(); ctx.arc(0, 0, 6.2, 0, Math.PI * 2); ctx.fill();
        }

        if (e.frozenTime > 0) {
          ctx.beginPath(); ctx.arc(0, 0, e.radius + 7, 0, Math.PI * 2);
          ctx.strokeStyle = isBeyond ? "rgba(2, 132, 199, 0.9)" : "rgba(150, 255, 245, 0.9)"; ctx.lineWidth = 2.4; ctx.stroke();
          ctx.strokeStyle = isBeyond ? "rgba(2, 132, 199, 0.4)" : "rgba(46, 230, 197, 0.45)"; ctx.lineWidth = 1.2;
          for (let k = 0; k < 6; k++) {
            const a = (k * Math.PI) / 3 + 0.25;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * (e.radius + 4), Math.sin(a) * (e.radius + 4));
            ctx.lineTo(Math.cos(a) * (e.radius + 11), Math.sin(a) * (e.radius + 11));
            ctx.stroke();
          }
        } else if (e.slowTime > 0) {
          ctx.beginPath(); ctx.arc(0, 0, e.radius + 6, 0, Math.PI * 2);
          ctx.strokeStyle = isBeyond ? "rgba(15, 23, 42, 0.65)" : "rgba(110, 195, 255, 0.72)"; ctx.lineWidth = 1.8;
          ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([]);
        }

        if (e.isSubBoss) {
          ctx.beginPath(); ctx.arc(0, 0, e.radius + 9, 0, Math.PI * 2);
          ctx.strokeStyle = isBeyond ? "rgba(190, 18, 60, 0.65)" : "rgba(255, 110, 180, 0.55)"; ctx.lineWidth = 1.8;
          ctx.setLineDash([5, 4]); ctx.stroke(); ctx.setLineDash([]);
        }
        if (!e.isBoss && e.hp < e.maxHp && e.spawnTimer <= 0) {
          const bw = e.radius * 2;
          ctx.fillStyle = isBeyond ? "rgba(15, 23, 42, 0.22)" : "rgba(0,0,0,0.65)";
          ctx.fillRect(-bw * 0.5, -e.radius - 13, bw, 3.5);
          ctx.fillStyle = isBeyond ? "#0f172a" : "#f2c14e";
          ctx.fillRect(-bw * 0.5, -e.radius - 13, bw * Math.max(0, e.hp / e.maxHp), 3.5);
        }
        ctx.restore();
      }
    }

    drawBullets(ctx, bullets, enemyBullets) {
      // Fast halo rendering with zero shadowBlur passes
      for (let i = 0; i < bullets.length; i++) {
        const b = bullets[i];
        const scale = Math.max(0.85, (b.radius || 5.5) / 5.5);
        const mainColor = b.vamp ? "#ff78c8" : b.isCrit ? "#ffe18a" : "#2ee6c5";
        const coreColor = b.isCrit ? "#ffffff" : b.vamp ? "#ffd6ef" : "#ffe8a3";
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.vy, b.vx));
        ctx.globalAlpha = 0.28; ctx.fillStyle = mainColor;
        ctx.beginPath(); ctx.ellipse(0, 0, 14.5 * scale, 7.2 * scale, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1; ctx.fillStyle = mainColor;
        ctx.beginPath(); ctx.ellipse(0, 0, 9.5 * scale, 4 * scale, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = coreColor; ctx.beginPath(); ctx.ellipse(2 * scale, 0, 4.5 * scale, 2 * scale, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      for (let i = 0; i < enemyBullets.length; i++) {
        const b = enemyBullets[i];
        const col = b.color || "#ff5b5b";
        ctx.globalAlpha = 0.26; ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.radius * 1.65, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1; ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffd6a0";
        ctx.beginPath(); ctx.arc(b.x, b.y, b.radius * 0.45, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    drawRipples(ctx, ripples) {
      for (const r of ripples) {
        const alpha = Math.max(0, r.life / r.maxLife);
        ctx.save(); ctx.beginPath(); ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.strokeStyle = r.color || `rgba(46, 230, 197, ${alpha * 0.7})`; ctx.globalAlpha = alpha;
        ctx.lineWidth = 2.5 * alpha + 0.5; ctx.stroke(); ctx.restore();
      }
    }

    drawAfterimages(ctx, afterimages) {
      for (const img of afterimages) {
        const alpha = Math.max(0, img.life / img.maxLife) * 0.42;
        ctx.save(); ctx.translate(img.x, img.y); ctx.rotate(img.angle);
        ctx.fillStyle = `rgba(46, 230, 197, ${alpha})`; ctx.beginPath(); ctx.arc(0, 0, img.radius, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    drawParticles(ctx, particles) {
      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    drawPopups(ctx, popups) {
      ctx.save(); ctx.font = "700 15px Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      for (const pop of popups) {
        ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
        ctx.fillStyle = "#080b10"; ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
        ctx.fillStyle = pop.color; ctx.fillText(pop.text, pop.x, pop.y);
      }
      ctx.restore();
    }

    drawPlayer(ctx, player, time, bufferReady) {
      const speed = Math.hypot(player.vx, player.vy);
      const bob = speed > 10 && player.dashTime <= 0 ? Math.sin(time * 15) * 1.8 : 0;
      const blinkSkip = player.invulnTime > 0 && Math.floor(time * 20) % 2 === 0 && player.dashTime <= 0;
      ctx.save();
      if (blinkSkip) ctx.globalAlpha = 0.42;
      ctx.translate(player.x, player.y);

      if (bufferReady) {
        const sp = 0.6 + 0.4 * Math.sin(time * 4.5);
        ctx.beginPath(); ctx.arc(0, 0, player.radius + 14, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(110, 225, 255, ${0.42 + sp * 0.35})`;
        ctx.lineWidth = 2.4; ctx.stroke();
      }

      const ready = player.dashCooldown <= 0;
      const pct = ready ? 1 : Math.max(0, 1 - player.dashCooldown / player.dashCooldownMax);
      ctx.beginPath(); ctx.arc(0, 0, player.radius + 9, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * pct);
      ctx.strokeStyle = ready ? "rgba(46, 230, 197, 0.45)" : "rgba(242, 193, 78, 0.35)"; ctx.lineWidth = ready ? 2 : 2.5; ctx.stroke();

      ctx.fillStyle = "rgba(0, 0, 0, 0.46)"; ctx.beginPath(); ctx.ellipse(0, 9, player.radius * 0.92, player.radius * 0.56, 0, 0, Math.PI * 2); ctx.fill();
      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 38);
      aura.addColorStop(0, player.dashTime > 0 ? "rgba(46, 230, 197, 0.45)" : "rgba(46, 230, 197, 0.14)");
      aura.addColorStop(1, "rgba(46, 230, 197, 0)");
      ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0, 0, 38, 0, Math.PI * 2); ctx.fill();

      ctx.save(); ctx.translate(0, bob); ctx.rotate(player.angle);
      ctx.fillStyle = "#182130"; ctx.strokeStyle = "#f2c14e"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, player.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#c99733";
      ctx.beginPath(); ctx.ellipse(-2, -13, 6, 4.5, 0.25, 0, Math.PI * 2); ctx.ellipse(-2, 13, 6, 4.5, -0.25, 0, Math.PI * 2); ctx.fill();
      const recoil = player.recoil || 0;
      ctx.strokeStyle = player.dashTime > 0 ? "#8efff0" : "#f2c14e"; ctx.lineWidth = 3.2; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(6 - recoil, 0); ctx.lineTo(player.radius + 14 - recoil, 0); ctx.stroke();
      ctx.fillStyle = "#2ee6c5";
      ctx.beginPath(); ctx.moveTo(player.radius + 20 - recoil, 0); ctx.lineTo(player.radius + 12 - recoil, -4); ctx.lineTo(player.radius + 12 - recoil, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#2ee6c5"; 
      ctx.beginPath(); ctx.arc(5, 0, 5.2, 0, Math.PI * 2); ctx.fill(); 
      ctx.fillStyle = "#ffe18a"; ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill();
      ctx.restore(); ctx.restore();
    }

    drawDust(ctx, dust, w, h) {
      ctx.save();
      for (const d of dust) { ctx.fillStyle = d.color; ctx.globalAlpha = d.alpha; ctx.beginPath(); ctx.arc(d.x * w, d.y * h, d.r, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }

    drawReticle(ctx, x, y, time, dashReady) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(time * 0.9);
      const r = 10;
      ctx.strokeStyle = dashReady ? "rgba(46, 230, 197, 0.9)" : "rgba(242, 193, 78, 0.75)"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * (r - 3), Math.sin(a) * (r - 3)); ctx.lineTo(Math.cos(a) * (r + 5), Math.sin(a) * (r + 5)); ctx.stroke();
      }
      ctx.fillStyle = "#ffe18a"; ctx.beginPath(); ctx.arc(0, 0, 2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  window.Tickfall.Renderer = Renderer;
})();
