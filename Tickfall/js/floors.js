(function () {
  window.Tickfall = window.Tickfall || {};

  const LAYOUTS = [
    {
      name: "Vestibule",
      width: 960,
      height: 620,
      pillars: [
        { x: -270, y: -185, w: 68, h: 68 },
        { x: 202, y: -185, w: 68, h: 68 },
        { x: -270, y: 117, w: 68, h: 68 },
        { x: 202, y: 117, w: 68, h: 68 }
      ]
    },
    {
      name: "Twin Bastions",
      width: 1020,
      height: 620,
      pillars: [
        { x: -250, y: -70, w: 72, h: 140 },
        { x: 178, y: -70, w: 72, h: 140 }
      ]
    },
    {
      name: "Crossroads",
      width: 980,
      height: 660,
      pillars: [
        { x: -165, y: -155, w: 56, h: 56 },
        { x: 109, y: -155, w: 56, h: 56 },
        { x: -165, y: 99, w: 56, h: 56 },
        { x: 109, y: 99, w: 56, h: 56 },
        { x: -390, y: -32, w: 48, h: 64 },
        { x: 342, y: -32, w: 48, h: 64 }
      ]
    },
    {
      name: "Grand Hall",
      width: 1080,
      height: 660,
      pillars: [
        { x: -320, y: -195, w: 64, h: 64 },
        { x: -32, y: -155, w: 64, h: 64 },
        { x: 256, y: -195, w: 64, h: 64 },
        { x: -320, y: 131, w: 64, h: 64 },
        { x: -32, y: 91, w: 64, h: 64 },
        { x: 256, y: 131, w: 64, h: 64 }
      ]
    },
    {
      name: "Clockface Ring",
      width: 980,
      height: 640,
      pillars: [
        { x: -335, y: -190, w: 60, h: 60 },
        { x: 275, y: -190, w: 60, h: 60 },
        { x: -335, y: 130, w: 60, h: 60 },
        { x: 275, y: 130, w: 60, h: 60 }
      ]
    }
  ];

  const BOSS_LAYOUT = {
    name: "Grand Vault",
    width: 1120,
    height: 700,
    pillars: [
      { x: -360, y: -200, w: 68, h: 68 },
      { x: 292, y: -200, w: 68, h: 68 },
      { x: -360, y: 132, w: 68, h: 68 },
      { x: 292, y: 132, w: 68, h: 68 }
    ]
  };

  function pickEnemyType(floorNum) {
    const r = Math.random();
    if (floorNum === 1) return r < 0.62 ? "cogwalker" : "springskitter";
    if (floorNum === 2) {
      if (r < 0.42) return "cogwalker";
      if (r < 0.72) return "springskitter";
      return "turret";
    }
    if (floorNum === 3) {
      if (r < 0.30) return "cogwalker";
      if (r < 0.56) return "springskitter";
      if (r < 0.80) return "turret";
      return "brute";
    }
    if (r < 0.24) return "cogwalker";
    if (r < 0.46) return "springskitter";
    if (r < 0.68) return "turret";
    if (r < 0.85) return "brute";
    return "wisp";
  }

  function generateHazards(floorNum, room) {
    const hazards = [];
    if (floorNum < 2 || room.isBossFloor) return hazards;

    const sawCount = floorNum >= 22 ? 4 : floorNum >= 12 ? 3 : floorNum >= 5 ? 2 : 1;
    const halfW = room.width * 0.5 - 110;
    const yPositions = sawCount === 1 ? [0] : sawCount === 2 ? [-125, 125] : sawCount === 3 ? [-155, 0, 155] : [-180, -65, 65, 180];
    for (let i = 0; i < sawCount; i++) {
      hazards.push({
        type: "saw",
        x: i % 2 === 0 ? -halfW : halfW,
        y: yPositions[i],
        x1: -halfW,
        x2: halfW,
        radius: 23,
        speed: 125 + Math.min(110, floorNum * 12),
        dir: i % 2 === 0 ? 1 : -1,
        spin: 0,
        penalty: 6.5
      });
    }

    if (floorNum >= 3) {
      const ventCount = floorNum >= 15 ? 6 : floorNum >= 6 ? 4 : 2;
      const coords = [
        { x: -165, y: 0 },
        { x: 165, y: 0 },
        { x: 0, y: -135 },
        { x: 0, y: 135 },
        { x: -245, y: -120 },
        { x: 245, y: 120 }
      ];
      for (let i = 0; i < ventCount; i++) {
        hazards.push({
          type: "vent",
          x: coords[i].x,
          y: coords[i].y,
          radius: 40,
          cycle: 4.2,
          timer: (i * 1.1) % 4.2,
          state: "idle",
          penalty: 5.5
        });
      }
    }

    return hazards;
  }

  function generateFloor(floorNum) {
    const isBossFloor = floorNum > 0 && floorNum % 10 === 0;
    const isEliteFloor = !isBossFloor && floorNum > 0 && floorNum % 5 === 0;

    if (isBossFloor) {
      const bossIndex = Math.floor(floorNum / 10);
      const bossType = bossIndex % 2 === 1 ? "boss_warden" : "boss_pendulum";
      const room = {
        floor: floorNum,
        name: bossType === "boss_warden" ? "Warden's Vault" : "Pendulum Sanctum",
        isBossFloor: true,
        isEliteFloor: false,
        width: BOSS_LAYOUT.width,
        height: BOSS_LAYOUT.height,
        wallThickness: 38,
        pillars: BOSS_LAYOUT.pillars.map((p) => ({ ...p })),
        gateOpen: false,
        gateWidth: 132
      };
      const enemySpecs = [bossType];
      if (floorNum >= 30) {
        enemySpecs.push(bossType === "boss_warden" ? "sub_pendulum" : "sub_warden");
      }
      if (floorNum >= 40) {
        enemySpecs.push(bossType === "boss_warden" ? "sub_warden" : "sub_pendulum");
      }
      const escortCount = floorNum >= 40 ? 12 : floorNum >= 30 ? 8 : floorNum >= 20 ? 5 : 0;
      for (let i = 0; i < escortCount; i++) enemySpecs.push(pickEnemyType(floorNum));
      return { room, hazards: [], enemySpecs };
    }

    const layoutIdx = floorNum === 1 ? 0 : Math.floor(Math.random() * LAYOUTS.length);
    const tpl = LAYOUTS[layoutIdx];
    const room = {
      floor: floorNum,
      name: isEliteFloor ? `Sanctum · ${tpl.name}` : tpl.name,
      isBossFloor: false,
      isEliteFloor,
      width: tpl.width,
      height: tpl.height,
      wallThickness: 34,
      pillars: tpl.pillars.map((p) => ({ ...p })),
      gateOpen: false,
      gateWidth: 118
    };

    const hazards = generateHazards(floorNum, room);
    let baseCount;
    if (floorNum <= 4) {
      baseCount = 2 + floorNum; // Gentle early floors: 3, 4, 5, 6
    } else if (floorNum < 10) {
      baseCount = 3 + Math.floor(floorNum * 1.05) + (isEliteFloor ? 2 : 0); // Floor 5 Sanctum: 10
    } else {
      const lateExtra = Math.floor((floorNum - 10) * 1.15);
      baseCount = Math.min(48, 12 + Math.floor((floorNum - 10) * 1.35) + lateExtra + (isEliteFloor ? 6 : 0));
    }
    const enemySpecs = [];
    for (let i = 0; i < baseCount; i++) {
      let type = pickEnemyType(floorNum);
      if (isEliteFloor && i === 0) type = "brute";
      enemySpecs.push(type);
    }
    // Previous bosses return as sub-bosses in later floors!
    if (isEliteFloor && floorNum >= 15) {
      enemySpecs.push(floorNum % 20 === 15 ? "sub_warden" : "sub_pendulum");
      if (floorNum >= 25) enemySpecs.push(floorNum % 20 === 5 ? "sub_pendulum" : "sub_warden");
      if (floorNum >= 35) enemySpecs.push("sub_warden");
    } else if (floorNum >= 21) {
      const subChance = floorNum >= 30 ? 0.78 : 0.48;
      if (Math.random() < subChance) {
        enemySpecs.push(Math.random() < 0.5 ? "sub_warden" : "sub_pendulum");
      }
      if (floorNum >= 32 && Math.random() < 0.35) {
        enemySpecs.push(Math.random() < 0.5 ? "sub_pendulum" : "sub_warden");
      }
    }

    return { room, hazards, enemySpecs };
  }

  window.Tickfall.generateFloor = generateFloor;
})();
