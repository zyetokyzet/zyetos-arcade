/* Last Lantern — canvas renderer (art, lighting, particles, feedback). */
(function (global) {
  'use strict';

  const S = 540;
  const GRID = (global.LLEngine && global.LLEngine.BOARD) ? global.LLEngine.BOARD : 11;
  const INNER = GRID - 2;
  const TILE = S / GRID;
  const TAU = Math.PI * 2;

  let canvas = null, ctx = null, dark = null, dctx = null, dpr = 1;
  let reduced = false;
  try { reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { reduced = false; }

  let stateRef = null;
  let timeRef = 0;
  const fx = {
    particles: [], floaters: [], shakes: 0, hurt: 0, emberAcc: 0, heal: 0, hitFlash: {}
  };

  // ------------------------------------------------------------------ helpers

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function px(x) { return x * TILE + TILE / 2; }
  function py(y) { return y * TILE + TILE / 2; }
  function rgba(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function hash(x, y) {
    let h = Math.imul(x + 11, 374761393) + Math.imul(y + 7, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function ell(c, x, y, rx, ry, rot) {
    c.beginPath();
    c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, TAU);
  }
  function glow(c, x, y, r, color, alpha) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(color, alpha));
    g.addColorStop(1, rgba(color, 0));
    c.fillStyle = g;
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }

  // ----------------------------------------------------------------------- fx

  function addParticle(p) {
    if (fx.particles.length > 240) return;
    p.maxLife = p.life;
    p.drag = p.drag === undefined ? 1.6 : p.drag;
    p.gravity = p.gravity === undefined ? 0 : p.gravity;
    fx.particles.push(p);
  }

  function burst(x, y, count, colors, opts) {
    opts = opts || {};
    const n = reduced ? Math.ceil(count * 0.35) : count;
    for (let i = 0; i < n; i++) {
      const ang = opts.angle !== undefined
        ? opts.angle + (Math.random() - 0.5) * (opts.spread || 0.6)
        : Math.random() * TAU;
      const sp = (opts.speed || 60) * (0.35 + Math.random() * 0.9);
      addParticle({
        x: x + (Math.random() - 0.5) * (opts.jitter || 8),
        y: y + (Math.random() - 0.5) * (opts.jitter || 8),
        vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
        life: (opts.life || 0.55) * (0.6 + Math.random() * 0.7),
        size: (opts.size || 3.5) * (0.55 + Math.random() * 0.8),
        color: colors[Math.floor(Math.random() * colors.length)],
        gravity: opts.gravity === undefined ? 60 : opts.gravity,
        drag: opts.drag === undefined ? 1.8 : opts.drag,
        shape: opts.shape || 'circle', glow: !!opts.glow
      });
    }
  }

  function floatText(x, y, text, color, size) {
    fx.floaters.push({
      x: x, y: y, text: text, color: color || '#ffe6bd',
      size: size || 15, life: 1.05, maxLife: 1.05, vy: -30
    });
  }

  const ENEMY_PARTICLE_COLORS = {
    moth: ['#f0e2c4', '#cdb894', '#ffb24a'],
    rat: ['#9c7d6c', '#6d564b', '#ff6b5e'],
    slime: ['#9be56b', '#5cc275', '#d7ffb5'],
    stalker: ['#8fa8ff', '#4b5582', '#c8d6ff'],
    spore: ['#ffcf7a', '#6fe0c0', '#fff0b8'],
    warden: ['#d8c4ff', '#5d4a7a', '#ff7b6b']
  };

  function reset() {
    fx.particles.length = 0; fx.floaters.length = 0;
    fx.shakes = 0; fx.hurt = 0; fx.heal = 0; fx.emberAcc = 0;
    fx.hitFlash = {};
  }

  function handleEvents(events, state) {
    stateRef = state;
    if (!events) return;
    const pl = state.player;
    const pcx = px(pl.x), pcy = py(pl.y);
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      switch (ev.type) {
        case 'step':
          if (ev.water) {
            burst(px(ev.x), py(ev.y) + 16, 4, ['#79b8d4', '#4e8ca8', '#b8e4f5'], { speed: 32, size: 2.3, life: 0.4, gravity: 40, jitter: 12 });
          } else {
            burst(px(ev.x), py(ev.y) + 20, 2, ['#7d8794', '#59616c'], { speed: 18, size: 2, life: 0.35, gravity: -10, jitter: 14 });
          }
          break;
        case 'brazierLit': {
          const cx = px(ev.x), cy = py(ev.y);
          floatText(cx, cy - 18, 'brazier lit', '#ffd27a', 13);
          burst(cx, cy - 2, 16, ['#fff0b8', '#ffd166', '#ff8a3c'], { speed: 85, size: 3.6, life: 0.65, gravity: -60, glow: true });
          fx.shakes = Math.max(fx.shakes, 2.5);
          break;
        }
        case 'barrelBreak': {
          const cx = px(ev.x), cy = py(ev.y);
          floatText(cx, cy - 16, '+' + ev.amount + ' oil', '#ffd27a', 14);
          burst(cx, cy, 12, ['#9e7144', '#6b4725', '#ffb24a'], { speed: 90, size: 3.8, life: 0.5, gravity: 140 });
          fx.shakes = Math.max(fx.shakes, 3);
          break;
        }
        case 'barrelBoom': {
          const cx = px(ev.x), cy = py(ev.y);
          floatText(cx, cy - 20, 'BOOM!', '#ffbe6b', 17);
          burst(cx, cy, 24, ['#fff3bf', '#ffd166', '#ff7a2f', '#a66b3a'], { speed: 130, size: 4.6, life: 0.65, gravity: -20, glow: true });
          fx.shakes = Math.max(fx.shakes, 9);
          break;
        }
        case 'sporeBoom': {
          const cx = px(ev.x), cy = py(ev.y);
          burst(cx, cy, 18, ['#ffe08a', '#7fe5c8', '#ff8a3c'], { speed: 110, size: 4, life: 0.55, gravity: -50, glow: true });
          fx.shakes = Math.max(fx.shakes, 5);
          break;
        }
        case 'playerAttack': {
          const cx = px(ev.x), cy = py(ev.y);
          if (ev.id !== undefined) fx.hitFlash[ev.id] = 1;
          fx.shakes = Math.max(fx.shakes, 3.2);
          floatText(cx, cy - 14, '-' + ev.dmg, '#ffe4b8', 16);
          const ecols = ENEMY_PARTICLE_COLORS[ev.etype] || ['#ffd591', '#ff9d4a'];
          burst(cx, cy, 8, ['#fff3dd', '#ffd591'].concat(ecols), { speed: 95, size: 3.4, life: 0.4, gravity: 110, glow: true });
          break;
        }
        case 'sear': {
          const cx = px(ev.x), cy = py(ev.y);
          if (ev.id !== undefined) fx.hitFlash[ev.id] = 0.9;
          floatText(cx, cy - 14, '-' + ev.dmg, '#ff9a45', 16);
          burst(cx, cy, 8, ['#ffd166', '#ff7a33', '#ffb24a'], { speed: 75, size: 3, life: 0.5, gravity: -50, glow: true });
          break;
        }
        case 'enemyDied': {
          const cx = px(ev.x), cy = py(ev.y);
          const colors = ENEMY_PARTICLE_COLORS[ev.etype] || ['#ffffff'];
          burst(cx, cy, ev.cause === 'fire' ? 14 : 10, colors, { speed: 95, size: 4.2, life: 0.55, gravity: ev.cause === 'fire' ? -70 : 140, glow: ev.cause === 'fire' });
          break;
        }
        case 'oilDrop':
          burst(px(ev.x), py(ev.y) + 6, 4, ['#ffb24a', '#ffd27a'], { speed: 28, size: 2.6, life: 0.5, gravity: 30, glow: true });
          break;
        case 'oilBurned':
          burst(px(ev.x), py(ev.y), 5, ['#4b443c', '#6b5a4b'], { speed: 24, size: 4, life: 0.8, gravity: -45, shape: 'smoke' });
          floatText(px(ev.x), py(ev.y) - 16, 'oil lost', '#c0a07c', 13);
          break;
        case 'oil': {
          const cx = px(ev.x), cy = py(ev.y);
          floatText(cx, cy - 18, '+' + ev.amount + ' fuel', '#b8ef8c', 16);
          burst(cx, cy + 4, 10, ['#ffd166', '#ffb24a', '#fff0c0'], { speed: 46, angle: -Math.PI / 2, spread: 1.6, size: 3, life: 0.65, gravity: -25, glow: true });
          fx.heal = 1;
          break;
        }
        case 'oilFull':
          floatText(px(ev.x), py(ev.y) - 16, 'lantern full', '#9aa3ad', 12);
          break;
        case 'playerHit': {
          fx.shakes = Math.max(fx.shakes, 8);
          fx.hurt = 1;
          floatText(pcx, pcy - 20, '-' + ev.dmg + ' fuel', '#ff7b6b', 17);
          burst(pcx, pcy, 9, ['#ff6b5e', '#ffb24a', '#7d2a24'], { speed: 100, size: 3.6, life: 0.45, gravity: 110 });
          break;
        }
        case 'playerBurn': {
          fx.shakes = Math.max(fx.shakes, 5);
          fx.hurt = Math.max(fx.hurt, 0.75);
          floatText(pcx, pcy - 20, '-' + ev.dmg + ' burned', '#ff9a45', 16);
          burst(pcx, pcy + 4, 9, ['#ffd166', '#ff7a33'], { speed: 65, size: 3.2, life: 0.5, gravity: -80, glow: true });
          break;
        }
        case 'fire': {
          const cx = px(ev.x), cy = py(ev.y);
          burst(cx, cy + 6, 16, ['#ffd166', '#ff9f43', '#ff6b2c', '#ffe9a8'], { speed: 95, size: 4, life: 0.55, gravity: -60, glow: true });
          fx.shakes = Math.max(fx.shakes, 2);
          break;
        }
        case 'fireSpread': {
          const fromX = px(ev.fromX), fromY = py(ev.fromY), toX = px(ev.x), toY = py(ev.y);
          burst(toX, toY, 10, ['#ffd166', '#ff8a3c', '#ffe9a8'], { speed: 70, size: 3.4, life: 0.5, gravity: -40, glow: true });
          for (let k = 0; k < 5; k++) {
            const t = k / 5;
            addParticle({ x: fromX + (toX - fromX) * t, y: fromY + (toY - fromY) * t, vx: (Math.random() - 0.5) * 18, vy: -18 - Math.random() * 18, life: 0.35 + Math.random() * 0.2, size: 3, color: '#ffb24a', glow: true, shape: 'circle' });
          }
          break;
        }
        case 'steam':
          burst(px(ev.x), py(ev.y), 11, ['#cfd8dc', '#9eabb2', '#eef3f5'], { speed: 36, size: 6, life: 0.85, gravity: -38, shape: 'smoke', jitter: 14 });
          break;
        default:
          break;
      }
    }
  }

  function updateFx(dt) {
    dt = Math.min(dt, 0.05);
    timeRef += dt;
    fx.shakes = Math.max(0, fx.shakes - 36 * dt);
    fx.hurt = Math.max(0, fx.hurt - 2.4 * dt);
    fx.heal = Math.max(0, fx.heal - 2.2 * dt);
    for (const id in fx.hitFlash) {
      if (Object.prototype.hasOwnProperty.call(fx.hitFlash, id)) {
        fx.hitFlash[id] -= 4.2 * dt;
        if (fx.hitFlash[id] <= 0) delete fx.hitFlash[id];
      }
    }

    for (let i = fx.particles.length - 1; i >= 0; i--) {
      const p = fx.particles[i];
      p.life -= dt;
      if (p.life <= 0) { fx.particles.splice(i, 1); continue; }
      const damp = Math.exp(-p.drag * dt);
      p.vx *= damp; p.vy *= damp; p.vy += p.gravity * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    for (let i = fx.floaters.length - 1; i >= 0; i--) {
      const f = fx.floaters[i];
      f.life -= dt;
      if (f.life <= 0) { fx.floaters.splice(i, 1); continue; }
      f.y += f.vy * dt;
      f.vy *= Math.exp(-2.1 * dt);
    }

    // Embers drift up from every fire.
    if (stateRef && stateRef.board) {
      fx.emberAcc += dt;
      const interval = reduced ? 0.24 : 0.075;
      while (fx.emberAcc > interval) {
        fx.emberAcc -= interval;
        const board = stateRef.board;
        const fires = [];
        for (let y = 1; y <= INNER; y++) for (let x = 1; x <= INNER; x++) {
          if (board[y] && (board[y][x].fire > 0 || board[y][x].brazier === 'lit')) fires.push([x, y]);
        }
        if (fires.length) {
          const f = fires[Math.floor(Math.random() * fires.length)];
          addParticle({
            x: px(f[0]) + (Math.random() - 0.5) * 28, y: py(f[1]) + 10 - Math.random() * 12,
            vx: (Math.random() - 0.5) * 20, vy: -30 - Math.random() * 42,
            life: 0.5 + Math.random() * 0.55, size: 1.5 + Math.random() * 2,
            color: Math.random() < 0.4 ? '#ffe08a' : '#ff8a3c', gravity: -24, drag: 0.7, glow: true, shape: 'circle'
          });
        }
      }
    }
  }

  // ------------------------------------------------------------------- init

  function init(cv) {
    canvas = cv;
    dpr = Math.min(3, Math.max(1, global.devicePixelRatio || 1));
    canvas.width = Math.round(S * dpr);
    canvas.height = Math.round(S * dpr);
    ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dark = document.createElement('canvas');
    dark.width = Math.round(S * dpr);
    dark.height = Math.round(S * dpr);
    dctx = dark.getContext('2d');
    dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ------------------------------------------------------------- board art

  function drawTileBase(c, x, y, cell) {
    const tx = x * TILE, ty = y * TILE;
    const border = x === 0 || y === 0 || x === GRID - 1 || y === GRID - 1;
    if (cell.wall) {
      c.fillStyle = '#05070b';
      c.fillRect(tx, ty, TILE, TILE);
      const h = hash(x, y);
      const inset = border ? 2.5 : 3;
      const g = c.createLinearGradient(tx, ty, tx + TILE, ty + TILE);
      if (border) {
        g.addColorStop(0, '#252d37'); g.addColorStop(0.5, '#1b222b'); g.addColorStop(1, '#0e1319');
      } else {
        g.addColorStop(0, '#37414e'); g.addColorStop(0.55, '#28313c'); g.addColorStop(1, '#171d25');
      }
      rr(c, tx + inset, ty + inset, TILE - inset * 2, TILE - inset * 2, 6);
      c.fillStyle = g; c.fill();
      // bevel light and shadow
      c.lineCap = 'round';
      c.strokeStyle = 'rgba(255,222,180,' + (0.10 + 0.06 * h) + ')';
      c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(tx + 10, ty + inset + 2.5); c.lineTo(tx + TILE - 10, ty + inset + 2.5); c.stroke();
      c.strokeStyle = 'rgba(0,0,0,0.42)';
      c.beginPath(); c.moveTo(tx + 11, ty + TILE - inset - 2.5); c.lineTo(tx + TILE - 11, ty + TILE - inset - 2.5); c.stroke();
      // embedded stone texture
      for (let i = 0; i < 3; i++) {
        const hx = hash(x * 7 + i, y * 3 + 1), hy = hash(x * 5 + 2, y * 9 + i);
        const bright = hash(x + i, y * 2 + i);
        c.fillStyle = bright > 0.86 ? 'rgba(255,180,90,0.32)' : 'rgba(255,255,255,0.045)';
        c.beginPath(); c.arc(tx + 13 + hx * (TILE - 26), ty + 13 + hy * (TILE - 26), bright > 0.86 ? 1.4 : 1.1, 0, TAU); c.fill();
      }
      if (h > 0.6) {
        const sx = tx + 17 + h * 12, sy = ty + 15;
        c.strokeStyle = 'rgba(0,0,0,0.28)'; c.lineWidth = 1.2;
        c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + 6, sy + 10); c.lineTo(sx + 2, sy + 20); c.lineTo(sx + 9, sy + 28); c.stroke();
      }
      return;
    }

    // floor slab
    const h = hash(x, y);
    c.fillStyle = ((x + y) % 2 === 0) ? '#13181f' : '#10151b';
    c.fillRect(tx, ty, TILE, TILE);
    rr(c, tx + 1.5, ty + 1.5, TILE - 3, TILE - 3, 4);
    const fg = c.createLinearGradient(tx, ty, tx, ty + TILE);
    fg.addColorStop(0, h > 0.5 ? '#1c232d' : '#181f27');
    fg.addColorStop(1, '#10151c');
    c.fillStyle = fg; c.fill();
    c.strokeStyle = 'rgba(255,224,190,0.05)'; c.lineWidth = 1; c.stroke();
    for (let i = 0; i < 3; i++) {
      const hx = hash(x * 13 + i, y * 7 + i * 3), hy = hash(x * 17 + 4, y * 11 + i);
      c.fillStyle = 'rgba(255,220,170,' + (0.025 + 0.04 * hy) + ')';
      c.beginPath(); c.arc(tx + 8 + hx * (TILE - 16), ty + 8 + hy * (TILE - 16), 0.8 + hy, 0, TAU); c.fill();
    }
    if (h > 0.78) {
      c.strokeStyle = 'rgba(0,0,0,0.22)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(tx + 14, ty + 38); c.lineTo(tx + 24, ty + 32); c.lineTo(tx + 32, ty + 39); c.stroke();
    }
    if (cell.water) {
      const wg = c.createRadialGradient(tx + TILE / 2, ty + TILE / 2, 2, tx + TILE / 2, ty + TILE / 2, TILE * 0.56);
      wg.addColorStop(0, 'rgba(62,126,158,0.52)');
      wg.addColorStop(0.65, 'rgba(34,78,108,0.44)');
      wg.addColorStop(1, 'rgba(18,44,68,0.12)');
      rr(c, tx + 2.5, ty + 2.5, TILE - 5, TILE - 5, 5);
      c.fillStyle = wg; c.fill();
      c.strokeStyle = 'rgba(140,210,240,0.28)'; c.lineWidth = 1;
      c.beginPath();
      c.arc(tx + TILE * 0.38, ty + TILE * 0.42, TILE * 0.14, Math.PI * 1.1, Math.PI * 1.85);
      c.stroke();
      c.beginPath();
      c.arc(tx + TILE * 0.64, ty + TILE * 0.62, TILE * 0.1, Math.PI * 0.1, Math.PI * 0.9);
      c.stroke();
    }
  }

  function drawBrazier(c, x, y, cell, time) {
    const cx = px(x), cy = py(y);
    const lit = cell.brazier === 'lit';
    const scale = TILE / 60;
    c.save();
    c.translate(cx, cy);
    c.scale(scale, scale);
    if (lit) glow(c, 0, -4, 34, '#ffae42', 0.24 + 0.05 * Math.sin(time * 0.01 + x));
    // shadow
    ell(c, 0, 17, 17, 6); c.fillStyle = 'rgba(0,0,0,0.5)'; c.fill();
    // iron legs
    c.strokeStyle = '#3d4652'; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-9, 8); c.lineTo(-12, 18); c.moveTo(9, 8); c.lineTo(12, 18); c.stroke();
    // bowl
    c.beginPath();
    c.moveTo(-16, -2); c.quadraticCurveTo(-15, 13, 0, 13); c.quadraticCurveTo(15, 13, 16, -2); c.closePath();
    const bg = c.createLinearGradient(-14, -2, 14, 13);
    bg.addColorStop(0, '#5a6370'); bg.addColorStop(0.5, '#3b424d'); bg.addColorStop(1, '#20252c');
    c.fillStyle = bg; c.fill();
    c.strokeStyle = lit ? 'rgba(255,190,100,0.55)' : 'rgba(255,255,255,0.12)'; c.lineWidth = 1.4; c.stroke();
    // rim
    ell(c, 0, -2, 16, 4.5); c.fillStyle = lit ? '#6e3a18' : '#252b34'; c.fill();
    c.strokeStyle = '#6c7785'; c.lineWidth = 1.2; c.stroke();
    if (lit) {
      const flick = 0.8 + 0.2 * Math.sin(time * 0.015 + x * 2 + y);
      const fh = 22 * flick;
      c.beginPath();
      c.moveTo(-9, -2);
      c.quadraticCurveTo(-10, -fh * 0.5, 0, -fh);
      c.quadraticCurveTo(10, -fh * 0.5, 9, -2);
      c.closePath();
      const fg = c.createLinearGradient(0, -2, 0, -fh);
      fg.addColorStop(0, '#ff6d1f'); fg.addColorStop(0.55, '#ffc44d'); fg.addColorStop(1, '#fff5cc');
      c.fillStyle = fg; c.fill();
    } else {
      // unlit charcoal & faint spark hint
      ell(c, -4, -2, 4, 2); c.fillStyle = '#181c22'; c.fill();
      ell(c, 4, -1.5, 3.5, 1.8); c.fillStyle = '#20252d'; c.fill();
    }
    c.restore();
  }

  function drawBarrel(c, x, y, time) {
    const cx = px(x), cy = py(y);
    const scale = TILE / 60;
    c.save();
    c.translate(cx, cy);
    c.scale(scale, scale);
    // shadow
    ell(c, 0, 18, 16, 5.5); c.fillStyle = 'rgba(0,0,0,0.48)'; c.fill();
    // barrel body
    rr(c, -13, -15, 26, 33, 8);
    const wg = c.createLinearGradient(-13, 0, 13, 0);
    wg.addColorStop(0, '#4f3319'); wg.addColorStop(0.45, '#8c5c2e'); wg.addColorStop(1, '#3d2511');
    c.fillStyle = wg; c.fill();
    c.strokeStyle = 'rgba(20,12,6,0.7)'; c.lineWidth = 1.4; c.stroke();
    // iron bands
    c.strokeStyle = '#3c4552'; c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(-13, -6); c.quadraticCurveTo(0, -3.5, 13, -6);
    c.moveTo(-13, 9); c.quadraticCurveTo(0, 11.5, 13, 9);
    c.stroke();
    // amber oil droplet emblem
    drawDrop(c, 0, 2, 3.2, 0.85);
    c.restore();
  }

  function drawStairs(c, x, y, cell, time) {
    const cx = px(x), cy = py(y);
    const pulse = 0.5 + 0.25 * Math.sin(time * 0.004);
    glow(c, cx, cy, 32, '#ffb24a', 0.08 + 0.04 * pulse);
    c.fillStyle = 'rgba(0,0,0,0.36)';
    rr(c, cx - 22, cy - 22, 44, 44, 7); c.fill();
    c.strokeStyle = 'rgba(255,190,100,0.22)'; c.lineWidth = 1; c.stroke();
    const tops = ['#4d5868', '#3b4653', '#2b343f', '#1b222b'];
    const bots = ['#2f3843', '#252d37', '#1a2029', '#10151b'];
    for (let i = 0; i < 4; i++) {
      const w = 40 - i * 5, h = 8.5, sx = cx - w / 2 + (i - 1.5) * 1.5, sy = cy - 19 + i * 8.8;
      rr(c, sx, sy, w, h, 2.5);
      const g = c.createLinearGradient(0, sy, 0, sy + h);
      g.addColorStop(0, tops[i]); g.addColorStop(1, bots[i]);
      c.fillStyle = g; c.fill();
      c.strokeStyle = 'rgba(255,220,170,' + (0.18 - i * 0.035) + ')'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(sx + 4, sy + 1.3); c.lineTo(sx + w - 4, sy + 1.3); c.stroke();
    }
    c.strokeStyle = 'rgba(255,178,74,' + (0.55 + 0.3 * pulse) + ')';
    c.lineWidth = 2; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(cx - 5, cy + 11); c.lineTo(cx, cy + 16); c.lineTo(cx + 5, cy + 11); c.stroke();
  }

  function drawDrop(c, x, y, r, scale) {
    c.save(); c.translate(x, y); c.scale(scale, scale);
    c.beginPath();
    c.moveTo(0, -r * 1.9);
    c.bezierCurveTo(r * 0.55, -r * 1.0, r * 1.05, -r * 0.2, r, r * 0.45);
    c.arc(0, r * 0.45, r, 0, Math.PI, false);
    c.bezierCurveTo(-r * 1.05, -r * 0.2, -r * 0.55, -r * 1.0, 0, -r * 1.9);
    c.closePath();
    const g = c.createLinearGradient(0, -r * 1.9, 0, r * 1.45);
    g.addColorStop(0, '#ffe08a'); g.addColorStop(0.5, '#ffb24a'); g.addColorStop(1, '#cf6f1c');
    c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(70,35,8,0.55)'; c.lineWidth = 1; c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.beginPath(); c.arc(-r * 0.32, r * 0.15, r * 0.24, 0, TAU); c.fill();
    c.restore();
  }

  function drawOil(c, x, y, cell, time) {
    const cx = px(x), cy = py(y);
    const pulse = 0.85 + 0.15 * Math.sin(time * 0.004 + x * 1.7 + y * 0.9);
    glow(c, cx, cy + 4, 23 * pulse, '#ffb24a', 0.16);
    ell(c, cx, cy + 10, 16, 7); c.fillStyle = 'rgba(6,5,4,0.5)'; c.fill();
    ell(c, cx, cy + 9, 13.5, 5.5); c.fillStyle = '#5d3a12'; c.fill();
    ell(c, cx - 2, cy + 8, 9, 3.2); c.fillStyle = 'rgba(255,180,80,0.32)'; c.fill();
    const bob = Math.sin(time * 0.004 + x + y) * 1.2;
    drawDrop(c, cx - 7, cy - 2 + bob, 4.4, 1);
    drawDrop(c, cx + 6, cy - 4 - bob * 0.6, 5.6, 1.06);
    drawDrop(c, cx + 1, cy + 4 + bob * 0.5, 3.1, 0.95);
  }

  function drawFire(c, x, y, cell, time) {
    const cx = px(x), cy = py(y);
    const g0 = c.createRadialGradient(cx, cy + 8, 2, cx, cy + 8, TILE * 0.72);
    g0.addColorStop(0, 'rgba(255,140,50,0.34)'); g0.addColorStop(0.6, 'rgba(255,90,30,0.13)'); g0.addColorStop(1, 'rgba(255,90,30,0)');
    c.fillStyle = g0; c.fillRect(cx - TILE / 2, cy - TILE / 2, TILE, TILE);
    ell(c, cx, cy + 17, 19, 6); c.fillStyle = 'rgba(10,6,4,0.55)'; c.fill();
    for (let pass = 0; pass < 2; pass++) {
      const count = pass === 0 ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const off = i - (count - 1) / 2;
        const bx = cx + off * 10 + (pass === 1 ? off * 2 : 0), by = cy + 15;
        const seed = x * 3.1 + y * 5.3 + i * 2.2 + pass * 1.4;
        const flick = 0.72 + 0.28 * Math.sin(time * 0.014 + seed * 3) + 0.1 * Math.sin(time * 0.031 + seed * 5);
        const h = (pass === 0 ? 30 : 19) * (0.85 + flick * 0.3);
        const w = (pass === 0 ? 12 : 8) * (0.9 + flick * 0.12);
        const sway = Math.sin(time * 0.009 + seed * 2.3) * (pass === 0 ? 3.5 : 2.2);
        c.beginPath();
        c.moveTo(bx - w, by);
        c.bezierCurveTo(bx - w * 1.15, by - h * 0.38, bx - w * 0.25 + sway, by - h * 0.6, bx + sway, by - h);
        c.bezierCurveTo(bx + w * 0.35 + sway * 0.6, by - h * 0.58, bx + w * 1.15, by - h * 0.34, bx + w, by);
        c.quadraticCurveTo(bx, by + 5, bx - w, by);
        c.closePath();
        const g = c.createLinearGradient(0, by, 0, by - h);
        if (pass === 0) { g.addColorStop(0, '#e84317'); g.addColorStop(0.5, '#ff7a2f'); g.addColorStop(1, '#ffc247'); }
        else { g.addColorStop(0, '#ffb13b'); g.addColorStop(0.6, '#ffe07a'); g.addColorStop(1, '#fff6cf'); }
        c.fillStyle = g; c.fill();
      }
    }
  }

  // -------------------------------------------------------------- aim overlay

  function drawAimOverlay(c, state, time) {
    if (!state.aim || state.phase !== 'playing') return;
    const E = global.LLEngine;
    if (!E) return;
    const pulse = 0.5 + 0.5 * Math.sin(time * 0.006);
    const valid = E.getAimableTiles(state);
    c.save();
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = 0; i < valid.length; i++) {
      const t = valid[i], tx = t.x * TILE, ty = t.y * TILE;
      c.fillStyle = 'rgba(255,160,60,' + (0.025 + 0.02 * pulse) + ')';
      c.fillRect(tx + 2, ty + 2, TILE - 4, TILE - 4);
      c.strokeStyle = 'rgba(255,190,100,' + (0.30 + 0.12 * pulse) + ')';
      c.lineWidth = 2;
      const inset = 7, len = 9;
      c.beginPath();
      c.moveTo(tx + inset, ty + inset + len); c.lineTo(tx + inset, ty + inset); c.lineTo(tx + inset + len, ty + inset);
      c.moveTo(tx + TILE - inset - len, ty + inset); c.lineTo(tx + TILE - inset, ty + inset); c.lineTo(tx + TILE - inset, ty + inset + len);
      c.moveTo(tx + inset, ty + TILE - inset - len); c.lineTo(tx + inset, ty + TILE - inset); c.lineTo(tx + inset + len, ty + TILE - inset);
      c.moveTo(tx + TILE - inset - len, ty + TILE - inset); c.lineTo(tx + TILE - inset, ty + TILE - inset); c.lineTo(tx + TILE - inset, ty + TILE - inset - len);
      c.stroke();
    }
    const ax = state.aim.x * TILE, ay = state.aim.y * TILE;
    rr(c, ax + 3, ay + 3, TILE - 6, TILE - 6, 6);
    c.fillStyle = 'rgba(255,150,50,' + (0.10 + 0.05 * pulse) + ')'; c.fill();
    c.save();
    c.strokeStyle = '#ffc16a'; c.lineWidth = 2.6;
    c.shadowColor = 'rgba(255,150,50,0.85)'; c.shadowBlur = 10;
    const inset = 5, len = 13;
    c.beginPath();
    c.moveTo(ax + inset, ay + inset + len); c.lineTo(ax + inset, ay + inset); c.lineTo(ax + inset + len, ay + inset);
    c.moveTo(ax + TILE - inset - len, ay + inset); c.lineTo(ax + TILE - inset, ay + inset); c.lineTo(ax + TILE - inset, ay + inset + len);
    c.moveTo(ax + inset, ay + TILE - inset - len); c.lineTo(ax + inset, ay + TILE - inset); c.lineTo(ax + inset + len, ay + TILE - inset);
    c.moveTo(ax + TILE - inset - len, ay + TILE - inset); c.lineTo(ax + TILE - inset, ay + TILE - inset); c.lineTo(ax + TILE - inset, ay + TILE - inset - len);
    c.stroke();
    c.restore();
    const label = '-' + E.getFireCost(state) + ' fuel';
    c.font = '700 12px "Trebuchet MS", "Segoe UI", sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const tw = c.measureText(label).width;
    rr(c, ax + TILE / 2 - tw / 2 - 7, ay - 4, tw + 14, 18, 9);
    c.fillStyle = 'rgba(12,10,8,0.92)'; c.fill();
    c.strokeStyle = 'rgba(255,178,74,0.65)'; c.lineWidth = 1; c.stroke();
    c.fillStyle = '#ffce7a'; c.fillText(label, ax + TILE / 2, ay + 5.5);
    c.restore();
  }

  // ------------------------------------------------------ darkness and light

  function drawDarkness(c, state, time) {
    const E = global.LLEngine;
    if (!E) return;
    const R = E.getLightRadius(state);
    const pcx = px(state.player.x), pcy = py(state.player.y);
    const fires = [];
    dctx.save();
    dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dctx.globalCompositeOperation = 'source-over';
    dctx.clearRect(0, 0, S, S);
    dctx.fillStyle = '#03060b';
    dctx.fillRect(0, 0, S, S);
    dctx.globalCompositeOperation = 'destination-out';

    const outer = (R + 0.45) * TILE;
    const inner = R * 0.8 * TILE;
    const g = dctx.createRadialGradient(pcx, pcy, 0, pcx, pcy, outer);
    const frac = clamp(inner / outer, 0, 0.98);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(frac, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    dctx.fillStyle = g;
    dctx.beginPath(); dctx.arc(pcx, pcy, outer, 0, TAU); dctx.fill();

    for (let y = 1; y <= INNER; y++) for (let x = 1; x <= INNER; x++) {
      const cell = state.board[y][x];
      if (cell.fire > 0) fires.push({ x: x, y: y, r: 1.55 });
      else if (cell.brazier === 'lit') fires.push({ x: x, y: y, r: (E.BRAZIER_LIGHT_RADIUS || 2.6) + 0.25 });
    }
    // Oil glints faintly even in darkness, so it is never truly invisible.
    for (let y = 1; y <= INNER; y++) for (let x = 1; x <= INNER; x++) {
      const cell = state.board[y][x];
      if (cell.oil > 0) {
        const ox = px(x), oy = py(y);
        const og = dctx.createRadialGradient(ox, oy, 0, ox, oy, TILE * 0.42);
        og.addColorStop(0, 'rgba(0,0,0,0.55)'); og.addColorStop(1, 'rgba(0,0,0,0)');
        dctx.fillStyle = og; dctx.beginPath(); dctx.arc(ox, oy, TILE * 0.42, 0, TAU); dctx.fill();
      }
      if (cell.brazier === 'off') {
        const bx = px(x), by = py(y);
        const bg = dctx.createRadialGradient(bx, by, 0, bx, by, TILE * 0.35);
        bg.addColorStop(0, 'rgba(0,0,0,0.26)'); bg.addColorStop(1, 'rgba(0,0,0,0)');
        dctx.fillStyle = bg; dctx.beginPath(); dctx.arc(bx, by, TILE * 0.35, 0, TAU); dctx.fill();
      }
    }
    // Fires and lit braziers carve warm pockets out of the dark.
    for (let i = 0; i < fires.length; i++) {
      const fx0 = px(fires[i].x), fy0 = py(fires[i].y);
      const fr = (fires[i].r + 0.05 * Math.sin(time * 0.01 + fires[i].x + fires[i].y)) * TILE;
      const fg = dctx.createRadialGradient(fx0, fy0, 0, fx0, fy0, fr);
      fg.addColorStop(0, 'rgba(0,0,0,0.98)');
      fg.addColorStop(0.55, 'rgba(0,0,0,0.75)');
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      dctx.fillStyle = fg; dctx.beginPath(); dctx.arc(fx0, fy0, fr, 0, TAU); dctx.fill();
    }

    // Refill wall shadows (tiles inside the radius but beyond the player's line of sight).
    dctx.globalCompositeOperation = 'source-over';
    const maxD = R + 0.45;
    for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) {
      if (Math.hypot(x - state.player.x, y - state.player.y) > maxD) continue;
      if (E.hasLOS(state, state.player.x, state.player.y, x, y)) continue;
      let fireNear = false;
      for (let i = 0; i < fires.length; i++) {
        if (Math.hypot(x - fires[i].x, y - fires[i].y) <= fires[i].r) { fireNear = true; break; }
      }
      if (fireNear) continue;
      dctx.fillStyle = '#03060b';
      dctx.fillRect(x * TILE, y * TILE, TILE, TILE);
    }
    dctx.restore();

    c.drawImage(dark, 0, 0, S, S);

    // Luminous bloom over the darkness.
    c.save();
    c.globalCompositeOperation = 'lighter';
    glow(c, pcx, pcy, R * TILE * 0.7, '#ff9a3c', 0.05);
    glow(c, pcx, pcy, 58, '#ffcf7a', 0.10);
    for (let i = 0; i < fires.length; i++) glow(c, px(fires[i].x), py(fires[i].y), TILE * 1.25, '#ff8a2f', 0.16);
    c.restore();
  }

  // ---------------------------------------------------------------- entities

  function drawHpPips(c, cx, cy, e) {
    const total = e.maxHp, w = 6, gap = 2;
    const width = total * w + (total - 1) * gap;
    const start = cx - width / 2;
    rr(c, start - 2.5, cy + 22, width + 5, 6.5, 3);
    c.fillStyle = 'rgba(4,7,11,0.62)'; c.fill();
    for (let i = 0; i < total; i++) {
      rr(c, start + i * (w + gap), cy + 23.5, w, 3.4, 1.6);
      c.fillStyle = i < e.hp ? (i === 0 ? '#ffcf7a' : '#ff9d4a') : 'rgba(255,255,255,0.16)';
      c.fill();
    }
  }

  function drawPlayer(c, state, time) {
    const p = state.player;
    const cx = px(p.x), cy = py(p.y);
    const bob = Math.sin(time * 0.0032) * 1.2;
    const side = p.facing.x < 0 ? -1 : 1;
    const oy = bob * 0.5;

    // shadow
    ell(c, cx, cy + 21, 15, 6); c.fillStyle = 'rgba(0,0,0,0.45)'; c.fill();

    // cloak
    c.beginPath();
    c.moveTo(cx - 12, cy + 21 + oy);
    c.quadraticCurveTo(cx - 12.5, cy + 2 + oy, cx - 7, cy - 2 + oy);
    c.quadraticCurveTo(cx, cy - 5 + oy, cx + 7, cy - 2 + oy);
    c.quadraticCurveTo(cx + 12.5, cy + 2 + oy, cx + 12, cy + 21 + oy);
    c.quadraticCurveTo(cx, cy + 25 + oy, cx - 12, cy + 21 + oy);
    c.closePath();
    const cg = c.createLinearGradient(cx - 10, cy - 4, cx + 12, cy + 22);
    cg.addColorStop(0, '#3b515b'); cg.addColorStop(0.55, '#283b44'); cg.addColorStop(1, '#152229');
    c.fillStyle = cg; c.fill();
    c.strokeStyle = 'rgba(6,10,14,0.7)'; c.lineWidth = 1.5; c.stroke();

    // warm rim light on the lantern side
    c.strokeStyle = 'rgba(255,184,92,0.55)'; c.lineWidth = 1.5; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(cx + side * 11, cy + 20 + oy);
    c.quadraticCurveTo(cx + side * 11.5, cy + 4 + oy, cx + side * 6.5, cy - 1 + oy);
    c.stroke();

    // amber scarf
    c.strokeStyle = '#ffb24a'; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(cx - 6, cy - 1 + oy); c.quadraticCurveTo(cx, cy + 2.5 + oy, cx + 6, cy - 1 + oy); c.stroke();

    // head
    const hy = cy - 9 + oy;
    ell(c, cx, hy, 7.4, 7.6); c.fillStyle = '#e6c49d'; c.fill();
    c.strokeStyle = 'rgba(50,35,25,0.55)'; c.lineWidth = 1; c.stroke();

    // hood
    c.beginPath();
    c.arc(cx, hy - 0.5, 8.2, Math.PI * 1.04, Math.PI * 1.96);
    c.quadraticCurveTo(cx, hy - 13.5, cx - 8.1, hy - 2.5);
    c.closePath();
    c.fillStyle = '#24343d'; c.fill();
    c.strokeStyle = 'rgba(6,10,14,0.6)'; c.lineWidth = 1.2; c.stroke();
    c.strokeStyle = 'rgba(255,184,92,0.45)'; c.lineWidth = 1.2;
    c.beginPath(); c.arc(cx, hy - 0.5, 8.2, Math.PI * 1.45, Math.PI * 1.85); c.stroke();

    // eyes, nudged toward the facing direction
    const ex = (p.facing.x || 0) * 1.6;
    const ey = (p.facing.y > 0 ? 1 : p.facing.y < 0 ? -1 : 0) * 1.0;
    c.fillStyle = '#2b211a';
    c.beginPath(); c.arc(cx - 2.4 + ex, hy + 1.5 + ey, 1.15, 0, TAU); c.arc(cx + 2.4 + ex, hy + 1.5 + ey, 1.15, 0, TAU); c.fill();

    // arm and lantern
    const lx = cx + side * 15.5;
    const ly = cy + 5 + oy + Math.sin(time * 0.0032 + 1) * 0.8;
    c.strokeStyle = '#2c3f48'; c.lineWidth = 3.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(cx + side * 6, cy + 5 + oy); c.lineTo(lx - side * 2, ly - 8); c.stroke();
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, lx, ly, 30, '#ffb85c', 0.30); c.restore();
    c.strokeStyle = '#8a5c2b'; c.lineWidth = 2;
    c.beginPath(); c.arc(lx, ly - 7.5, 4.2, Math.PI, TAU); c.stroke();
    rr(c, lx - 5.5, ly - 5.5, 11, 13.5, 2.5); c.fillStyle = '#5b3a1c'; c.fill(); c.strokeStyle = '#2a180a'; c.lineWidth = 1.2; c.stroke();
    rr(c, lx - 3.4, ly - 3.8, 6.8, 10, 1.8);
    const lg = c.createLinearGradient(0, ly - 4, 0, ly + 7);
    lg.addColorStop(0, '#fff3bf'); lg.addColorStop(0.5, '#ffc55a'); lg.addColorStop(1, '#ff8a2f');
    c.fillStyle = lg; c.fill();
    rr(c, lx - 6.5, ly - 8, 13, 3.2, 1.4); c.fillStyle = '#6f4824'; c.fill();
  }

  function drawMoth(c, e, time) {
    const cx = px(e.x), cy = py(e.y);
    const hover = Math.sin(time * 0.006 + e.id * 1.7) * 2.6;
    ell(c, cx, cy + 20, 13, 4.5); c.fillStyle = 'rgba(0,0,0,0.38)'; c.fill();
    const flap = 0.55 + 0.45 * Math.abs(Math.sin(time * 0.016 + e.id));
    c.save();
    c.translate(cx, cy - 2 + hover);
    for (let k = 0; k < 2; k++) {
      const s = k === 0 ? -1 : 1;
      // upper wing
      c.save(); c.scale(s, 1); c.rotate(-0.35);
      ell(c, 10, -4, 13 * flap, 8.5, -0.15);
      const g = c.createLinearGradient(0, -10, 18, 6);
      g.addColorStop(0, '#f2e5c9'); g.addColorStop(1, '#a99478');
      c.fillStyle = g; c.fill();
      c.strokeStyle = 'rgba(85,68,52,0.75)'; c.lineWidth = 1.1; c.stroke();
      ell(c, 11.5, -4, 4.2, 3.0, -0.1); c.fillStyle = 'rgba(120,95,70,0.45)'; c.fill();
      c.restore();
      // lower wing
      c.save(); c.scale(s, 1); c.rotate(0.45);
      ell(c, 8, 6, 8.5 * flap, 5.5, 0.2);
      c.fillStyle = 'rgba(214,196,164,0.85)'; c.fill();
      c.strokeStyle = 'rgba(85,68,52,0.6)'; c.lineWidth = 1; c.stroke();
      c.restore();
    }
    // fuzzy body
    ell(c, 0, 1, 3.4, 8.5);
    const bg = c.createLinearGradient(0, -8, 0, 10);
    bg.addColorStop(0, '#5b4638'); bg.addColorStop(1, '#2e221c');
    c.fillStyle = bg; c.fill();
    // glowing thorax
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 0, 0, 10, '#ffb24a', 0.8); c.restore();
    c.beginPath(); c.arc(0, 0, 2.6, 0, TAU); c.fillStyle = '#ffe3a0'; c.fill();
    // antennae
    c.strokeStyle = 'rgba(70,52,40,0.85)'; c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(-1.5, -7); c.quadraticCurveTo(-6, -13, -9, -10);
    c.moveTo(1.5, -7); c.quadraticCurveTo(6, -13, 9, -10);
    c.stroke();
    c.restore();
    drawHpPips(c, cx, cy, e);
  }

  function drawRat(c, e, state, time) {
    const cx = px(e.x), cy = py(e.y);
    ell(c, cx, cy + 19, 16, 5); c.fillStyle = 'rgba(0,0,0,0.42)'; c.fill();
    const faceX = (state.player.x - e.x) >= 0 ? 1 : -1;
    const wig = Math.sin(time * 0.008 + e.id) * 3;
    c.save();
    c.translate(cx, cy + 2);
    c.scale(faceX, 1);
    // tail
    c.strokeStyle = '#d99a9a'; c.lineWidth = 2.6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-13, 7); c.bezierCurveTo(-20, 12 + wig * 0.4, -24, 2 + wig, -28, 7 + wig); c.stroke();
    // hind foot
    ell(c, -5, 13, 6, 3.2, 0); c.fillStyle = '#5c4d45'; c.fill();
    // body
    ell(c, -2, 5, 14.5, 9.5, -0.08);
    const bg = c.createLinearGradient(0, -5, 0, 15);
    bg.addColorStop(0, '#87766a'); bg.addColorStop(1, '#4a3e37');
    c.fillStyle = bg; c.fill();
    c.strokeStyle = 'rgba(25,18,14,0.7)'; c.lineWidth = 1.3; c.stroke();
    // ear
    c.beginPath(); c.arc(7.5, -7, 5, 0, TAU); c.fillStyle = '#8f7c6f'; c.fill();
    c.strokeStyle = 'rgba(25,18,14,0.6)'; c.lineWidth = 1.2; c.stroke();
    c.beginPath(); c.arc(7.8, -7, 2.5, 0, TAU); c.fillStyle = '#d7a59a'; c.fill();
    // head and snout
    c.beginPath();
    c.moveTo(5, -3); c.quadraticCurveTo(16, -6, 22, 2); c.quadraticCurveTo(16, 10, 5, 10); c.closePath();
    const hg = c.createLinearGradient(5, -6, 20, 10);
    hg.addColorStop(0, '#948175'); hg.addColorStop(1, '#5b4c43');
    c.fillStyle = hg; c.fill();
    c.strokeStyle = 'rgba(25,18,14,0.65)'; c.lineWidth = 1.2; c.stroke();
    c.beginPath(); c.arc(22, 2.5, 1.8, 0, TAU); c.fillStyle = '#e39a9a'; c.fill();
    // red eye
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 13.5, -1, 6, '#ff6b5e', 0.75); c.restore();
    c.beginPath(); c.arc(13.5, -1, 2, 0, TAU); c.fillStyle = '#ff6b5e'; c.fill();
    c.beginPath(); c.arc(14, -1.5, 0.7, 0, TAU); c.fillStyle = '#ffe1d6'; c.fill();
    // whiskers
    c.strokeStyle = 'rgba(240,225,210,0.45)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(19, 4); c.lineTo(27, 1); c.moveTo(19, 6); c.lineTo(27, 8); c.stroke();
    c.restore();
    drawHpPips(c, cx, cy, e);
  }

  function drawSlime(c, e, time) {
    const cx = px(e.x), cy = py(e.y);
    ell(c, cx, cy + 18, 19, 6); c.fillStyle = 'rgba(0,0,0,0.42)'; c.fill();
    const t = time * 0.004 + e.id * 1.3;
    const squash = Math.sin(t) * 0.06;
    c.save();
    c.translate(cx, cy + 15);
    c.scale(1 + squash, 1 - squash * 0.8);
    c.beginPath();
    c.moveTo(-18, 0);
    c.bezierCurveTo(-23, -12, -15, -25, -4, -26);
    c.bezierCurveTo(5, -30, 9, -30, 13, -24);
    c.bezierCurveTo(22, -21, 23, -8, 17, 0);
    c.quadraticCurveTo(0, 5, -18, 0);
    c.closePath();
    const g = c.createLinearGradient(-10, -28, 8, 5);
    g.addColorStop(0, '#b9f07d'); g.addColorStop(0.45, '#66c974'); g.addColorStop(1, '#2f7d55');
    c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(18,66,44,0.75)'; c.lineWidth = 1.4; c.stroke();
    // glossy highlight
    ell(c, -8, -19, 5.5, 3.2, -0.5); c.fillStyle = 'rgba(255,255,255,0.36)'; c.fill();
    // bubbles
    c.beginPath(); c.arc(7, -8, 3, 0, TAU); c.fillStyle = 'rgba(20,70,45,0.3)'; c.fill();
    c.beginPath(); c.arc(-3, -4, 2, 0, TAU); c.fillStyle = 'rgba(20,70,45,0.24)'; c.fill();
    // face
    c.beginPath(); c.arc(-4.5, -13, 1.8, 0, TAU); c.arc(9.5, -13, 1.8, 0, TAU); c.fillStyle = '#153a2a'; c.fill();
    c.strokeStyle = 'rgba(21,58,42,0.8)'; c.lineWidth = 1.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(2, -8); c.quadraticCurveTo(4.5, -6, 7, -8); c.stroke();
    c.restore();
    drawHpPips(c, cx, cy, e);
  }

  function drawStalker(c, e, state, time) {
    const E = global.LLEngine;
    const frozen = E && E.isInLight(state, e.x, e.y);
    const cx = px(e.x), cy = py(e.y);
    const s = TILE / 60;
    const sway = frozen ? 0 : Math.sin(time * 0.007 + e.id) * 2;
    ell(c, cx, cy + 19 * s, 14 * s, 4.5 * s); c.fillStyle = 'rgba(0,0,0,0.5)'; c.fill();
    c.save();
    c.translate(cx, cy + sway * s);
    c.scale(s, s);
    // hunched shadow body
    c.beginPath();
    c.moveTo(-13, 18); c.quadraticCurveTo(-17, -2, -8, -14);
    c.quadraticCurveTo(0, -24, 9, -13); c.quadraticCurveTo(17, -1, 13, 18);
    c.quadraticCurveTo(0, 22, -13, 18); c.closePath();
    const g = c.createLinearGradient(0, -22, 0, 20);
    g.addColorStop(0, frozen ? '#4a556e' : '#31395e');
    g.addColorStop(1, frozen ? '#1b202e' : '#101324');
    c.fillStyle = g; c.fill();
    c.strokeStyle = frozen ? 'rgba(180,200,255,0.45)' : 'rgba(120,145,255,0.55)';
    c.lineWidth = 1.4; c.stroke();
    // sharp horn-like ears
    c.fillStyle = frozen ? '#3a4258' : '#232a47';
    c.beginPath(); c.moveTo(-7, -12); c.lineTo(-13, -24); c.lineTo(-2, -16); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(7, -12); c.lineTo(13, -24); c.lineTo(2, -16); c.closePath(); c.fill();
    // glowing eyes (dimmer when frozen in light)
    const eyeCol = frozen ? '#9aa9c9' : '#9cb8ff';
    if (!frozen) {
      c.save(); c.globalCompositeOperation = 'lighter';
      glow(c, -4.5, -5, 7, '#7da0ff', 0.7); glow(c, 4.5, -5, 7, '#7da0ff', 0.7);
      c.restore();
    }
    ell(c, -4.5, -5, 2.8, frozen ? 1.2 : 2.1); c.fillStyle = eyeCol; c.fill();
    ell(c, 4.5, -5, 2.8, frozen ? 1.2 : 2.1); c.fillStyle = eyeCol; c.fill();
    c.restore();
    drawHpPips(c, cx, cy, e);
  }

  function drawSpore(c, e, time) {
    const cx = px(e.x), cy = py(e.y);
    const s = TILE / 60;
    const pulse = 1 + Math.sin(time * 0.005 + e.id * 1.9) * 0.06;
    ell(c, cx, cy + 18 * s, 12 * s, 4 * s); c.fillStyle = 'rgba(0,0,0,0.4)'; c.fill();
    c.save();
    c.translate(cx, cy - 1 * s);
    c.scale(s * pulse, s * (2 - pulse));
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 0, -2, 22, '#7fe5c8', 0.25); c.restore();
    // cap
    c.beginPath(); c.arc(0, -1, 13.5, Math.PI, TAU);
    c.quadraticCurveTo(14, 10, 0, 12); c.quadraticCurveTo(-14, 10, -13.5, -1); c.closePath();
    const sg = c.createRadialGradient(-4, -6, 2, 0, 2, 16);
    sg.addColorStop(0, '#fff2b8'); sg.addColorStop(0.5, '#7de0c2'); sg.addColorStop(1, '#2d6e66');
    c.fillStyle = sg; c.fill();
    c.strokeStyle = 'rgba(20,58,52,0.7)'; c.lineWidth = 1.3; c.stroke();
    // glowing oil freckles
    c.fillStyle = '#ffcf6b';
    c.beginPath(); c.arc(-5, -5, 2.1, 0, TAU); c.arc(5, -3, 2.5, 0, TAU); c.arc(0, 3, 1.8, 0, TAU); c.fill();
    c.restore();
    drawHpPips(c, cx, cy, e);
  }

  function drawWarden(c, e, time) {
    const cx = px(e.x), cy = py(e.y);
    const s = TILE / 60;
    const hover = Math.sin(time * 0.0038) * 2;
    ell(c, cx, cy + 21 * s, 19 * s, 6 * s); c.fillStyle = 'rgba(0,0,0,0.58)'; c.fill();
    c.save();
    c.translate(cx, cy + hover * s);
    c.scale(s, s);
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 0, -6, 30, '#b58cff', 0.25); c.restore();
    // tattered mantle
    c.beginPath();
    c.moveTo(-17, 20); c.lineTo(-20, -4); c.quadraticCurveTo(-12, -18, 0, -20);
    c.quadraticCurveTo(12, -18, 20, -4); c.lineTo(17, 20);
    c.lineTo(8, 16); c.lineTo(0, 21); c.lineTo(-8, 16); c.closePath();
    const wg = c.createLinearGradient(0, -22, 0, 22);
    wg.addColorStop(0, '#5a4978'); wg.addColorStop(0.5, '#34294a'); wg.addColorStop(1, '#140f21');
    c.fillStyle = wg; c.fill();
    c.strokeStyle = 'rgba(205,175,255,0.55)'; c.lineWidth = 1.6; c.stroke();
    // iron crown / horns
    c.fillStyle = '#c2a6ff';
    c.beginPath();
    c.moveTo(-10, -14); c.lineTo(-15, -26); c.lineTo(-5, -18);
    c.lineTo(0, -29); c.lineTo(5, -18);
    c.lineTo(15, -26); c.lineTo(10, -14); c.closePath();
    c.fill();
    c.strokeStyle = '#1b122b'; c.lineWidth = 1.1; c.stroke();
    // hollow face + glowing amber/violet core eye
    ell(c, 0, -4, 8, 9); c.fillStyle = '#0d0916'; c.fill();
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 0, -4, 12, '#ff6b6b', 0.65); c.restore();
    ell(c, 0, -4, 4.2, 2.8); c.fillStyle = '#ff7b6b'; c.fill();
    c.beginPath(); c.arc(0, -4, 1.4, 0, TAU); c.fillStyle = '#fff0d6'; c.fill();
    c.restore();
    drawHpPips(c, cx, cy, e);
  }

  function drawEnemies(c, state, time) {
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      const flash = fx.hitFlash[e.id] || 0;
      const shakeX = flash > 0.01 && !reduced ? (Math.random() - 0.5) * 6 * flash : 0;
      const shakeY = flash > 0.01 && !reduced ? (Math.random() - 0.5) * 4 * flash : 0;
      c.save();
      if (shakeX || shakeY) c.translate(shakeX, shakeY);
      if (e.type === 'moth') drawMoth(c, e, time);
      else if (e.type === 'rat') drawRat(c, e, state, time);
      else if (e.type === 'slime') drawSlime(c, e, time);
      else if (e.type === 'stalker') drawStalker(c, e, state, time);
      else if (e.type === 'spore') drawSpore(c, e, time);
      else if (e.type === 'warden') drawWarden(c, e, time);
      if (flash > 0.01) {
        c.save();
        c.globalCompositeOperation = 'lighter';
        glow(c, px(e.x), py(e.y), TILE * 0.62, '#fff0d0', 0.55 * flash);
        c.restore();
      }
      c.restore();
    }
  }

  function drawNightEyes(c, state, time) {
    if (!state.upgrades.nightEyes) return;
    const E = global.LLEngine;
    if (!E) return;
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (E.tileLight(state, e.x, e.y) >= 0.55) continue;
      if (!E.hasLOS(state, state.player.x, state.player.y, e.x, e.y)) continue;
      const cx = px(e.x), cy = py(e.y) - 2;
      const col = e.type === 'rat' ? '#ff5f57'
        : e.type === 'slime' ? '#9df07a'
        : e.type === 'stalker' ? '#9cb8ff'
        : e.type === 'spore' ? '#7fe5c8'
        : e.type === 'warden' ? '#c2a6ff'
        : '#ffcf6b';
      const blink = 0.7 + 0.3 * Math.sin(time * 0.004 + e.id * 2.1);
      const gap = 5.2;
      c.save(); c.globalCompositeOperation = 'lighter'; glow(c, cx, cy, 16, col, 0.22); c.restore();
      ell(c, cx - gap, cy, 2.5, 2.0); c.fillStyle = rgba(col, 0.88 * blink); c.fill();
      ell(c, cx + gap, cy, 2.5, 2.0); c.fillStyle = rgba(col, 0.88 * blink); c.fill();
      c.fillStyle = 'rgba(0,0,0,0.55)';
      c.beginPath(); c.arc(cx - gap + 0.5, cy, 0.9, 0, TAU); c.arc(cx + gap - 0.5, cy, 0.9, 0, TAU); c.fill();
    }
  }

  // --------------------------------------------------- particles, text, frame

  function drawParticles(c) {
    for (let i = 0; i < fx.particles.length; i++) {
      const p = fx.particles[i];
      const a = clamp(p.life / p.maxLife, 0, 1);
      c.save();
      if (p.glow) c.globalCompositeOperation = 'lighter';
      if (p.shape === 'smoke') {
        c.globalAlpha = a * 0.42;
        c.fillStyle = p.color;
        c.beginPath(); c.arc(p.x, p.y, p.size * (1.6 - a * 0.5), 0, TAU); c.fill();
      } else {
        c.globalAlpha = clamp(a * 1.3, 0, 1);
        c.fillStyle = p.color;
        const s = p.size * (0.55 + a * 0.55);
        if (p.shape === 'square') c.fillRect(p.x - s / 2, p.y - s / 2, s, s);
        else { c.beginPath(); c.arc(p.x, p.y, s / 2, 0, TAU); c.fill(); }
      }
      c.restore();
    }
  }

  function drawFloaters(c) {
    for (let i = 0; i < fx.floaters.length; i++) {
      const f = fx.floaters[i];
      const prog = 1 - f.life / f.maxLife;
      const a = f.life < 0.3 ? f.life / 0.3 : Math.min(1, prog * 8 + 0.2);
      c.save();
      c.globalAlpha = clamp(a, 0, 1);
      c.font = '700 ' + f.size + 'px "Trebuchet MS", "Segoe UI", sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineJoin = 'round';
      c.lineWidth = 3.5; c.strokeStyle = 'rgba(6,8,12,0.82)'; c.strokeText(f.text, f.x, f.y);
      c.fillStyle = f.color; c.fillText(f.text, f.x, f.y);
      c.restore();
    }
  }

  function drawVignette(c) {
    if (fx.hurt > 0.01) {
      const g = c.createRadialGradient(S / 2, S / 2, S * 0.24, S / 2, S / 2, S * 0.72);
      g.addColorStop(0, 'rgba(255,60,40,0)');
      g.addColorStop(1, 'rgba(255,48,28,' + (0.36 * fx.hurt) + ')');
      c.fillStyle = g; c.fillRect(0, 0, S, S);
    }
    if (fx.heal > 0.01) {
      const g2 = c.createRadialGradient(S / 2, S / 2, S * 0.3, S / 2, S / 2, S * 0.72);
      g2.addColorStop(0, 'rgba(180,240,140,0)');
      g2.addColorStop(1, 'rgba(180,240,140,' + (0.14 * fx.heal) + ')');
      c.fillStyle = g2; c.fillRect(0, 0, S, S);
    }
  }

  // ------------------------------------------------------------------ render

  function render(state, now, dt) {
    stateRef = state;
    updateFx(dt || 0.016);
    if (!ctx) return;
    const t = now || 0;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, S, S);
    ctx.save();
    if (fx.shakes > 0.05 && !reduced) {
      ctx.translate((Math.random() - 0.5) * fx.shakes, (Math.random() - 0.5) * fx.shakes);
    }
    ctx.fillStyle = '#05080d';
    ctx.fillRect(-14, -14, S + 28, S + 28);

    // static stone and floor
    for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) {
      drawTileBase(ctx, x, y, state.board[y][x]);
    }
    // objects on the floor
    for (let y = 1; y <= INNER; y++) for (let x = 1; x <= INNER; x++) {
      const cell = state.board[y][x];
      if (cell.stairs) drawStairs(ctx, x, y, cell, t);
      if (cell.brazier) drawBrazier(ctx, x, y, cell, t);
      if (cell.barrel) drawBarrel(ctx, x, y, t);
      if (cell.oil > 0) drawOil(ctx, x, y, cell, t);
      if (cell.fire > 0) drawFire(ctx, x, y, cell, t);
    }
    drawEnemies(ctx, state, t);
    drawPlayer(ctx, state, t);

    drawDarkness(ctx, state, t);
    drawNightEyes(ctx, state, t);
    drawAimOverlay(ctx, state, t);
    drawParticles(ctx);
    drawFloaters(ctx);
    ctx.restore();

    drawVignette(ctx);
  }

  global.LLRenderer = {
    init: init, reset: reset, handleEvents: handleEvents, render: render,
    SIZE: S, TILE: TILE
  };
})(typeof window !== 'undefined' ? window : globalThis);
