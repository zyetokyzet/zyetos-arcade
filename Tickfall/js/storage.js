(function () {
  window.Tickfall = window.Tickfall || {};

  const SAVE_KEY = "tickfall_save_v1";
  const RUN_SAVE_KEY = "tickfall_run_v1";

  const META_UPGRADES = [
    {
      id: "start_time",
      name: "Starting Mainspring",
      icon: "⧗",
      desc: "+5s starting time each run.",
      maxLevel: 5,
      baseCost: 15,
      stepCost: 15
    },
    {
      id: "base_damage",
      name: "Tempered Barrel",
      icon: "◆",
      desc: "+10% base bolt damage.",
      maxLevel: 5,
      baseCost: 20,
      stepCost: 20
    },
    {
      id: "base_fire_rate",
      name: "Swift Escapement",
      icon: "↻",
      desc: "+8% base fire rate.",
      maxLevel: 5,
      baseCost: 20,
      stepCost: 20
    },
    {
      id: "base_speed",
      name: "Balanced Greaves",
      icon: "»",
      desc: "+7% base move speed.",
      maxLevel: 4,
      baseCost: 18,
      stepCost: 18
    },
    {
      id: "base_dash_cd",
      name: "Coiled Dash",
      icon: "⚡",
      desc: "-8% dash cooldown.",
      maxLevel: 4,
      baseCost: 22,
      stepCost: 22
    },
    {
      id: "base_armor",
      name: "Brass Armor",
      icon: "⛨",
      desc: "-8% time lost when hit.",
      maxLevel: 4,
      baseCost: 25,
      stepCost: 25
    },
    {
      id: "gear_bonus",
      name: "Gilded Cogs",
      icon: "⚙",
      desc: "+20% gears earned from drops.",
      maxLevel: 5,
      baseCost: 20,
      stepCost: 22
    },
    {
      id: "start_crit",
      name: "Lucky Dial",
      icon: "✦",
      desc: "+6% base critical hit chance.",
      maxLevel: 4,
      baseCost: 28,
      stepCost: 28
    }
  ];

  function createDefaultSave() {
    return {
      gears: 0,
      deepestFloor: 1,
      bestTime: 0,
      bossesDefeated: 0,
      runsPlayed: 0,
      meta: {}
    };
  }

  function loadSave() {
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return createDefaultSave();
      const parsed = JSON.parse(raw);
      return {
        ...createDefaultSave(),
        ...parsed,
        meta: parsed && typeof parsed.meta === "object" && parsed.meta ? parsed.meta : {}
      };
    } catch (e) {
      return createDefaultSave();
    }
  }

  function writeSave(save) {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch (e) {
      // Ignore storage quota or private-mode errors
    }
  }

  function resetSave() {
    const fresh = createDefaultSave();
    writeSave(fresh);
    return fresh;
  }

  function loadRunSave() {
    try {
      const raw = window.localStorage.getItem(RUN_SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.floor !== "number" || parsed.floor < 1) return null;
      if (typeof parsed.timeLeft !== "number" || parsed.timeLeft <= 0) return null;
      return {
        floor: Math.floor(parsed.floor),
        timeLeft: parsed.timeLeft,
        elapsed: typeof parsed.elapsed === "number" ? parsed.elapsed : 0,
        kills: typeof parsed.kills === "number" ? parsed.kills : 0,
        gearsCollected: typeof parsed.gearsCollected === "number" ? parsed.gearsCollected : 0,
        ownedUpgrades: parsed.ownedUpgrades && typeof parsed.ownedUpgrades === "object" ? parsed.ownedUpgrades : {},
        bufferReady: Boolean(parsed.bufferReady),
        secondWindUsed: Boolean(parsed.secondWindUsed),
        shopUnlocked: Boolean(parsed.shopUnlocked),
        shopCooldowns: parsed.shopCooldowns && typeof parsed.shopCooldowns === "object" ? parsed.shopCooldowns : {},
        shopBuys: parsed.shopBuys && typeof parsed.shopBuys === "object" ? parsed.shopBuys : {},
        lastCursedFloor: typeof parsed.lastCursedFloor === "number" ? parsed.lastCursedFloor : -99,
        lastRelicFloor: typeof parsed.lastRelicFloor === "number" ? parsed.lastRelicFloor : -99,
        lastMythicFloor: typeof parsed.lastMythicFloor === "number" ? parsed.lastMythicFloor : -99,
        savedAt: typeof parsed.savedAt === "number" ? parsed.savedAt : Date.now()
      };
    } catch (e) {
      return null;
    }
  }

  function writeRunSave(run) {
    try {
      window.localStorage.setItem(RUN_SAVE_KEY, JSON.stringify(run));
    } catch (e) {
      // Ignore storage quota or private-mode errors
    }
  }

  function clearRunSave() {
    try {
      window.localStorage.removeItem(RUN_SAVE_KEY);
    } catch (e) {
      // Ignore storage errors
    }
  }

  function getMetaCost(upg, level) {
    return upg.baseCost + level * upg.stepCost;
  }

  function computeMetaMods(meta) {
    const lv = (id) => (meta && meta[id]) || 0;
    return {
      startTimeBonus: lv("start_time") * 5,
      damageMult: 1 + lv("base_damage") * 0.1,
      fireRateMult: 1 + lv("base_fire_rate") * 0.08,
      moveSpeedMult: 1 + lv("base_speed") * 0.07,
      dashCdMult: Math.pow(0.92, lv("base_dash_cd")),
      takenMult: Math.pow(0.92, lv("base_armor")),
      gearMult: 1 + lv("gear_bonus") * 0.2,
      critChanceBonus: lv("start_crit") * 0.06
    };
  }

  window.Tickfall.META_UPGRADES = META_UPGRADES;
  window.Tickfall.loadSave = loadSave;
  window.Tickfall.writeSave = writeSave;
  window.Tickfall.resetSave = resetSave;
  window.Tickfall.loadRunSave = loadRunSave;
  window.Tickfall.writeRunSave = writeRunSave;
  window.Tickfall.clearRunSave = clearRunSave;
  window.Tickfall.getMetaCost = getMetaCost;
  window.Tickfall.computeMetaMods = computeMetaMods;
})();
