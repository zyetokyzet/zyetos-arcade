/* Last Lantern — UI, input, overlays, and game loop. */
(function () {
  'use strict';

  const E = window.LLEngine;
  const R = window.LLRenderer;
  const A = window.LLAudio;

  const $ = function (id) { return document.getElementById(id); };
  const qsa = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  const canvas = $('game-canvas');
  const overlay = $('overlay');
  const boardFrame = $('board-frame');
  const touchControls = $('touch-controls');
  const srStatus = $('sr-status');

  const el = {
    fuelCurrent: $('fuel-current'), fuelMax: $('fuel-max'), fuelBar: $('fuel-bar'),
    fuelDisplay: $('fuel-display'), fuelState: $('fuel-state'), fuelMeaning: $('fuel-meaning'),
    lightRadius: $('light-radius'), throwCost: $('throw-cost'),
    depthLabel: $('depth-label'), depthTrack: $('depth-track'), depthNote: $('depth-note'),
    boonList: $('boon-list'), boonCount: $('boon-count'),
    logLines: $('log-lines'),
    waitLabel: $('wait-label'), waitSub: $('wait-sub'), throwLabel: $('throw-label'), throwSub: $('throw-sub'),
    btnThrow: $('btn-throw')
  };

  // ------------------------------------------------------------------ storage

  function loadStore(key, fallback) {
    try { const v = window.localStorage.getItem(key); return v === null ? fallback : v; } catch (e) { return fallback; }
  }
  function saveStore(key, val) {
    try { window.localStorage.setItem(key, String(val)); } catch (e) { /* private mode / file restrictions */ }
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // -------------------------------------------------------------------- state

  let state = null;
  let showTitle = true;
  let helpOpen = false;
  let endRevealed = false;
  let endTimer = null;
  let overlayMode = null;
  let lastBoonsSig = '';
  let lastFrame = performance.now();

  let bestDepth = parseInt(loadStore('lastlantern.best', '0'), 10) || 0;
  let muted = loadStore('lastlantern.muted', '0') === '1';

  let fixedSeed = null;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.has('seed')) {
      const n = Number(params.get('seed'));
      if (isFinite(n)) fixedSeed = n >>> 0;
    }
  } catch (e) { fixedSeed = null; }

  function newRun() {
    return fixedSeed !== null ? E.startRun({ seed: fixedSeed }) : E.startRun();
  }

  // --------------------------------------------------------------- sound map

  function soundFor(ev) {
    switch (ev.type) {
      case 'step': return 'step';
      case 'wait': return 'wait';
      case 'invalid': return 'invalid';
      case 'aimOpen': return 'aimOpen';
      case 'aimMove': return 'aimMove';
      case 'aimCancel': return 'aimCancel';
      case 'playerAttack': return 'attack';
      case 'sear': return 'sear';
      case 'enemyDied': return ev.cause === 'fire' ? null : 'enemyDie';
      case 'playerHit':
      case 'playerBurn': return 'hurt';
      case 'fire': return 'fire';
      case 'brazierLit': return 'fire';
      case 'barrelBreak': return 'oil';
      case 'barrelBoom': return 'fire';
      case 'sporeBoom': return 'fire';
      case 'fireSpread': return 'sear';
      case 'steam': return 'steam';
      case 'oil': return 'oil';
      case 'oilFull': return 'oilFull';
      case 'oilBurned': return 'oilBurned';
      case 'descend': return 'descend';
      case 'upgrade': return 'upgrade';
      case 'victory': return 'win';
      case 'death': return 'lose';
      default: return null;
    }
  }

  function playEvents(events) {
    for (let i = 0; i < events.length; i++) {
      const s = soundFor(events[i]);
      if (s) A.play(s);
    }
  }

  // ------------------------------------------------------------------ actions

  function canAct() {
    return !showTitle && !helpOpen && state.phase === 'playing';
  }

  function act(fn) {
    if (!canAct()) return;
    A.unlock();
    fn();
    R.handleEvents(state.events, state);
    playEvents(state.events);
    updateUI();
    if (state.phase !== 'playing') handlePhaseChange();
  }

  function handlePhaseChange() {
    if (state.phase === 'upgrade') {
      clearTimeout(endTimer); endTimer = null;
      syncOverlay();
    } else if (state.phase === 'gameover' || state.phase === 'victory') {
      if (state.floor > bestDepth) { bestDepth = state.floor; saveStore('lastlantern.best', bestDepth); }
      const finalPhase = state.phase;
      endRevealed = false;
      clearTimeout(endTimer);
      endTimer = setTimeout(function () {
        endTimer = null;
        if (state.phase === finalPhase && !showTitle) {
          endRevealed = true;
          syncOverlay();
        }
      }, 780);
      updateControls();
    }
  }

  function startGame() {
    clearTimeout(endTimer); endTimer = null;
    A.unlock();
    A.play('restart');
    state = newRun();
    showTitle = false; helpOpen = false; endRevealed = false;
    lastBoonsSig = '';
    R.reset();
    ensureDepthPips();
    updateUI();
    syncOverlay();
  }

  function chooseUpgrade(id) {
    if (showTitle || helpOpen || state.phase !== 'upgrade') return;
    A.unlock();
    if (!E.chooseUpgrade(state, id)) return;
    R.reset();
    R.handleEvents(state.events, state);
    playEvents(state.events);
    updateUI();
    syncOverlay();
  }

  function openHelp() {
    A.unlock(); A.play('ui');
    helpOpen = true;
    syncOverlay();
  }

  function closeHelp() {
    helpOpen = false;
    A.play('ui');
    syncOverlay();
  }

  function toggleSound() {
    muted = !muted;
    A.unlock();
    A.setMuted(muted);
    saveStore('lastlantern.muted', muted ? '1' : '0');
    updateSoundUI();
    if (!muted) A.play('ui');
  }

  function updateSoundUI() {
    const btn = $('btn-sound');
    btn.setAttribute('aria-pressed', muted ? 'false' : 'true');
    btn.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
    btn.title = (muted ? 'Unmute sound' : 'Mute sound') + ' (M)';
    $('sound-label').textContent = muted ? 'Sound off' : 'Sound on';
    $('sound-icon-use').setAttribute('href', muted ? '#i-muted' : '#i-sound');
  }

  // ------------------------------------------------------------------ HUD

  function ensureDepthPips() {
    if (el.depthTrack.children.length !== E.FLOORS) {
      let html = '';
      for (let i = 0; i < E.FLOORS; i++) html += '<span class="pip"></span>';
      el.depthTrack.innerHTML = html;
    }
  }

  function updateControls() {
    const active = canAct();
    touchControls.classList.toggle('locked', !active);
    boardFrame.classList.toggle('aiming', !!(active && state.aim));
    const aiming = !!(state.phase === 'playing' && state.aim);
    el.btnThrow.classList.toggle('armed', aiming);
    if (aiming) {
      el.throwLabel.textContent = 'Confirm';
      el.throwSub.textContent = 'Enter or click tile';
      el.waitLabel.textContent = 'Cancel';
      el.waitSub.textContent = 'Esc or Q';
    } else {
      el.throwLabel.textContent = 'Throw fire';
      el.throwSub.textContent = 'costs ' + E.getFireCost(state) + ' fuel';
      el.waitLabel.textContent = 'Wait';
      el.waitSub.textContent = 'burn 1 fuel';
    }
  }

  function updateSR() {
    if (showTitle || helpOpen) return;
    const parts = [];
    if (state.phase === 'upgrade') {
      parts.push('Depth ' + state.floor + ' cleared. Choose a boon.');
      state.upgradeChoices.forEach(function (id, i) {
        parts.push('Option ' + (i + 1) + ': ' + E.UPGRADES[id].name + '. ' + E.UPGRADES[id].desc);
      });
    } else if (state.phase === 'gameover') {
      parts.push('Your lantern gutters out at depth ' + state.floor + '. ' + deathFlavor());
    } else if (state.phase === 'victory') {
      parts.push('You escaped the mine. Victory at depth 6.');
    } else {
      const last = state.messages[state.messages.length - 1];
      if (state.aim) parts.push('Aiming at column ' + (state.aim.x + 1) + ', row ' + (state.aim.y + 1) + '. Enter or Space confirms, Escape cancels.');
      else if (last) parts.push(last.text);
      parts.push('Fuel ' + state.fuel + ' of ' + state.maxFuel + '. Depth ' + state.floor + ' of ' + E.FLOORS + '. Light radius ' + E.getLightRadius(state).toFixed(1) + ' tiles.');
    }
    srStatus.textContent = parts.join(' ');
  }

  function updateUI() {
    const fuel = state.fuel, max = state.maxFuel;
    el.fuelCurrent.textContent = fuel;
    el.fuelMax.textContent = max;
    el.fuelBar.setAttribute('aria-valuenow', fuel);
    el.fuelBar.setAttribute('aria-valuemax', max);

    const out = fuel <= 0 || state.phase === 'gameover';
    const ratio = fuel / Math.max(1, max);
    const low = out || ratio <= 0.25;
    const mid = ratio <= 0.5;

    if (el.fuelBar.dataset.max !== String(max)) {
      el.fuelBar.dataset.max = String(max);
      let segs = '';
      for (let i = 0; i < max; i++) segs += '<span class="seg"></span>';
      el.fuelBar.innerHTML = segs;
      // Bigger lanterns (Deep Well) pack more segments into the same bar.
      el.fuelBar.style.gap = max > 42 ? '1px' : max > 32 ? '2px' : '';
    }
    for (let i = 0; i < el.fuelBar.children.length; i++) {
      const seg = el.fuelBar.children[i];
      const on = i < fuel;
      seg.classList.toggle('on', on);
      seg.classList.toggle('low', on && low);
    }
    el.fuelDisplay.classList.toggle('low', low);
    el.fuelState.className = 'badge' + (low ? ' danger' : mid ? ' warn' : '');
    el.fuelState.textContent = out ? 'extinguished' : low ? 'flickering' : mid ? 'guttering' : 'steady';
    el.fuelMeaning.textContent = out ? 'The dark is complete.' : low ? 'One wrong step could snuff you out.' : mid ? 'The circle of light is closing in.' : 'Fuel is your health and your light.';

    el.lightRadius.textContent = E.getLightRadius(state).toFixed(1);
    el.throwCost.textContent = E.getFireCost(state);

    el.depthLabel.textContent = 'Depth ' + state.floor;
    ensureDepthPips();
    for (let i = 0; i < el.depthTrack.children.length; i++) {
      const pip = el.depthTrack.children[i];
      // While choosing a boon the floor below is already cleared, so light it as done.
      const cleared = state.phase === 'upgrade';
      const done = state.phase === 'victory' || i < state.floor - 1 || (cleared && i === state.floor - 1);
      const current = state.phase !== 'victory' && !cleared && i === state.floor - 1;
      pip.classList.toggle('done', done);
      pip.classList.toggle('current', current);
    }
    el.depthNote.textContent = state.phase === 'victory' ? 'You climbed out into the dawn.' : state.floor === E.FLOORS ? 'The final stairs lead up to dawn.' : 'Reach the stairs to descend.';

    // Boons
    const owned = E.UPGRADE_ORDER.filter(function (id) { return state.upgrades[id] > 0; });
    const sig = owned.map(function (id) { return id + ':' + state.upgrades[id]; }).join(',');
    el.boonCount.textContent = owned.length;
    if (sig !== lastBoonsSig) {
      lastBoonsSig = sig;
      if (!owned.length) {
        el.boonList.innerHTML = '<li class="empty-note">No boons yet. Choose one after every descent.</li>';
      } else {
        el.boonList.innerHTML = owned.map(function (id) {
          const u = E.UPGRADES[id], lvl = state.upgrades[id];
          const lv = u.max > 1 ? '<span class="boon-level">Lv ' + lvl + '</span>' : '';
          return '<li class="boon-item"><svg class="icon icon-sm" aria-hidden="true"><use href="#i-' + u.icon + '"></use></svg><span>' + esc(u.name) + '</span>' + lv + '</li>';
        }).join('');
      }
    }

    // Chronicle (latest three lines)
    const recent = state.messages.slice(-3);
    el.logLines.innerHTML = recent.map(function (m, i) {
      return '<div class="log-line tone-' + m.tone + (i === recent.length - 1 ? ' latest' : '') + '">' + esc(m.text) + '</div>';
    }).join('');

    canvas.setAttribute('aria-label', 'Depth ' + state.floor + ' of ' + E.FLOORS + '. Fuel ' + fuel + ' of ' + max + '. Light radius ' + E.getLightRadius(state).toFixed(1) + ' tiles. ' + state.enemies.length + ' creatures remain.');

    updateControls();
    updateSR();
  }

  // --------------------------------------------------------------- overlays

  function titleHTML() {
    const record = bestDepth > 0 ? 'Deepest descent so far: ' + bestDepth + ' of ' + E.FLOORS : 'Six depths · One small flame';
    return '<div class="overlay-inner title">' +
      '<div class="sigil" aria-hidden="true"><svg class="icon"><use href="#i-lantern"></use></svg></div>' +
      '<div class="overlay-kicker">A turn-based roguelike</div>' +
      '<h2 id="overlay-title" class="overlay-title">Last Lantern</h2>' +
      '<p class="overlay-tagline">Your lantern is your life.</p>' +
      '<p class="overlay-copy">Spend your light to burn what waits in the dark — but every step, every hit, every flame brings the darkness closer.</p>' +
      '<div class="overlay-actions">' +
        '<button class="btn-primary" id="btn-start" type="button" data-autofocus>Begin descent</button>' +
        '<button class="btn-secondary" id="btn-title-help" type="button">How to play</button>' +
      '</div>' +
      '<p class="title-record">' + esc(record) + '</p>' +
    '</div>';
  }

  function helpHTML() {
    return '<div class="overlay-inner help">' +
      '<div class="overlay-kicker">How to play</div>' +
      '<h2 id="overlay-title" class="overlay-title small">Keep the flame alive</h2>' +
      '<div class="help-body" tabindex="0" role="region" aria-label="Rules of the mine">' +
        '<p>You are a lantern-bearer descending six depths of a mine. <strong>Your fuel is your health and the size of your light.</strong></p>' +
        '<ul class="help-list">' +
          '<li><strong>Every step and every wait burns 1 fuel.</strong> Bumping a creature attacks it for 1 damage and also burns 1 fuel.</li>' +
          '<li><strong>Hits spill fuel.</strong> Defeated creatures drop oil — walk over it to refill your lantern, up to its maximum.</li>' +
          '<li><strong>Oil on a burning tile is lost.</strong> A creature killed by fire leaves no oil to gather.</li>' +
          '<li><strong>Stairs descend to a new depth</strong> and a choice of three boons. Reach the stairs on depth 6 to escape.</li>' +
          '<li><strong>At 0 fuel, the lantern goes out.</strong></li>' +
        '</ul>' +
        '<h3 class="help-heading">Throwing fire</h3>' +
        '<p>Press <kbd>Q</kbd> (or <em>Throw fire</em>) to aim at any floor tile inside your light and within throwing range. Move the reticle with the movement keys, click a highlighted tile, or press <kbd>Enter</kbd> / <kbd>Space</kbd> to confirm. <kbd>Esc</kbd> cancels.</p>' +
        '<p>Each throw costs fuel and shrinks your light — you must keep at least 1 fuel. Fire kills moths and rats caught in it and blocks their path. <strong>Slimes</strong> smother nearby flames and cannot be burned. Fires last a few turns.</p>' +
        '<h3 class="help-heading">The mine</h3>' +
        '<ul class="help-list">' +
          '<li><strong>Braziers</strong> — bump (1 fuel) or throw fire at an unlit brazier to create a permanent island of light.</li>' +
          '<li><strong>Oil barrels</strong> — bump to crack open for fuel, or throw fire to detonate nearby tiles.</li>' +
          '<li><strong>Shallow water</strong> — safe to cross, but fire cannot catch or spread on it.</li>' +
        '</ul>' +
        '<h3 class="help-heading">The creatures</h3>' +
        '<ul class="help-list">' +
          '<li><strong>Moth</strong> — chases you while it stands in your light; drifts aimlessly in darkness.</li>' +
          '<li><strong>Rat</strong> — moves 2 tiles per turn in darkness, but only 1 inside light.</li>' +
          '<li><strong>Slime</strong> — moves 1 tile, puts out fires it can reach, and is unharmed by them.</li>' +
          '<li><strong>Stalker</strong> — freezes completely inside light (lantern or brazier); lunges 2 tiles in darkness.</li>' +
          '<li><strong>Spore</strong> — bursts into extra oil when bumped, or ignites adjacent tiles when burned.</li>' +
          '<li><strong>Hollow Warden</strong> — guards depth 6 and snuffs lit braziers it reaches.</li>' +
        '</ul>' +
        '<p class="help-foot">Keys: <kbd>WASD</kbd> / <kbd>arrows</kbd> move · <kbd>Q</kbd> or <kbd>F</kbd> throw · <kbd>Space</kbd> wait · <kbd>Esc</kbd> cancel · <kbd>M</kbd> sound</p>' +
      '</div>' +
      '<button class="btn-primary" id="btn-help-close" type="button" data-autofocus>Back to the dark</button>' +
    '</div>';
  }

  function upgradeHTML() {
    const cards = state.upgradeChoices.map(function (id, i) {
      const u = E.UPGRADES[id];
      const cur = state.upgrades[id];
      const tag = u.tag + (cur > 0 ? ' · upgrades to Lv ' + (cur + 1) : '');
      return '<button class="upgrade-card" type="button" data-upgrade="' + id + '"' + (i === 0 ? ' data-autofocus' : '') + '>' +
        '<span class="upgrade-num">' + (i + 1) + '</span>' +
        '<span class="upgrade-icon"><svg class="icon" aria-hidden="true"><use href="#i-' + u.icon + '"></use></svg></span>' +
        '<span class="upgrade-body">' +
          '<span class="upgrade-tag">' + esc(tag) + '</span>' +
          '<span class="upgrade-name">' + esc(u.name) + '</span>' +
          '<span class="upgrade-desc">' + esc(u.desc) + '</span>' +
        '</span>' +
      '</button>';
    }).join('');
    return '<div class="overlay-inner upgrade">' +
      '<div class="overlay-kicker">Depth ' + state.floor + ' cleared</div>' +
      '<h2 id="overlay-title" class="overlay-title small">Choose a boon</h2>' +
      '<p class="overlay-sub">The flame changes as you descend. Pick one.</p>' +
      '<div class="upgrade-cards">' + cards + '</div>' +
      '<p class="upgrade-hint"><kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> or click · Fuel ' + state.fuel + ' / ' + state.maxFuel + ' · Next: depth ' + (state.floor + 1) + '</p>' +
    '</div>';
  }

  function deathFlavor() {
    switch (state.deathCause) {
      case 'moth': return 'A moth drank the last of your light.';
      case 'rat': return 'The dark sent rats for the rest.';
      case 'slime': return 'The slime swallowed the final ember.';
      case 'stalker': return 'Something waited just past the light.';
      case 'spore': return 'A toxic puff choked the final spark.';
      case 'warden': return 'The Hollow Warden claimed your lantern.';
      case 'burn': return 'The fire you made took the rest.';
      default: return 'You walked until the wick ran dry.';
    }
  }

  function endHTML() {
    const win = state.phase === 'victory';
    const flavor = win ? 'Dawn spills down the stairwell. You climb out, still burning.' : deathFlavor();
    const rows = [
      ['Depth reached', state.floor + ' / ' + E.FLOORS],
      ['Creatures slain', state.stats.kills],
      ['Oil gathered', state.stats.oilCollected + ' fuel'],
      ['Oil lost to flames', state.stats.oilBurned + ' fuel'],
      ['Fuel thrown', state.stats.thrown + ' fuel'],
      ['Boons chosen', state.stats.upgradesTaken]
    ];
    const stats = rows.map(function (r) { return '<div class="end-stat"><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('');
    return '<div class="overlay-inner end ' + (win ? 'victory' : 'defeat') + '">' +
      '<div class="overlay-kicker">' + (win ? 'You escaped the mine' : 'The lantern is out') + '</div>' +
      '<h2 id="overlay-title" class="overlay-title end-title">' + (win ? 'Dawn Breaks' : 'The Light Goes Out') + '</h2>' +
      '<p class="overlay-copy">' + esc(flavor) + '</p>' +
      '<dl class="end-stats">' + stats + '</dl>' +
      '<div class="overlay-actions"><button class="btn-primary" id="btn-again" type="button" data-autofocus>' + (win ? 'Descend again' : 'Try again') + '</button></div>' +
      '<p class="end-hint">Press Enter for a new run · Best: depth ' + bestDepth + ' / ' + E.FLOORS + '</p>' +
    '</div>';
  }

  function syncOverlay() {
    let mode = null;
    if (helpOpen) mode = 'help';
    else if (showTitle) mode = 'title';
    else if (state.phase === 'upgrade') mode = 'upgrade';
    else if ((state.phase === 'gameover' || state.phase === 'victory') && endRevealed) mode = 'end';

    overlayMode = mode;
    // On phones the dialog is a full-screen sheet; stop the page behind it from scrolling.
    document.documentElement.classList.toggle('modal-open', !!mode);
    if (!mode) {
      overlay.classList.add('hidden');
      overlay.innerHTML = '';
      updateControls();
      return;
    }
    let html = '';
    if (mode === 'title') html = titleHTML();
    else if (mode === 'help') html = helpHTML();
    else if (mode === 'upgrade') html = upgradeHTML();
    else html = endHTML();

    overlay.innerHTML = html;
    overlay.classList.remove('hidden');

    if (mode === 'title') {
      $('btn-start').addEventListener('click', startGame);
      $('btn-title-help').addEventListener('click', openHelp);
    } else if (mode === 'help') {
      $('btn-help-close').addEventListener('click', closeHelp);
      // Fade the bottom of the rules text while there is still more to scroll to.
      const body = overlay.querySelector('.help-body');
      const syncFade = function () {
        const more = body.scrollHeight - body.clientHeight - body.scrollTop > 4;
        body.classList.toggle('has-more', more);
      };
      body.addEventListener('scroll', syncFade, { passive: true });
      syncFade();
    } else if (mode === 'upgrade') {
      qsa('.upgrade-card', overlay).forEach(function (btn) {
        btn.addEventListener('click', function () { chooseUpgrade(btn.getAttribute('data-upgrade')); });
      });
    } else if (mode === 'end') {
      $('btn-again').addEventListener('click', startGame);
    }

    updateControls();
    updateSR();
    // Put keyboard focus on the primary action of the new dialog.
    const focusEl = overlay.querySelector('[data-autofocus]');
    if (focusEl) {
      try { focusEl.focus({ preventScroll: true }); } catch (e) { try { focusEl.focus(); } catch (e2) { /* ignore */ } }
    }
  }

  // ------------------------------------------------------------------- input

  const DIR_KEYS = {
    arrowup: [0, -1], w: [0, -1],
    arrowdown: [0, 1], s: [0, 1],
    arrowleft: [-1, 0], a: [-1, 0],
    arrowright: [1, 0], d: [1, 0]
  };

  function doPad(pad) {
    if (!canAct()) return;
    A.unlock();
    if (pad === 'wait') {
      if (state.aim) act(function () { E.cancelAim(state); });
      else act(function () { E.playerWait(state); });
      return;
    }
    const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[pad];
    if (!d) return;
    if (state.aim) act(function () { E.moveAim(state, d[0], d[1]); });
    else act(function () { E.playerMove(state, d[0], d[1]); });
  }

  function onKeyDown(e) {
    const k = e.key;
    const lower = k.toLowerCase();

    if (lower === 'm' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      toggleSound();
      return;
    }

    if (helpOpen) {
      const toggle = (lower === '?' || lower === 'h') && !e.ctrlKey && !e.metaKey && !e.altKey;
      if (k === 'Escape' || k === 'Enter' || toggle) { e.preventDefault(); closeHelp(); }
      return;
    }

    if (showTitle) {
      if ((lower === '?' || lower === 'h') && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); openHelp(); return; }
      // Enter starts the run, unless the player has tabbed onto another button (e.g. How to play).
      const ae = document.activeElement;
      const onOtherButton = ae && ae.tagName === 'BUTTON' && ae.id !== 'btn-start';
      if (k === 'Enter' && !onOtherButton) { e.preventDefault(); startGame(); }
      return;
    }

    if (state.phase === 'upgrade') {
      if (k === '1' || k === '2' || k === '3') {
        e.preventDefault();
        const id = state.upgradeChoices[parseInt(k, 10) - 1];
        if (id) chooseUpgrade(id);
      }
      return;
    }

    if (state.phase === 'gameover' || state.phase === 'victory') {
      if (endRevealed && (k === 'Enter' || lower === 'r')) { e.preventDefault(); startGame(); }
      return;
    }

    if (state.phase !== 'playing') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.repeat) {
      if (k.indexOf('Arrow') === 0 || k === ' ') e.preventDefault();
      return;
    }

    const d = DIR_KEYS[lower];
    if (d) {
      e.preventDefault();
      A.unlock();
      if (state.aim) act(function () { E.moveAim(state, d[0], d[1]); });
      else act(function () { E.playerMove(state, d[0], d[1]); });
      return;
    }

    if (k === ' ' || k === '.') {
      e.preventDefault();
      A.unlock();
      if (state.aim) act(function () { E.confirmThrow(state); });
      else act(function () { E.playerWait(state); });
      return;
    }

    if (lower === 'q' || lower === 'f') {
      e.preventDefault();
      A.unlock();
      if (state.aim) act(function () { E.cancelAim(state); });
      else act(function () { E.openAim(state); });
      return;
    }

    if (k === 'Enter') {
      if (state.aim) { e.preventDefault(); A.unlock(); act(function () { E.confirmThrow(state); }); }
      return;
    }

    if (k === 'Escape') {
      if (state.aim) { e.preventDefault(); act(function () { E.cancelAim(state); }); }
      return;
    }

    if (lower === '?' || lower === 'h') {
      e.preventDefault();
      openHelp();
    }
  }

  function onCanvasClick(e) {
    if (!canAct() || !state.aim) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * E.BOARD);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * E.BOARD);
    if (!E.inBounds(x, y)) return;
    A.unlock();
    if (x === state.player.x && y === state.player.y) {
      act(function () { E.cancelAim(state); });
      return;
    }
    act(function () { E.throwAt(state, x, y); });
  }

  function bindEvents() {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', function () { /* keys released; nothing to reset */ });

    $('btn-help').addEventListener('click', openHelp);
    $('btn-sound').addEventListener('click', toggleSound);

    canvas.addEventListener('click', onCanvasClick);
    canvas.addEventListener('contextmenu', function (e) {
      e.preventDefault();
      if (canAct() && state.aim) act(function () { E.cancelAim(state); });
    });

    qsa('[data-pad]').forEach(function (btn) {
      btn.addEventListener('click', function () { doPad(btn.getAttribute('data-pad')); });
    });

    $('btn-wait').addEventListener('click', function () {
      if (!canAct()) return;
      A.unlock();
      if (state.aim) act(function () { E.cancelAim(state); });
      else act(function () { E.playerWait(state); });
    });

    $('btn-throw').addEventListener('click', function () {
      if (!canAct()) return;
      A.unlock();
      if (state.aim) act(function () { E.confirmThrow(state); });
      else act(function () { E.openAim(state); });
    });
  }

  // --------------------------------------------------------------- main loop

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    R.render(state, now, dt);
    window.requestAnimationFrame(frame);
  }

  function init() {
    R.init(canvas);
    A.setMuted(muted);
    state = newRun();
    bindEvents();
    updateSoundUI();
    ensureDepthPips();
    updateUI();
    syncOverlay();
    window.requestAnimationFrame(frame);
  }

  init();

  // Small read-only hook for automated playtests and curious players.
  window.LLGame = {
    getState: function () { return state; },
    showTitle: function () { return showTitle; },
    overlayMode: function () { return overlayMode; }
  };
})();
