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
    }
  };

  function createEnemy(typeId, x, y, floorScale) {
    const def = ENEMY_TYPES[typeId] || ENEMY_TYPES.cogwalker;
    const isBoss = !!def.isBoss;
    const isSubBoss = !!def.isSubBoss;
    const lateBonus = floorScale > 15 ? (floorScale - 15) * 0.14 : 0;
    const hpMult = isBoss
      ? 1 + Math.max(0, floorScale - 10) * 0.16
      : isSubBoss
        ? 1 + Math.max(0, floorScale - 14) * 0.15
        : 1.18 + Math.max(0, floorScale - 1) * 0.22 + lateBonus;
    const spdMult = isBoss
      ? 1 + Math.min(0.55, Math.max(0, floorScale - 10) * 0.025)
      : isSubBoss
        ? 1 + Math.min(0.5, Math.max(0, floorScale - 14) * 0.024)
        : 1 + Math.min(0.85, Math.max(0, floorScale - 1) * 0.045);
    const penBonus = 1.0 + Math.min(5.0, Math.max(0, floorScale - 10) * 0.15);
    const maxHp = Math.round(def.hp * hpMult);
    const baseCd = def.fireCooldown || 2.0;
    const cdMult = Math.max(0.58, 1 - Math.max(0, floorScale - 8) * 0.018);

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
