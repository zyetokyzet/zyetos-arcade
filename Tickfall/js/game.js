(function () {
  const {
    META_UPGRADES,
    loadSave,
    writeSave,
    resetSave,
    loadRunSave,
    writeRunSave,
    clearRunSave,
    getMetaCost,
    computeMetaMods,
    AudioEngine,
    Renderer,
    createEnemy,
    generateFloor,
    pickEnemyType,
    UPGRADE_MAP,
    canOfferUpgrade,
    getCursedTimeCost,
    rollUpgradeChoices,
    computeMods
  } = window.Tickfall;

  const params = new URLSearchParams(window.location.search);
  const isStandalone =
    window.navigator.standalone === true ||
    (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches);
  const launchedProperly = params.get("launcher") === "tickfall" || isStandalone;
  const detectTouch = () =>
    Boolean(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);

  const lockOverlay = document.getElementById("lock-overlay");
  const menuOverlay = document.getElementById("menu-overlay");
  const workshopOverlay = document.getElementById("workshop-overlay");
  const workshopGears = document.getElementById("workshop-gears");
  const workshopGrid = document.getElementById("workshop-grid");
  const workshopBtn = document.getElementById("workshop-btn");
  const workshopCloseBtn = document.getElementById("workshop-close-btn");
  const workshopResetBtn = document.getElementById("workshop-reset-btn");
  const howtoOverlay = document.getElementById("howto-overlay");
  const settingsOverlay = document.getElementById("settings-overlay");
  const pauseOverlay = document.getElementById("pause-overlay");
  const gameoverOverlay = document.getElementById("gameover-overlay");
  const upgradeOverlay = document.getElementById("upgrade-overlay");
  const draftFloorNum = document.getElementById("draft-floor-num");
  const draftSub = document.getElementById("draft-sub");
  const upgradeCards = document.getElementById("upgrade-cards");
  const shopOverlay = document.getElementById("shop-overlay");
  const shopGears = document.getElementById("shop-gears");
  const shopSuppliesGrid = document.getElementById("shop-supplies-grid");
  const shopRelicsGrid = document.getElementById("shop-relics-grid");
  const shopStatusPill = document.getElementById("shop-status-pill");
  const shopLockBanner = document.getElementById("shop-lock-banner");
  const shopBtn = document.getElementById("shop-btn");
  const draftShopBtn = document.getElementById("draft-shop-btn");
  const shopCloseBtn = document.getElementById("shop-close-btn");
  const buildOverlay = document.getElementById("build-overlay");
  const buildList = document.getElementById("build-list");
  const buildBtn = document.getElementById("build-btn");
  const buildCloseBtn = document.getElementById("build-close-btn");
  const upgradesCountDisplay = document.getElementById("upgrades-count-display");

  const bossHud = document.getElementById("boss-hud");
  const bossName = document.getElementById("boss-name");
  const bossPhase = document.getElementById("boss-phase");
  const bossBarFill = document.getElementById("boss-bar-fill");

  const canvas = document.getElementById("game-canvas");
  const hud = document.getElementById("hud");
  const damageFlash = document.getElementById("damage-flash");
  const floorVeil = document.getElementById("floor-veil");
  const veilSub = document.getElementById("veil-sub");
  const veilTitle = document.getElementById("veil-title");
  const floorClearBanner = document.getElementById("floor-clear-banner");
  const parallaxUltBanner = document.getElementById("parallax-ult-banner");
  const ultEyebrow = document.getElementById("ult-eyebrow");
  const ultTitle = document.getElementById("ult-title");
  const ultLine = document.getElementById("ult-line");
  let _ultHideTimer = null;
  function showParallaxUlt(kind, bossName) {
    const ULT_DATA = {
      timestop: { title: "ABSOLUTE STILLNESS", line: '"…HOLD… STILL…!"' },
      siphon: { title: "HOURGLASS REND", line: '"…YOUR… SECONDS…!"' },
      warp: { title: "FRACTURE LEAP", line: '"…NO… ESCAPE…!"' },
      beam: { title: "ECHO SEVER", line: '"…CUT… THROUGH…!"' }
    };
    const info = ULT_DATA[kind] || ULT_DATA.timestop;
    if (audio && typeof audio.playParallaxVoice === "function") audio.playParallaxVoice(kind);
    if (!parallaxUltBanner) return;
    parallaxUltBanner.dataset.kind = kind;
    if (ultEyebrow) ultEyebrow.textContent = bossName || "PARALLAX";
    if (ultTitle) ultTitle.textContent = info.title;
    if (ultLine) ultLine.textContent = info.line;
    parallaxUltBanner.classList.remove("hidden", "is-showing");
    void parallaxUltBanner.offsetWidth;
    parallaxUltBanner.classList.add("is-showing");
    if (_ultHideTimer) clearTimeout(_ultHideTimer);
    _ultHideTimer = setTimeout(() => {
      parallaxUltBanner.classList.remove("is-showing");
      parallaxUltBanner.classList.add("hidden");
    }, 1500);
  }

  const continueBtn = document.getElementById("continue-btn");
  const menuContinueHint = document.getElementById("menu-continue-hint");
  const startBtn = document.getElementById("start-btn");
  const howtoBtn = document.getElementById("howto-btn");
  const howtoCloseBtn = document.getElementById("howto-close-btn");
  const settingsBtn = document.getElementById("settings-btn");
  const settingsCloseBtn = document.getElementById("settings-close-btn");
  const resumeBtn = document.getElementById("resume-btn");
  const pauseRestartBtn = document.getElementById("pause-restart-btn");
  const pauseMenuBtn = document.getElementById("pause-menu-btn");
  const retryBtn = document.getElementById("retry-btn");
  const gameoverMenuBtn = document.getElementById("gameover-menu-btn");
  const muteBtn = document.getElementById("mute-btn");
  const muteIcon = document.getElementById("mute-icon");
  const touchPauseBtn = document.getElementById("touch-pause-btn");
  const touchMoveZone = document.getElementById("touch-move-zone");
  const touchMoveBase = document.getElementById("touch-move-base");
  const touchMoveKnob = document.getElementById("touch-move-knob");
  const touchAimZone = document.getElementById("touch-aim-zone");
  const touchAimBase = document.getElementById("touch-aim-base");
  const touchAimKnob = document.getElementById("touch-aim-knob");
  const touchDashBtn = document.getElementById("touch-dash-btn");

  const optAudio = document.getElementById("opt-audio");
  const optShake = document.getElementById("opt-shake");
  const optVignette = document.getElementById("opt-vignette");

  const menuDeepest = document.getElementById("menu-deepest");
  const menuGears = document.getElementById("menu-gears");
  const menuGearsHint = document.getElementById("menu-gears-hint");
  const menuBosses = document.getElementById("menu-bosses");
  const floorDisplay = document.getElementById("floor-display");
  const foesDisplay = document.getElementById("foes-display");
  const killsDisplay = document.getElementById("kills-display");
  const gearsDisplay = document.getElementById("gears-display");
  const timerFrame = document.getElementById("timer-frame");
  const timerDisplay = document.getElementById("timer-display");
  const timerSub = document.getElementById("timer-sub");
  const dashBarFill = document.getElementById("dash-bar-fill");

  const statFloor = document.getElementById("stat-floor");
  const statSurvived = document.getElementById("stat-survived");
  const statKills = document.getElementById("stat-kills");
  const statGears = document.getElementById("stat-gears");

  const audio = new AudioEngine();
  const renderer = new Renderer(canvas);

  if (!launchedProperly) {
    document.body.classList.add("overlay-open");
    lockOverlay.classList.remove("hidden");
    const previewFloor = generateFloor(1);
    renderer.render({
      room: previewFloor.room, hazards: [],
      player: { x: 0, y: 120, vx: 0, vy: 0, radius: 17, angle: -Math.PI * 0.5, dashTime: 0, dashCooldown: 0, dashCooldownMax: 0.85, invulnTime: 0, recoil: 0 },
      camera: { x: 0, y: 0, shakeX: 0, shakeY: 0 },
      time: 0, timeLeft: 60, enemies: [], bullets: [], enemyBullets: [], gears: [], popups: [], particles: [], afterimages: [], ripples: [], dust: [],
      mines: [], lightningArcs: [], freezeTime: 0, bufferReady: false,
      mouseScreen: { x: 0, y: 0 }, started: false, paused: true, gameOver: false, settings: { shake: false, vignette: false }
    });
    return;
  }

  let save = loadSave();
  let metaMods = computeMetaMods(save.meta);

  function combineMods(owned) {
    const m = computeMods(owned);
    m.damageMult *= metaMods.damageMult;
    m.fireRateMult *= metaMods.fireRateMult;
    m.moveSpeedMult *= metaMods.moveSpeedMult;
    m.dashCdMult *= metaMods.dashCdMult;
    m.takenMult *= metaMods.takenMult;
    m.gearMult *= metaMods.gearMult;
    m.critChance = Math.min(0.95, m.critChance + metaMods.critChanceBonus);
    return m;
  }

  menuOverlay.classList.remove("hidden");

  function createPlayer() {
    return {
      x: 0, y: 195, vx: 0, vy: 0, radius: 17, angle: -Math.PI * 0.5,
      speed: 295, accel: 2200, drag: 1650,
      dashSpeed: 790, dashDuration: 0.16, dashTime: 0,
      dashCooldownMax: Math.max(0.22, 0.85 * metaMods.dashCdMult), dashCooldown: 0,
      dashDirX: 0, dashDirY: -1, afterimageTimer: 0,
      fireCooldown: 0.21, fireTimer: 0, bulletDamage: 20, bulletSpeed: 640,
      invulnTime: 0, recoil: 0
    };
  }

  const initialData = generateFloor(1);
  const state = {
    room: initialData.room, hazards: initialData.hazards, player: createPlayer(),
    camera: { x: 0, y: 40, shake: 0, shakeX: 0, shakeY: 0 },
    time: 0, timeLeft: 60.0 + metaMods.startTimeBonus, elapsed: 0, tickAccum: 0,
    floor: 1, deepestFloor: save.deepestFloor, kills: 0, gearsCollected: 0,
    started: false, paused: false, gameOver: false, transitioning: false, modalOpen: false,
    draftOpen: false, buildOpen: false, shopOpen: false, shopUnlocked: false, shopCooldowns: {}, shopBuys: {}, lastCursedFloor: -99, lastRelicFloor: -99, lastMythicFloor: -99, workshopOpen: false, draftChoices: [],
    activeBeam: null, orbitAngle: 0, lastAimAngle: -Math.PI * 0.5,
    draftLockTime: 0, gameOverLockTime: 0,
    ownedUpgrades: {}, mods: combineMods({}),
    freezeTime: 0, chronoDashBuff: 0, shotCount: 0,
    hitStreak: 0, killStreak: 0, momentumTimer: 0,
    bufferReady: false, secondWindUsed: false,
    mines: [], lightningArcs: [], nextEnemyId: 1,
    flashAlpha: 0, hitStop: 0, settings: { shake: true, vignette: true },
    keys: new Set(), mouseDown: false,
    isTouch: detectTouch(),
    lastInputMode: detectTouch() ? "touch" : "mouse",
    touchMove: { id: null, ox: 0, oy: 0, dx: 0, dy: 0, active: false },
    touchAim: { id: null, ox: 0, oy: 0, dx: 0, dy: 0, mag: 0, active: false },
    mouseScreen: { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5 },
    enemies: [], bullets: [], enemyBullets: [], gears: [], popups: [], particles: [], afterimages: [], ripples: [],
    dust: Array.from({ length: 42 }, (_, i) => ({
      x: Math.random(), y: Math.random(), r: 0.9 + Math.random() * 1.9,
      vy: 0.015 + Math.random() * 0.03, vx: (Math.random() - 0.5) * 0.008,
      alpha: 0.15 + Math.random() * 0.35, color: i % 3 === 0 ? "#2ee6c5" : "#f2c14e"
    }))
  };

  function getTotalUpgradeCount() {
    let total = 0;
    for (const k in state.ownedUpgrades) total += state.ownedUpgrades[k] || 0;
    return total;
  }

  function persistProgress() {
    save.deepestFloor = Math.max(save.deepestFloor, state.deepestFloor);
    save.bestTime = Math.max(save.bestTime || 0, state.elapsed);
    writeSave(save);
  }

  function persistRunState() {
    if (!state.started || state.gameOver || state.timeLeft <= 0) return;
    writeRunSave({
      floor: state.floor,
      timeLeft: state.timeLeft,
      elapsed: state.elapsed,
      kills: state.kills,
      gearsCollected: state.gearsCollected,
      ownedUpgrades: { ...state.ownedUpgrades },
      bufferReady: Boolean(state.bufferReady),
      secondWindUsed: Boolean(state.secondWindUsed),
      shopUnlocked: Boolean(state.shopUnlocked),
      shopCooldowns: { ...state.shopCooldowns },
      shopBuys: { ...state.shopBuys },
      lastCursedFloor: typeof state.lastCursedFloor === "number" ? state.lastCursedFloor : -99,
      lastRelicFloor: typeof state.lastRelicFloor === "number" ? state.lastRelicFloor : -99,
      lastMythicFloor: typeof state.lastMythicFloor === "number" ? state.lastMythicFloor : -99,
      parallaxDefeats: state.parallaxDefeats || 0,
      parallaxNextFloor: typeof state.parallaxNextFloor === "number" ? state.parallaxNextFloor : 101,
      parallaxActive: state.parallaxActive ? { ...state.parallaxActive } : null,
      beyondChasers: Array.isArray(state.beyondChasers) ? state.beyondChasers.slice(0, 6) : [],
      savedAt: Date.now()
    });
  }

  function syncMenuStats() {
    menuDeepest.textContent = String(save.deepestFloor);
    menuGears.textContent = String(save.gears);
    menuGearsHint.textContent = `${save.gears} Gears`;
    menuBosses.textContent = String(save.bossesDefeated || 0);
    const savedRun = loadRunSave();
    if (savedRun) {
      continueBtn.classList.remove("hidden");
      menuContinueHint.textContent = `Floor ${savedRun.floor} ? ${savedRun.timeLeft.toFixed(0)}s`;
      startBtn.classList.remove("menu-btn-primary");
    } else {
      continueBtn.classList.add("hidden");
      startBtn.classList.add("menu-btn-primary");
    }
  }

  function renderWorkshop() {
    workshopGears.textContent = String(save.gears);
    workshopGrid.innerHTML = "";
    for (const upg of META_UPGRADES) {
      const level = save.meta[upg.id] || 0;
      const isMax = level >= upg.maxLevel;
      const cost = getMetaCost(upg, level);
      const canBuy = !isMax && save.gears >= cost;

      let pips = "";
      for (let i = 0; i < upg.maxLevel; i++) {
        pips += `<span class="workshop-pip${i < level ? " filled" : ""}"></span>`;
      }

      const item = document.createElement("div");
      item.className = "workshop-item";
      item.innerHTML =
        `<div class="workshop-item-top">` +
        `<div class="workshop-icon">${upg.icon}</div>` +
        `<div class="workshop-title">${upg.name}</div>` +
        `</div>` +
        `<div class="workshop-desc">${upg.desc}</div>` +
        `<div class="workshop-pips">${pips}</div>`;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "workshop-buy-btn";
      btn.disabled = !canBuy;
      btn.textContent = isMax ? "MAXED" : `Upgrade (${cost} Gears)`;
      btn.addEventListener("click", () => {
        if (save.gears < cost || level >= upg.maxLevel) return;
        save.gears -= cost;
        save.meta[upg.id] = level + 1;
        metaMods = computeMetaMods(save.meta);
        state.mods = combineMods(state.ownedUpgrades);
        writeSave(save);
        audio.unlock();
        audio.playWorkshopBuy();
        renderWorkshop();
        syncMenuStats();
      });
      item.appendChild(btn);
      workshopGrid.appendChild(item);
    }
  }

  function syncBodyClass() {
    document.body.classList.toggle(
      "overlay-open",
      !state.started || state.paused || state.gameOver || state.modalOpen || state.draftOpen || state.buildOpen || state.shopOpen || state.workshopOpen
    );
  }

  function getActiveBoss() {
    for (const e of state.enemies) {
      if (e.isBoss) return e;
    }
    return null;
  }

  const SHOP_ITEMS = [
    { id: "chrono_vial", group: "supply", tier: "common", tag: "Supply", name: "Chrono Vial", icon: "⧗", cost: 35, cooldown: 1, desc: "Add +18.0 seconds immediately." },
    { id: "buffer_shield", group: "supply", tier: "rare", tag: "Safeguard", name: "Buffer Shield", icon: "⛊", cost: 55, cooldown: 0, desc: "Activate a Time Buffer hit shield." },
    { id: "second_wind", group: "supply", tier: "legendary", tag: "Revive", name: "Second Wind", icon: "↺", cost: 120, cooldown: 0, desc: "Refill an emergency Second Wind revive." },
    { id: "mystery_rare", group: "relic", tier: "rare", tag: "Rare · 1F CD", name: "Rare Cog", icon: "◆", cost: 75, cooldown: 1, desc: "Gain 1 random capped Rare upgrade." },
    { id: "mystery_epic", group: "relic", tier: "epic", tag: "Epic · 1F CD", name: "Epic Core", icon: "◈", cost: 120, cooldown: 1, desc: "Gain 1 random capped Epic upgrade." },
    { id: "grand_relic", group: "relic", tier: "legendary", tag: "Legendary · 4F CD", name: "Grand Relic", icon: "✦", cost: 220, cooldown: 4, desc: "Gain 1 random Legendary upgrade." },
    { id: "cursed_bargain", group: "relic", tier: "cursed", tag: "Cursed · 7F CD", name: "Cursed Bargain", icon: "⚠", cost: 180, cooldown: 7, desc: "Gain 1 random Cursed relic + 10.0s." }
  ];

  function getShopPrice(item) {
    const buys = (state.shopBuys && state.shopBuys[item.id]) || 0;
    return Math.round((item.cost * (1 + buys * 0.25)) / 5) * 5;
  }

  function decrementShopCooldowns() {
    for (const id of Object.keys(state.shopCooldowns || {})) {
      if (state.shopCooldowns[id] > 0) {
        state.shopCooldowns[id] = Math.max(0, state.shopCooldowns[id] - 1);
      }
    }
  }

  function getDashCooldownMax(mods) {
    const m = mods || state.mods;
    const minCd = m.freezeOnDash > 0 ? Math.max(m.freezeOnDash + 0.65, 1.8) : 0.42;
    return Math.max(minCd, 0.85 * m.dashCdMult);
  }

  function grantRandomUpgrade(tier) {
    let pool = window.Tickfall.UPGRADES.filter((u) => u.tier === tier && canOfferUpgrade(u, state.floor, state.ownedUpgrades));
    if (pool.length === 0) {
      pool = window.Tickfall.UPGRADES.filter((u) => canOfferUpgrade(u, state.floor, state.ownedUpgrades));
    }
    if (pool.length === 0) return null;
    const upg = pool[Math.floor(Math.random() * pool.length)];
    state.ownedUpgrades[upg.id] = (state.ownedUpgrades[upg.id] || 0) + 1;
    state.mods = combineMods(state.ownedUpgrades);
    state.player.dashCooldownMax = getDashCooldownMax(state.mods);
    return upg;
  }

  function renderShop() {
    shopGears.textContent = String(save.gears);
    const unlocked = Boolean(state.shopUnlocked);
    if (shopStatusPill) {
      shopStatusPill.textContent = unlocked ? "VAULT OPEN" : `LOCKED · F${Math.max(1, 21 - state.floor)} LEFT`;
      shopStatusPill.classList.toggle("locked", !unlocked);
    }
    if (shopLockBanner) {
      shopLockBanner.classList.toggle("hidden", unlocked);
      if (!unlocked) {
        const left = Math.max(1, 20 - state.floor + 1);
        shopLockBanner.innerHTML = `Clear <strong>Floor 20</strong> (${left} floor${left === 1 ? "" : "s"} left) to unlock purchasing in this run. You can browse inventory anytime.`;
      }
    }
    if (shopSuppliesGrid) shopSuppliesGrid.innerHTML = "";
    if (shopRelicsGrid) shopRelicsGrid.innerHTML = "";

    for (const item of SHOP_ITEMS) {
      const price = getShopPrice(item);
      const buys = (state.shopBuys && state.shopBuys[item.id]) || 0;
      const cdLeft = (state.shopCooldowns && state.shopCooldowns[item.id]) || 0;
      const canAfford = save.gears >= price;
      const alreadyShielded = item.id === "buffer_shield" && state.bufferReady;
      const alreadyWind = item.id === "second_wind" && !state.secondWindUsed && state.mods.secondWind > 0;
      const activeBlocked = alreadyShielded || alreadyWind;
      const onCooldown = cdLeft > 0;
      const disabled = !unlocked || !canAfford || activeBlocked || onCooldown;

      const card = document.createElement("div");
      card.className = `vault-item tier-${item.tier}${(!unlocked || activeBlocked || onCooldown) ? " is-disabled" : ""}`;

      let statusClass = "ready";
      let statusLabel = "AVAILABLE";
      if (!unlocked) { statusClass = "locked"; statusLabel = "LOCKED · F20"; }
      else if (activeBlocked) { statusClass = "ready"; statusLabel = "ACTIVE"; }
      else if (onCooldown) { statusClass = "wait"; statusLabel = `Restocks in ${cdLeft}F`; }

      card.innerHTML =
        `<div class="vault-item-head">` +
          `<span class="vault-item-icon">${item.icon}</span>` +
          `<div><div class="vault-item-name">${item.name}</div><div class="vault-item-tag">${item.tag}</div></div>` +
        `</div>` +
        `<div class="vault-item-desc">${item.desc}</div>` +
        `<div class="vault-item-footer">` +
          `<span class="vault-cd-badge ${statusClass}">${statusLabel}</span>` +
          `<span>${buys > 0 ? `Bought ×${buys}` : "New"}</span>` +
        `</div>`;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "vault-buy-btn";
      btn.disabled = disabled;
      if (!unlocked) btn.textContent = `Locked · ${price} G`;
      else if (activeBlocked) btn.textContent = "ACTIVE";
      else if (onCooldown) btn.textContent = `Cooldown (${cdLeft}F)`;
      else btn.textContent = `Buy · ${price} Gears`;

      btn.addEventListener("click", () => {
        if (!state.shopUnlocked || save.gears < price || activeBlocked || onCooldown) return;
        save.gears -= price;
        writeSave(save);
        audio.playWorkshopBuy();
        state.shopBuys[item.id] = buys + 1;
        if (item.cooldown > 0) state.shopCooldowns[item.id] = item.cooldown;

        if (item.id === "chrono_vial") {
          applyTimeDelta(18.0, state.player.x, state.player.y - 20);
        } else if (item.id === "buffer_shield") {
          state.bufferReady = true;
          addPopup(state.player.x, state.player.y - 24, "BUFFER READY!", "#7be6ff", 1.1);
        } else if (item.id === "second_wind") {
          state.secondWindUsed = false;
          if (state.mods.secondWind <= 0) {
            state.ownedUpgrades.second_wind = (state.ownedUpgrades.second_wind || 0) + 1;
            state.mods = combineMods(state.ownedUpgrades);
          }
          addPopup(state.player.x, state.player.y - 24, "SECOND WIND READY!", "#ffe18a", 1.1);
        } else if (item.id === "mystery_rare") {
          const u = grantRandomUpgrade("rare");
          if (u) addPopup(0, -30, `${u.name.toUpperCase()}!`, "#6ec3ff", 1.15);
        } else if (item.id === "mystery_epic") {
          const u = grantRandomUpgrade("epic");
          if (u) addPopup(0, -30, `${u.name.toUpperCase()}!`, "#c57bff", 1.15);
        } else if (item.id === "grand_relic") {
          const u = grantRandomUpgrade("legendary");
          if (u) addPopup(0, -30, `${u.name.toUpperCase()}!`, "#ffe18a", 1.2);
        } else if (item.id === "cursed_bargain") {
          const u = grantRandomUpgrade("cursed");
          applyTimeDelta(10.0, 0, 0);
          if (u) addPopup(0, -30, `${u.name.toUpperCase()}!`, "#ff6b9a", 1.2);
        }
        persistRunState();
        renderShop();
        updateHud();
      });
      card.appendChild(btn);
      const targetGrid = item.group === "supply" ? shopSuppliesGrid : shopRelicsGrid;
      if (targetGrid) targetGrid.appendChild(card);
    }
  }

  function toggleShopOverlay(force) {
    if (!state.started || state.gameOver) return;
    state.shopOpen = force !== undefined ? force : !state.shopOpen;
    if (state.shopOpen) {
      state.keys.clear(); state.mouseDown = false;
      state.buildOpen = false; buildOverlay.classList.add("hidden");
      renderShop();
      shopOverlay.classList.remove("hidden");
    } else {
      shopOverlay.classList.add("hidden");
    }
    syncBodyClass();
  }

  function updateHud() {
    const t = Math.max(0, state.timeLeft);
    timerDisplay.textContent = t.toFixed(1);
    floorDisplay.textContent = `F${state.floor} · ${state.room.name}`;
    foesDisplay.textContent = String(state.enemies.length);
    killsDisplay.textContent = String(state.kills);
    gearsDisplay.textContent = String(state.gearsCollected);
    upgradesCountDisplay.textContent = String(getTotalUpgradeCount());
    shopBtn.classList.remove("hidden");
    shopBtn.classList.toggle("is-locked", !state.shopUnlocked);
    draftShopBtn.classList.remove("hidden");
    draftShopBtn.textContent = state.shopUnlocked ? "Open Relic Vault (B)" : "Preview Relic Vault (Unlocks F20)";
    syncMenuStats();

    const boss = getActiveBoss();
    if (boss && state.started && !state.gameOver) {
      bossHud.classList.remove("hidden");
      bossName.textContent = boss.name;
      bossPhase.textContent = boss.phase === 2 ? "PHASE II" : "PHASE I";
      bossBarFill.style.width = `${Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100))}%`;
    } else {
      bossHud.classList.add("hidden");
    }

    const gatePaused = state.room.gateOpen && !state.room.isBeyond;
    const frozen = state.freezeTime > 0 && !gatePaused;
    timerFrame.classList.toggle("critical", !gatePaused && !frozen && t <= 10 && !state.gameOver);
    timerFrame.classList.toggle("warning", !gatePaused && !frozen && t > 10 && t <= 20 && !state.gameOver);
    if (gatePaused) timerSub.textContent = state.draftOpen ? "PAUSED · CHOOSE UPGRADE" : "PAUSED · GATE OPEN";
    else if (frozen) timerSub.textContent = `TIME FROZEN · ${state.freezeTime.toFixed(1)}s`;
    else if (t <= 10) timerSub.textContent = "TIME CRITICAL";
    else if (t <= 20) timerSub.textContent = "RUNNING LOW";
    else timerSub.textContent = "TIME IS LIFE";
  }

  function openUpgradeDraft() {
    state.draftOpen = true;
    state.draftLockTime = 0;
    state.mouseDown = false;
    state.keys.clear();
    state.draftChoices = rollUpgradeChoices(state.floor, state.ownedUpgrades, state.lastCursedFloor, state.lastRelicFloor, state.lastMythicFloor);
    if (state.draftChoices.some((u) => u && u.tier === "cursed")) state.lastCursedFloor = state.floor;
    if (state.draftChoices.some((u) => u && u.tier === "relic")) state.lastRelicFloor = state.floor;
    if (state.draftChoices.some((u) => u && u.tier === "mythic")) state.lastMythicFloor = state.floor;
    draftFloorNum.textContent = String(state.floor);
    upgradeCards.innerHTML = "";
    upgradeCards.classList.remove("input-locked");
    if (draftSub) {
      draftSub.classList.remove("is-locked");
      draftSub.innerHTML = 'Pick 1 of 3 clockwork modifications (<kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd>) to unlock the gate.';
    }

    state.draftChoices.forEach((upg, idx) => {
      const count = state.ownedUpgrades[upg.id] || 0;
      const card = document.createElement("button");
      card.type = "button";
      card.disabled = false;
      card.className = `upgrade-card tier-${upg.tier}`;

      let drawbackText = upg.drawback || "";
      if (upg.id === "abyssal_toll") {
        const dynamicCost = getCursedTimeCost(state.timeLeft);
        drawbackText = `Immediately lose ${dynamicCost}.0s when taken (2.5% of clock, max 90s).`;
      } else if (upg.id === "bloody_mainspring") {
        drawbackText = "Kills grant -15% less time (stacks multiplicatively).";
      } else if (upg.id === "doomsday_dial") {
        drawbackText = "Timer drains 25% faster (compounds per stack).";
      }
      const drawbackHtml = drawbackText ? `<div class="upg-drawback">${drawbackText}</div>` : "";
      const stackHtml = count > 0 ? `<span class="upg-stack">×${count}</span>` : "";

      card.innerHTML =
        `<span class="upg-hotkey">${idx + 1}</span>` +
        stackHtml +
        `<div class="upg-icon">${upg.icon}</div>` +
        `<div class="upg-tier">${upg.tier.toUpperCase()}</div>` +
        `<div class="upg-name">${upg.name}</div>` +
        `<div class="upg-desc">${upg.desc}</div>` +
        drawbackHtml;

      card.addEventListener("click", () => applyUpgrade(upg));
      upgradeCards.appendChild(card);
    });

    upgradeOverlay.classList.remove("reveal-anim");
    void upgradeOverlay.offsetWidth;
    upgradeOverlay.classList.add("reveal-anim");
    upgradeOverlay.classList.remove("hidden");
    updateHud();
    syncBodyClass();
  }

  function applyUpgrade(upg) {
    if (!upg || !state.draftOpen || state.draftLockTime > 0) return;
    if (upg.tier === "cursed") state.lastCursedFloor = state.floor;
    if (upg.tier === "relic") state.lastRelicFloor = state.floor;
    if (upg.tier === "mythic") state.lastMythicFloor = state.floor;
    state.ownedUpgrades[upg.id] = (state.ownedUpgrades[upg.id] || 0) + 1;
    state.mods = combineMods(state.ownedUpgrades);
    state.player.dashCooldownMax = getDashCooldownMax(state.mods);

    if (upg.id === "extra_wound") {
      applyTimeDelta(8.0, state.player.x, state.player.y);
    } else if (upg.id === "abyssal_toll") {
      const prev = state.timeLeft;
      const loss = getCursedTimeCost(state.timeLeft);
      state.timeLeft = Math.max(1.0, state.timeLeft - loss);
      addPopup(state.player.x, state.player.y - 18, `-${(prev - state.timeLeft).toFixed(1)}s`, "#ff6b6b", 1.1);
    } else if (upg.id === "time_buffer") {
      state.bufferReady = true;
      addPopup(state.player.x, state.player.y - 24, "BUFFER READY", "#7be6ff", 1.0);
    }

    audio.playUpgradePick(upg.tier);
    state.draftOpen = false;
    state.draftLockTime = 0;
    state.draftChoices = [];
    upgradeCards.classList.remove("input-locked");
    if (draftSub) draftSub.classList.remove("is-locked");
    upgradeOverlay.classList.add("hidden");
    floorClearBanner.classList.remove("hidden");
    const tierCol = upg.tier === "mythic" ? "#7cf7ff" : upg.tier === "relic" ? "#ff9f68" : upg.tier === "cursed" ? "#ff6b9a" : upg.tier === "legendary" ? "#ffe18a" : upg.tier === "epic" ? "#c57bff" : upg.tier === "uncommon" ? "#4ee08a" : upg.tier === "mini" ? "#9aa5b4" : "#2ee6c5";
    addPopup(0, -40, `${upg.name.toUpperCase()}!`, tierCol, 1.1);
    persistRunState();
    updateHud();
    syncBodyClass();
  }

  function renderBuildList() {
    buildList.innerHTML = "";
    const entries = Object.entries(state.ownedUpgrades).filter(([, count]) => count > 0);
    if (entries.length === 0) {
      buildList.innerHTML = `<div class="build-empty">No upgrades yet. Clear a floor to draft your first upgrade.</div>`;
      return;
    }
    const order = { mythic: 0, relic: 1, cursed: 2, legendary: 3, epic: 4, rare: 5, uncommon: 6, common: 7, mini: 8 };
    entries.sort((a, b) => {
      const ua = UPGRADE_MAP[a[0]], ub = UPGRADE_MAP[b[0]];
      if (!ua || !ub) return 0;
      return ((order[ua.tier] ?? 9) - (order[ub.tier] ?? 9)) || ua.name.localeCompare(ub.name);
    });
    for (const [id, count] of entries) {
      const upg = UPGRADE_MAP[id];
      if (!upg) continue;
      const item = document.createElement("div");
      item.className = `build-item tier-${upg.tier}`;
      item.innerHTML =
        `<div class="build-item-icon">${upg.icon}</div>` +
        `<div class="build-item-body">` +
        `<div class="build-item-title"><span>${upg.name}</span><span class="build-item-count">×${count}</span></div>` +
        `<div class="build-item-desc">${upg.desc}${upg.drawback ? ` (${upg.drawback})` : ""}</div>` +
        `</div>`;
      buildList.appendChild(item);
    }
  }

  function toggleBuildOverlay(forceState) {
    if (!state.started || state.gameOver || state.draftOpen) return;
    const next = typeof forceState === "boolean" ? forceState : !state.buildOpen;
    state.buildOpen = next;
    if (next) {
      state.keys.clear();
      state.mouseDown = false;
      renderBuildList();
      buildOverlay.classList.remove("hidden");
    } else {
      buildOverlay.classList.add("hidden");
    }
    syncBodyClass();
  }

  function findSpawnPos(minPlayerDist = 175) {
    const halfW = state.room.width * 0.5 - 52;
    const halfH = state.room.height * 0.5 - 52;
    for (let attempt = 0; attempt < 35; attempt++) {
      const x = (Math.random() * 2 - 1) * halfW;
      const y = (Math.random() * 2 - 1) * halfH;
      if (Math.hypot(x - state.player.x, y - state.player.y) < minPlayerDist) continue;
      let blocked = false;
      for (const pl of state.room.pillars) {
        if (x > pl.x - 32 && x < pl.x + pl.w + 32 && y > pl.y - 32 && y < pl.y + pl.h + 32) { blocked = true; break; }
      }
      if (!blocked) return { x, y };
    }
    return { x: 0, y: -halfH + 45 };
  }

  function computePlayerPower() {
    const m = state.mods;
    return (
      Math.max(0, m.damageMult - 1) * 6 +
      Math.max(0, m.fireRateMult - 1) * 5 +
      m.extraBolts * 2.2 +
      m.critChance * 6 +
      (m.explosiveCogs || 0) * 3 +
      (m.reapersShock || 0) * 3 +
      (m.pierce || 0) * 1.2 +
      (m.bounces || 0) * 0.9
    );
  }

  function tryFreezeEnemy(e, dur) {
    if (!e || e.hp <= 0) return false;
    if (e.isBoss || e.isParallax) {
      if (state.time >= (e._immunePopAt || 0)) {
        e._immunePopAt = state.time + 2.2;
        addPopup(e.x, e.y - e.radius - 12, "FREEZE IMMUNE", "#cbd5e1", 0.72);
      }
      return false;
    }
    if (state.time < (e._freezeImmuneUntil || 0)) return false;
    const isSub = !!e.isSubBoss;
    const actualDur = isSub ? Math.min(0.35, dur * 0.45) : Math.min(0.9, dur);
    const immuneDur = isSub ? 4.5 : 3.0;
    e.frozenTime = Math.max(e.frozenTime || 0, actualDur);
    e._freezeImmuneUntil = state.time + actualDur + immuneDur;
    return true;
  }

  function spawnParallaxEnemy(x, y, phaseNum, carryHpRatio) {
    const ROMAN_P = ["I", "II", "III", "IV", "V"];
    const ph = Math.max(1, Math.min(5, phaseNum || 1));
    const e = createEnemy("boss_parallax", x, y, state.floor, computePlayerPower());
    e.id = state.nextEnemyId++;
    e.isParallax = true;
    e.isRushEnemy = true;
    e.parallaxPhase = ph;
    e.name = `PARALLAX · ${ROMAN_P[ph - 1]}`;
    const hpBoost = 1 + (ph - 1) * 0.32;
    e.maxHp = Math.round(e.maxHp * hpBoost);
    e.hp = typeof carryHpRatio === "number" ? Math.max(Math.round(e.maxHp * 0.15), Math.round(e.maxHp * carryHpRatio)) : e.maxHp;
    e.speed = Math.round(e.speed * (1 + (ph - 1) * 0.08));
    e.fireCooldown = Math.max(0.45, 0.96 - (ph - 1) * 0.09);
    e.fireTimer = 0.7;
    e.dashTimer = 1.6;
    e.timeStopTimer = Math.max(4.5, 7.5 - (ph - 1) * 0.6);
    e.siphonTimer = Math.max(3.8, 6.2 - (ph - 1) * 0.5);
    e.warpTimer = Math.max(6.5, 10.5 - (ph - 1) * 0.8);
    e.pendingOpener = typeof carryHpRatio !== "number";
    e.volleyCount = 0;
    e.mirrorCogs = state.mods.orbitingCogs || 0;
    e.frozenTime = 0;
    e.slowTime = 0;
    e.dashHit = false;
    e.spawnTimer = 0.65;
    state.enemies.push(e);
    audio.playBossSpawn();
    state.camera.shake = Math.max(state.camera.shake, 11);
    return e;
  }

  function loadFloor(floorNum) {
    const gen = generateFloor(floorNum);
    state.floor = floorNum;
    state.deepestFloor = Math.max(state.deepestFloor, floorNum);
    persistProgress();
    state.room = gen.room; state.hazards = gen.hazards;
    document.body.classList.toggle("is-beyond", Boolean(state.room && state.room.isBeyond));
    state.enemies = []; state.bullets = []; state.enemyBullets = []; state.gears = [];
    state.popups = []; state.afterimages = []; state.ripples = [];
    state.mines = []; state.lightningArcs = [];
    state.freezeTime = 0; state.freezeCd = 0; state.chronoDashBuff = 0;
    state.parallaxFreezeTime = 0; state.lastEternalBonusAt = -10;
    state.bufferReady = state.mods.timeBuffer > 0;
    state.beyondSpawnTimer = 1.6;
    state.beyondSpawned = 0;
    state.room.clearedOnce = false;
    floorClearBanner.classList.add("hidden");
    upgradeOverlay.classList.add("hidden");
    state.draftOpen = false;

    state.player.x = 0; state.player.y = state.room.height * 0.5 - 64;
    state.player.vx = 0; state.player.vy = 0; state.player.dashTime = 0; state.player.invulnTime = 0.7;
    state.player.dashCooldownMax = Math.max(0.22, 0.85 * state.mods.dashCdMult);

    for (const type of gen.enemySpecs) {
      const isBossType = type.startsWith("boss_");
      const pos = isBossType ? { x: 0, y: -110 } : findSpawnPos(200);
      const enemy = createEnemy(type, pos.x, pos.y, floorNum, computePlayerPower());
      enemy.id = state.nextEnemyId++;
      enemy.frozenTime = 0;
      enemy.slowTime = 0;
      enemy.dashHit = false;
      state.enemies.push(enemy);
      if (isBossType) {
        audio.playBossSpawn();
        state.camera.shake = Math.max(state.camera.shake, 10);
        addPopup(0, -180, enemy.name, "#ff8a6b", 1.8);
      }
    }
    // Cross-floor chasing: Beyond Time exit rush opponents & PARALLAX follow you!
    if (state.room.isBeyond) {
      if (state.parallaxActive && floorNum < 400) {
        const pa = state.parallaxActive;
        const pEnemy = spawnParallaxEnemy(0, state.room.height * 0.5 - 38, pa.phase, pa.hpRatio);
        addPopup(0, -140, `${pEnemy.name} FOLLOWS!`, "#e11d48", 1.55);
      }
      if (Array.isArray(state.beyondChasers) && state.beyondChasers.length > 0) {
        const count = Math.min(6, state.beyondChasers.length);
        for (let ci = 0; ci < count; ci++) {
          const cType = state.beyondChasers[ci];
          const sx = (Math.random() - 0.5) * Math.min(260, state.room.width * 0.4);
          const sy = state.room.height * 0.5 - 42;
          const chaser = createEnemy(cType, sx, sy, floorNum, computePlayerPower());
          chaser.id = state.nextEnemyId++;
          chaser.isRushEnemy = true;
          chaser.frozenTime = 0;
          chaser.slowTime = 0;
          chaser.dashHit = false;
          chaser.spawnTimer = 0.55;
          state.enemies.push(chaser);
        }
        addPopup(0, -90, `+${count} CHASERS!`, "#0284c7", 1.2);
        state.beyondChasers = [];
      }
    } else {
      state.parallaxActive = null;
      state.beyondChasers = [];
    }
    persistRunState();
    if (!state.room.isBossFloor) {
      const label = state.room.isEliteFloor ? `FLOOR ${floorNum} · SANCTUM` : `FLOOR ${floorNum}`;
      addPopup(0, -30, label, state.room.isEliteFloor ? "#ffae6b" : "#ffe18a", 1.25);
    }
    updateHud();
  }

  function parallaxWarpFloor(e) {
    if (state.transitioning || state.draftOpen || state.gameOver) return;
    let delta = (Math.random() < 0.5 ? -1 : 1) * (1 + Math.floor(Math.random() * 10));
    let target = state.floor + delta;
    if (target < 101) { delta = Math.abs(delta); target = Math.min(399, state.floor + delta); }
    if (target >= 400) { delta = -Math.abs(delta); target = Math.max(101, state.floor + delta); }
    if (target === state.floor) return;
    state.transitioning = true;
    state.mouseDown = false;
    state.parallaxFreezeTime = 0;
    state.parallaxActive = {
      phase: e.parallaxPhase || 1,
      hpRatio: Math.max(0.15, Math.min(1, e.hp / Math.max(1, e.maxHp)))
    };
    const chasers = state.enemies.filter((en) => en && en.isRushEnemy && !en.isParallax && en.hp > 0).slice(0, 4);
    state.beyondChasers = chasers.map((en) => en.type);
    showParallaxUlt("warp", e.name);
    audio.playDescend();
    veilSub.textContent = `PARALLAX WARP (${delta > 0 ? "+" : ""}${delta})`;
    veilTitle.textContent = `FLOOR ${target}`;
    floorVeil.classList.add("beyond-veil", "glitch-active", "active");
    setTimeout(() => {
      loadFloor(target);
      floorVeil.classList.remove("active", "beyond-veil", "glitch-active");
      setTimeout(() => { state.transitioning = false; }, 220);
    }, 650);
  }

  function descendToNextFloor() {
    if (state.transitioning) return;
    state.transitioning = true; state.mouseDown = false;
    audio.playDescend();
    const nextFloor = state.floor + 1;
    // Capture live PARALLAX & exit-rush enemies so they chase you into the next floor!
    if (state.room && state.room.isBeyond) {
      const liveParallax = state.enemies.find((en) => en && en.isParallax && en.hp > 0);
      if (liveParallax && nextFloor < 400) {
        state.parallaxActive = {
          phase: liveParallax.parallaxPhase || 1,
          hpRatio: Math.max(0.15, Math.min(1, liveParallax.hp / Math.max(1, liveParallax.maxHp)))
        };
      } else if (!liveParallax) {
        state.parallaxActive = null;
      }
      const chasers = state.enemies.filter((en) => en && en.isRushEnemy && !en.isParallax && en.hp > 0).slice(0, 6);
      state.beyondChasers = chasers.map((en) => en.type);
    } else {
      state.parallaxActive = null;
      state.beyondChasers = [];
    }
    const enteringBeyond = nextFloor === 101;
    if (enteringBeyond) {
      veilSub.textContent = "WELCOME TO";
      veilTitle.textContent = "BEYOND TIME";
      floorVeil.classList.add("beyond-veil", "glitch-active");
    } else {
      floorVeil.classList.remove("beyond-veil", "glitch-active");
      if (nextFloor % 10 === 0) veilSub.textContent = nextFloor > 100 ? "BEYOND · BOSS CHAMBER" : "BOSS CHAMBER";
      else if (nextFloor % 5 === 0) veilSub.textContent = nextFloor > 100 ? "WHITE SANCTUM" : "ENTERING SANCTUM";
      else veilSub.textContent = nextFloor > 100 ? "BEYOND TIME" : "DESCENDING DEEPER";
      veilTitle.textContent = `FLOOR ${nextFloor}`;
    }
    floorVeil.classList.add("active");
    setTimeout(() => {
      loadFloor(nextFloor);
      floorVeil.classList.remove("active");
      if (enteringBeyond) floorVeil.classList.remove("beyond-veil", "glitch-active");
      setTimeout(() => { state.transitioning = false; }, 240);
    }, enteringBeyond ? 1250 : 340);
  }

  function startRun() {
    audio.unlock(); audio.playChime();
    document.body.classList.remove("is-beyond");
    clearRunSave();
    save.runsPlayed = (save.runsPlayed || 0) + 1;
    writeSave(save);
    state.started = true; state.paused = false; state.gameOver = false; state.modalOpen = false; state.transitioning = false;
    state.draftOpen = false; state.buildOpen = false; state.shopOpen = false; state.shopUnlocked = false; state.shopCooldowns = {}; state.shopBuys = {}; state.lastCursedFloor = -99; state.lastRelicFloor = -99; state.lastMythicFloor = -99; state.parallaxDefeats = 0; state.parallaxNextFloor = 101; state.parallaxActive = null; state.beyondChasers = []; state.activeBeam = null; state.workshopOpen = false; state.draftChoices = [];
    state.ownedUpgrades = {}; state.mods = combineMods({});
    state.freezeTime = 0; state.chronoDashBuff = 0; state.shotCount = 0;
    state.hitStreak = 0; state.killStreak = 0; state.momentumTimer = 0;
    state.bufferReady = false; state.secondWindUsed = false;
    state.mines = []; state.lightningArcs = [];
    state.player = createPlayer(); state.timeLeft = 60.0 + metaMods.startTimeBonus; state.elapsed = 0; state.tickAccum = 0;
    state.kills = 0; state.gearsCollected = 0; state.flashAlpha = 0; state.hitStop = 0;
    state.keys.clear(); state.mouseDown = false; damageFlash.style.opacity = "0";
    menuOverlay.classList.add("hidden"); workshopOverlay.classList.add("hidden");
    howtoOverlay.classList.add("hidden"); settingsOverlay.classList.add("hidden");
    pauseOverlay.classList.add("hidden"); gameoverOverlay.classList.add("hidden");
    upgradeOverlay.classList.add("hidden"); buildOverlay.classList.add("hidden"); shopOverlay.classList.add("hidden");
    hud.classList.remove("hidden");
    loadFloor(1); syncBodyClass();
  }

  function continueRun() {
    const savedRun = loadRunSave();
    if (!savedRun) {
      syncMenuStats();
      return;
    }
    audio.unlock(); audio.playChime();
    state.started = true; state.paused = false; state.gameOver = false; state.modalOpen = false; state.transitioning = false;
    state.draftOpen = false; state.buildOpen = false; state.workshopOpen = false; state.draftChoices = [];
    state.draftLockTime = 0; state.gameOverLockTime = 0;
    state.shopUnlocked = Boolean(savedRun.shopUnlocked);
    state.shopCooldowns = savedRun.shopCooldowns ? { ...savedRun.shopCooldowns } : {};
    state.shopBuys = savedRun.shopBuys ? { ...savedRun.shopBuys } : {};
    state.lastCursedFloor = typeof savedRun.lastCursedFloor === "number" ? savedRun.lastCursedFloor : -99;
    state.lastRelicFloor = typeof savedRun.lastRelicFloor === "number" ? savedRun.lastRelicFloor : -99;
    state.lastMythicFloor = typeof savedRun.lastMythicFloor === "number" ? savedRun.lastMythicFloor : -99;
    state.parallaxDefeats = savedRun.parallaxDefeats || 0;
    state.parallaxNextFloor = typeof savedRun.parallaxNextFloor === "number" ? savedRun.parallaxNextFloor : 101;
    state.parallaxActive = savedRun.parallaxActive ? { ...savedRun.parallaxActive } : null;
    state.beyondChasers = Array.isArray(savedRun.beyondChasers) ? savedRun.beyondChasers.slice(0, 6) : [];
    state.activeBeam = null;
    state.ownedUpgrades = { ...savedRun.ownedUpgrades };
    state.mods = combineMods(state.ownedUpgrades);
    state.freezeTime = 0; state.chronoDashBuff = 0; state.shotCount = 0;
    state.hitStreak = 0; state.killStreak = 0; state.momentumTimer = 0;
    state.secondWindUsed = Boolean(savedRun.secondWindUsed);
    state.mines = []; state.lightningArcs = [];
    state.player = createPlayer();
    state.player.dashCooldownMax = Math.max(0.22, 0.85 * state.mods.dashCdMult);
    state.timeLeft = Math.max(1.0, savedRun.timeLeft);
    state.elapsed = savedRun.elapsed || 0;
    state.tickAccum = 0;
    state.kills = savedRun.kills || 0;
    state.gearsCollected = savedRun.gearsCollected || 0;
    state.flashAlpha = 0; state.hitStop = 0;
    state.keys.clear(); state.mouseDown = false; damageFlash.style.opacity = "0";
    menuOverlay.classList.add("hidden"); workshopOverlay.classList.add("hidden");
    howtoOverlay.classList.add("hidden"); settingsOverlay.classList.add("hidden");
    pauseOverlay.classList.add("hidden"); gameoverOverlay.classList.add("hidden");
    upgradeOverlay.classList.add("hidden"); buildOverlay.classList.add("hidden");
    hud.classList.remove("hidden");
    loadFloor(savedRun.floor);
    state.bufferReady = Boolean(savedRun.bufferReady || state.mods.timeBuffer > 0);
    persistRunState();
    syncBodyClass();
  }

  function returnToMenu() {
    if (state.started && !state.gameOver) persistRunState();
    persistProgress();
    state.started = false; state.paused = false; state.gameOver = false; state.modalOpen = false;
    state.draftOpen = false; state.buildOpen = false; state.workshopOpen = false;
    state.keys.clear(); state.mouseDown = false;
    hud.classList.add("hidden"); bossHud.classList.add("hidden");
    pauseOverlay.classList.add("hidden"); gameoverOverlay.classList.add("hidden");
    upgradeOverlay.classList.add("hidden"); buildOverlay.classList.add("hidden");
    workshopOverlay.classList.add("hidden");
    document.body.classList.remove("is-beyond");
    floorClearBanner.classList.add("hidden"); menuOverlay.classList.remove("hidden");
    updateHud(); syncBodyClass();
  }

  function triggerGameOver() {
    if (state.mods.secondWind > 0 && !state.secondWindUsed) {
      state.secondWindUsed = true;
      state.timeLeft = 22.0;
      state.enemyBullets = [];
      state.player.invulnTime = 1.5;
      state.camera.shake = Math.max(state.camera.shake, 14);
      audio.playRewind();
      burstParticles(state.player.x, state.player.y, 28, "#2ee6c5", "#ffe18a", 90, 290);
      state.ripples.push({ x: state.player.x, y: state.player.y, radius: 14, maxRadius: 130, life: 0.5, maxLife: 0.5, color: "#ffe18a" });
      addPopup(state.player.x, state.player.y - 34, "SECOND WIND! +22.0s", "#ffe18a", 1.4);
      updateHud();
      return;
    }
    clearRunSave();
    state.shopUnlocked = false; state.shopOpen = false; state.shopCooldowns = {}; state.shopBuys = {}; state.lastCursedFloor = -99; state.lastRelicFloor = -99; state.lastMythicFloor = -99; state.activeBeam = null;
    document.body.classList.remove("is-beyond");
    shopOverlay.classList.add("hidden"); shopBtn.classList.add("hidden"); draftShopBtn.classList.add("hidden");
    persistProgress();
    state.gameOver = true; state.gameOverLockTime = 0; state.timeLeft = 0; state.mouseDown = false; state.keys.clear();
    retryBtn.disabled = false;
    gameoverMenuBtn.disabled = false;
    retryBtn.textContent = "Wind Again (Enter)";
    audio.playGameOver(); updateHud();
    statFloor.textContent = String(state.floor);
    statSurvived.textContent = `${state.elapsed.toFixed(1)}s`;
    statKills.textContent = String(state.kills);
    statGears.textContent = String(state.gearsCollected);
    gameoverOverlay.classList.remove("reveal-anim");
    void gameoverOverlay.offsetWidth;
    gameoverOverlay.classList.add("reveal-anim");
    gameoverOverlay.classList.remove("hidden"); syncBodyClass();
  }

  function setPaused(paused) {
    if (!state.started || state.gameOver || state.draftOpen || state.buildOpen) return;
    state.paused = paused;
    pauseOverlay.classList.toggle("hidden", !paused);
    if (paused) { state.keys.clear(); state.mouseDown = false; persistRunState(); }
    syncBodyClass();
  }

  function setMutedUI(muted) {
    audio.setMuted(muted);
    muteBtn.classList.toggle("muted", muted);
    muteIcon.textContent = muted ? "✕" : "♪";
    optAudio.checked = !muted;
  }

  function toggleMute() { audio.unlock(); setMutedUI(!audio.muted); }
  function addPopup(x, y, text, color, life = 0.85) {
    if (state.popups.length > 32) state.popups.shift(); state.popups.push({ x, y, vy: -46, text, color, life, maxLife: life }); }

  function burstParticles(x, y, count, colorA, colorB, minSpd = 60, maxSpd = 210) {
    if (state.particles.length > 160) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = minSpd + Math.random() * (maxSpd - minSpd);
      state.particles.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, size: 1.8 + Math.random() * 2.8, life: 0.2 + Math.random() * 0.28, maxLife: 0.48, color: i % 2 === 0 ? colorA : colorB });
    }
  }

  function applyTimeDelta(delta, x, y) {
    state.timeLeft = Math.max(0, state.timeLeft + delta);
    if (delta > 0) addPopup(x, y - 16, `+${delta.toFixed(1)}s`, "#2ee6c5", 0.82);
    else if (delta < 0) addPopup(x, y - 18, `${delta.toFixed(1)}s`, "#ff6b6b", 0.92);
  }

  function damagePlayer(penalty) {
    const p = state.player;
    if (p.invulnTime > 0 || p.dashTime > 0 || state.gameOver || (state.room.gateOpen && !state.room.isBeyond)) return;
    if (state.bufferReady) {
      state.bufferReady = false;
      p.invulnTime = 0.9 + state.mods.invulnBonus;
      audio.playShieldBlock();
      state.ripples.push({ x: p.x, y: p.y, radius: 14, maxRadius: 84, life: 0.36, maxLife: 0.36, color: "#7be6ff" });
      burstParticles(p.x, p.y, 12, "#7be6ff", "#ffffff", 70, 190);
      addPopup(p.x, p.y - 24, "BLOCKED!", "#7be6ff", 0.95);
      return;
    }
    const scaled = Math.max(0.5, penalty * state.mods.takenMult);
    state.killStreak = 0;
    state.hitStreak = 0;
    p.invulnTime = 0.85 + state.mods.invulnBonus;
    state.flashAlpha = 0.9; state.camera.shake = Math.max(state.camera.shake, 11);
    audio.playPlayerHurt();
    burstParticles(p.x, p.y, 14, "#ff5b5b", "#ffe18a", 80, 220);
    state.ripples.push({ x: p.x, y: p.y, radius: 14, maxRadius: 72, life: 0.34, maxLife: 0.34, color: "#ff5b5b" });
    applyTimeDelta(-scaled, p.x, p.y);
    if (state.timeLeft <= 0) triggerGameOver();
  }

  function spawnPlayerBolt(x, y, angle, damage, speed, radius, extra = {}) {
    const isCrit = extra.forceCrit ? true : Math.random() < state.mods.critChance;
    const finalDmg = isCrit ? damage * state.mods.critMult : damage;
    state.bullets.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius,
      damage: finalDmg,
      baseDamage: damage,
      life: extra.life || 1.4,
      pierceLeft: (extra.pierceBonus || 0) + state.mods.pierce,
      bouncesLeft: extra.noBounce ? 0 : state.mods.bounces,
      bounceCount: 0,
      isCrit,
      vamp: !!extra.vamp,
      hitIds: new Set()
    });
  }

  function fireBullet() {
    const p = state.player;
    const m = state.mods;
    state.shotCount += 1;

    const dmg = Math.max(4, p.bulletDamage * m.damageMult);
    const spd = p.bulletSpeed * m.bulletSpeedMult;
    const rad = 5.5 * m.bulletSizeMult;
    const mx = p.x + Math.cos(p.angle) * (p.radius + 16);
    const my = p.y + Math.sin(p.angle) * (p.radius + 16);
    const vamp = m.vampiricChime > 0 && state.shotCount % 10 === 0;

    const boltScale = 1 + m.extraBolts * 0.16;
    if (m.chronoBeam > 0) {
      const len = 740;
      const bw = 9 + m.chronoBeam * 4 + Math.min(8, m.extraBolts * 0.7);
      const x1 = mx, y1 = my;
      const x2 = p.x + Math.cos(p.angle) * len;
      const y2 = p.y + Math.sin(p.angle) * len;
      state.activeBeam = { x1, y1, x2, y2, width: bw, life: 0.11, maxLife: 0.11 };
      const dx = Math.cos(p.angle), dy = Math.sin(p.angle);
      const beamDmg = dmg * (1.1 + (m.chronoBeam - 1) * 0.35) * boltScale;
      for (const e of state.enemies.slice()) {
        if (!e || e._killed || e.hp <= 0 || e.spawnTimer > 0) continue;
        const px = e.x - p.x, py = e.y - p.y;
        const proj = px * dx + py * dy;
        if (proj < 0 || proj > len) continue;
        const perp = Math.abs(px * -dy + py * dx);
        if (perp <= e.radius + bw) {
          const isCrit = Math.random() < m.critChance;
          applyEnemyDamage(e, state.enemies.indexOf(e), isCrit ? beamDmg * m.critMult : beamDmg, isCrit);
        }
      }
    } else {
      const count = 1 + m.extraBolts;
      if (count >= 12) {
        // Permanent cap: bolts surround the player in a full 360° clockwork ring
        for (let i = 0; i < count; i++) {
          const a = p.angle + (i * Math.PI * 2) / count;
          const bx = p.x + Math.cos(a) * (p.radius + 14);
          const by = p.y + Math.sin(a) * (p.radius + 14);
          spawnPlayerBolt(bx, by, a, dmg, spd, rad, { vamp: vamp && i === 0 });
        }
      } else {
        const spreadStep = Math.min(0.22, 0.14 + count * 0.01);
        for (let i = 0; i < count; i++) {
          const offset = (i - (count - 1) * 0.5) * spreadStep;
          spawnPlayerBolt(mx, my, p.angle + offset, dmg, spd, rad, { vamp: vamp && i === 0 });
        }
      }
    }

    if (m.rearTurret > 0) {
      for (let r = 0; r < m.rearTurret; r++) {
        const spread = m.rearTurret > 1 ? (r - 0.5) * 0.22 : 0;
        const ra = p.angle + Math.PI + spread;
        spawnPlayerBolt(p.x + Math.cos(ra) * (p.radius + 14), p.y + Math.sin(ra) * (p.radius + 14), ra, dmg * 0.85 * (1 + m.extraBolts * 0.08), spd * 0.95, rad * 0.9, { noBounce: true });
      }
    }

    if (m.twinEclipse > 0 && state.shotCount % 2 === 0) {
      const eDmg = dmg * (0.7 + (m.twinEclipse - 1) * 0.25) * boltScale;
      for (const side of [-1, 1]) {
        const ea = p.angle + side * 0.28;
        spawnPlayerBolt(p.x + Math.cos(ea) * 20, p.y + Math.sin(ea) * 20, ea, eDmg, spd * 0.96, rad * 1.25, { pierceBonus: 1, noBounce: true, life: 0.85 });
      }
    }

    if (m.temporalVolley > 0 && state.shotCount % 3 === 0) {
      const ea = state.lastAimAngle;
      for (let t = -1; t <= 1; t++) {
        const a = ea + t * 0.16;
        spawnPlayerBolt(p.x + Math.cos(a) * 18, p.y + Math.sin(a) * 18, a, dmg * 0.55 * boltScale, spd * 0.92, rad * 0.85, { isShard: true, noBounce: true, life: 0.95 });
      }
    }

    state.lastAimAngle = p.angle;

    if (m.gildedTempest > 0 && state.shotCount % 4 === 0) {
      for (let k = 0; k < 8; k++) {
        const a = p.angle + (k * Math.PI) / 4;
        spawnPlayerBolt(p.x + Math.cos(a) * 18, p.y + Math.sin(a) * 18, a, dmg * 0.65 * boltScale, spd * 0.9, rad * 0.85, { life: 0.95 });
      }
      state.ripples.push({ x: p.x, y: p.y, radius: 12, maxRadius: 56, life: 0.24, maxLife: 0.24, color: "#ffe18a" });
    }

    const momentumBoost = m.momentumEngine > 0 ? Math.min(0.45, state.hitStreak * 0.05 * m.momentumEngine) : 0;
    const chronoBoost = state.chronoDashBuff > 0 ? 0.35 * m.chronoDash : 0;
    const totalRate = Math.max(0.35, m.fireRateMult + momentumBoost + chronoBoost);
    const minFireCd = m.chronoBeam > 0 ? 0.085 : 0.055;
    p.fireTimer = Math.max(minFireCd, p.fireCooldown / totalRate);
    p.recoil = 6.5; state.camera.shake = Math.max(state.camera.shake, 2.2); audio.playShoot();

    for (let i = 0; i < 4; i++) {
      const a = p.angle + (Math.random() - 0.5) * 0.8, pspd = 80 + Math.random() * 110;
      state.particles.push({ x: mx, y: my, vx: Math.cos(a) * pspd, vy: Math.sin(a) * pspd, size: 1.8 + Math.random() * 1.5, life: 0.14, maxLife: 0.14, color: i % 2 === 0 ? "#2ee6c5" : "#ffe18a" });
    }
  }

  const MAX_KILL_CHAIN_DEPTH = 2;
  const MAX_KILLS_PER_CASCADE = 60;
  const MAX_CLOCKWORK_BOLTS_PER_CASCADE = 16;

  function handleEnemyKill(rootEnemy) {
    if (!rootEnemy || rootEnemy._killed) return;
    const m = state.mods;
    const killQueue = [{ enemy: rootEnemy, depth: 0 }];
    let processed = 0;
    let clockworkBoltsSpawned = 0;

    while (killQueue.length > 0 && processed < MAX_KILLS_PER_CASCADE) {
      const { enemy: e, depth } = killQueue.shift();
      if (!e || e._killed) continue;
      const realIndex = state.enemies.indexOf(e);
      if (realIndex === -1) continue;
      e._killed = true;
      e.hp = 0;
      state.enemies.splice(realIndex, 1);
      processed += 1;
      state.kills += 1;
      state.killStreak += 1;

      if (e.isBoss) {
        audio.playBossDefeat();
        save.bossesDefeated = (save.bossesDefeated || 0) + 1;
        state.hitStop = 0.09;
        state.camera.shake = Math.max(state.camera.shake, 18);
        burstParticles(e.x, e.y, 48, "#f2c14e", "#2ee6c5", 90, 340);
        state.ripples.push({ x: e.x, y: e.y, radius: 20, maxRadius: 210, life: 0.65, maxLife: 0.65, color: "#ffe18a" });
        if (e.isParallax) {
          state.parallaxDefeats = (state.parallaxDefeats || 0) + 1;
          state.parallaxNextFloor = state.floor + 30 + Math.floor(Math.random() * 6);
          state.parallaxActive = null;
          addPopup(e.x, e.y - 42, `${e.name} SHATTERED!`, "#0284c7", 1.65);
          addPopup(e.x, e.y - 68, `NEXT ENCOUNTER: F${state.parallaxNextFloor}+`, "#ffe18a", 1.15);
        } else {
          addPopup(e.x, e.y - 42, "BOSS DEFEATED!", "#ffe18a", 1.5);
        }
      } else {
        if (processed <= 4) audio.playEnemyKill();
        state.hitStop = Math.max(state.hitStop, 0.025);
        state.camera.shake = Math.max(state.camera.shake, e.type === "brute" ? 9 : 5.5);
        if (processed <= 8) {
          burstParticles(e.x, e.y, e.type === "brute" ? 22 : 14, "#f2c14e", "#2ee6c5", 70, 240);
          state.ripples.push({ x: e.x, y: e.y, radius: 10, maxRadius: e.type === "brute" ? 72 : 48, life: 0.28, maxLife: 0.28, color: "#f2c14e" });
        }
      }

      const rawGain = e.timeReward + m.killTimeBonus + (e.type === "brute" ? m.bruteTimeBonus : 0);
      const timeGain = Math.max(0.25, rawGain * (m.killTimeMult || 1));
      applyTimeDelta(timeGain, e.x, e.y);

      if (m.streakBonus > 0 && state.killStreak % 3 === 0) {
        applyTimeDelta(m.streakBonus, state.player.x, state.player.y - 26);
        if (processed <= 4) {
          addPopup(state.player.x, state.player.y - 44, `STREAK ×${state.killStreak}!`, "#ffe18a", 0.95);
        }
      }

      if (m.pendulumWard > 0) {
        const need = Math.max(8, 14 - m.pendulumWard * 2);
        if (state.kills % need === 0) {
          state.bufferReady = true;
          applyTimeDelta(1.5, state.player.x, state.player.y - 24);
          addPopup(state.player.x, state.player.y - 46, "WARD RESTORED!", "#ff9f68", 1.0);
        }
      }

      if (m.solarCore > 0 && e.burnTime > 0 && processed <= 10) {
        for (const o of state.enemies) {
          if (!o || o._killed || o.hp <= 0) continue;
          if (Math.hypot(o.x - e.x, o.y - e.y) <= 145) {
            o.burnTime = Math.max(o.burnTime || 0, 2.5);
            o.burnDps = Math.max(o.burnDps || 0, (e.burnDps || 10) * 0.9);
          }
        }
      }

      let gearCount = e.gears + m.guaranteedExtraGears;
      if (m.extraGearChance > 0 && Math.random() < Math.min(1, m.extraGearChance)) gearCount += 1;
      gearCount = Math.round(gearCount * m.gearMult);
      for (let g = 0; g < gearCount; g++) {
        const a = Math.random() * Math.PI * 2, spd = 55 + Math.random() * (e.isBoss ? 180 : 85);
        if (state.gears.length < 70) {
          state.gears.push({ x: e.x, y: e.y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, phase: Math.random() * Math.PI * 2 });
        } else {
          state.gearsCollected += 1; save.gears += 1;
        }
      }

      if (e.isBoss) {
        // Clear any remaining boss minions immediately on boss defeat
        for (const minion of state.enemies) {
          if (minion) minion._killed = true;
          burstParticles(minion.x, minion.y, 10, "#2ee6c5", "#ffe18a", 50, 150);
        }
        state.enemies = [];
        state.enemyBullets = [];
        persistProgress();
        break;
      }

      if (depth < MAX_KILL_CHAIN_DEPTH && m.explosiveCogs > 0) {
        const expR = Math.min(180, 90 + m.explosiveCogs * 18);
        const procBoltScale = 1 + (m.extraBolts || 0) * 0.1;
        const expDmg = 26 * m.explosiveCogs * m.damageMult * procBoltScale;
        if (processed <= 6) {
          state.ripples.push({ x: e.x, y: e.y, radius: 10, maxRadius: expR, life: 0.3, maxLife: 0.3, color: "#ff9c42" });
          burstParticles(e.x, e.y, 12, "#ff9c42", "#ffe18a", 80, 220);
        }
        for (const o of state.enemies) {
          if (!o || o._killed || o.hp <= 0) continue;
          if (Math.hypot(o.x - e.x, o.y - e.y) <= expR + o.radius) {
            o.hp -= expDmg; o.hitFlash = 0.09;
            if (o.hp <= 0) killQueue.push({ enemy: o, depth: depth + 1 });
          }
        }
      }

      if (depth < MAX_KILL_CHAIN_DEPTH && m.reapersShock > 0) {
        const sr = Math.min(220, 125 + m.reapersShock * 25);
        const sdmg = 32 * m.reapersShock * m.damageMult * (1 + (m.extraBolts || 0) * 0.1);
        if (processed <= 6) {
          state.ripples.push({ x: e.x, y: e.y, radius: 14, maxRadius: sr, life: 0.38, maxLife: 0.38, color: "#2ee6c5" });
        }
        for (const o of state.enemies) {
          if (!o || o._killed || o.hp <= 0) continue;
          if (Math.hypot(o.x - e.x, o.y - e.y) <= sr + o.radius) {
            o.hp -= sdmg; o.hitFlash = 0.09;
            if (o.hp <= 0) killQueue.push({ enemy: o, depth: depth + 1 });
          }
        }
      }

      if (m.masterClockwork > 0 && clockworkBoltsSpawned < MAX_CLOCKWORK_BOLTS_PER_CASCADE) {
        const dmg = 16 * m.damageMult * m.masterClockwork * (1 + (m.extraBolts || 0) * 0.1);
        const toSpawn = Math.min(4, MAX_CLOCKWORK_BOLTS_PER_CASCADE - clockworkBoltsSpawned);
        for (let k = 0; k < toSpawn; k++) {
          const a = Math.random() * Math.PI * 2;
          spawnPlayerBolt(e.x, e.y, a, dmg, 540, 5.0, { pierceBonus: 2, noBounce: true, life: 0.9 });
          clockworkBoltsSpawned += 1;
        }
      }
    }
  }

  function applyEnemyDamage(e, index, dmg, isCrit) {
    if (!e || e.hp <= 0 || state.enemies.indexOf(e) === -1) return;
    const m = state.mods;
    const boltScale = 1 + (m.extraBolts || 0) * 0.16;
    const finalDmg = e.isBoss && m.epochBreaker > 0 ? dmg * (1 + 0.15 * m.epochBreaker) : dmg;
    e.hp -= finalDmg;
    e.hitFlash = 0.09;
    state.hitStreak += 1;
    state.momentumTimer = 2.4;
    if (m.emberRounds > 0) {
      e.burnTime = 3.0;
      e.burnDps = Math.max(e.burnDps || 0, Math.max(8, finalDmg * 0.28 * m.emberRounds * boltScale));
    }
    if (m.prismSplit > 0 && state.time - (e._lastSplit || -1) > 0.28) {
      e._lastSplit = state.time;
      const baseA = Math.atan2(e.y - state.player.y, e.x - state.player.x);
      const sdmg = Math.max(6, finalDmg * 0.45 * boltScale);
      spawnPlayerBolt(e.x, e.y, baseA + 0.55, sdmg, 540, 4.2, { isShard: true, noBounce: true, life: 0.7 });
      spawnPlayerBolt(e.x, e.y, baseA - 0.55, sdmg, 540, 4.2, { isShard: true, noBounce: true, life: 0.7 });
    }
    if (m.chronosSnare > 0 && Math.random() < 0.12 + (m.chronosSnare - 1) * 0.05) {
      tryFreezeEnemy(e, 0.45);
      e.hp -= finalDmg * 0.35 * m.chronosSnare * boltScale;
    }
    if (m.sunderGear > 0 && state.hitStreak % 5 === 0) {
      const sr = 115;
      const sdmg = finalDmg * 0.55 * m.sunderGear * boltScale;
      state.ripples.push({ x: e.x, y: e.y, radius: 12, maxRadius: sr, life: 0.28, maxLife: 0.28, color: "#ff9f68" });
      for (const o of state.enemies.slice()) {
        if (!o || o._killed || o.hp <= 0 || o.id === e.id) continue;
        if (Math.hypot(o.x - e.x, o.y - e.y) <= sr + o.radius) {
          o.hp -= sdmg; o.hitFlash = 0.08;
          if (o.hp <= 0) handleEnemyKill(o);
        }
      }
    }
    if (m.astralCascade > 0 && state.hitStreak % 6 === 0) {
      const ar = 130;
      const admg = finalDmg * 0.75 * m.astralCascade * boltScale;
      state.ripples.push({ x: e.x, y: e.y, radius: 16, maxRadius: ar, life: 0.34, maxLife: 0.34, color: "#7cf7ff" });
      burstParticles(e.x, e.y, 10, "#7cf7ff", "#ffe18a", 70, 210);
      for (const o of state.enemies.slice()) {
        if (!o || o._killed || o.hp <= 0) continue;
        if (Math.hypot(o.x - e.x, o.y - e.y) <= ar + o.radius) {
          o.hp -= admg; o.hitFlash = 0.08;
          if (o.hp <= 0) handleEnemyKill(o);
        }
      }
    }

    if (e.isBoss && e.phase === 1 && e.hp > 0 && e.hp <= e.maxHp * 0.5) {
      e.phase = 2;
      e.fireCooldown *= 0.78;
      e.speed *= 1.24;
      audio.playBossPhase();
      state.camera.shake = Math.max(state.camera.shake, 12);
      state.ripples.push({ x: e.x, y: e.y, radius: 22, maxRadius: 190, life: 0.5, maxLife: 0.5, color: "#ff5b5b" });
      addPopup(e.x, e.y - 54, "PHASE II!", "#ff6b6b", 1.2);
      // Spawn 2 helper minions
      const helperType = e.type === "boss_warden" ? "cogwalker" : "springskitter";
      for (let s = 0; s < 2; s++) {
        const pos = findSpawnPos(140);
        const m = createEnemy(helperType, pos.x, pos.y, state.floor, computePlayerPower());
        m.id = state.nextEnemyId++;
        m.frozenTime = 0; m.slowTime = 0; m.dashHit = false;
        state.enemies.push(m);
      }
    }

    if (isCrit) {
      audio.playCrit();
      addPopup(e.x, e.y - 16, `${Math.round(finalDmg)}!`, "#ffe18a", 0.55);
      if (m.eternalHand > 0) {
        tryFreezeEnemy(e, 0.6);
        if (state.time - (state.lastEternalBonusAt || -10) >= 0.6) {
          state.lastEternalBonusAt = state.time;
          applyTimeDelta(0.25 * m.eternalHand, e.x, e.y - 26);
        }
      }
      if (m.epochBreaker > 0) {
        const edmg = finalDmg * 0.5 * boltScale;
        state.ripples.push({ x: e.x, y: e.y, radius: 10, maxRadius: 85, life: 0.24, maxLife: 0.24, color: "#7cf7ff" });
        for (const o of state.enemies.slice()) {
          if (!o || o._killed || o.hp <= 0 || o.id === e.id) continue;
          if (Math.hypot(o.x - e.x, o.y - e.y) <= 85 + o.radius) {
            o.hp -= edmg; o.hitFlash = 0.08;
            if (o.hp <= 0) handleEnemyKill(o);
          }
        }
      }
    }

    if (e.hp <= 0) {
      handleEnemyKill(e, index);
    } else {
      audio.playEnemyHit();
      if (state.mods.chainLightning > 0 && Math.random() < 0.28) {
        let nearest = null, bestD = 220, nearestIdx = -1;
        for (let k = 0; k < state.enemies.length; k++) {
          const o = state.enemies[k];
          if (o.id === e.id || o.spawnTimer > 0) continue;
          const d = Math.hypot(o.x - e.x, o.y - e.y);
          if (d < bestD) { bestD = d; nearest = o; nearestIdx = k; }
        }
        if (nearest) {
          state.lightningArcs.push({ x1: e.x, y1: e.y, x2: nearest.x, y2: nearest.y, life: 0.16, maxLife: 0.16 });
          nearest.hp -= finalDmg * 0.5 * m.chainLightning * (1 + (m.extraBolts || 0) * 0.1);
          nearest.hitFlash = 0.1;
          if (nearest.hp <= 0) handleEnemyKill(nearest, nearestIdx);
        }
      }
    }
  }

  function pointInRect(x, y, r, rect) {
    const cx = Math.max(rect.x, Math.min(x, rect.x + rect.w));
    const cy = Math.max(rect.y, Math.min(y, rect.y + rect.h));
    const dx = x - cx, dy = y - cy;
    return dx * dx + dy * dy <= r * r;
  }

  function resolveCircleVsAABB(entity, rect) {
    const cx = Math.max(rect.x, Math.min(entity.x, rect.x + rect.w));
    const cy = Math.max(rect.y, Math.min(entity.y, rect.y + rect.h));
    const dx = entity.x - cx, dy = entity.y - cy, distSq = dx * dx + dy * dy;
    if (distSq < entity.radius * entity.radius) {
      if (distSq > 0.0001) {
        const dist = Math.sqrt(distSq), overlap = entity.radius - dist;
        entity.x += (dx / dist) * overlap; entity.y += (dy / dist) * overlap;
      } else {
        const l = entity.x - rect.x, r = rect.x + rect.w - entity.x, t = entity.y - rect.y, b = rect.y + rect.h - entity.y;
        const m = Math.min(l, r, t, b);
        if (m === l) entity.x = rect.x - entity.radius;
        else if (m === r) entity.x = rect.x + rect.w + entity.radius;
        else if (m === t) entity.y = rect.y - entity.radius;
        else entity.y = rect.y + rect.h + entity.radius;
      }
      return true;
    }
    return false;
  }

  function clampToRoom(entity) {
    let hit = false;
    const hw = state.room.width * 0.5 - entity.radius, hh = state.room.height * 0.5 - entity.radius;
    if (entity.x < -hw) { entity.x = -hw; entity.vx = Math.max(0, entity.vx); hit = true; }
    if (entity.x > hw) { entity.x = hw; entity.vx = Math.min(0, entity.vx); hit = true; }
    if (entity.y < -hh) { entity.y = -hh; entity.vy = Math.max(0, entity.vy); hit = true; }
    if (entity.y > hh) { entity.y = hh; entity.vy = Math.min(0, entity.vy); hit = true; }
    return hit;
  }

  if (state.isTouch) document.body.classList.add("is-touch");

  function getMoveInput() {
    let mx = 0, my = 0;
    if (state.keys.has("KeyW") || state.keys.has("ArrowUp")) my -= 1;
    if (state.keys.has("KeyS") || state.keys.has("ArrowDown")) my += 1;
    if (state.keys.has("KeyA") || state.keys.has("ArrowLeft")) mx -= 1;
    if (state.keys.has("KeyD") || state.keys.has("ArrowRight")) mx += 1;
    if (state.touchMove.active) {
      mx += state.touchMove.dx;
      my += state.touchMove.dy;
    }
    const len = Math.hypot(mx, my);
    if (len > 1 || (len > 0 && !state.touchMove.active)) { mx /= len; my /= len; }
    return { mx, my };
  }

  function resetTouchInputs() {
    state.touchMove.id = null; state.touchMove.dx = 0; state.touchMove.dy = 0; state.touchMove.active = false;
    state.touchAim.id = null; state.touchAim.dx = 0; state.touchAim.dy = 0; state.touchAim.mag = 0; state.touchAim.active = false;
    if (touchMoveKnob) touchMoveKnob.style.transform = "translate3d(0,0,0)";
    if (touchAimKnob) touchAimKnob.style.transform = "translate3d(0,0,0)";
    if (touchMoveBase) touchMoveBase.classList.remove("active");
    if (touchAimBase) touchAimBase.classList.remove("active");
  }

  function triggerDash() {
    const p = state.player;
    const m = state.mods;
    if (p.dashCooldown > 0 || p.dashTime > 0) return;
    const { mx, my } = getMoveInput();
    if (mx !== 0 || my !== 0) { p.dashDirX = mx; p.dashDirY = my; }
    else { p.dashDirX = Math.cos(p.angle); p.dashDirY = Math.sin(p.angle); }
    p.dashTime = p.dashDuration;
    p.dashCooldownMax = getDashCooldownMax(m);
    p.dashCooldown = p.dashCooldownMax;
    for (const e of state.enemies) e.dashHit = false;

    state.camera.shake = Math.max(state.camera.shake, 4.5); audio.playDash();
    state.ripples.push({ x: p.x, y: p.y, radius: 12, maxRadius: 58, life: 0.28, maxLife: 0.28 });
    burstParticles(p.x, p.y, 10, "#2ee6c5", "#f2c14e", 60, 175);

    if (m.chronoDash > 0) state.chronoDashBuff = 1.8;

    if (m.frostDash > 0) {
      for (const e of state.enemies) {
        if (Math.hypot(e.x - p.x, e.y - p.y) < 165) {
          const sDur = (e.isBoss || e.isParallax || e.isSubBoss) ? 0.8 : 1.6;
          e.slowTime = Math.max(e.slowTime || 0, sDur);
        }
      }
      state.ripples.push({ x: p.x, y: p.y, radius: 18, maxRadius: 165, life: 0.35, maxLife: 0.35, color: "#6ec3ff" });
    }

    if (m.freezeOnDash > 0 && !state.room.gateOpen && (state.freezeCd || 0) <= 0) {
      state.freezeTime = Math.max(state.freezeTime, m.freezeOnDash);
      state.freezeCd = 7.5;
      audio.playFreeze();
      addPopup(p.x, p.y - 26, "TIME FROZEN!", "#8efff0", 0.9);
      state.ripples.push({ x: p.x, y: p.y, radius: 16, maxRadius: 140, life: 0.42, maxLife: 0.42, color: "#8efff0" });
    }

    if (m.zeroPointMine > 0 && state.mines.length < 10) {
      state.mines.push({ x: p.x, y: p.y, radius: 95, fuse: 2.2, damage: 48 * m.zeroPointMine * m.damageMult * (1 + (m.extraBolts || 0) * 0.1) });
    }
    if (m.aetherCapacitor > 0) {
      const capDmg = Math.max(12, p.bulletDamage * m.damageMult * 0.9 * m.aetherCapacitor * (1 + (m.extraBolts || 0) * 0.16));
      const targets = state.enemies
        .filter((o) => o && !o._killed && o.hp > 0 && o.spawnTimer <= 0 && Math.hypot(o.x - p.x, o.y - p.y) <= 260)
        .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))
        .slice(0, 4);
      for (const t of targets) {
        state.lightningArcs.push({ x1: p.x, y1: p.y, x2: t.x, y2: t.y, life: 0.2, maxLife: 0.2 });
        applyEnemyDamage(t, state.enemies.indexOf(t), capDmg, false);
      }
    }
  }

  continueBtn.addEventListener("click", continueRun);
  startBtn.addEventListener("click", startRun);
  window.addEventListener("pagehide", () => { if (state.started && !state.gameOver) persistRunState(); });
  workshopBtn.addEventListener("click", () => {
    state.workshopOpen = true;
    menuOverlay.classList.add("hidden");
    renderWorkshop();
    workshopOverlay.classList.remove("hidden");
    syncBodyClass();
  });
  workshopCloseBtn.addEventListener("click", () => {
    state.workshopOpen = false;
    workshopOverlay.classList.add("hidden");
    menuOverlay.classList.remove("hidden");
    syncMenuStats();
    syncBodyClass();
  });
  workshopResetBtn.addEventListener("click", () => {
    if (!window.confirm("Reset all saved gears, unlocks, and deepest floor?")) return;
    save = resetSave();
    metaMods = computeMetaMods(save.meta);
    state.deepestFloor = 1;
    state.mods = combineMods(state.ownedUpgrades);
    renderWorkshop();
    syncMenuStats();
  });

  howtoBtn.addEventListener("click", () => { state.modalOpen = true; menuOverlay.classList.add("hidden"); howtoOverlay.classList.remove("hidden"); syncBodyClass(); });
  howtoCloseBtn.addEventListener("click", () => { state.modalOpen = false; howtoOverlay.classList.add("hidden"); menuOverlay.classList.remove("hidden"); syncBodyClass(); });
  settingsBtn.addEventListener("click", () => { state.modalOpen = true; menuOverlay.classList.add("hidden"); settingsOverlay.classList.remove("hidden"); syncBodyClass(); });
  settingsCloseBtn.addEventListener("click", () => { state.modalOpen = false; settingsOverlay.classList.add("hidden"); menuOverlay.classList.remove("hidden"); syncBodyClass(); });
  optAudio.addEventListener("change", () => setMutedUI(!optAudio.checked));
  optShake.addEventListener("change", () => { state.settings.shake = optShake.checked; });
  optVignette.addEventListener("change", () => { state.settings.vignette = optVignette.checked; });

  buildBtn.addEventListener("click", () => toggleBuildOverlay());
  buildCloseBtn.addEventListener("click", () => toggleBuildOverlay(false));
  shopBtn.addEventListener("click", () => toggleShopOverlay());
  draftShopBtn.addEventListener("click", () => toggleShopOverlay(true));
  shopCloseBtn.addEventListener("click", () => toggleShopOverlay(false));

  resumeBtn.addEventListener("click", () => setPaused(false));
  pauseRestartBtn.addEventListener("click", startRun);
  pauseMenuBtn.addEventListener("click", returnToMenu);
  retryBtn.addEventListener("click", startRun);
  gameoverMenuBtn.addEventListener("click", returnToMenu);
  muteBtn.addEventListener("click", toggleMute);

  window.addEventListener("resize", () => renderer.resize());
  window.addEventListener("mousemove", (e) => {
    state.mouseScreen.x = e.clientX;
    state.mouseScreen.y = e.clientY;
    state.lastInputMode = "mouse";
  });
  window.addEventListener("mousedown", (e) => {
    state.lastInputMode = "mouse";
    if (e.button === 0 && state.started && !state.paused && !state.gameOver && !state.transitioning && !state.draftOpen && !state.buildOpen && !state.shopOpen && !state.workshopOpen) {
      audio.unlock(); state.mouseDown = true;
    }
  });
  window.addEventListener("mouseup", (e) => { if (e.button === 0) state.mouseDown = false; });

  window.addEventListener("keydown", (e) => {
    const code = e.code;
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab"].includes(code)) e.preventDefault();
    if (code === "KeyM") { toggleMute(); return; }

    if (state.shopOpen && (code === "Escape" || code === "KeyB")) {
      toggleShopOverlay(false);
      return;
    }
    if (state.draftOpen) {
      if (state.draftLockTime > 0) return;
      if (code === "Digit1" && state.draftChoices[0]) applyUpgrade(state.draftChoices[0]);
      else if (code === "Digit2" && state.draftChoices[1]) applyUpgrade(state.draftChoices[1]);
      else if (code === "Digit3" && state.draftChoices[2]) applyUpgrade(state.draftChoices[2]);
      return;
    }

    if (code === "Tab" && state.started && !state.gameOver && !state.paused) {
      toggleBuildOverlay();
      return;
    }
    if (code === "KeyB" && state.started && !state.gameOver) {
      toggleShopOverlay();
      return;
    }

    if (code === "Escape" || code === "KeyP") {
      if (state.workshopOpen) {
        state.workshopOpen = false;
        workshopOverlay.classList.add("hidden");
        menuOverlay.classList.remove("hidden");
        syncBodyClass();
      } else if (state.shopOpen) {
        toggleShopOverlay(false);
      } else if (state.buildOpen) {
        toggleBuildOverlay(false);
      } else if (state.modalOpen) {
        state.modalOpen = false; howtoOverlay.classList.add("hidden"); settingsOverlay.classList.add("hidden");
        menuOverlay.classList.remove("hidden"); syncBodyClass();
      } else if (state.started && !state.gameOver) {
        setPaused(!state.paused);
      }
      return;
    }

    if (!state.started && !state.modalOpen && !state.workshopOpen && code === "Enter") { startRun(); return; }
    if (state.gameOver && state.gameOverLockTime <= 0 && (code === "Enter" || code === "KeyR")) { startRun(); return; }
    state.keys.add(code);
    if (state.started && !state.paused && !state.gameOver && !state.transitioning && !state.buildOpen && code === "Space") triggerDash();
  });
  window.addEventListener("keyup", (e) => state.keys.delete(e.code));
  window.addEventListener("blur", () => { state.keys.clear(); state.mouseDown = false; resetTouchInputs(); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { state.keys.clear(); state.mouseDown = false; resetTouchInputs(); }
  });

  function enableTouchMode() {
    if (!state.isTouch) {
      state.isTouch = true;
      document.body.classList.add("is-touch");
    }
    state.lastInputMode = "touch";
    audio.unlock();
  }
  window.addEventListener("touchstart", enableTouchMode, { once: true, passive: true });

  function updateJoystickVisual(stick, base, knob, clientX, clientY) {
    const maxR = base ? Math.max(30, base.offsetWidth * 0.36) : 36;
    const rawX = clientX - stick.ox;
    const rawY = clientY - stick.oy;
    const dist = Math.hypot(rawX, rawY);
    const clamped = Math.min(dist, maxR);
    const nx = dist > 0 ? rawX / dist : 0;
    const ny = dist > 0 ? rawY / dist : 0;
    stick.dx = nx * (clamped / maxR);
    stick.dy = ny * (clamped / maxR);
    stick.mag = clamped / maxR;
    if (knob) knob.style.transform = `translate3d(${(nx * clamped).toFixed(1)}px, ${(ny * clamped).toFixed(1)}px, 0)`;
  }

  function bindJoystick(zone, base, knob, stick) {
    if (!zone || !base || !knob) return;
    zone.addEventListener("touchstart", (e) => {
      if (!state.started || state.paused || state.gameOver || state.transitioning || state.draftOpen || state.buildOpen || state.shopOpen || state.workshopOpen) return;
      e.preventDefault();
      audio.unlock();
      if (stick.id !== null) return;
      const t = e.changedTouches[0];
      const rect = base.getBoundingClientRect();
      stick.id = t.identifier;
      stick.ox = rect.left + rect.width * 0.5;
      stick.oy = rect.top + rect.height * 0.5;
      stick.active = true;
      base.classList.add("active");
      updateJoystickVisual(stick, base, knob, t.clientX, t.clientY);
    }, { passive: false });

    zone.addEventListener("touchmove", (e) => {
      if (stick.id === null) return;
      for (const t of e.changedTouches) {
        if (t.identifier === stick.id) {
          e.preventDefault();
          updateJoystickVisual(stick, base, knob, t.clientX, t.clientY);
          break;
        }
      }
    }, { passive: false });

    const endTouch = (e) => {
      if (stick.id === null) return;
      for (const t of e.changedTouches) {
        if (t.identifier === stick.id) {
          stick.id = null;
          stick.dx = 0; stick.dy = 0; stick.mag = 0; stick.active = false;
          base.classList.remove("active");
          knob.style.transform = "translate3d(0,0,0)";
          break;
        }
      }
    };
    zone.addEventListener("touchend", endTouch, { passive: true });
    zone.addEventListener("touchcancel", endTouch, { passive: true });
  }

  bindJoystick(touchMoveZone, touchMoveBase, touchMoveKnob, state.touchMove);
  bindJoystick(touchAimZone, touchAimBase, touchAimKnob, state.touchAim);

  if (touchDashBtn) {
    touchDashBtn.addEventListener("touchstart", (e) => {
      e.preventDefault();
      audio.unlock();
      if (state.started && !state.paused && !state.gameOver && !state.transitioning && !state.buildOpen && !state.draftOpen && !state.shopOpen) {
        triggerDash();
      }
    }, { passive: false });
    touchDashBtn.addEventListener("click", (e) => {
      e.preventDefault();
      if (state.started && !state.paused && !state.gameOver && !state.transitioning && !state.buildOpen && !state.draftOpen && !state.shopOpen) {
        triggerDash();
      }
    });
  }
  if (touchPauseBtn) {
    touchPauseBtn.addEventListener("click", () => {
      if (state.started && !state.gameOver) {
        resetTouchInputs();
        setPaused(!state.paused);
      }
    });
  }

  function update(dt) {
    state.time += dt;
    for (const d of state.dust) {
      d.x += d.vx * dt; d.y += d.vy * dt;
      if (d.y > 1.02) { d.y = -0.02; d.x = Math.random(); }
      if (d.x < -0.02) d.x = 1.02; if (d.x > 1.02) d.x = -0.02;
    }
    if (state.flashAlpha > 0) {
      state.flashAlpha = Math.max(0, state.flashAlpha - dt * 3.2);
      damageFlash.style.opacity = String(state.flashAlpha.toFixed(3));
    }
    if (state.draftOpen && state.draftLockTime > 0) {
      const prevSec = Math.ceil(state.draftLockTime);
      state.draftLockTime = Math.max(0, state.draftLockTime - dt);
      const nextSec = Math.ceil(state.draftLockTime);
      if (state.draftLockTime <= 0) {
        upgradeCards.classList.remove("input-locked");
        const cards = upgradeCards.querySelectorAll(".upgrade-card");
        for (const c of cards) c.disabled = false;
        if (draftSub) {
          draftSub.classList.remove("is-locked");
          draftSub.innerHTML = 'Pick 1 of 3 clockwork modifications (<kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd>) to unlock the gate.';
        }
      } else if (nextSec !== prevSec && draftSub) {
        draftSub.textContent = `Unlocks in ${nextSec}s... (prevents accidental clicks)`;
      }
    }
    if (state.gameOver && state.gameOverLockTime > 0) {
      const prevSec = Math.ceil(state.gameOverLockTime);
      state.gameOverLockTime = Math.max(0, state.gameOverLockTime - dt);
      const nextSec = Math.ceil(state.gameOverLockTime);
      if (state.gameOverLockTime <= 0) {
        retryBtn.disabled = false;
        gameoverMenuBtn.disabled = false;
        retryBtn.textContent = "Wind Again (Enter)";
      } else if (nextSec !== prevSec) {
        retryBtn.textContent = `Wind Again (${nextSec}s)`;
      }
    }
    if (!state.started || state.paused || state.gameOver || state.transitioning || state.draftOpen || state.buildOpen || state.shopOpen || state.workshopOpen) {
      if (!state.draftOpen && !state.buildOpen && !state.paused) {
        state.camera.x = Math.sin(state.time * 0.25) * 18;
        state.camera.y = Math.cos(state.time * 0.2) * 12;
      }
      return;
    }
    if (state.hitStop > 0) { state.hitStop = Math.max(0, state.hitStop - dt); return; }
    if (state.particles.length > 180) state.particles.splice(0, state.particles.length - 180);
    if (state.bullets.length > 180) state.bullets.splice(0, state.bullets.length - 180);
    if (state.enemyBullets.length > 220) state.enemyBullets.splice(0, state.enemyBullets.length - 220);
    if (state.ripples.length > 18) state.ripples.splice(0, state.ripples.length - 18);
    if (state.afterimages.length > 12) state.afterimages.splice(0, state.afterimages.length - 12);
    if (state.lightningArcs.length > 18) state.lightningArcs.splice(0, state.lightningArcs.length - 18);

    if (state.freezeTime > 0) state.freezeTime = Math.max(0, state.freezeTime - dt);
    if (state.freezeCd > 0) state.freezeCd = Math.max(0, state.freezeCd - dt);
    if (state.parallaxFreezeTime > 0) state.parallaxFreezeTime = Math.max(0, state.parallaxFreezeTime - dt);
    if (state.chronoDashBuff > 0) state.chronoDashBuff = Math.max(0, state.chronoDashBuff - dt);
    if (state.activeBeam && state.activeBeam.life > 0) {
      state.activeBeam.life = Math.max(0, state.activeBeam.life - dt);
    }
    if (state.mods.orbitingCogs > 0) {
      state.orbitAngle = (state.orbitAngle || 0) + dt * (2.6 + state.mods.orbitingCogs * 0.35);
      const count = Math.min(6, state.mods.orbitingCogs + 1);
      const orbitR = state.player.radius + 44;
      const cogDmg = 18 * state.mods.orbitingCogs * state.mods.damageMult * (1 + (state.mods.extraBolts || 0) * 0.16);
      for (const e of state.enemies.slice()) {
        if (!e || e._killed || e.hp <= 0 || e.spawnTimer > 0) continue;
        if (state.time - (e._lastCogHit || -1) < 0.35) continue;
        for (let i = 0; i < count; i++) {
          const a = state.orbitAngle + (i * Math.PI * 2) / count;
          const cx = state.player.x + Math.cos(a) * orbitR;
          const cy = state.player.y + Math.sin(a) * orbitR;
          if (Math.hypot(e.x - cx, e.y - cy) <= e.radius + 14) {
            e._lastCogHit = state.time;
            applyEnemyDamage(e, state.enemies.indexOf(e), cogDmg, false);
            break;
          }
        }
      }
    }
    if (state.mods.emberRounds > 0) {
      for (const e of state.enemies.slice()) {
        if (!e || e._killed || e.hp <= 0 || !e.burnTime || e.burnTime <= 0) continue;
        e.burnTime = Math.max(0, e.burnTime - dt);
        e.hp -= (e.burnDps || 8) * dt;
        if (e.hp <= 0) handleEnemyKill(e);
      }
    }
    if (state.momentumTimer > 0) {
      state.momentumTimer -= dt;
      if (state.momentumTimer <= 0) state.hitStreak = 0;
    }

    const worldFrozen = state.freezeTime > 0;
    if ((!state.room.gateOpen || state.room.isBeyond) && !worldFrozen) {
      state.elapsed += dt;
      state.timeLeft = Math.max(0, state.timeLeft - dt * state.mods.drainRate);
      if (state.timeLeft <= 0) { triggerGameOver(); return; }
      const urgency = Math.max(0, Math.min(1, (20 - state.timeLeft) / 16));
      const tickInterval = state.timeLeft <= 5 ? 0.22 : state.timeLeft <= 10 ? 0.34 : state.timeLeft <= 20 ? 0.56 : 1.0;
      state.tickAccum += dt;
      if (state.tickAccum >= tickInterval) { state.tickAccum = 0; audio.playTick(0.32 + urgency * 0.45, urgency); }
    }
    updateHud();

    const p = state.player;
    const m = state.mods;
    const pFrozen = state.parallaxFreezeTime > 0;
    const rawMove = getMoveInput();
    const mx = pFrozen ? 0 : rawMove.mx;
    const my = pFrozen ? 0 : rawMove.my;
    const isMoving = mx !== 0 || my !== 0;
    if (pFrozen) { p.vx = 0; p.vy = 0; p.dashTime = 0; }

    if (p.dashCooldown > 0) {
      const cdRate = 1 + (isMoving ? m.kineticDash : 0);
      p.dashCooldown = Math.max(0, p.dashCooldown - dt * cdRate);
    }
    if (p.fireTimer > 0) p.fireTimer = Math.max(0, p.fireTimer - dt);
    if (p.invulnTime > 0) p.invulnTime = Math.max(0, p.invulnTime - dt);
    if (p.recoil > 0) p.recoil = Math.max(0, p.recoil - dt * 42);
    dashBarFill.style.width = `${p.dashCooldown <= 0 ? 100 : Math.max(0, (1 - p.dashCooldown / p.dashCooldownMax) * 100)}%`;
    if (touchDashBtn) touchDashBtn.classList.toggle("on-cooldown", p.dashCooldown > 0);

    const viewScale = renderer.viewScale || 1;
    if (!pFrozen) {
      if (state.touchAim.active && state.touchAim.mag > 0.14) {
        p.angle = Math.atan2(state.touchAim.dy, state.touchAim.dx);
        if (p.fireTimer <= 0) fireBullet();
      } else if (state.mouseDown || state.lastInputMode === "mouse") {
        const wmx = (state.mouseScreen.x - renderer.width * 0.5) / viewScale + state.camera.x;
        const wmy = (state.mouseScreen.y - renderer.height * 0.5) / viewScale + state.camera.y;
        p.angle = Math.atan2(wmy - p.y, wmx - p.x);
        if (state.mouseDown && p.fireTimer <= 0) fireBullet();
      }
    } else if (isMoving && !state.touchAim.active) {
      p.angle = Math.atan2(my, mx);
    }

    const moveSpeed = p.speed * m.moveSpeedMult;
    const dashSpeed = p.dashSpeed * m.dashSpeedMult;

    if (p.dashTime > 0) {
      p.dashTime = Math.max(0, p.dashTime - dt);
      p.vx = p.dashDirX * dashSpeed; p.vy = p.dashDirY * dashSpeed;
      p.afterimageTimer -= dt;
      if (p.afterimageTimer <= 0) {
        p.afterimageTimer = 0.028;
        state.afterimages.push({ x: p.x, y: p.y, angle: p.angle, radius: p.radius * 0.96, life: 0.22, maxLife: 0.22 });
      }
      if (m.aftershockDash > 0) {
        for (const e of state.enemies.slice()) {
          if (!e || e.hp <= 0 || e.spawnTimer > 0 || e.dashHit) continue;
          if (Math.hypot(p.x - e.x, p.y - e.y) < p.radius + e.radius + 10) {
            e.dashHit = true;
            applyEnemyDamage(e, state.enemies.indexOf(e), 28 * m.aftershockDash * m.damageMult, false);
          }
        }
      }
    } else {
      if (isMoving) {
        p.vx += mx * p.accel * dt; p.vy += my * p.accel * dt;
        const spd = Math.hypot(p.vx, p.vy);
        if (spd > moveSpeed) { p.vx = (p.vx / spd) * moveSpeed; p.vy = (p.vy / spd) * moveSpeed; }
      } else {
        const spd = Math.hypot(p.vx, p.vy);
        if (spd > 0) { const nxt = Math.max(0, spd - p.drag * dt); p.vx = (p.vx / spd) * nxt; p.vy = (p.vy / spd) * nxt; }
      }
    }
    p.x += p.vx * dt; p.y += p.vy * dt;
    let bumpedHard = clampToRoom(p) && p.dashTime > 0;
    for (const pillar of state.room.pillars) if (resolveCircleVsAABB(p, pillar) && p.dashTime > 0) bumpedHard = true;
    if (bumpedHard) { p.dashTime = 0; state.camera.shake = Math.max(state.camera.shake, 5); audio.playWallBump(); }

    if (state.room.gateOpen) {
      const hw = state.room.width * 0.5, hh = state.room.height * 0.5;
      const gHalf = (state.room.gateWidth || 118) * 0.45;
      const exits = state.room.exits || ["north"];
      const hitNorth = exits.includes("north") && Math.abs(p.x) < gHalf && p.y <= -hh + p.radius + 14;
      const hitWest = exits.includes("west") && Math.abs(p.y) < gHalf && p.x <= -hw + p.radius + 14;
      const hitEast = exits.includes("east") && Math.abs(p.y) < gHalf && p.x >= hw - p.radius - 14;
      if (hitNorth || hitWest || hitEast) { descendToNextFloor(); return; }
    }

    if (!state.room.gateOpen && !worldFrozen) {
      for (const h of state.hazards) {
        if (h.type === "saw") {
          if (h.axis === "y") {
            h.y += h.dir * h.speed * dt;
            if (h.y > h.y2) { h.y = h.y2; h.dir = -1; }
            if (h.y < h.y1) { h.y = h.y1; h.dir = 1; }
          } else {
            h.x += h.dir * h.speed * dt;
            if (h.x > h.x2) { h.x = h.x2; h.dir = -1; }
            if (h.x < h.x1) { h.x = h.x1; h.dir = 1; }
          }
          h.spin += dt * 7.5 * h.dir;
          if (Math.hypot(p.x - h.x, p.y - h.y) < p.radius + h.radius - 3) damagePlayer(h.penalty);
        } else if (h.type === "vent") {
          h.timer = (h.timer + dt) % h.cycle;
          h.state = h.timer < 2.2 ? "idle" : h.timer < 3.1 ? "warn" : "active";
          if (h.state === "active" && Math.hypot(p.x - h.x, p.y - h.y) < h.radius + p.radius * 0.4) damagePlayer(h.penalty);
        }
      }
    }

    const halfW = state.room.width * 0.5, halfH = state.room.height * 0.5;

    // Update time-mines
    for (let i = state.mines.length - 1; i >= 0; i--) {
      const mine = state.mines[i];
      mine.fuse -= dt;
      let triggered = mine.fuse <= 0;
      if (!triggered) {
        for (const e of state.enemies) {
          if (e.spawnTimer <= 0 && Math.hypot(e.x - mine.x, e.y - mine.y) < e.radius + 26) {
            triggered = true; break;
          }
        }
      }
      if (triggered) {
        state.camera.shake = Math.max(state.camera.shake, 8);
        audio.playEnemyKill();
        state.ripples.push({ x: mine.x, y: mine.y, radius: 12, maxRadius: mine.radius, life: 0.34, maxLife: 0.34, color: "#ffe18a" });
        burstParticles(mine.x, mine.y, 18, "#2ee6c5", "#ffe18a", 80, 250);
        for (const e of state.enemies.slice()) {
          if (!e || e.hp <= 0 || e.spawnTimer > 0) continue;
          if (Math.hypot(e.x - mine.x, e.y - mine.y) <= mine.radius + e.radius) {
            applyEnemyDamage(e, state.enemies.indexOf(e), mine.damage, false);
          }
        }
        state.mines.splice(i, 1);
      }
    }

    // Update player bullets
    for (let i = state.bullets.length - 1; i >= 0; i--) {
      const b = state.bullets[i];

      if (m.homing > 0 && state.enemies.length > 0) {
        let nearest = null, bestD = 260;
        for (const e of state.enemies) {
          if (e.spawnTimer > 0 || b.hitIds.has(e.id)) continue;
          const d = Math.hypot(e.x - b.x, e.y - b.y);
          if (d < bestD) { bestD = d; nearest = e; }
        }
        if (nearest) {
          const curA = Math.atan2(b.vy, b.vx);
          const targetA = Math.atan2(nearest.y - b.y, nearest.x - b.x);
          let diff = targetA - curA;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const turn = Math.min(4.2 * m.homing * dt, Math.abs(diff)) * Math.sign(diff);
          const spd = Math.hypot(b.vx, b.vy);
          const nextA = curA + turn;
          b.vx = Math.cos(nextA) * spd;
          b.vy = Math.sin(nextA) * spd;
        }
      }

      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      let remove = b.life <= 0;

      if (!remove) {
        if (b.x < -halfW || b.x > halfW) {
          if (b.bouncesLeft > 0) {
            b.bouncesLeft -= 1; b.bounceCount += 1;
            b.x = Math.max(-halfW, Math.min(halfW, b.x));
            b.vx = -b.vx;
            b.damage *= (1 + m.bounceDmgBonus);
            b.hitIds.clear();
            burstParticles(b.x, b.y, 4, "#2ee6c5", "#ffe18a", 40, 110);
          } else remove = true;
        }
        if (b.y < -halfH || b.y > halfH) {
          if (b.bouncesLeft > 0) {
            b.bouncesLeft -= 1; b.bounceCount += 1;
            b.y = Math.max(-halfH, Math.min(halfH, b.y));
            b.vy = -b.vy;
            b.damage *= (1 + m.bounceDmgBonus);
            b.hitIds.clear();
            burstParticles(b.x, b.y, 4, "#2ee6c5", "#ffe18a", 40, 110);
          } else remove = true;
        }
      }

      if (!remove) {
        for (const pl of state.room.pillars) {
          if (pointInRect(b.x, b.y, b.radius, pl)) {
            if (b.bouncesLeft > 0) {
              b.bouncesLeft -= 1; b.bounceCount += 1;
              const cx = Math.max(pl.x, Math.min(b.x, pl.x + pl.w));
              const cy = Math.max(pl.y, Math.min(b.y, pl.y + pl.h));
              if (Math.abs(b.x - cx) >= Math.abs(b.y - cy)) b.vx = -b.vx;
              else b.vy = -b.vy;
              b.damage *= (1 + m.bounceDmgBonus);
              b.hitIds.clear();
              b.x += b.vx * 0.012; b.y += b.vy * 0.012;
            } else {
              remove = true;
            }
            burstParticles(b.x, b.y, 4, "#2ee6c5", "#ffe18a", 40, 120);
            break;
          }
        }
      }

      if (!remove) {
        for (const e of state.enemies.slice()) {
          if (!e || e.hp <= 0 || e.spawnTimer > 0 || b.hitIds.has(e.id)) continue;
          if (Math.hypot(b.x - e.x, b.y - e.y) < b.radius + e.radius) {
            b.hitIds.add(e.id);
            if (!e.isBoss) {
              const bl = Math.hypot(b.vx, b.vy) || 1, kb = e.type === "brute" ? 3 : 8;
              e.x += (b.vx / bl) * kb; e.y += (b.vy / bl) * kb;
            }
            burstParticles(b.x, b.y, 6, b.isCrit ? "#ffe18a" : "#2ee6c5", "#ffe18a", 60, 170);
            if (b.vamp) applyTimeDelta(1.0 * m.vampiricChime, e.x, e.y - 22);
            applyEnemyDamage(e, state.enemies.indexOf(e), b.damage, b.isCrit);

            if (b.pierceLeft > 0) {
              b.pierceLeft -= 1;
            } else {
              remove = true;
              break;
            }
          }
        }
      }
      if (remove) state.bullets.splice(i, 1);
    }

    const nonParallaxAlive = state.enemies.some((en) => en && !en.isParallax && en.hp > 0);
    if (!nonParallaxAlive && !state.room.gateOpen) {
      state.room.gateOpen = true;
      state.room.clearedOnce = true;
      state.enemyBullets = [];
      state.freezeTime = 0;
      decrementShopCooldowns();
      if (state.floor >= 20 && !state.shopUnlocked) {
        state.shopUnlocked = true;
        audio.playWorkshopBuy();
        addPopup(0, -100, "RELIC SHOP UNLOCKED! (B)", "#f2c14e", 1.8);
      }
      persistProgress();
      persistRunState();
      audio.playGateOpen();
      applyTimeDelta(5.0 + m.clearTimeBonus, 0, -20);
      const clearMsg = state.room.isBeyond
        ? "3 EXITS OPEN — ESCAPE!"
        : (state.room.isBossFloor ? "VAULT CLEARED!" : "FLOOR CLEAR!");
      addPopup(0, -60, clearMsg, state.room.isBeyond ? "#0284c7" : "#2ee6c5", 1.25);
      state.ripples.push({ x: 0, y: -halfH + 14, radius: 18, maxRadius: 110, life: 0.55, maxLife: 0.55, color: "#2ee6c5" });
      if (state.room.isBeyond) {
        state.ripples.push({ x: -halfW + 14, y: 0, radius: 18, maxRadius: 96, life: 0.55, maxLife: 0.55, color: "#2ee6c5" });
        state.ripples.push({ x: halfW - 14, y: 0, radius: 18, maxRadius: 96, life: 0.55, maxLife: 0.55, color: "#2ee6c5" });
        // Guaranteed PARALLAX ambush right after the Floor 130 boss fight!
        const hasParallax = state.enemies.some((en) => en && en.isParallax && en.hp > 0);
        if (!hasParallax && state.floor === 130) {
          const nextPhase = ((state.parallaxDefeats || 0) % 5) + 1;
          const pEnemy = spawnParallaxEnemy(0, -Math.min(180, halfH * 0.45), nextPhase, null);
          addPopup(0, -140, `${pEnemy.name} AMBUSH!`, "#e11d48", 1.75);
          state.ripples.push({ x: pEnemy.x, y: pEnemy.y, radius: 18, maxRadius: 140, life: 0.6, maxLife: 0.6, color: "#e11d48" });
        } else if (!hasParallax && state.room.isBossFloor && state.floor < 400 && state.floor >= (state.parallaxNextFloor || 101) && Math.random() < 0.25) {
          const nextPhase = ((state.parallaxDefeats || 0) % 5) + 1;
          const pEnemy = spawnParallaxEnemy(0, -Math.min(180, halfH * 0.45), nextPhase, null);
          addPopup(0, -140, `${pEnemy.name} ARRIVES!`, "#e11d48", 1.65);
          state.ripples.push({ x: pEnemy.x, y: pEnemy.y, radius: 18, maxRadius: 140, life: 0.6, maxLife: 0.6, color: "#e11d48" });
        }
        state.beyondSpawnTimer = 0.3;
      }
      openUpgradeDraft();
      return;
    }

    // Beyond Time mechanic: buffed endless exit rush (capped at 18 alive for smooth FPS) + rare PARALLAX hunter (F101-399)
    if (state.room.isBeyond && state.room.gateOpen && !state.draftOpen && !worldFrozen) {
      state.beyondSpawnTimer -= dt;
      if (state.beyondSpawnTimer <= 0 && state.enemies.length < 18 && (state.beyondSpawned || 0) < 250) {
        const interval = Math.max(0.52, 1.05 - Math.min(0.45, (state.floor - 100) * 0.008));
        state.beyondSpawnTimer = interval;
        const exits = state.room.exits || ["north", "west", "east"];
        const chosen = exits[Math.floor(Math.random() * exits.length)];
        const sx = chosen === "west" ? -halfW + 30 : chosen === "east" ? halfW - 30 : (Math.random() - 0.5) * 60;
        const sy = chosen === "north" ? -halfH + 30 : (Math.random() - 0.5) * 60;
        const canParallax = state.floor < 400
          && state.floor >= (state.parallaxNextFloor || 101)
          && !state.parallaxActive
          && !state.enemies.some((en) => en && en.isParallax);
        if (canParallax && Math.random() < 0.06) {
          const nextPhase = ((state.parallaxDefeats || 0) % 5) + 1;
          const pEnemy = spawnParallaxEnemy(sx, sy, nextPhase, null);
          addPopup(sx, sy - 34, `${pEnemy.name} ARRIVES!`, "#e11d48", 1.55);
          state.ripples.push({ x: sx, y: sy, radius: 14, maxRadius: 96, life: 0.5, maxLife: 0.5, color: "#e11d48" });
        } else {
          const eType = pickEnemyType ? pickEnemyType(state.floor) : "cogwalker";
          const spawned = createEnemy(eType, sx, sy, state.floor, computePlayerPower());
          spawned.id = state.nextEnemyId++;
          spawned.isRushEnemy = true;
          spawned.frozenTime = 0;
          spawned.slowTime = 0;
          spawned.dashHit = false;
          spawned.spawnTimer = 0.4;
          state.enemies.push(spawned);
          state.beyondSpawned = (state.beyondSpawned || 0) + 1;
          state.ripples.push({ x: sx, y: sy, radius: 10, maxRadius: 56, life: 0.35, maxLife: 0.35, color: "#0284c7" });
        }
      }
    }

    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (e.spawnTimer > 0) { e.spawnTimer = Math.max(0, e.spawnTimer - dt); continue; }
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.frozenTime > 0) e.frozenTime = Math.max(0, e.frozenTime - dt);
      if (e.slowTime > 0) e.slowTime = Math.max(0, e.slowTime - dt);

      const freezeImmuneBoss = e.isBoss || e.isParallax;
      if ((worldFrozen && !freezeImmuneBoss) || (!freezeImmuneBoss && e.frozenTime > 0)) continue;

      const slowMult = e.slowTime > 0 ? ((freezeImmuneBoss || e.isSubBoss) ? 0.85 : 0.65) : 1.0;
      const spdMult = m.enemySpeedMult * slowMult;
      const effDt = dt * slowMult;

      const dx = p.x - e.x, dy = p.y - e.y, dist = Math.hypot(dx, dy) || 1, dirX = dx / dist, dirY = dy / dist;
      e.angle = Math.atan2(dy, dx);

      if (e.type === "boss_warden" || e.type === "sub_warden") {
        e.vx = dirX * e.speed * spdMult * (dist > 140 ? 1 : 0.45);
        e.vy = dirY * e.speed * spdMult * (dist > 140 ? 1 : 0.45);
        e.fireTimer -= effDt;
        e.charging = e.fireTimer <= e.telegraphTime;
        if (e.fireTimer <= 0) {
          e.fireTimer = e.fireCooldown;
          e.charging = false;
          e.attackIndex = (e.attackIndex + 1) % 3;
          if (e.attackIndex === 0) {
            const count = e.isSubBoss ? 6 : (e.phase === 2 ? 14 : 10);
            for (let k = 0; k < count; k++) {
              const a = e.angle + (k * Math.PI * 2) / count;
              state.enemyBullets.push({ x: e.x + Math.cos(a) * (e.radius + 6), y: e.y + Math.sin(a) * (e.radius + 6), vx: Math.cos(a) * 240 * m.enemySpeedMult, vy: Math.sin(a) * 240 * m.enemySpeedMult, radius: 8, penalty: e.bulletPenalty, life: 4.5, color: "#ff7e47" });
            }
          } else if (e.attackIndex === 1) {
            const fan = e.phase === 2 ? 5 : 3;
            for (let k = 0; k < fan; k++) {
              const a = e.angle + (k - (fan - 1) * 0.5) * 0.22;
              state.enemyBullets.push({ x: e.x + Math.cos(a) * (e.radius + 6), y: e.y + Math.sin(a) * (e.radius + 6), vx: Math.cos(a) * 320 * m.enemySpeedMult, vy: Math.sin(a) * 320 * m.enemySpeedMult, radius: 7.5, penalty: e.bulletPenalty, life: 4.0, color: "#ff4e4e" });
            }
          } else {
            const count = e.phase === 2 ? 10 : 6;
            const offset = state.time * 0.8;
            for (let k = 0; k < count; k++) {
              const a = offset + (k * Math.PI * 2) / count;
              state.enemyBullets.push({ x: e.x + Math.cos(a) * (e.radius + 6), y: e.y + Math.sin(a) * (e.radius + 6), vx: Math.cos(a) * 210 * m.enemySpeedMult, vy: Math.sin(a) * 210 * m.enemySpeedMult, radius: 7, penalty: e.bulletPenalty, life: 5.0, color: "#f2c14e" });
            }
          }
        }
      } else if (e.type === "boss_pendulum" || e.type === "sub_pendulum") {
        e.vx = -dirY * e.strafeDir * e.speed * spdMult * 0.8 + dirX * (dist > 220 ? 0.6 : -0.2) * e.speed * spdMult;
        e.vy = dirX * e.strafeDir * e.speed * spdMult * 0.8 + dirY * (dist > 220 ? 0.6 : -0.2) * e.speed * spdMult;
        e.specialTimer -= effDt;
        if (e.specialTimer <= 0 && e.phase === 2) {
          e.specialTimer = 5.2;
          const pos = findSpawnPos(190);
          burstParticles(e.x, e.y, 16, "#2ee6c5", "#ffe18a", 60, 180);
          e.x = pos.x; e.y = pos.y;
          burstParticles(e.x, e.y, 16, "#2ee6c5", "#ffe18a", 60, 180);
        }
        e.fireTimer -= effDt;
        e.charging = e.fireTimer <= e.telegraphTime;
        if (e.fireTimer <= 0) {
          e.fireTimer = e.fireCooldown;
          e.charging = false;
          e.attackIndex = (e.attackIndex + 1) % 2;
          if (e.attackIndex === 0) {
            const count = e.isSubBoss ? 6 : (e.phase === 2 ? 14 : 10);
            for (let k = 0; k < count; k++) {
              const a = (k * Math.PI * 2) / count + state.time;
              state.enemyBullets.push({ x: e.x + Math.cos(a) * (e.radius + 6), y: e.y + Math.sin(a) * (e.radius + 6), vx: Math.cos(a) * 260 * m.enemySpeedMult, vy: Math.sin(a) * 260 * m.enemySpeedMult, radius: 7.5, penalty: e.bulletPenalty, life: 4.4, color: "#2ee6c5" });
            }
          } else {
            for (const side of [-1, 1]) {
              const baseA = e.angle + side * 0.35;
              for (let k = -1; k <= 1; k++) {
                const a = baseA + k * 0.14;
                state.enemyBullets.push({ x: e.x + Math.cos(a) * (e.radius + 6), y: e.y + Math.sin(a) * (e.radius + 6), vx: Math.cos(a) * 310 * m.enemySpeedMult, vy: Math.sin(a) * 310 * m.enemySpeedMult, radius: 7, penalty: e.bulletPenalty, life: 4.0, color: "#ffe18a" });
              }
            }
          }
        }
      } else if (e.isBoss || e.isSubBoss) {
        const isFast = e.type.includes("stormcoil") || e.type.includes("hourglass") || e.type === "boss_sovereign";
        e.vx = -dirY * e.strafeDir * e.speed * spdMult * (isFast ? 0.7 : 0.45) + dirX * (dist > 190 ? 0.75 : 0.25) * e.speed * spdMult;
        e.vy = dirX * e.strafeDir * e.speed * spdMult * (isFast ? 0.7 : 0.45) + dirY * (dist > 190 ? 0.75 : 0.25) * e.speed * spdMult;
        if (e.type.includes("stormcoil") || e.type === "boss_sovereign" || (e.phase === 2 && e.type.includes("hourglass"))) {
          e.specialTimer -= effDt;
          if (e.specialTimer <= 0) {
            e.specialTimer = e.isSubBoss ? 7.5 : (e.phase === 2 ? 4.4 : 5.8);
            const pos = findSpawnPos(200);
            burstParticles(e.x, e.y, 14, e.color || "#7cf7ff", e.coreColor || "#ffe18a", 60, 180);
            e.x = pos.x; e.y = pos.y;
            burstParticles(e.x, e.y, 14, e.color || "#7cf7ff", e.coreColor || "#ffe18a", 60, 180);
          }
        }
        e.fireTimer -= effDt;
        e.charging = e.fireTimer <= e.telegraphTime;
        if (e.fireTimer <= 0) {
          e.fireTimer = e.fireCooldown;
          e.charging = false;
          const patterns = e.type === "boss_sovereign" ? 4 : 3;
          e.attackIndex = (e.attackIndex + 1) % patterns;
          const col = e.color || "#ff9f68";
          const core = e.coreColor || "#ffe18a";
          if (e.attackIndex === 0) {
            const count = e.isSubBoss ? 6 : (e.phase === 2 ? 16 : 12);
            const offset = state.time * (e.type.includes("hourglass") ? 1.1 : 0.65);
            for (let k = 0; k < count; k++) {
              const a = offset + (k * Math.PI * 2) / count;
              const spd = (e.type.includes("furnace") ? 225 : 265) * m.enemySpeedMult;
              state.enemyBullets.push({ x: e.x + Math.cos(a) * (e.radius + 6), y: e.y + Math.sin(a) * (e.radius + 6), vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, radius: e.type.includes("furnace") ? 9 : 7.5, penalty: e.bulletPenalty, life: 4.5, color: col });
            }
          } else if (e.attackIndex === 1) {
            const fan = e.isSubBoss ? 3 : (e.phase === 2 ? 7 : 5);
            for (let k = 0; k < fan; k++) {
              const a = e.angle + (k - (fan - 1) * 0.5) * 0.19;
              state.enemyBullets.push({ x: e.x + Math.cos(a) * (e.radius + 6), y: e.y + Math.sin(a) * (e.radius + 6), vx: Math.cos(a) * 335 * m.enemySpeedMult, vy: Math.sin(a) * 335 * m.enemySpeedMult, radius: 7.5, penalty: e.bulletPenalty, life: 4.0, color: core });
            }
          } else if (e.attackIndex === 2) {
            for (const side of [-1, 1]) {
              const baseA = e.angle + side * 0.42;
              const n = e.isSubBoss ? 2 : (e.phase === 2 ? 4 : 3);
              for (let k = 0; k < n; k++) {
                const a = baseA + (k - (n - 1) * 0.5) * 0.14;
                state.enemyBullets.push({ x: e.x + Math.cos(a) * (e.radius + 6), y: e.y + Math.sin(a) * (e.radius + 6), vx: Math.cos(a) * 290 * m.enemySpeedMult, vy: Math.sin(a) * 290 * m.enemySpeedMult, radius: 7.5, penalty: e.bulletPenalty, life: 4.2, color: col });
              }
            }
          } else {
            const count = e.phase === 2 ? 18 : 14;
            for (let k = 0; k < count; k++) {
              const a = state.time * 0.9 + (k * Math.PI * 2) / count;
              const spd = (k % 2 === 0 ? 310 : 210) * m.enemySpeedMult;
              state.enemyBullets.push({ x: e.x + Math.cos(a) * (e.radius + 6), y: e.y + Math.sin(a) * (e.radius + 6), vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, radius: 8, penalty: e.bulletPenalty, life: 4.8, color: k % 2 === 0 ? "#7cf7ff" : "#ff9f68" });
            }
          }
        }
      } else if (e.type === "boss_parallax") {
        // Mirror player upgrades & dash aggressively across the arena
        e.mirrorCogs = m.orbitingCogs || 0;
        // Always activate one random signature skill when first spawning in
        if (e.pendingOpener && !state.transitioning && !state.draftOpen) {
          e.pendingOpener = false;
          const pool = ["timestop", "siphon", "warp"];
          const opener = pool[Math.floor(Math.random() * pool.length)];
          if (opener === "timestop") {
            e.timeStopTimer = Math.max(4.5, 8.0 - (e.parallaxPhase - 1) * 0.7);
            const stopDur = Math.min(2.6, 1.4 + (e.parallaxPhase - 1) * 0.25);
            state.parallaxFreezeTime = stopDur;
            showParallaxUlt("timestop", e.name);
            state.ripples.push({ x: e.x, y: e.y, radius: 18, maxRadius: 240, life: 0.45, maxLife: 0.45, color: "#e11d48" });
            addPopup(p.x, p.y - 34, `TIME STOPPED! (${stopDur.toFixed(1)}s)`, "#e11d48", 1.35);
          } else if (opener === "siphon" && state.timeLeft > 2.0) {
            e.siphonTimer = Math.max(3.8, 6.5 - (e.parallaxPhase - 1) * 0.55);
            const chunk = Math.min(state.timeLeft - 1.0, Math.max(4.0, state.timeLeft * 0.10));
            showParallaxUlt("siphon", e.name);
            applyTimeDelta(-chunk, p.x, p.y - 14);
            state.ripples.push({ x: p.x, y: p.y, radius: 14, maxRadius: 92, life: 0.4, maxLife: 0.4, color: "#e11d48" });
            addPopup(e.x, e.y - 32, `SIPHON -${chunk.toFixed(1)}s (-10%)`, "#e11d48", 1.25);
          } else if (state.room.isBeyond) {
            e.warpTimer = Math.max(6.5, 10.5 - (e.parallaxPhase - 1) * 0.8);
            parallaxWarpFloor(e);
            continue;
          }
        }
        e.dashTimer = (e.dashTimer || 1.6) - effDt;
        // 1. Time Stop: freezes player movement & firing for a few seconds
        e.timeStopTimer = (e.timeStopTimer || 6.5) - effDt;
        if (e.timeStopTimer <= 0 && state.parallaxFreezeTime <= 0) {
          e.timeStopTimer = Math.max(4.5, 8.0 - (e.parallaxPhase - 1) * 0.7);
          const stopDur = Math.min(2.6, 1.4 + (e.parallaxPhase - 1) * 0.25);
          state.parallaxFreezeTime = stopDur;
          showParallaxUlt("timestop", e.name);
          state.ripples.push({ x: e.x, y: e.y, radius: 18, maxRadius: 240, life: 0.45, maxLife: 0.45, color: "#e11d48" });
          addPopup(p.x, p.y - 34, `TIME STOPPED! (${stopDur.toFixed(1)}s)`, "#e11d48", 1.35);
        }
        // 2. Time Siphon: periodically steals 10% of your remaining clock
        e.siphonTimer = (e.siphonTimer || 5.2) - effDt;
        if (e.siphonTimer <= 0 && state.timeLeft > 2.0) {
          e.siphonTimer = Math.max(3.8, 6.5 - (e.parallaxPhase - 1) * 0.55);
          const chunk = Math.min(state.timeLeft - 1.0, Math.max(4.0, state.timeLeft * 0.10));
          showParallaxUlt("siphon", e.name);
          applyTimeDelta(-chunk, p.x, p.y - 14);
          state.ripples.push({ x: p.x, y: p.y, radius: 14, maxRadius: 92, life: 0.4, maxLife: 0.4, color: "#e11d48" });
          addPopup(e.x, e.y - 32, `SIPHON -${chunk.toFixed(1)}s (-10%)`, "#e11d48", 1.25);
        }
        // 3. Floor Warp: drags you up or down ±1 to ±10 floors inside Beyond Time
        e.warpTimer = (e.warpTimer || 8.5) - effDt;
        if (e.warpTimer <= 0 && !state.transitioning && !state.draftOpen && state.room.isBeyond) {
          e.warpTimer = Math.max(6.5, 10.5 - (e.parallaxPhase - 1) * 0.8);
          parallaxWarpFloor(e);
          continue;
        }
        const desired = dist > 230 ? 1 : dist < 110 ? -0.45 : 0;
        const strafe = Math.sin(state.time * 2.3 + e.id) > 0 ? 1 : -1;
        e.vx = (dirX * desired - dirY * strafe * 0.58) * e.speed * spdMult;
        e.vy = (dirY * desired + dirX * strafe * 0.58) * e.speed * spdMult;
        if (e.dashTimer <= 0) {
          e.dashTimer = Math.max(1.0, 1.85 - (e.parallaxPhase - 1) * 0.16);
          const dashSpd = 540 * spdMult;
          const dashA = e.angle + (Math.random() - 0.5) * 0.7;
          e.vx = Math.cos(dashA) * dashSpd;
          e.vy = Math.sin(dashA) * dashSpd;
          e.x += Math.cos(dashA) * 52;
          e.y += Math.sin(dashA) * 52;
          state.ripples.push({ x: e.x, y: e.y, radius: 10, maxRadius: 56, life: 0.3, maxLife: 0.3, color: e.parallaxPhase === 2 ? "#e11d48" : "#0284c7" });
        }
        e.fireTimer -= effDt;
        e.charging = e.fireTimer <= e.telegraphTime;
        if (e.fireTimer <= 0) {
          e.fireTimer = e.fireCooldown;
          e.charging = false;
          e.volleyCount = (e.volleyCount || 0) + 1;
          const bolts = Math.min(7, 1 + Math.max(0, m.extraBolts || 0));
          const spread = bolts > 1 ? 0.16 : 0;
          const bCol = m.emberRounds > 0 ? "#f97316" : e.parallaxPhase === 2 ? "#e11d48" : e.parallaxPhase === 4 ? "#7c3aed" : "#0284c7";
          for (let k = 0; k < bolts; k++) {
            const a = e.angle + (k - (bolts - 1) * 0.5) * spread;
            const spd = (320 + (e.parallaxPhase - 1) * 18) * m.enemySpeedMult;
            state.enemyBullets.push({ x: e.x + Math.cos(a) * (e.radius + 6), y: e.y + Math.sin(a) * (e.radius + 6), vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, radius: 7.2, penalty: e.bulletPenalty, life: 4.0, color: bCol });
          }
          if (m.rearTurret > 0) {
            const ra = e.angle + Math.PI;
            state.enemyBullets.push({ x: e.x + Math.cos(ra) * (e.radius + 6), y: e.y + Math.sin(ra) * (e.radius + 6), vx: Math.cos(ra) * 300 * m.enemySpeedMult, vy: Math.sin(ra) * 300 * m.enemySpeedMult, radius: 7, penalty: e.bulletPenalty, life: 3.6, color: bCol });
          }
          if (m.chronoBeam > 0 && e.volleyCount % 3 === 0) {
            const bx2 = e.x + Math.cos(e.angle) * 760;
            const by2 = e.y + Math.sin(e.angle) * 760;
            showParallaxUlt("beam", e.name);
            state.activeBeam = { x1: e.x, y1: e.y, x2: bx2, y2: by2, width: 14, life: 0.16, maxLife: 0.16 };
            if (dist < 620) {
              const px2 = p.x - e.x, py2 = p.y - e.y;
              const proj = px2 * Math.cos(e.angle) + py2 * Math.sin(e.angle);
              const perp = Math.abs(px2 * -Math.sin(e.angle) + py2 * Math.cos(e.angle));
              if (proj > 0 && perp < p.radius + 10) damagePlayer(e.bulletPenalty * 1.15);
            }
          }
        }
      } else if (e.type === "turret") {
        let mx2 = 0, my2 = 0;
        if (dist > e.preferredDist + 45) { mx2 = dirX; my2 = dirY; }
        else if (dist < e.preferredDist - 55) { mx2 = -dirX; my2 = -dirY; }
        else { mx2 = -dirY * e.strafeDir * 0.65; my2 = dirX * e.strafeDir * 0.65; }
        e.vx = mx2 * e.speed * spdMult; e.vy = my2 * e.speed * spdMult; e.fireTimer -= effDt; e.charging = e.fireTimer <= e.telegraphTime;
        if (e.fireTimer <= 0) {
          e.fireTimer = e.fireCooldown; e.charging = false;
          state.enemyBullets.push({ x: e.x + dirX * (e.radius + 6), y: e.y + dirY * (e.radius + 6), vx: dirX * 285 * m.enemySpeedMult, vy: dirY * 285 * m.enemySpeedMult, radius: 6.5, penalty: e.bulletPenalty, life: 4.0 });
        }
      } else if (e.type === "brute") {
        e.vx = dirX * e.speed * spdMult; e.vy = dirY * e.speed * spdMult; e.fireTimer -= effDt; e.charging = e.fireTimer <= e.telegraphTime;
        if (e.fireTimer <= 0) {
          e.fireTimer = e.fireCooldown; e.charging = false;
          for (let k = 0; k < 4; k++) {
            const a = e.angle + (k * Math.PI) / 2;
            state.enemyBullets.push({ x: e.x + Math.cos(a) * (e.radius + 4), y: e.y + Math.sin(a) * (e.radius + 4), vx: Math.cos(a) * 230 * m.enemySpeedMult, vy: Math.sin(a) * 230 * m.enemySpeedMult, radius: 7.5, penalty: e.bulletPenalty, life: 3.6, color: "#ff7e47" });
          }
        }
      } else if (e.type === "wisp") {
        e.vx = (-dirY * e.strafeDir * e.speed * 0.7 + dirX * (dist > e.preferredDist ? 1 : -0.4) * e.speed * 0.5) * spdMult;
        e.vy = (dirX * e.strafeDir * e.speed * 0.7 + dirY * (dist > e.preferredDist ? 1 : -0.4) * e.speed * 0.5) * spdMult;
        e.blinkTimer -= effDt;
        if (e.blinkTimer <= 0) {
          e.blinkTimer = 3.6 + Math.random() * 1.4;
          const pos = findSpawnPos(160);
          burstParticles(e.x, e.y, 8, "#2ee6c5", "#a6fff1", 40, 120);
          e.x = pos.x; e.y = pos.y;
          burstParticles(e.x, e.y, 8, "#2ee6c5", "#a6fff1", 40, 120);
        }
        e.fireTimer -= effDt;
        if (e.fireTimer <= 0) {
          e.fireTimer = e.fireCooldown;
          state.enemyBullets.push({ x: e.x + dirX * 14, y: e.y + dirY * 14, vx: dirX * 330 * m.enemySpeedMult, vy: dirY * 330 * m.enemySpeedMult, radius: 6, penalty: e.bulletPenalty, life: 3.4, color: "#2ee6c5" });
        }
      } else { e.vx = dirX * e.speed * spdMult; e.vy = dirY * e.speed * spdMult; }

      for (let j = i + 1; j < state.enemies.length; j++) {
        const o = state.enemies[j]; if (o.spawnTimer > 0) continue;
        const sx = e.x - o.x, sy = e.y - o.y, sd = Math.hypot(sx, sy), minD = e.radius + o.radius + 2;
        if (sd > 0.001 && sd < minD) {
          const push = (minD - sd) * 0.5;
          e.x += (sx / sd) * push; e.y += (sy / sd) * push; o.x -= (sx / sd) * push; o.y -= (sy / sd) * push;
        }
      }
      e.x += e.vx * dt; e.y += e.vy * dt; clampToRoom(e);
      for (const pl of state.room.pillars) resolveCircleVsAABB(e, pl);
      if (Math.hypot(p.x - e.x, p.y - e.y) < p.radius + e.radius - 2) damagePlayer(e.contactPenalty);
    }

    if (!worldFrozen) {
      for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
        const b = state.enemyBullets[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
        let remove = b.life <= 0 || Math.abs(b.x) > halfW || Math.abs(b.y) > halfH;
        if (!remove) for (const pl of state.room.pillars) if (pointInRect(b.x, b.y, b.radius, pl)) { remove = true; burstParticles(b.x, b.y, 4, "#ff5b5b", "#ffe18a", 30, 90); break; }
        if (!remove && Math.hypot(b.x - p.x, b.y - p.y) < b.radius + p.radius - 2) { if (p.dashTime <= 0) { damagePlayer(b.penalty); remove = true; } }
        if (remove) state.enemyBullets.splice(i, 1);
      }
    }

    for (let i = state.gears.length - 1; i >= 0; i--) {
      const g = state.gears[i]; g.x += g.vx * dt; g.y += g.vy * dt;
      g.vx *= Math.pow(0.06, dt); g.vy *= Math.pow(0.06, dt);
      g.x = Math.max(-halfW + 14, Math.min(halfW - 14, g.x)); g.y = Math.max(-halfH + 14, Math.min(halfH - 14, g.y));
      const dx = p.x - g.x, dy = p.y - g.y, dist = Math.hypot(dx, dy);
      if (dist < m.magnetRadius && dist > 1) { const pull = (1 - dist / m.magnetRadius) * 560; g.x += (dx / dist) * pull * dt; g.y += (dy / dist) * pull * dt; }
      if (dist < p.radius + 12) {
        state.gearsCollected += 1;
        save.gears += 1;
        audio.playGearPickup();
        state.gears.splice(i, 1);
      }
    }

    for (let i = state.lightningArcs.length - 1; i >= 0; i--) { state.lightningArcs[i].life -= dt; if (state.lightningArcs[i].life <= 0) state.lightningArcs.splice(i, 1); }
    for (let i = state.particles.length - 1; i >= 0; i--) { const pt = state.particles[i]; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vx *= 0.93; pt.vy *= 0.93; pt.life -= dt; if (pt.life <= 0) state.particles.splice(i, 1); }
    for (let i = state.afterimages.length - 1; i >= 0; i--) { state.afterimages[i].life -= dt; if (state.afterimages[i].life <= 0) state.afterimages.splice(i, 1); }
    for (let i = state.ripples.length - 1; i >= 0; i--) { const r = state.ripples[i]; r.life -= dt; const t = 1 - Math.max(0, r.life / r.maxLife); r.radius = 12 + (r.maxRadius - 12) * t; if (r.life <= 0) state.ripples.splice(i, 1); }
    for (let i = state.popups.length - 1; i >= 0; i--) { const pop = state.popups[i]; pop.y += pop.vy * dt; pop.vy *= 0.96; pop.life -= dt; if (pop.life <= 0) state.popups.splice(i, 1); }

    const lookX = Math.max(-70, Math.min(70, (state.mouseScreen.x - renderer.width * 0.5) * 0.14));
    const lookY = Math.max(-55, Math.min(55, (state.mouseScreen.y - renderer.height * 0.5) * 0.14));
    const camLerp = 1 - Math.exp(-8 * dt);
    state.camera.x += (p.x * 0.55 + lookX - state.camera.x) * camLerp;
    state.camera.y += (p.y * 0.55 + lookY - state.camera.y) * camLerp;

    if (state.camera.shake > 0.1) {
      state.camera.shakeX = (Math.random() * 2 - 1) * state.camera.shake;
      state.camera.shakeY = (Math.random() * 2 - 1) * state.camera.shake;
      state.camera.shake *= Math.exp(-16 * dt);
    } else { state.camera.shake = 0; state.camera.shakeX = 0; state.camera.shakeY = 0; }
  }

  let lastTime = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    update(dt);
    renderer.render(state);
    requestAnimationFrame(frame);
  }

  syncMenuStats();
  syncBodyClass();
  requestAnimationFrame(frame);
})();
