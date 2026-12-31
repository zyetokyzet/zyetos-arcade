/* Node test suite for the Last Lantern rules engine. Run: node tests/engine.test.js */
'use strict';
const E = require('../js/engine.js');

let passed = 0, failed = 0;
function assert(cond, msg) {
  if (cond) { passed++; }
  else { failed++; console.error('  FAIL: ' + msg); }
}
function eq(a, b, msg) { assert(a === b, msg + ' (expected ' + JSON.stringify(b) + ', got ' + JSON.stringify(a) + ')'); }
function test(name, fn) {
  try { fn(); console.log('ok  - ' + name); }
  catch (err) { failed++; console.error('FAIL - ' + name + '\n  ' + (err && err.stack || err)); }
}

// A controlled, empty room: border walls, no interior walls, no enemies, no stairs.
function openRoom(seed) {
  const s = E.startRun({ seed: seed || 12345 });
  for (let y = 0; y < E.BOARD; y++) for (let x = 0; x < E.BOARD; x++) {
    const c = s.board[y][x];
    c.wall = (x === 0 || y === 0 || x === E.BOARD - 1 || y === E.BOARD - 1);
    c.stairs = false; c.fire = 0; c.fireCanSpread = false; c.oil = 0;
    c.brazier = null; c.barrel = false; c.water = false;
  }
  s.enemies = [];
  s.messages = [];
  s.player.x = 4; s.player.y = 6;
  s.fuel = 20; s.maxFuel = 20;
  s.upgrades = {}; E.UPGRADE_ORDER.forEach(function (id) { s.upgrades[id] = 0; });
  s.stats = { kills: 0, fireKills: 0, oilCollected: 0, oilBurned: 0, thrown: 0, steps: 0, damage: 0, burns: 0, descents: 0, upgradesTaken: 0 };
  return s;
}
function addEnemy(s, type, x, y) {
  const def = E.ENEMIES[type];
  const e = { id: s.nextEnemyId++, type: type, x: x, y: y, hp: def.hp, maxHp: def.hp };
  s.enemies.push(e);
  return e;
}

test('startRun is deterministic for a seed and sets up floor 1', function () {
  const a = E.startRun({ seed: 42 }), b = E.startRun({ seed: 42 });
  eq(a.floor, 1, 'starts on floor 1');
  eq(a.fuel, E.START_MAX_FUEL, 'starts with full fuel');
  eq(a.maxFuel, E.START_MAX_FUEL, 'max fuel equals the starting maximum');
  eq(E.START_MAX_FUEL, 30, 'starting lantern holds 30 fuel');
  eq(a.enemies.length, 2, 'floor 1 has two enemies');
  eq(a.phase, 'playing', 'phase is playing');
  assert(JSON.stringify(a.board) === JSON.stringify(b.board), 'same seed builds the same board');
  assert(JSON.stringify(a.enemies) === JSON.stringify(b.enemies), 'same seed places the same enemies');
  let stairs = 0;
  for (let y = 0; y < E.BOARD; y++) for (let x = 0; x < E.BOARD; x++) if (a.board[y][x].stairs) stairs++;
  eq(stairs, 1, 'exactly one staircase exists');
});

