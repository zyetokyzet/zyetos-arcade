(function () {
  window.Tickfall = window.Tickfall || {};

  const ENEMY_TYPES = {
    cogwalker: {
      id: "cogwalker",
      radius: 17,
      hp: 40,
      speed: 122,
      timeReward: 3.0,
      contactPenalty: 6.0,
      gears: 2,
      color: "#d9a93d",
      coreColor: "#ff9c42"
    },
    springskitter: {
      id: "springskitter",
      radius: 13,
      hp: 25,
      speed: 205,
      timeReward: 2.5,
      contactPenalty: 5.0,
      gears: 2,
      color: "#2ee6c5",
      coreColor: "#ff6b6b"
    },
    turret: {
      id: "turret",
      radius: 18,
      hp: 50,
      speed: 68,
      timeReward: 4.0,
      contactPenalty: 5.0,
      bulletPenalty: 5.0,
      preferredDist: 250,
      fireCooldown: 2.1,
      telegraphTime: 0.48,
      gears: 3,
      color: "#b98448",
      coreColor: "#ff5b5b"
    },
    brute: {
      id: "brute",
      radius: 26,
      hp: 115,
      speed: 78,
      timeReward: 6.0,
      contactPenalty: 9.0,
      bulletPenalty: 6.0,
      fireCooldown: 3.1,
      telegraphTime: 0.6,
      gears: 5,
      color: "#e6b84d",
      coreColor: "#ff4e4e"
    },
    wisp: {
      id: "wisp",
      radius: 14,
      hp: 36,
      speed: 115,
      timeReward: 4.5,
      contactPenalty: 4.5,
      bulletPenalty: 5.5,
      preferredDist: 215,
      fireCooldown: 1.9,
      telegraphTime: 0.4,
      blinkCooldown: 4.0,
      gears: 3,
      color: "#2ee6c5",
      coreColor: "#a6fff1"
    },
    boss_warden: {
      id: "boss_warden",
      name: "THE CHRONOS WARDEN",
      isBoss: true,
      radius: 44,
      hp: 1450,
      speed: 86,
      timeReward: 18.0,
      contactPenalty: 11.0,
      bulletPenalty: 7.5,
      fireCooldown: 2.1,
      telegraphTime: 0.55,
      gears: 25,
      color: "#f2c14e",
      coreColor: "#ff4e4e"
    },
    boss_pendulum: {
      id: "boss_pendulum",
      name: "THE GRAND PENDULUM",
      isBoss: true,
      radius: 42,
      hp: 1650,
      speed: 102,
      timeReward: 18.0,
      contactPenalty: 10.5,
      bulletPenalty: 7.5,
      fireCooldown: 1.85,
      telegraphTime: 0.5,
      gears: 28,
      color: "#2ee6c5",
      coreColor: "#ffe18a"
    },
    sub_warden: {
      id: "sub_warden",
      name: "WARDEN ECHO",
      isBoss: false,
      isSubBoss: true,
      radius: 31,
      hp: 420,
      speed: 98,
      timeReward: 10.0,
      contactPenalty: 9.5,
      bulletPenalty: 6.5,
      fireCooldown: 2.25,
      telegraphTime: 0.52,
      gears: 12,
      color: "#f2c14e",
      coreColor: "#ff6b6b"
    },
    sub_pendulum: {
      id: "sub_pendulum",
      name: "PENDULUM ECHO",
      isBoss: false,
      isSubBoss: true,
      radius: 30,
      hp: 460,
      speed: 112,
      timeReward: 10.0,
      contactPenalty: 9.5,
      bulletPenalty: 6.5,
      fireCooldown: 2.05,
      telegraphTime: 0.48,
      gears: 14,
      color: "#2ee6c5",
      coreColor: "#ffe18a"
    },
    boss_furnace: {
      id: "boss_furnace",
      name: "THE FURNACE ARCHON",
      isBoss: true,
      radius: 48,
      hp: 2600,
      speed: 88,
      timeReward: 24.0,
      contactPenalty: 12.5,
      bulletPenalty: 8.5,
      fireCooldown: 1.65,
      telegraphTime: 0.46,
      gears: 40,
      color: "#ff7e47",
      coreColor: "#ffe18a"
    },
    sub_furnace: {
      id: "sub_furnace",
      name: "FURNACE ECHO",
      isBoss: false,
      isSubBoss: true,
      radius: 32,
      hp: 580,
      speed: 98,
      timeReward: 12.0,
      contactPenalty: 10.5,
      bulletPenalty: 7.5,
      fireCooldown: 2.1,
      telegraphTime: 0.48,
      gears: 16,
      color: "#ff7e47",
      coreColor: "#ffe18a"
    },
    boss_aegis: {
      id: "boss_aegis",
      name: "THE AEGIS SENTINEL",
      isBoss: true,
      radius: 49,
      hp: 3100,
      speed: 94,
      timeReward: 26.0,
      contactPenalty: 13.0,
      bulletPenalty: 8.5,
      fireCooldown: 1.55,
      telegraphTime: 0.44,
      gears: 44,
      color: "#7be6ff",
      coreColor: "#d9a93d"
    },
    sub_aegis: {
      id: "sub_aegis",
      name: "AEGIS ECHO",
      isBoss: false,
      isSubBoss: true,
      radius: 32,
      hp: 640,
      speed: 102,
      timeReward: 12.0,
      contactPenalty: 10.5,
      bulletPenalty: 7.5,
      fireCooldown: 2.05,
      telegraphTime: 0.46,
      gears: 16,
      color: "#7be6ff",
      coreColor: "#d9a93d"
    },
    boss_stormcoil: {
      id: "boss_stormcoil",
      name: "THE STORM COIL",
      isBoss: true,
      radius: 45,
      hp: 3400,
      speed: 112,
      timeReward: 28.0,
      contactPenalty: 13.0,
      bulletPenalty: 9.0,
      fireCooldown: 1.45,
      telegraphTime: 0.4,
      gears: 48,
      color: "#7cf7ff",
      coreColor: "#c57bff"
    },
    sub_stormcoil: {
      id: "sub_stormcoil",
      name: "STORM ECHO",
      isBoss: false,
      isSubBoss: true,
      radius: 30,
      hp: 660,
      speed: 118,
      timeReward: 12.0,
      contactPenalty: 10.5,
      bulletPenalty: 7.5,
      fireCooldown: 1.95,
      telegraphTime: 0.42,
      gears: 17,
      color: "#7cf7ff",
      coreColor: "#c57bff"
    },
    boss_hourglass: {
      id: "boss_hourglass",
      name: "THE SHATTERED HOURGLASS",
      isBoss: true,
      radius: 47,
      hp: 3900,
      speed: 106,
      timeReward: 30.0,
      contactPenalty: 14.0,
      bulletPenalty: 9.5,
      fireCooldown: 1.38,
      telegraphTime: 0.4,
      gears: 52,
      color: "#ff6b9a",
      coreColor: "#ffe18a"
    },
    sub_hourglass: {
      id: "sub_hourglass",
      name: "HOURGLASS ECHO",
      isBoss: false,
      isSubBoss: true,
      radius: 31,
      hp: 700,
      speed: 114,
      timeReward: 13.0,
      contactPenalty: 11.0,
      bulletPenalty: 8.0,
      fireCooldown: 1.9,
      telegraphTime: 0.42,
      gears: 18,
      color: "#ff6b9a",
      coreColor: "#ffe18a"
    },
    boss_monolith: {
      id: "boss_monolith",
      name: "THE ETERNAL MONOLITH",
      isBoss: true,
      radius: 52,
      hp: 4600,
      speed: 98,
      timeReward: 34.0,
      contactPenalty: 15.0,
      bulletPenalty: 10.0,
      fireCooldown: 1.3,
      telegraphTime: 0.38,
      gears: 60,
      color: "#c57bff",
      coreColor: "#ff5b5b"
    },
    sub_monolith: {
      id: "sub_monolith",
      name: "MONOLITH ECHO",
      isBoss: false,
      isSubBoss: true,
      radius: 34,
      hp: 780,
      speed: 104,
      timeReward: 14.0,
      contactPenalty: 11.5,
      bulletPenalty: 8.0,
      fireCooldown: 1.85,
      telegraphTime: 0.4,
      gears: 20,
      color: "#c57bff",
      coreColor: "#ff5b5b"
    },
    boss_sovereign: {
      id: "boss_sovereign",
      name: "THE DEADLINE SOVEREIGN",
      isBoss: true,
      radius: 56,
      hp: 6500,
      speed: 108,
      timeReward: 45.0,
      contactPenalty: 16.5,
      bulletPenalty: 11.0,
      fireCooldown: 1.2,
      telegraphTime: 0.36,
      gears: 85,
      color: "#ff9f68",
      coreColor: "#7cf7ff"
    },
    boss_pale_architect: {
      id: "boss_pale_architect",
      name: "THE PALE ARCHITECT",
      isBoss: true,
      isBeyondBoss: true,
      radius: 52,
      hp: 10200,
      speed: 128,
      timeReward: 52.0,
      contactPenalty: 22.0,
      bulletPenalty: 14.5,
      fireCooldown: 0.92,
      telegraphTime: 0.28,
      gears: 120,
      color: "#1b2230",
      coreColor: "#e11d48"
    },
    boss_zero_pendulum: {
      id: "boss_zero_pendulum",
      name: "THE ZERO PENDULUM",
      isBoss: true,
      isBeyondBoss: true,
      radius: 54,
      hp: 11800,
      speed: 136,
      timeReward: 56.0,
      contactPenalty: 23.0,
      bulletPenalty: 15.5,
      fireCooldown: 0.86,
      telegraphTime: 0.26,
      gears: 135,
      color: "#0f172a",
      coreColor: "#0284c7"
    },
    boss_unwound: {
      id: "boss_unwound",
      name: "THE UNWOUND GOD",
      isBoss: true,
      isBeyondBoss: true,
      radius: 56,
      hp: 13600,
      speed: 134,
      timeReward: 62.0,
      contactPenalty: 24.5,
      bulletPenalty: 16.5,
      fireCooldown: 0.8,
      telegraphTime: 0.25,
      gears: 155,
      color: "#2e1065",
      coreColor: "#d97706"
    },
    boss_parallax: {
      id: "boss_parallax",
      name: "PARALLAX · I",
      isBoss: true,
      isBeyondBoss: true,
      isParallax: true,
      radius: 30,
      hp: 6800,
      speed: 175,
      timeReward: 42.0,
      contactPenalty: 16.0,
      bulletPenalty: 10.5,
      fireCooldown: 0.95,
      telegraphTime: 0.25,
      gears: 130,
      color: "#0f172a",
      coreColor: "#0284c7"
    },
    boss_white_deadline: {
      id: "boss_white_deadline",
      name: "THE WHITE DEADLINE",
      isBoss: true,
      isBeyondBoss: true,
      radius: 58,
      hp: 16500,
      speed: 144,
      timeReward: 72.0,
      contactPenalty: 27.0,
      bulletPenalty: 18.0,
      fireCooldown: 0.74,
      telegraphTime: 0.23,
      gears: 185,
      color: "#090b10",
      coreColor: "#ff1e56"
    }
  };

  function createEnemy(typeId, x, y, floorScale, playerPower) {
    const def = ENEMY_TYPES[typeId] || ENEMY_TYPES.cogwalker;
    const isBoss = !!def.isBoss;
    const isSubBoss = !!def.isSubBoss;
    const power = Math.max(0, Number(playerPower) || 0);
    const lateBonus = floorScale > 15 ? (floorScale - 15) * 0.14 : 0;
    const f30Bonus = floorScale > 30 ? (floorScale - 30) * 0.28 : 0;
    const f30BossBonus = floorScale > 30 ? (floorScale - 30) * 0.22 : 0;
    let hpMult = isBoss
      ? 1 + Math.max(0, floorScale - 10) * 0.16 + f30BossBonus
      : isSubBoss
        ? 1 + Math.max(0, floorScale - 14) * 0.15 + f30BossBonus * 0.9
        : 1.18 + Math.max(0, floorScale - 1) * 0.22 + lateBonus + f30Bonus;
    const spdMult = isBoss
      ? 1 + Math.min(0.78, Math.max(0, floorScale - 10) * 0.028)
      : isSubBoss
        ? 1 + Math.min(0.72, Math.max(0, floorScale - 14) * 0.027)
        : 1 + Math.min(1.15, Math.max(0, floorScale - 1) * 0.048);
    let penBonus = 1.0 + Math.min(12.0, Math.max(0, floorScale - 10) * 0.22);

    // Floors 70+: Link enemy HP & time penalty directly to the player's current power
    if (floorScale >= 70 && power > 0) {
      const linkFactor = 1 + Math.min(2.5, (floorScale - 70) * 0.03);
      hpMult *= 1 + power * 0.06 * linkFactor;
      penBonus += Math.min(14.0, power * 0.35 * linkFactor);
    }
    if (floorScale > 100 && (isBoss || isSubBoss)) {
      hpMult *= 1.28;
      penBonus += 3.5;
    }

    const maxHp = Math.round(def.hp * hpMult);
    const baseCd = def.fireCooldown || 2.0;
    const cdFloor = floorScale > 100 ? 0.34 : floorScale >= 30 ? 0.42 : 0.58;
    const cdMult = Math.max(cdFloor, 1 - Math.max(0, floorScale - 8) * 0.021);

    return {
      type: def.id,
      name: def.name || "",
      isBoss,
      isSubBoss,
      phase: 1,
      x,
      y,
      vx: 0,
      vy: 0,
      radius: def.radius,
      hp: maxHp,
      maxHp,
      speed: def.speed * spdMult,
      timeReward: def.timeReward,
      contactPenalty: def.contactPenalty + penBonus,
      bulletPenalty: (def.bulletPenalty || 5.0) + penBonus * 0.75,
      preferredDist: def.preferredDist || 0,
      gears: def.gears,
      color: def.color,
      coreColor: def.coreColor,
      angle: 0,
      spin: Math.random() * Math.PI * 2,
      hitFlash: 0,
      spawnTimer: isBoss ? 1.1 : 0.55,
      fireTimer: isBoss ? 1.4 : (def.fireCooldown || 2.0) * (0.55 + Math.random() * 0.5),
      fireCooldown: baseCd * cdMult,
      telegraphTime: def.telegraphTime || 0.45,
      attackIndex: 0,
      specialTimer: isBoss ? 6.5 : 999,
      blinkTimer: def.blinkCooldown ? 2.2 + Math.random() * 1.8 : 999,
      charging: false,
      strafeDir: Math.random() < 0.5 ? -1 : 1
    };
  }

  window.Tickfall.ENEMY_TYPES = ENEMY_TYPES;
  window.Tickfall.createEnemy = createEnemy;
})();
