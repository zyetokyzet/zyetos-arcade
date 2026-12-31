/* Last Lantern — core rules engine (pure logic, no DOM).
   Works in the browser (window.LLEngine) and in Node (module.exports) for tests. */
(function (global) {
  'use strict';

  const BOARD = 11;
  const INNER_MAX = BOARD - 2;
  const FLOORS = 6;
  const START_MAX_FUEL = 30;
  const BASE_FIRE_COST = 3;
  const BASE_FIRE_TURNS = 3;
  const BASE_THROW_RANGE = 4;
  const FIRE_DAMAGE = 2;
  const BURN_DAMAGE = 2;
  const BRAZIER_LIGHT_RADIUS = 2.6;
  const BRAZIER_COST = 1;
  const BARREL_OIL = 6;

  const UPGRADE_ORDER = [
    'wildfire', 'nightEyes', 'leanFlame', 'longBurn', 'keenSight',
    'farThrow', 'oilThirst', 'cinderFist', 'emberSkin', 'deepWell'
  ];

  const UPGRADES = {
    wildfire: {
      name: 'Wildfire', tag: 'Fire', icon: 'wildfire', max: 1,
      desc: 'When a fire burns out, it leaps to one adjacent tile.'
    },
    nightEyes: {
      name: 'Night Eyes', tag: 'Sight', icon: 'eyes', max: 1,
      desc: 'You can see the eyes of creatures lurking in the dark.'
    },
    leanFlame: {
      name: 'Lean Flame', tag: 'Fire', icon: 'flame', max: 1,
      desc: 'Throwing fire costs 2 fuel instead of 3.'
    },
    longBurn: {
      name: 'Long Burn', tag: 'Fire', icon: 'hourglass', max: 1,
      desc: 'Fires burn 2 turns longer.'
    },
    keenSight: {
      name: 'Keen Sight', tag: 'Sight', icon: 'sun', max: 2,
      desc: 'Your circle of light reaches 1 tile further.'
    },
    farThrow: {
      name: 'Far Throw', tag: 'Fire', icon: 'arc', max: 1,
      desc: 'You can throw fire 2 tiles further.'
    },
    oilThirst: {
      name: 'Oil Thirst', tag: 'Fuel', icon: 'drop', max: 2,
      desc: 'Oil restores 2 extra fuel.'
    },
    cinderFist: {
      name: 'Cinder Fist', tag: 'Body', icon: 'fist', max: 1,
      desc: 'Bump attacks deal 1 extra damage.'
    },
    emberSkin: {
      name: 'Ember Skin', tag: 'Body', icon: 'shield', max: 1,
      desc: 'Enemy hits drain 1 less fuel (minimum 1).'
    },
    deepWell: {
      name: 'Deep Well', tag: 'Fuel', icon: 'lantern', max: 3,
      desc: 'Gain 6 max fuel and restore 6 fuel now.'
    }
  };

  const ENEMIES = {
    moth: {
      name: 'Moth', hp: 2, damage: 2, oil: 6, glyph: 'moth',
      blurb: 'Drawn to your light. Chases while lit; drifts aimlessly in the dark.'
    },
    rat: {
      name: 'Rat', hp: 1, damage: 2, oil: 4, glyph: 'rat',
      blurb: 'Moves 2 tiles per turn in darkness, but only 1 inside light.'
    },
    slime: {
      name: 'Slime', hp: 2, damage: 1, oil: 6, glyph: 'slime',
      blurb: 'Smothers fire it can reach. Flames cannot hurt it.'
    },
    stalker: {
      name: 'Stalker', hp: 2, damage: 2, oil: 6, glyph: 'stalker',
      blurb: 'Freezes in light (lantern or brazier). Stalks 2 tiles per turn in darkness.'
    },
    spore: {
      name: 'Spore', hp: 1, damage: 1, oil: 4, glyph: 'spore',
      blurb: 'Bursts into extra oil when bumped, or ignites adjacent tiles when burned.'
    },
    warden: {
      name: 'Hollow Warden', hp: 6, damage: 2, oil: 10, glyph: 'warden',
      blurb: 'Keeper of the final depth. Snuffs lit braziers it reaches.'
    }
  };

  const ROSTERS = {
    1: ['moth', 'moth'],
    2: ['moth', 'rat', 'spore'],
    3: ['moth', 'rat', 'slime', 'spore'],
    4: ['moth', 'stalker', 'rat', 'slime'],
    5: ['moth', 'stalker', 'rat', 'spore', 'slime'],
    6: ['warden', 'moth', 'stalker', 'rat', 'slime']
  };

  const FLOOR_INTROS = {
    1: 'The dark presses close. Light a brazier to claim a refuge.',
    2: 'Old timber groans. Something scuttles and spores glow in the dark.',
    3: 'Damp stone glistens. Slimes nest where flames cannot catch.',
    4: 'The shaft deepens. Stalkers freeze in the light—keep them seen.',
    5: 'Deeper still. Oil barrels wait for a spark.',
    6: 'The final gallery. The Hollow Warden guards the dawn.'
  };

  const DIRS = [
    { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }
  ];

  // ---------------------------------------------------------------- utilities

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // Mulberry32 — deterministic PRNG stored on the state as a 32-bit integer.
  function rand(state) {
    let t = (state.rngState = (state.rngState + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function randInt(state, n) { return Math.floor(rand(state) * n); }

  function shuffle(state, arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = randInt(state, i + 1);
      const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    return arr;
  }

  function inBounds(x, y) { return x >= 0 && y >= 0 && x < BOARD && y < BOARD; }

  function cellAt(state, x, y) {
    return inBounds(x, y) ? state.board[y][x] : null;
  }

  function enemyAt(state, x, y) {
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (e.x === x && e.y === y) return e;
    }
    return null;
  }

  function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }

  // ------------------------------------------------------------ derived stats

  function getLightRadius(state) {
    return 1.6 + state.fuel / 5.5 + state.upgrades.keenSight;
  }

  function getFireCost(state) {
    return BASE_FIRE_COST - (state.upgrades.leanFlame > 0 ? 1 : 0);
  }

  function getFireTurns(state) {
    return BASE_FIRE_TURNS + (state.upgrades.longBurn > 0 ? 2 : 0);
  }

  function getThrowRange(state) {
    return BASE_THROW_RANGE + (state.upgrades.farThrow > 0 ? 2 : 0);
  }

  function getAttackDamage(state) {
    return 1 + (state.upgrades.cinderFist > 0 ? 1 : 0);
  }

  function getOilValue(state, type) {
    return ENEMIES[type].oil + 2 * state.upgrades.oilThirst;
  }

  function getEnemyDamage(state, enemy) {
    const base = ENEMIES[enemy.type].damage;
    return Math.max(1, base - (state.upgrades.emberSkin > 0 ? 1 : 0));
  }

  // True physical light (used by enemy AI: player lantern or any lit brazier).
  function isInBrazierLight(state, x, y) {
    if (!state.board || !state.board.length) return false;
    for (let by = 1; by <= INNER_MAX; by++) {
      const row = state.board[by];
      if (!row) continue;
      for (let bx = 1; bx <= INNER_MAX; bx++) {
        if (row[bx].brazier === 'lit' && dist(x, y, bx, by) <= BRAZIER_LIGHT_RADIUS + 1e-9) {
          return true;
        }
      }
    }
    return false;
  }

  function isInLight(state, x, y) {
    return dist(x, y, state.player.x, state.player.y) <= getLightRadius(state) + 1e-9 ||
      isInBrazierLight(state, x, y);
  }

  // Line of sight via Bresenham. Walls block sight, but a wall tile can itself be seen.
  function hasLOS(state, x0, y0, x1, y1) {
    let cx = x0, cy = y0;
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    let guard = 0;
    while (guard++ < 100) {
      if (cx === x1 && cy === y1) return true;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; cx += sx; }
      if (e2 < dx) { err += dx; cy += sy; }
      if (cx === x1 && cy === y1) return true;
      if (cellAt(state, cx, cy) && state.board[cy][cx].wall) return false;
    }
    return false;
  }

  // Renderer helper: how strongly a tile is lit (0 = dark, 1 = fully lit).
  function tileLight(state, x, y) {
    const R = getLightRadius(state);
    const d = dist(x, y, state.player.x, state.player.y);
    if (d >= R + 0.45) return 0;
    if (!hasLOS(state, state.player.x, state.player.y, x, y)) return 0;
    const inner = R * 0.8;
    if (d <= inner) return 1;
    return clamp(1 - (d - inner) / (R + 0.45 - inner), 0, 1);
  }

  // Tiles the player can currently see and target (inside the light and in line of sight).
  function isLitAndSeen(state, x, y) {
    if (!inBounds(x, y)) return false;
    if (dist(x, y, state.player.x, state.player.y) > getLightRadius(state) + 1e-9) return false;
    return hasLOS(state, state.player.x, state.player.y, x, y);
  }

  // ----------------------------------------------------------------- messages

  function msg(state, text, tone) {
    state.messages.push({ text: text, tone: tone || 'info' });
    if (state.messages.length > 8) state.messages.shift();
  }

  function event(state, type, data) {
    const ev = data ? Object.assign({ type: type }, data) : { type: type };
    state.events.push(ev);
  }

  // ------------------------------------------------------------ board / floors

  function makeEmptyBoard() {
    const board = [];
    for (let y = 0; y < BOARD; y++) {
      const row = [];
      for (let x = 0; x < BOARD; x++) {
        const border = x === 0 || y === 0 || x === BOARD - 1 || y === BOARD - 1;
        row.push({
          wall: border, stairs: false, fire: 0, fireCanSpread: false, oil: 0,
          brazier: null, barrel: false, water: false
        });
      }
      board.push(row);
    }
    return board;
  }

  // Breadth-first distances from a tile. Optional blocking modes for enemy AI.
  function computeDistances(state, sx, sy, opts) {
    opts = opts || {};
    const d = [];
    for (let y = 0; y < BOARD; y++) d.push(new Array(BOARD).fill(-1));
    if (!inBounds(sx, sy)) return d;
    d[sy][sx] = 0;
    const qx = [sx], qy = [sy];
    for (let qi = 0; qi < qx.length; qi++) {
      const cx = qx[qi], cy = qy[qi];
      for (let k = 0; k < DIRS.length; k++) {
        const nx = cx + DIRS[k].x, ny = cy + DIRS[k].y;
        if (!inBounds(nx, ny) || d[ny][nx] !== -1) continue;
        const c = state.board[ny][nx];
        if (c.wall || c.brazier || c.barrel) continue;
        if (!opts.ignoreFire && c.fire > 0) continue;
        if (opts.blockEnemies && enemyAt(state, nx, ny)) continue;
        d[ny][nx] = d[cy][cx] + 1;
        qx.push(nx); qy.push(ny);
      }
    }
    return d;
  }

  function buildTrialBoard(state, floor) {
    const board = makeEmptyBoard();
    let budget = 4 + Math.floor((floor - 1) * 1.1) + randInt(state, 3);
    let guard = 0;
    while (budget > 0 && guard++ < 60) {
      const horizontal = rand(state) < 0.5;
      const len = Math.min(budget, 1 + randInt(state, 3));
      const sx = 1 + randInt(state, INNER_MAX), sy = 1 + randInt(state, INNER_MAX);
      const cells = [];
      let ok = true;
      for (let i = 0; i < len; i++) {
        const x = sx + (horizontal ? i : 0), y = sy + (horizontal ? 0 : i);
        if (x < 1 || x > INNER_MAX || y < 1 || y > INNER_MAX || board[y][x].wall) { ok = false; break; }
        cells.push([x, y]);
      }
      if (!ok) continue;
      for (let i = 0; i < cells.length; i++) board[cells[i][1]][cells[i][0]].wall = true;
      budget -= len;
    }
    return board;
  }

  function generateFloor(state, floor, initial) {
    for (let attempt = 0; attempt < 400; attempt++) {
      const board = buildTrialBoard(state, floor);
      state.board = board;
      state.enemies = [];

      // Start somewhere along the bottom of the chamber.
      const startCandidates = [];
      for (let y = BOARD - 4; y <= INNER_MAX; y++) {
        for (let x = 1; x <= INNER_MAX; x++) if (!board[y][x].wall) startCandidates.push({ x: x, y: y });
      }
      shuffle(state, startCandidates);

      let start = null, stairs = null, distMap = null, maxDist = 0;
      for (let si = 0; si < startCandidates.length; si++) {
        const s = startCandidates[si];
        const dm = computeDistances(state, s.x, s.y, {});
        let reachable = 0, totalFloor = 0, md = 0;
        for (let y = 1; y <= INNER_MAX; y++) for (let x = 1; x <= INNER_MAX; x++) {
          if (!board[y][x].wall) { totalFloor++; if (dm[y][x] >= 0) { reachable++; if (dm[y][x] > md) md = dm[y][x]; } }
        }
        if (reachable !== totalFloor || md < 7) continue;
        start = s; distMap = dm; maxDist = md;
        break;
      }
      if (!start) continue;

      // Stairs: somewhere far away, among the farthest few tiles.
      const farCells = [];
      for (let y = 1; y <= INNER_MAX; y++) for (let x = 1; x <= INNER_MAX; x++) {
        const dd = distMap[y][x];
        if (dd >= Math.max(7, maxDist - 2) && !(x === start.x && y === start.y)) farCells.push({ x: x, y: y });
      }
      if (!farCells.length) continue;
      stairs = farCells[randInt(state, farCells.length)];

      // Enemies: reachable tiles away from the start, spaced apart when possible.
      const roster = ROSTERS[floor] || ROSTERS[FLOORS];
      let positions = null;
      for (let minCheb = 2; minCheb >= 1 && !positions; minCheb--) {
        const cands = [];
        for (let y = 1; y <= INNER_MAX; y++) for (let x = 1; x <= INNER_MAX; x++) {
          if (board[y][x].wall) continue;
          if (x === start.x && y === start.y) continue;
          if (x === stairs.x && y === stairs.y) continue;
          if (distMap[y][x] < 4) continue;
          cands.push({ x: x, y: y });
        }
        shuffle(state, cands);
        const chosen = [];
        for (let i = 0; i < cands.length && chosen.length < roster.length; i++) {
          const c = cands[i];
          let ok = true;
          for (let j = 0; j < chosen.length; j++) {
            if (Math.max(Math.abs(chosen[j].x - c.x), Math.abs(chosen[j].y - c.y)) < minCheb) { ok = false; break; }
          }
          if (ok) chosen.push(c);
        }
        if (chosen.length === roster.length) positions = chosen;
      }
      if (!positions) continue;

      // Place interactive terrain features: braziers, oil barrels, shallow water.
      const isOccupiedByEnemy = function (x, y) {
        for (let i = 0; i < positions.length; i++) if (positions[i].x === x && positions[i].y === y) return true;
        return false;
      };
      const featurePool = [];
      for (let y = 1; y <= INNER_MAX; y++) for (let x = 1; x <= INNER_MAX; x++) {
        if (board[y][x].wall) continue;
        if (x === start.x && y === start.y) continue;
        if (x === stairs.x && y === stairs.y) continue;
        if (isOccupiedByEnemy(x, y)) continue;
        featurePool.push({ x: x, y: y, d: distMap[y][x] });
      }
      shuffle(state, featurePool);

      const usedFeatures = [];
      const canPlaceSolid = function (p) {
        if (p.d < 2) return false;
        for (let i = 0; i < usedFeatures.length; i++) {
          if (Math.abs(usedFeatures[i].x - p.x) + Math.abs(usedFeatures[i].y - p.y) < 2) return false;
        }
        return true;
      };

      // Braziers (1 on floor 1, 2 on floors 2+)
      const brazierTarget = floor === 1 ? 1 : 2;
      let braziersPlaced = 0;
      for (let i = 0; i < featurePool.length && braziersPlaced < brazierTarget; i++) {
        const p = featurePool[i];
        if (!canPlaceSolid(p)) continue;
        board[p.y][p.x].brazier = 'off';
        usedFeatures.push(p);
        braziersPlaced++;
      }

      // Oil barrels (1 on floor 1, 2 on floors 3+)
      const barrelTarget = floor >= 3 ? 2 : 1;
      let barrelsPlaced = 0;
      for (let i = 0; i < featurePool.length && barrelsPlaced < barrelTarget; i++) {
        const p = featurePool[i];
        const c = board[p.y][p.x];
        if (c.brazier || !canPlaceSolid(p)) continue;
        c.barrel = true;
        usedFeatures.push(p);
        barrelsPlaced++;
      }

      // Check that solid features (braziers/barrels) did not disconnect any walkable tile.
      const isSolidBlock = function (c) { return c.wall || c.brazier || c.barrel; };
      const reachCheck = [];
      for (let y = 0; y < BOARD; y++) reachCheck.push(new Array(BOARD).fill(false));
      const qx = [start.x], qy = [start.y];
      reachCheck[start.y][start.x] = true;
      let reachedCount = 1;
      for (let qi = 0; qi < qx.length; qi++) {
        const cx = qx[qi], cy = qy[qi];
        for (let k = 0; k < DIRS.length; k++) {
          const nx = cx + DIRS[k].x, ny = cy + DIRS[k].y;
          if (!inBounds(nx, ny) || reachCheck[ny][nx] || isSolidBlock(board[ny][nx])) continue;
          reachCheck[ny][nx] = true;
          reachedCount++;
          qx.push(nx); qy.push(ny);
        }
      }
      let walkableCount = 0;
      for (let y = 1; y <= INNER_MAX; y++) for (let x = 1; x <= INNER_MAX; x++) {
        if (!isSolidBlock(board[y][x])) walkableCount++;
      }
      if (reachedCount !== walkableCount) continue;

      // Shallow water / damp stone (floor 2+)
      if (floor >= 2) {
        const waterTarget = Math.min(5, 1 + floor);
        let waterPlaced = 0;
        for (let i = 0; i < featurePool.length && waterPlaced < waterTarget; i++) {
          const p = featurePool[i];
          const c = board[p.y][p.x];
          if (c.brazier || c.barrel) continue;
          c.water = true;
          waterPlaced++;
        }
      }

      // Commit the floor.
      board[stairs.y][stairs.x].stairs = true;
      state.floor = floor;
      state.player.x = start.x; state.player.y = start.y;
      state.player.facing = { x: 0, y: -1 };
      state.aim = null;
      state.turn = 0;
      state.enemies = [];
      for (let i = 0; i < roster.length; i++) {
        const type = roster[i];
        const pos = positions[i];
        const def = ENEMIES[type];
        state.enemies.push({
          id: state.nextEnemyId++, type: type, x: pos.x, y: pos.y,
          hp: def.hp, maxHp: def.hp
        });
      }
      state.messages = [];
      msg(state, FLOOR_INTROS[floor] || '', 'flavor');
      if (floor === 1) msg(state, 'Find the stairs. Every step burns 1 fuel.', 'hint');
      state.events = [];
      return true;
    }
    throw new Error('Could not generate floor ' + floor);
  }

  // ----------------------------------------------------------------- new run

  function freshUpgrades() {
    const u = {};
    for (let i = 0; i < UPGRADE_ORDER.length; i++) u[UPGRADE_ORDER[i]] = 0;
    return u;
  }

  function startRun(opts) {
    opts = opts || {};
    let seed = opts.seed;
    if (seed === undefined || seed === null) seed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
    seed = seed >>> 0;
    if (seed === 0) seed = 0x9E3779B9;
    const state = {
      rngState: seed,
      phase: 'playing',
      floor: 1,
      maxFloors: FLOORS,
      fuel: START_MAX_FUEL,
      maxFuel: START_MAX_FUEL,
      upgrades: freshUpgrades(),
      board: [],
      enemies: [],
      player: { x: 4, y: 6, facing: { x: 0, y: -1 } },
      aim: null,
      turn: 0,
      nextEnemyId: 1,
      upgradeChoices: [],
      messages: [],
      events: [],
      stats: {
        kills: 0, fireKills: 0, oilCollected: 0, oilBurned: 0, thrown: 0,
        steps: 0, damage: 0, burns: 0, descents: 0, upgradesTaken: 0
      }
    };
    generateFloor(state, 1, true);
    if (state.fuel <= 0) state.fuel = 1;
    return state;
  }

  // ------------------------------------------------------------- fuel / death

  function spendFuel(state, amount) {
    state.fuel = Math.max(0, state.fuel - amount);
  }

  function die(state, cause) {
    if (state.phase === 'gameover' || state.phase === 'victory') return;
    state.fuel = 0;
    state.phase = 'gameover';
    state.aim = null;
    state.deathCause = cause || 'dark';
    event(state, 'death', { cause: state.deathCause });
    msg(state, 'Your lantern gutters out.', 'danger');
  }

  function extinguishCell(state, x, y, announce) {
    const cell = state.board[y][x];
    if (!cell || cell.fire <= 0) return;
    cell.fire = 0;
    cell.fireCanSpread = false;
    event(state, 'steam', { x: x, y: y });
    if (announce) msg(state, 'The slime smothers the flame.', 'muted');
  }

  function igniteTile(state, x, y, canSpread) {
    if (!inBounds(x, y)) return false;
    const c = state.board[y][x];
    if (c.wall || c.stairs || c.water || c.brazier === 'lit') return false;
    if (c.brazier === 'off') {
      c.brazier = 'lit';
      event(state, 'brazierLit', { x: x, y: y });
      return true;
    }
    if (c.barrel) {
      detonateBarrel(state, x, y);
      return true;
    }
    c.fire = getFireTurns(state);
    c.fireCanSpread = !!canSpread;
    event(state, 'fire', { x: x, y: y, turns: c.fire });
    return true;
  }

  function detonateBarrel(state, x, y) {
    const cell = state.board[y][x];
    if (!cell.barrel) return;
    cell.barrel = false;
    cell.fire = getFireTurns(state);
    cell.fireCanSpread = true;
    event(state, 'barrelBoom', { x: x, y: y });
    msg(state, 'The oil barrel erupts in a wave of flame!', 'fire');
    for (let k = 0; k < DIRS.length; k++) {
      const nx = x + DIRS[k].x, ny = y + DIRS[k].y;
      if (!inBounds(nx, ny)) continue;
      if (nx === state.player.x && ny === state.player.y) continue;
      const nc = state.board[ny][nx];
      if (nc.wall || nc.stairs || nc.water) continue;
      if (nc.brazier === 'off') {
        nc.brazier = 'lit';
        event(state, 'brazierLit', { x: nx, y: ny });
      } else if (nc.barrel) {
        detonateBarrel(state, nx, ny);
      } else if (!nc.brazier) {
        nc.fire = getFireTurns(state);
        nc.fireCanSpread = false;
        event(state, 'fire', { x: nx, y: ny, turns: nc.fire });
      }
    }
  }

  function killEnemy(state, enemy, cause) {
    const idx = state.enemies.indexOf(enemy);
    if (idx === -1) return;
    state.enemies.splice(idx, 1);
    const def = ENEMIES[enemy.type];
    const name = def.name.toLowerCase();
    const cell = state.board[enemy.y][enemy.x];
    state.stats.kills++;
    event(state, 'enemyDied', { x: enemy.x, y: enemy.y, etype: enemy.type, cause: cause });
    if (cause === 'fire') {
      state.stats.fireKills++;
      msg(state, 'The ' + name + ' is engulfed. Its oil burns away.', 'fire');
    } else if (cell.fire > 0) {
      msg(state, 'The ' + name + ' falls. Its oil is lost to the flames.', 'info');
    } else if (enemy.type === 'spore') {
      msg(state, 'The spore bursts, coating nearby stone in oil.', 'good');
    } else {
      msg(state, 'The ' + name + ' falls. Oil spills.', 'good');
    }
    if (enemy.type === 'spore') {
      if (cause === 'fire') {
        event(state, 'sporeBoom', { x: enemy.x, y: enemy.y });
        msg(state, 'The burning spore ignites the surrounding floor!', 'fire');
        for (let k = 0; k < DIRS.length; k++) {
          const nx = enemy.x + DIRS[k].x, ny = enemy.y + DIRS[k].y;
          if (!inBounds(nx, ny)) continue;
          if (nx === state.player.x && ny === state.player.y) continue;
          const nc = state.board[ny][nx];
          if (nc.wall || nc.stairs || nc.water || nc.brazier === 'lit') continue;
          igniteTile(state, nx, ny, false);
        }
      } else if (cell.fire > 0) {
        state.stats.oilBurned++;
        event(state, 'oilBurned', { x: enemy.x, y: enemy.y });
      } else {
        const amount = getOilValue(state, enemy.type);
        cell.oil += amount;
        event(state, 'oilDrop', { x: enemy.x, y: enemy.y, amount: amount });
        const adj = [];
        for (let k = 0; k < DIRS.length; k++) {
          const nx = enemy.x + DIRS[k].x, ny = enemy.y + DIRS[k].y;
          if (!inBounds(nx, ny)) continue;
          const nc = state.board[ny][nx];
          if (nc.wall || nc.brazier || nc.barrel || nc.water || nc.fire > 0 || nc.stairs) continue;
          adj.push({ x: nx, y: ny });
        }
        shuffle(state, adj);
        for (let i = 0; i < Math.min(2, adj.length); i++) {
          state.board[adj[i].y][adj[i].x].oil += 2;
          event(state, 'oilDrop', { x: adj[i].x, y: adj[i].y, amount: 2 });
        }
      }
      return;
    }
    if (cell.fire > 0) {
      state.stats.oilBurned++;
      event(state, 'oilBurned', { x: enemy.x, y: enemy.y });
    } else {
      const amount = getOilValue(state, enemy.type);
      cell.oil += amount;
      event(state, 'oilDrop', { x: enemy.x, y: enemy.y, amount: amount });
    }
  }

  // ------------------------------------------------------------- enemy phase

  const ATTACK_VERBS = {
    moth: 'sears', rat: 'bites', slime: 'clings to',
    stalker: 'slashes', spore: 'bursts against', warden: 'strikes'
  };

  function enemyAttack(state, e) {
    const def = ENEMIES[e.type];
    const dmg = getEnemyDamage(state, e);
    spendFuel(state, dmg);
    state.stats.damage += dmg;
    event(state, 'playerHit', { etype: e.type, dmg: dmg, x: state.player.x, y: state.player.y });
    msg(state, 'The ' + def.name.toLowerCase() + ' ' + ATTACK_VERBS[e.type] + ' you. -' + dmg + ' fuel.', 'danger');
    if (state.fuel <= 0) die(state, e.type);
  }

  function moveEnemy(state, e, nx, ny) {
    e.x = nx; e.y = ny;
    event(state, 'enemyMove', { id: e.id, etype: e.type, x: nx, y: ny });
    const cell = state.board[ny][nx];
    if (e.type === 'slime' && cell.fire > 0) extinguishCell(state, nx, ny, true);
  }

  function stepTowardPlayer(state, e) {
    const ignoreFire = e.type === 'slime';
    const dm = computeDistances(state, state.player.x, state.player.y, { ignoreFire: ignoreFire, blockEnemies: true });
    let bestD = Infinity, best = [];
    for (let k = 0; k < DIRS.length; k++) {
      const nx = e.x + DIRS[k].x, ny = e.y + DIRS[k].y;
      if (!inBounds(nx, ny)) continue;
      const c = state.board[ny][nx];
      if (c.wall || c.brazier || c.barrel) continue;
      if (!ignoreFire && c.fire > 0) continue;
      if (nx === state.player.x && ny === state.player.y) continue;
      if (enemyAt(state, nx, ny)) continue;
      const dd = dm[ny][nx];
      if (dd < 0) continue;
      if (dd < bestD) { bestD = dd; best = [{ x: nx, y: ny }]; }
      else if (dd === bestD) { best.push({ x: nx, y: ny }); }
    }
    if (!best.length) return false;
    const pick = best[randInt(state, best.length)];
    moveEnemy(state, e, pick.x, pick.y);
    return true;
  }

  function wanderEnemy(state, e) {
    const options = [];
    for (let k = 0; k < DIRS.length; k++) {
      const nx = e.x + DIRS[k].x, ny = e.y + DIRS[k].y;
      if (!inBounds(nx, ny)) continue;
      const c = state.board[ny][nx];
      if (c.wall || c.brazier || c.barrel || c.fire > 0) continue;
      if (nx === state.player.x && ny === state.player.y) continue;
      if (enemyAt(state, nx, ny)) continue;
      options.push({ x: nx, y: ny });
    }
    if (!options.length || rand(state) > 0.65) { event(state, 'mothIdle', { id: e.id }); return; }
    const pick = options[randInt(state, options.length)];
    moveEnemy(state, e, pick.x, pick.y);
  }

  function adjacentToPlayer(state, e) {
    return Math.abs(e.x - state.player.x) + Math.abs(e.y - state.player.y) === 1;
  }

  function enemyAct(state, e) {
    if (state.phase !== 'playing' || state.enemies.indexOf(e) === -1) return;
    if (e.type === 'stalker' && isInLight(state, e.x, e.y)) return;
    if (adjacentToPlayer(state, e)) { enemyAttack(state, e); return; }

    if (e.type === 'moth') {
      if (isInLight(state, e.x, e.y)) stepTowardPlayer(state, e);
      else wanderEnemy(state, e);
      return;
    }

    if (e.type === 'slime') {
      // Slimes smother adjacent fire before doing anything else.
      const burning = [];
      for (let k = 0; k < DIRS.length; k++) {
        const nx = e.x + DIRS[k].x, ny = e.y + DIRS[k].y;
        if (!inBounds(nx, ny)) continue;
        if (state.board[ny][nx].fire > 0) burning.push({ x: nx, y: ny });
      }
      if (burning.length) {
        const pick = burning[randInt(state, burning.length)];
        moveEnemy(state, e, pick.x, pick.y); // moveEnemy extinguishes the tile
        return;
      }
      stepTowardPlayer(state, e);
      return;
    }

    if (e.type === 'warden') {
      // Hollow Warden snuffs any adjacent lit brazier before chasing.
      const lit = [];
      for (let k = 0; k < DIRS.length; k++) {
        const nx = e.x + DIRS[k].x, ny = e.y + DIRS[k].y;
        if (!inBounds(nx, ny)) continue;
        if (state.board[ny][nx].brazier === 'lit') lit.push({ x: nx, y: ny });
      }
      if (lit.length) {
        const pick = lit[randInt(state, lit.length)];
        state.board[pick.y][pick.x].brazier = 'off';
        event(state, 'steam', { x: pick.x, y: pick.y });
        msg(state, 'The Hollow Warden snuffs a brazier!', 'danger');
        return;
      }
      stepTowardPlayer(state, e);
      return;
    }

    // Rat, stalker, spore: a single action; the caller decides how many actions it gets.
    stepTowardPlayer(state, e);
  }

  function searEnemies(state) {
    const list = state.enemies.slice();
    for (let i = 0; i < list.length; i++) {
      if (state.phase !== 'playing') break;
      const e = list[i];
      if (state.enemies.indexOf(e) === -1) continue;
      const cell = state.board[e.y][e.x];
      if (cell.fire <= 0) continue;
      if (e.type === 'slime') { extinguishCell(state, e.x, e.y, true); continue; }
      e.hp -= FIRE_DAMAGE;
      event(state, 'sear', { id: e.id, etype: e.type, x: e.x, y: e.y, dmg: FIRE_DAMAGE });
      if (e.hp <= 0) killEnemy(state, e, 'fire');
    }
  }

  function runEnemyPhase(state) {
    searEnemies(state);
    if (state.phase !== 'playing') return;
    const list = state.enemies.slice();
    for (let i = 0; i < list.length; i++) {
      if (state.phase !== 'playing') break;
      const e = list[i];
      if (state.enemies.indexOf(e) === -1) continue;
      if (e.type === 'rat') {
        // Rats get two actions when their turn begins in darkness, one in the light.
        const actions = isInLight(state, e.x, e.y) ? 1 : 2;
        for (let a = 0; a < actions; a++) {
          if (state.phase !== 'playing' || state.enemies.indexOf(e) === -1) break;
          enemyAct(state, e);
        }
      } else if (e.type === 'stalker') {
        // Stalkers freeze completely in light; lunge two tiles in darkness.
        if (!isInLight(state, e.x, e.y)) {
          for (let a = 0; a < 2; a++) {
            if (state.phase !== 'playing' || state.enemies.indexOf(e) === -1) break;
            if (isInLight(state, e.x, e.y)) break;
            enemyAct(state, e);
          }
        }
      } else {
        enemyAct(state, e);
      }
    }
  }

  // ---------------------------------------------------------- end of the round

  function spreadWildfire(state, x, y) {
    const px = state.player.x, py = state.player.y;
    const cands = [];
    for (let k = 0; k < DIRS.length; k++) {
      const nx = x + DIRS[k].x, ny = y + DIRS[k].y;
      if (!inBounds(nx, ny)) continue;
      const c = state.board[ny][nx];
      if (c.wall || c.stairs || c.fire > 0 || c.water || c.brazier || c.barrel) continue;
      if (nx === px && ny === py) continue;
      const occ = enemyAt(state, nx, ny);
      if (occ && occ.type === 'slime') continue;
      cands.push({ x: nx, y: ny, enemy: !!occ });
    }
    if (!cands.length) return;
    // Leap onto a creature if possible, otherwise to any neighbouring tile.
    const withEnemy = cands.filter(function (c) { return c.enemy; });
    const pool = withEnemy.length ? withEnemy : cands;
    const pick = pool[randInt(state, pool.length)];
    const cell = state.board[pick.y][pick.x];
    cell.fire = getFireTurns(state);
    cell.fireCanSpread = false;
    event(state, 'fireSpread', { fromX: x, fromY: y, x: pick.x, y: pick.y });
    msg(state, 'The dying flame leaps to a nearby tile.', 'fire');
  }

  function runEndOfRound(state) {
    // 1. Spilled oil on burning tiles is drunk by the flames.
    for (let y = 1; y <= INNER_MAX; y++) for (let x = 1; x <= INNER_MAX; x++) {
      const c = state.board[y][x];
      if (c.fire > 0 && c.oil > 0) {
        event(state, 'oilBurned', { x: x, y: y, amount: c.oil });
        state.stats.oilBurned += c.oil;
        c.oil = 0;
        msg(state, 'Flames drink the spilled oil.', 'muted');
      }
    }
    // 2. Tick fires down. Original fires may leap once with Wildfire.
    const expiring = [];
    for (let y = 1; y <= INNER_MAX; y++) for (let x = 1; x <= INNER_MAX; x++) {
      const c = state.board[y][x];
      if (c.fire > 0) {
        c.fire--;
        if (c.fire === 0) {
          if (c.fireCanSpread) expiring.push({ x: x, y: y });
          c.fireCanSpread = false;
          event(state, 'fireOut', { x: x, y: y });
        }
      }
    }
    if (state.upgrades.wildfire > 0) {
      for (let i = 0; i < expiring.length; i++) spreadWildfire(state, expiring[i].x, expiring[i].y);
    }
  }

  function returnToStairsOrContinue(state) {
    if (state.phase !== 'playing') return;
    const here = state.board[state.player.y][state.player.x];
    if (here.stairs) descend(state);
  }

  function resolveAfterPlayerAction(state) {
    state.turn++;
    runEnemyPhase(state);
    if (state.phase !== 'playing') return;
    runEndOfRound(state);
    if (state.phase !== 'playing') return;
    returnToStairsOrContinue(state);
  }

  // ----------------------------------------------------------- player actions

  function beginAction(state) { state.events = []; }

  function pickUpOil(state, cell, x, y) {
    const raw = cell.oil;
    cell.oil = 0;
    const before = state.fuel;
    state.fuel = Math.min(state.maxFuel, state.fuel + raw);
    const gained = state.fuel - before;
    state.stats.oilCollected += gained;
    if (gained > 0) {
      event(state, 'oil', { x: x, y: y, amount: gained, raw: raw });
      msg(state, 'You gather ' + gained + ' fuel from the oil.', 'good');
    } else {
      event(state, 'oilFull', { x: x, y: y });
      msg(state, 'Oil slicks your boots, but your lantern is already full.', 'muted');
    }
  }

  function playerMove(state, dx, dy) {
    if (state.phase !== 'playing') return false;
    beginAction(state);
    if (state.aim) { state.aim = null; event(state, 'aimCancel'); }
    if (Math.abs(dx) + Math.abs(dy) !== 1) return false;
    const p = state.player;
    const tx = p.x + dx, ty = p.y + dy;
    if (!inBounds(tx, ty) || state.board[ty][tx].wall) {
      event(state, 'invalid', { reason: 'wall' });
      msg(state, 'Cold stone blocks the way.', 'muted');
      return false;
    }
    p.facing = { x: dx, y: dy };
    const targetCell = state.board[ty][tx];

    // Interactive terrain: unlit brazier
    if (targetCell.brazier === 'off') {
      spendFuel(state, BRAZIER_COST);
      targetCell.brazier = 'lit';
      event(state, 'brazierLit', { x: tx, y: ty });
      msg(state, 'You ignite the brazier. Its light holds the dark back. (-' + BRAZIER_COST + ' fuel)', 'fire');
      if (state.fuel <= 0) { die(state, 'gutter'); return true; }
      resolveAfterPlayerAction(state);
      return true;
    }
    if (targetCell.brazier === 'lit') {
      event(state, 'invalid', { reason: 'brazier' });
      msg(state, 'The brazier already burns bright.', 'muted');
      return false;
    }

    // Interactive terrain: oil barrel
    if (targetCell.barrel) {
      spendFuel(state, 1);
      targetCell.barrel = false;
      const spilled = BARREL_OIL + 2 * state.upgrades.oilThirst;
      targetCell.oil += spilled;
      event(state, 'barrelBreak', { x: tx, y: ty, amount: spilled });
      msg(state, 'You crack the barrel open. ' + spilled + ' oil spills out.', 'good');
      if (state.fuel <= 0) { die(state, 'gutter'); return true; }
      resolveAfterPlayerAction(state);
      return true;
    }

    const enemy = enemyAt(state, tx, ty);
    spendFuel(state, 1);

    if (enemy) {
      const dmg = getAttackDamage(state);
      enemy.hp -= dmg;
      event(state, 'playerAttack', { id: enemy.id, x: tx, y: ty, etype: enemy.type, dmg: dmg });
      if (enemy.hp <= 0) {
        killEnemy(state, enemy, 'melee');
      } else {
        msg(state, 'You strike the ' + ENEMIES[enemy.type].name.toLowerCase() + '. (' + enemy.hp + '/' + enemy.maxHp + ' left)', 'info');
      }
      if (state.fuel <= 0) { die(state, 'gutter'); return true; }
      resolveAfterPlayerAction(state);
      return true;
    }

    p.x = tx; p.y = ty;
    state.stats.steps++;
    event(state, 'step', { x: tx, y: ty, water: !!targetCell.water });
    const cell = state.board[ty][tx];
    let burned = false;
    if (cell.fire > 0) {
      burned = true;
      spendFuel(state, BURN_DAMAGE);
      state.stats.damage += BURN_DAMAGE;
      state.stats.burns += BURN_DAMAGE;
      event(state, 'playerBurn', { x: tx, y: ty, dmg: BURN_DAMAGE });
      msg(state, 'You step into the flames. -' + BURN_DAMAGE + ' fuel.', 'danger');
    }
    if (cell.oil > 0) pickUpOil(state, cell, tx, ty);
    if (state.fuel <= 0) { die(state, burned ? 'burn' : 'gutter'); return true; }
    resolveAfterPlayerAction(state);
    return true;
  }

  function playerWait(state) {
    if (state.phase !== 'playing') return false;
    beginAction(state);
    if (state.aim) { state.aim = null; event(state, 'aimCancel'); }
    spendFuel(state, 1);
    event(state, 'wait');
    if (state.fuel <= 0) { die(state, 'gutter'); return true; }
    resolveAfterPlayerAction(state);
    return true;
  }

  // ------------------------------------------------------------------ aiming

  function isAimable(state, x, y) {
    if (state.phase !== 'playing') return false;
    if (!inBounds(x, y)) return false;
    const c = state.board[y][x];
    if (c.wall || c.stairs || c.fire > 0 || c.water || c.brazier === 'lit') return false;
    const px = state.player.x, py = state.player.y;
    if (x === px && y === py) return false;
    if (state.fuel - getFireCost(state) <= 0) return false;
    if (dist(x, y, px, py) > getThrowRange(state) + 1e-9) return false;
    return isLitAndSeen(state, x, y);
  }

  function getAimableTiles(state) {
    const out = [];
    for (let y = 0; y < BOARD; y++) for (let x = 0; x < BOARD; x++) {
      if (isAimable(state, x, y)) out.push({ x: x, y: y });
    }
    return out;
  }

  function openAim(state, preferred) {
    if (state.phase !== 'playing') return false;
    beginAction(state);
    const valid = getAimableTiles(state);
    if (!valid.length) {
      event(state, 'invalid', { reason: 'aim' });
      if (state.fuel - getFireCost(state) <= 0) msg(state, 'You cannot spare the fuel to throw.', 'muted');
      else msg(state, 'Nothing in reach can catch fire.', 'muted');
      return false;
    }
    let target = null;
    if (preferred) {
      for (let i = 0; i < valid.length; i++) if (valid[i].x === preferred.x && valid[i].y === preferred.y) target = valid[i];
    }
    const p = state.player;
    if (!target) {
      // 1. Nearest enemy in range.
      const foes = valid.filter(function (c) { const e = enemyAt(state, c.x, c.y); return e && e.type !== 'slime'; });
      if (foes.length) {
        foes.sort(function (a, b) { return dist(a.x, a.y, p.x, p.y) - dist(b.x, b.y, p.x, p.y); });
        target = foes[0];
      }
    }
    if (!target) {
      // 2. Farthest aimable tile along the direction you are facing.
      const fx = p.facing.x, fy = p.facing.y;
      let bestAlong = 0;
      for (let i = 0; i < valid.length; i++) {
        const c = valid[i];
        if (fx !== 0 && c.y !== p.y) continue;
        if (fy !== 0 && c.x !== p.x) continue;
        const along = (c.x - p.x) * fx + (c.y - p.y) * fy;
        if (along > bestAlong) { bestAlong = along; target = c; }
      }
    }
    if (!target) {
      // 3. Any tile, preferring farther ones so a stray confirm is not wasted up close.
      const sorted = valid.slice().sort(function (a, b) { return dist(b.x, b.y, p.x, p.y) - dist(a.x, a.y, p.x, p.y); });
      target = sorted[0];
    }
    state.aim = { x: target.x, y: target.y };
    event(state, 'aimOpen', { x: target.x, y: target.y });
    return true;
  }

  function moveAim(state, dx, dy) {
    if (state.phase !== 'playing' || !state.aim) return false;
    if (Math.abs(dx) + Math.abs(dy) !== 1) return false;
    const valid = getAimableTiles(state);
    if (!valid.length) { state.aim = null; return false; }
    const cur = state.aim;
    let best = null, bestScore = -Infinity;
    for (let i = 0; i < valid.length; i++) {
      const c = valid[i];
      const vx = c.x - cur.x, vy = c.y - cur.y;
      if (vx === 0 && vy === 0) continue;
      const dot = vx * dx + vy * dy;
      if (dot <= 0) continue;
      const perp = Math.abs(dx * vy - dy * vx);
      const manh = Math.abs(vx) + Math.abs(vy);
      const score = dot * 100 - perp * 45 - manh * 2;
      if (score > bestScore) { bestScore = score; best = c; }
    }
    if (best) {
      state.aim = { x: best.x, y: best.y };
      event(state, 'aimMove', { x: best.x, y: best.y });
      return true;
    }
    return false;
  }

  function cancelAim(state) {
    if (state.phase !== 'playing' || !state.aim) return false;
    beginAction(state);
    state.aim = null;
    event(state, 'aimCancel');
    return true;
  }

  function throwAt(state, x, y) {
    if (state.phase !== 'playing') return false;
    beginAction(state);
    state.aim = null;
    if (!isAimable(state, x, y)) {
      const noFuel = state.fuel - getFireCost(state) <= 0;
      event(state, 'invalid', { reason: noFuel ? 'fuel' : 'target' });
      msg(state, noFuel ? 'You cannot spare the fuel to throw.' : 'You cannot throw there.', 'muted');
      return false;
    }
    const p = state.player;
    const cost = getFireCost(state);
    spendFuel(state, cost);
    state.stats.thrown += cost;
    p.facing = { x: Math.sign(x - p.x), y: Math.sign(y - p.y) };
    event(state, 'throw', { x: x, y: y, cost: cost });
    const cell = state.board[y][x];
    const occ = enemyAt(state, x, y);
    if (cell.brazier === 'off') {
      cell.brazier = 'lit';
      event(state, 'brazierLit', { x: x, y: y });
      msg(state, 'You spark the brazier from afar. (-' + cost + ' fuel)', 'fire');
    } else if (cell.barrel) {
      detonateBarrel(state, x, y);
    } else if (occ && occ.type === 'slime') {
      // Slimes smother the flame the instant it touches them.
      event(state, 'steam', { x: x, y: y });
      msg(state, 'The slime smothers the flame before it can catch.', 'muted');
    } else {
      cell.fire = getFireTurns(state);
      cell.fireCanSpread = true;
      event(state, 'fire', { x: x, y: y, turns: cell.fire });
      let text = 'You hurl a mouthful of fuel. The tile erupts. (-' + cost + ' fuel)';
      if (occ) text = 'Fire catches the ' + ENEMIES[occ.type].name.toLowerCase() + '! (-' + cost + ' fuel)';
      msg(state, text, 'fire');
    }
    resolveAfterPlayerAction(state);
    return true;
  }

  function confirmThrow(state) {
    if (state.phase !== 'playing') return false;
    if (!state.aim) return false;
    return throwAt(state, state.aim.x, state.aim.y);
  }

  // -------------------------------------------------------- floors & upgrades

  function pickUpgradeChoices(state) {
    const avail = UPGRADE_ORDER.filter(function (id) { return state.upgrades[id] < UPGRADES[id].max; });
    shuffle(state, avail);
    const choices = avail.slice(0, 3);
    // Safety net: never offer fewer than three cards.
    const fallback = ['deepWell', 'keenSight', 'oilThirst'];
    for (let i = 0; i < fallback.length && choices.length < 3; i++) {
      if (choices.indexOf(fallback[i]) === -1) choices.push(fallback[i]);
    }
    return choices;
  }

  function descend(state) {
    state.aim = null;
    state.stats.descents++;
    event(state, 'descend');
    if (state.floor >= state.maxFloors) {
      state.phase = 'victory';
      event(state, 'victory');
      msg(state, 'Dawn spills down the stairwell. You climb out, still burning.', 'good');
      return;
    }
    state.phase = 'upgrade';
    state.upgradeChoices = pickUpgradeChoices(state);
    msg(state, 'The stairs sink deeper. Choose what the flame becomes.', 'good');
  }

  function applyUpgrade(state, id) {
    const def = UPGRADES[id];
    if (!def) return false;
    state.upgrades[id] = Math.min(def.max, state.upgrades[id] + 1);
    if (id === 'deepWell') {
      state.maxFuel += 6;
      state.fuel = Math.min(state.maxFuel, state.fuel + 6);
    }
    return true;
  }

  function chooseUpgrade(state, id) {
    if (state.phase !== 'upgrade') return false;
    if (state.upgradeChoices.indexOf(id) === -1) return false;
    applyUpgrade(state, id);
    state.stats.upgradesTaken++;
    state.upgradeChoices = [];
    generateFloor(state, state.floor + 1, false);
    state.phase = 'playing';
    event(state, 'upgrade', { id: id });
    msg(state, 'Boon gained: ' + UPGRADES[id].name + '.', 'boon');
    return true;
  }

  // ------------------------------------------------------------------ exports

  const API = {
    BOARD: BOARD, INNER_MAX: INNER_MAX, FLOORS: FLOORS, START_MAX_FUEL: START_MAX_FUEL,
    BASE_FIRE_COST: BASE_FIRE_COST, BURN_DAMAGE: BURN_DAMAGE, FIRE_DAMAGE: FIRE_DAMAGE,
    BRAZIER_LIGHT_RADIUS: BRAZIER_LIGHT_RADIUS, BRAZIER_COST: BRAZIER_COST, BARREL_OIL: BARREL_OIL,
    UPGRADE_ORDER: UPGRADE_ORDER, UPGRADES: UPGRADES, ENEMIES: ENEMIES, ROSTERS: ROSTERS,
    DIRS: DIRS, FLOOR_INTROS: FLOOR_INTROS,
    startRun: startRun,
    playerMove: playerMove, playerWait: playerWait, throwAt: throwAt, confirmThrow: confirmThrow,
    openAim: openAim, moveAim: moveAim, cancelAim: cancelAim, chooseUpgrade: chooseUpgrade,
    getLightRadius: getLightRadius, getFireCost: getFireCost, getFireTurns: getFireTurns,
    getThrowRange: getThrowRange, getAttackDamage: getAttackDamage, getOilValue: getOilValue,
    getEnemyDamage: getEnemyDamage, isInLight: isInLight, isInBrazierLight: isInBrazierLight,
    isLitAndSeen: isLitAndSeen,
    tileLight: tileLight, hasLOS: hasLOS, isAimable: isAimable, getAimableTiles: getAimableTiles,
    enemyAt: enemyAt, cellAt: cellAt, inBounds: inBounds, dist: dist,
    computeDistances: computeDistances, applyUpgrade: applyUpgrade, rand: rand
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  global.LLEngine = API;
})(typeof window !== 'undefined' ? window : globalThis);