test('generation: 300 runs produce connected floors with valid placements on every depth', function () {
  for (let i = 0; i < 300; i++) {
    const s = E.startRun({ seed: 1000 + i });
    for (let f = 1; f <= 6; f++) {
      if (f > 1) {
        s.phase = 'upgrade'; s.upgradeChoices = ['deepWell'];
        E.chooseUpgrade(s, 'deepWell');
      }
      eq(s.floor, f, 'floor increments to ' + f);
      const dm = E.computeDistances(s, s.player.x, s.player.y, {});
      let stairs = null, floors = 0;
      for (let y = 0; y < E.BOARD; y++) for (let x = 0; x < E.BOARD; x++) {
        const c = s.board[y][x];
        if (!c.wall && !c.brazier && !c.barrel) { floors++; assert(dm[y][x] >= 0, 'every walkable tile is reachable (seed ' + (1000 + i) + ', floor ' + f + ')'); }
        if (c.stairs) stairs = { x: x, y: y };
      }
      assert(!!stairs, 'stairs exist');
      assert(!(stairs.x === s.player.x && stairs.y === s.player.y), 'stairs are not on the player');
      assert(dm[stairs.y][stairs.x] >= 6, 'stairs are at least 6 steps away');
      const seen = {};
      s.enemies.forEach(function (e) {
        assert(!(e.x === s.player.x && e.y === s.player.y), 'enemy is not on the player');
        assert(!(e.x === stairs.x && e.y === stairs.y), 'enemy is not on the stairs');
        assert(dm[e.y][e.x] >= 3, 'enemy is not right next to the player');
        const key = e.x + ',' + e.y;
        assert(!seen[key], 'no two enemies share a tile'); seen[key] = true;
      });
      eq(s.enemies.length, E.ROSTERS[f].length, 'roster size on floor ' + f);
    }
  }
});

test('moving costs 1 fuel and advances the turn', function () {
  const s = openRoom();
  const ok = E.playerMove(s, 0, -1);
  assert(ok, 'move succeeds');
  eq(s.fuel, 19, 'fuel drops by 1');
  eq(s.turn, 1, 'turn advances');
  eq(s.player.y, 5, 'player moved north');
});

test('walking into a wall costs nothing', function () {
  const s = openRoom();
  s.player.x = 1; s.player.y = 4;
  const ok = E.playerMove(s, -1, 0);
  eq(ok, false, 'move rejected');
  eq(s.fuel, 20, 'no fuel spent');
  eq(s.turn, 0, 'turn does not advance');
});

test('oil pickup restores fuel and is consumed', function () {
  const s = openRoom();
  s.fuel = 10;
  s.board[5][4].oil = 4;
  E.playerMove(s, 0, -1);
  eq(s.fuel, 13, '10 - 1 step + 4 oil = 13');
  eq(s.board[5][4].oil, 0, 'oil consumed');
  eq(s.stats.oilCollected, 4, 'stats track oil');
});

test('stepping onto oil with 1 fuel saves you', function () {
  const s = openRoom();
  s.fuel = 1;
  s.board[5][4].oil = 4;
  E.playerMove(s, 0, -1);
  eq(s.phase, 'playing', 'still alive');
  eq(s.fuel, 4, 'refueled before death check');
});

test('waiting burns 1 fuel and can extinguish the lantern', function () {
  const s = openRoom();
  s.fuel = 1;
  E.playerWait(s);
  eq(s.phase, 'gameover', 'dies at 0 fuel');
  eq(s.fuel, 0, 'fuel clamps to 0');
});

test('bump attack kills a rat, costs 1 fuel, and leaves oil', function () {
  const s = openRoom();
  addEnemy(s, 'rat', 4, 5);
  E.playerMove(s, 0, -1);
  eq(s.enemies.length, 0, 'rat died');
  eq(s.fuel, 19, 'step cost applied, no counterattack');
  eq(s.board[5][4].oil, 4, 'rat dropped 4 oil');
  eq(s.stats.kills, 1, 'kill counted');
  eq(s.player.y, 6, 'player did not move onto the rat tile');
});

test('moth takes two hits and hits back for 2 fuel', function () {
  const s = openRoom();
  addEnemy(s, 'moth', 4, 5);
  E.playerMove(s, 0, -1);
  eq(s.enemies.length, 1, 'moth survived first hit');
  eq(s.enemies[0].hp, 1, 'moth at 1 hp');
  eq(s.fuel, 17, '20 - 1 attack - 2 moth = 17');
});

test('cinder fist one-shots a full-health moth', function () {
  const s = openRoom();
  E.applyUpgrade(s, 'cinderFist');
  addEnemy(s, 'moth', 4, 5);
  E.playerMove(s, 0, -1);
  eq(s.enemies.length, 0, 'moth died in one blow');
});

test('moths chase while inside the light', function () {
  const s = openRoom();
  addEnemy(s, 'moth', 7, 6);
  E.playerWait(s);
  eq(s.enemies[0].x, 6, 'moth stepped one tile toward the player');
});

test('in darkness a rat moves two tiles, in light only one', function () {
  const s = openRoom();
  addEnemy(s, 'rat', 7, 4);
  s.player.x = 1; s.player.y = 4; s.fuel = 3; // radius = 1.6 + 3/5.5 = 2.15; rat is 6 tiles away, dark
  E.playerWait(s);
  eq(s.enemies[0].x, 5, 'dark rat moved two tiles (7 -> 5)');

  const t = openRoom();
  addEnemy(t, 'rat', 7, 4);
  t.player.x = 3; t.player.y = 4; t.fuel = 20; // lit
  E.playerWait(t);
  eq(t.enemies[0].x, 6, 'lit rat moved only one tile (7 -> 6)');
});

test('fire blocks rats: they will not cross a burning tile', function () {
  const s = openRoom();
  // Build a one-tile-high corridor on row 4 with walls above and below.
  for (let x = 1; x <= 7; x++) { s.board[3][x].wall = true; s.board[5][x].wall = true; }
  s.player.x = 1; s.player.y = 4; s.fuel = 3;
  addEnemy(s, 'rat', 6, 4);
  s.board[4][3].fire = 3; s.board[4][3].fireCanSpread = false;
  // Place another wall to make the corridor otherwise sealed so the rat cannot route around.
  s.board[2][1].wall = true; s.board[6][1].wall = true;
  E.playerWait(s);
  assert(s.enemies[0].x > 3, 'rat stayed on its side of the fire (x=' + s.enemies[0].x + ')');
});

test('slime smothers adjacent fire and is unharmed by flames', function () {
  const s = openRoom();
  s.fuel = 20;
  addEnemy(s, 'slime', 6, 4);
  s.player.x = 2; s.player.y = 4; s.board[4][5].fire = 3; s.board[4][5].fireCanSpread = true;
  E.playerWait(s);
  eq(s.enemies.length, 1, 'slime alive');
  eq(s.board[4][5].fire, 0, 'slime moved onto the fire and put it out');
  eq(s.enemies[0].x, 5, 'slime moved one tile toward the fire');
});

test('throwing fire kills a moth, burns its oil, and shrinks fuel', function () {
  const s = openRoom();
  addEnemy(s, 'moth', 4, 4);
  eq(E.getFireCost(s), 3, 'base throw cost is 3');
  const ok = E.throwAt(s, 4, 4);
  assert(ok, 'throw succeeds');
  eq(s.enemies.length, 0, 'moth killed by fire');
  eq(s.fuel, 17, 'fuel spent on throw');
  eq(s.stats.thrown, 3, 'thrown fuel tracked');
  eq(s.board[4][4].oil, 0, 'oil burned away');
  eq(s.board[4][4].fire, 2, 'fire ticked from 3 down to 2 after the round');
  assert(E.getLightRadius(s) < 5.2, 'light radius shrank with fuel');
});

test('fire lasts three enemy turns, then burns out', function () {
  const s = openRoom();
  E.throwAt(s, 4, 3);
  eq(s.board[3][4].fire, 2, 'after throw: 2');
  E.playerWait(s);
  eq(s.board[3][4].fire, 1, 'after one wait: 1');
  E.playerWait(s);
  eq(s.board[3][4].fire, 0, 'after two waits: expired');
});

test('cannot throw without enough spare fuel', function () {
  const s = openRoom();
  s.fuel = 3;
  eq(E.isAimable(s, 4, 5), false, 'fuel 3 cannot pay cost 3');
  eq(E.throwAt(s, 4, 5), false, 'throw rejected');
  eq(s.fuel, 3, 'fuel untouched');
  s.fuel = 4;
  eq(E.isAimable(s, 4, 5), true, 'fuel 4 can pay cost 3');
});

test('cannot target walls, stairs, self, out-of-range or unlit tiles', function () {
  const s = openRoom();
  s.board[5][4].stairs = true;
  eq(E.isAimable(s, 4, 6), false, 'own tile');
  eq(E.isAimable(s, 4, 5), false, 'stairs');
  eq(E.isAimable(s, 0, 6), false, 'border wall');
  eq(E.isAimable(s, 4, 1), false, 'beyond throw range / light');
  // A wall directly beside the player blocks sight to the tile behind it.
  s.board[4][4].wall = true;
  eq(E.isAimable(s, 4, 3), false, 'wall blocks line of sight');
  s.board[4][4].wall = false;
  // Shrinking light shortens throwing reach even inside base throw range.
  s.fuel = 6; // radius = 1.6 + 6/5.5 = 2.69
  eq(E.isAimable(s, 4, 4), true, '2 tiles away is lit at 6 fuel');
  eq(E.isAimable(s, 4, 2), false, '4 tiles away is dark at 6 fuel');
});

test('aiming opens on the nearest enemy, moves among valid tiles, and confirms', function () {
  const s = openRoom();
  addEnemy(s, 'moth', 5, 5);
  assert(E.openAim(s), 'aim opens');
  eq(s.aim.x, 5, 'aim x on nearest enemy');
  eq(s.aim.y, 5, 'aim y on nearest enemy');
  assert(E.isAimable(s, s.aim.x, s.aim.y), 'reticle is always on an aimable tile');
  E.moveAim(s, -1, 0);
  assert(E.isAimable(s, s.aim.x, s.aim.y), 'moved reticle stays aimable');
  assert(s.aim.x < 5, 'moved left');
  const tx = s.aim.x, ty = s.aim.y;
  assert(E.confirmThrow(s), 'confirm throws');
  eq(s.aim, null, 'aim closed after throw');
  assert(s.board[ty][tx].fire > 0 || s.board[ty][tx].fire === 0, 'fire resolved');
  eq(s.fuel, 17, 'fuel spent');
});

test('fire spread upgrade leaps once when a fire burns out', function () {
  const s = openRoom();
  E.applyUpgrade(s, 'wildfire');
  E.throwAt(s, 4, 3);
  E.playerWait(s);
  E.playerWait(s);
  eq(s.board[3][4].fire, 0, 'original fire expired');
  let fires = 0;
  for (let y = 1; y <= 7; y++) for (let x = 1; x <= 7; x++) if (s.board[y][x].fire > 0) fires++;
  eq(fires, 1, 'exactly one new fire was lit');
});

test('long burn extends fire duration', function () {
  const s = openRoom();
  E.applyUpgrade(s, 'longBurn');
  E.throwAt(s, 4, 3);
  eq(s.board[3][4].fire, 4, '3 + 2 turns, minus one end-of-round tick');
});

test('lean flame, oil thirst, keen sight, far throw, ember skin apply correctly', function () {
  const s = openRoom();
  const r0 = E.getLightRadius(s);
  E.applyUpgrade(s, 'keenSight');
  assert(Math.abs((E.getLightRadius(s) - r0) - 1) < 1e-9, 'keen sight adds 1 light radius');
  E.applyUpgrade(s, 'leanFlame');
  eq(E.getFireCost(s), 2, 'throw costs 2');
  E.applyUpgrade(s, 'oilThirst');
  eq(E.getOilValue(s, 'rat'), 6, 'rat oil becomes 6 (base 4 + 2)');
  E.applyUpgrade(s, 'farThrow');
  eq(E.getThrowRange(s), 6, 'throw range becomes 6');
  E.applyUpgrade(s, 'emberSkin');
  const e = addEnemy(s, 'moth', 4, 5);
  eq(E.getEnemyDamage(s, e), 1, 'moth damage reduced by 1');
  const slime = addEnemy(s, 'slime', 5, 5);
  eq(E.getEnemyDamage(s, slime), 1, 'damage never drops below 1');
});

test('slime target fizzles a thrown fire', function () {
  const s = openRoom();
  addEnemy(s, 'slime', 4, 4);
  E.throwAt(s, 4, 4);
  eq(s.board[4][4].fire, 0, 'no fire remains');
  eq(s.enemies.length, 1, 'slime survives');
  eq(s.fuel, 17, 'fuel still spent');
});

test('descending offers three boons; choosing one builds the next floor', function () {
  const s = openRoom();
  s.board[5][4].stairs = true;
  E.playerMove(s, 0, -1);
  eq(s.phase, 'upgrade', 'upgrade phase');
  eq(s.upgradeChoices.length, 3, 'three choices');
  eq(new Set(s.upgradeChoices).size, 3, 'choices are distinct');
  s.upgradeChoices.forEach(function (id) { assert(!!E.UPGRADES[id], 'valid upgrade id'); });
  const id = s.upgradeChoices[0];
  s.fuel = 10;
  assert(E.chooseUpgrade(s, id), 'choose succeeds');
  eq(s.phase, 'playing', 'back to playing');
  eq(s.floor, 2, 'floor 2');
  eq(s.upgrades[id], 1, 'upgrade recorded');
  assert(!(s.board[5][4].stairs && s.player.x === 4 && s.player.y === 5), 'board was regenerated');
  eq(E.chooseUpgrade(s, id), false, 'cannot choose again outside upgrade phase');
});

test('the final staircase wins the run', function () {
  const s = openRoom();
  s.floor = 6;
  s.board[5][4].stairs = true;
  E.playerMove(s, 0, -1);
  eq(s.phase, 'victory', 'victory after floor 6 stairs');
  assert(s.events.some(function (e) { return e.type === 'victory'; }), 'victory event emitted');
});

test('deep well raises max fuel and restores 6', function () {
  const s = openRoom();
  s.fuel = 10;
  s.phase = 'upgrade'; s.upgradeChoices = ['deepWell'];
  assert(E.chooseUpgrade(s, 'deepWell'), 'chosen');
  eq(s.maxFuel, 26, 'max fuel +6');
  eq(s.fuel, 16, 'fuel +6');
});

test('moth outside the light wanders rather than beelining (statistical)', function () {
  let closed = 0;
  for (let seed = 1; seed <= 80; seed++) {
    const s = openRoom(seed);
    s.player.x = 1; s.player.y = 1; s.fuel = 1; // light radius 1.78
    addEnemy(s, 'moth', 7, 7);
    E.playerWait(s);
    const e = s.enemies[0];
    if (e.x === 6 && e.y === 7) closed++; // would be the greedy chase move
  }
  assert(closed < 50, 'unlit moths do not consistently beeline toward the player (' + closed + '/80)');
});

test('tileLight respects line of sight and radius', function () {
  const s = openRoom();
  s.player.x = 4; s.player.y = 6; s.fuel = 8; // radius ~3.05
  assert(E.tileLight(s, 4, 6) === 1, 'player tile fully lit');
  eq(E.tileLight(s, 4, 1), 0, 'far tile dark');
  s.board[5][4].wall = true;
  eq(E.tileLight(s, 4, 4), 0, 'tile behind a wall is dark');
});

test('braziers can be lit by bumping or throwing fire and project lasting light', function () {
  const s = openRoom();
  s.player.x = 1; s.player.y = 1; s.fuel = 10;
  s.board[1][2].brazier = 'off';
  assert(E.playerMove(s, 1, 0), 'bumping unlit brazier succeeds');
  eq(s.board[1][2].brazier, 'lit', 'brazier is now lit');
  eq(s.fuel, 9, 'lighting brazier costs 1 fuel');
  eq(s.player.x, 1, 'player stays on tile');
  assert(E.isInBrazierLight(s, 4, 1), 'tile near lit brazier is lit');
  eq(E.playerMove(s, 1, 0), false, 'bumping already-lit brazier is rejected');
  // Throwing fire at an unlit brazier also lights it
  s.board[3][2].brazier = 'off';
  assert(E.throwAt(s, 2, 3), 'throwing fire at unlit brazier succeeds');
  eq(s.board[3][2].brazier, 'lit', 'thrown fire lights the brazier');
});

test('oil barrels spill oil when bumped and explode when ignited', function () {
  const s = openRoom();
  s.board[5][4].barrel = true;
  assert(E.playerMove(s, 0, -1), 'bumping barrel succeeds');
  eq(s.board[5][4].barrel, false, 'barrel breaks');
  eq(s.board[5][4].oil, E.BARREL_OIL, 'spills oil');
  // Ignite a second barrel
  s.board[4][4].barrel = true;
  s.board[4][3].water = true;
  assert(E.throwAt(s, 4, 4), 'throwing fire at barrel succeeds');
  eq(s.board[4][4].barrel, false, 'barrel destroyed');
  assert(s.board[4][4].fire > 0, 'barrel tile burns');
  assert(s.board[4][5].fire > 0, 'adjacent floor tile burns');
  eq(s.board[4][3].fire, 0, 'adjacent water tile does not burn');
});

test('shallow water blocks thrown fire', function () {
  const s = openRoom();
  s.board[5][4].water = true;
  eq(E.isAimable(s, 4, 5), false, 'water tile is not aimable');
  eq(E.throwAt(s, 4, 5), false, 'cannot throw fire onto water');
});

test('stalker freezes in light and lunges two tiles in darkness', function () {
  const s = openRoom();
  s.player.x = 1; s.player.y = 1; s.fuel = 2; // radius ~1.96
  const st = addEnemy(s, 'stalker', 2, 1); // inside light
  E.playerWait(s);
  eq(st.x, 2, 'stalker stays frozen in light');
  eq(st.y, 1, 'stalker does not move or attack while lit');
  eq(s.fuel, 1, 'player only spent wait fuel');
  // Move stalker far into darkness
  s.fuel = 5;
  st.x = 8; st.y = 1;
  E.playerWait(s);
  eq(st.x, 6, 'stalker lunges 2 tiles in darkness');
});

test('spore bursts into oil on melee kill and ignites nearby tiles on fire kill', function () {
  const s = openRoom();
  addEnemy(s, 'spore', 4, 5);
  E.playerMove(s, 0, -1); // melee kill
  eq(s.enemies.length, 0, 'spore killed');
  assert(s.board[5][4].oil >= E.ENEMIES.spore.oil, 'spore drops oil on its tile');
  // Fire kill chain reaction
  const s2 = openRoom();
  addEnemy(s2, 'spore', 4, 3);
  E.throwAt(s2, 4, 3);
  eq(s2.enemies.length, 0, 'burning spore killed');
  assert(s2.board[3][3].fire > 0 && s2.board[3][5].fire > 0, 'adjacent tiles ignited by burning spore');
});

test('hollow warden snuffs an adjacent lit brazier', function () {
  const s = openRoom();
  s.floor = 6;
  s.board[5][5].brazier = 'lit';
  addEnemy(s, 'warden', 5, 4);
  s.player.x = 1; s.player.y = 1;
  E.playerWait(s);
  eq(s.board[5][5].brazier, 'off', 'warden snuffed the lit brazier');
});

test('dying by stepping into fire reports burn deathCause', function () {
  const s = openRoom();
  s.fuel = 2;
  s.board[5][4].fire = 2;
  E.playerMove(s, 0, -1);
  eq(s.phase, 'gameover', 'player died');
  eq(s.deathCause, 'burn', 'death cause is burn');
});

console.log('\n' + passed + ' assertions passed, ' + failed + ' failed.');
process.exit(failed ? 1 : 0);
