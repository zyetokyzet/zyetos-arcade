(function () {
  window.Tickfall = window.Tickfall || {};

  const LAYOUTS = [
    {
      name: "Vestibule", theme: "brass", width: 960, height: 620,
      pillars: [
        { x: -270, y: -185, w: 68, h: 68 }, { x: 202, y: -185, w: 68, h: 68 },
        { x: -270, y: 117, w: 68, h: 68 }, { x: 202, y: 117, w: 68, h: 68 }
      ]
    },
    {
      name: "Twin Bastions", theme: "brass", width: 1020, height: 620,
      pillars: [
        { x: -250, y: -70, w: 72, h: 140 }, { x: 178, y: -70, w: 72, h: 140 }
      ]
    },
    {
      name: "Crossroads", theme: "storm", width: 980, height: 660,
      pillars: [
        { x: -165, y: -155, w: 56, h: 56 }, { x: 109, y: -155, w: 56, h: 56 },
        { x: -165, y: 99, w: 56, h: 56 }, { x: 109, y: 99, w: 56, h: 56 },
        { x: -390, y: -32, w: 48, h: 64 }, { x: 342, y: -32, w: 48, h: 64 }
      ]
    },
    {
      name: "Grand Hall", theme: "obsidian", width: 1080, height: 660,
      pillars: [
        { x: -320, y: -195, w: 64, h: 64 }, { x: -32, y: -155, w: 64, h: 64 }, { x: 256, y: -195, w: 64, h: 64 },
        { x: -320, y: 131, w: 64, h: 64 }, { x: -32, y: 91, w: 64, h: 64 }, { x: 256, y: 131, w: 64, h: 64 }
      ]
    },
    {
      name: "Clockface Ring", theme: "frost", width: 980, height: 640,
      pillars: [
        { x: -335, y: -190, w: 60, h: 60 }, { x: 275, y: -190, w: 60, h: 60 },
        { x: -335, y: 130, w: 60, h: 60 }, { x: 275, y: 130, w: 60, h: 60 }
      ]
    },
    {
      name: "Narrow Corridor", theme: "ember", width: 1180, height: 500,
      pillars: [
        { x: -360, y: -115, w: 58, h: 90 }, { x: -120, y: 25, w: 58, h: 90 },
        { x: 120, y: -115, w: 58, h: 90 }, { x: 360, y: 25, w: 58, h: 90 }
      ]
    },
    {
      name: "Vertical Shaft", theme: "frost", width: 800, height: 740,
      pillars: [
        { x: -240, y: -190, w: 96, h: 52 }, { x: 144, y: -190, w: 96, h: 52 },
        { x: -240, y: 138, w: 96, h: 52 }, { x: 144, y: 138, w: 96, h: 52 },
        { x: -34, y: -34, w: 68, h: 68 }
      ]
    },
    {
      name: "Labyrinth", theme: "void", width: 1060, height: 680,
      pillars: [
        { x: -300, y: -200, w: 180, h: 46 }, { x: 120, y: -200, w: 180, h: 46 },
        { x: -150, y: -22, w: 300, h: 44 },
        { x: -300, y: 154, w: 180, h: 46 }, { x: 120, y: 154, w: 180, h: 46 }
      ]
    },
    {
      name: "Center Monolith", theme: "obsidian", width: 980, height: 640,
      pillars: [
        { x: -72, y: -72, w: 144, h: 144 },
        { x: -370, y: -210, w: 56, h: 56 }, { x: 314, y: -210, w: 56, h: 56 },
        { x: -370, y: 154, w: 56, h: 56 }, { x: 314, y: 154, w: 56, h: 56 }
      ]
    },
    {
      name: "Hourglass Chamber", theme: "void", width: 1080, height: 640,
      pillars: [
        { x: -540, y: -88, w: 230, h: 176 }, { x: 310, y: -88, w: 230, h: 176 },
        { x: -24, y: -205, w: 48, h: 56 }, { x: -24, y: 149, w: 48, h: 56 }
      ]
    },
    {
      name: "Octagon Vault", theme: "storm", width: 1020, height: 680,
      pillars: [
        { x: -510, y: -340, w: 135, h: 120 }, { x: 375, y: -340, w: 135, h: 120 },
        { x: -510, y: 220, w: 135, h: 120 }, { x: 375, y: 220, w: 135, h: 120 },
        { x: -210, y: -26, w: 52, h: 52 }, { x: 158, y: -26, w: 52, h: 52 }
      ]
    },
    {
      name: "Gearwork Maze", theme: "ember", width: 1120, height: 680,
      pillars: [
        { x: -380, y: -170, w: 62, h: 150 }, { x: -120, y: 20, w: 62, h: 150 },
        { x: 60, y: -170, w: 62, h: 150 }, { x: 320, y: 20, w: 62, h: 150 }
      ]
    }
  ];

  const BOSS_LAYOUTS = {
    boss_warden: {
      name: "Warden's Vault", theme: "brass", width: 1120, height: 700,
      pillars: [
        { x: -360, y: -200, w: 68, h: 68 }, { x: 292, y: -200, w: 68, h: 68 },
        { x: -360, y: 132, w: 68, h: 68 }, { x: 292, y: 132, w: 68, h: 68 }
      ]
    },
    boss_pendulum: {
      name: "Pendulum Sanctum", theme: "frost", width: 1140, height: 700,
      pillars: [
        { x: -280, y: -42, w: 56, h: 84 }, { x: 224, y: -42, w: 56, h: 84 },
        { x: -42, y: -220, w: 84, h: 48 }, { x: -42, y: 172, w: 84, h: 48 }
      ]
    },
    boss_furnace: {
      name: "Furnace Crucible", theme: "ember", width: 1160, height: 700,
      pillars: [
        { x: -390, y: -165, w: 66, h: 130 }, { x: 324, y: -165, w: 66, h: 130 },
        { x: -390, y: 35, w: 66, h: 130 }, { x: 324, y: 35, w: 66, h: 130 }
      ]
    },
    boss_aegis: {
      name: "Aegis Citadel", theme: "frost", width: 1140, height: 720,
      pillars: [
        { x: -220, y: -200, w: 120, h: 52 }, { x: 100, y: -200, w: 120, h: 52 },
        { x: -220, y: 148, w: 120, h: 52 }, { x: 100, y: 148, w: 120, h: 52 }
      ]
    },
    boss_stormcoil: {
      name: "Storm Spire", theme: "storm", width: 1180, height: 700,
      pillars: [
        { x: -340, y: -195, w: 58, h: 58 }, { x: -29, y: -195, w: 58, h: 58 }, { x: 282, y: -195, w: 58, h: 58 },
        { x: -340, y: 137, w: 58, h: 58 }, { x: -29, y: 137, w: 58, h: 58 }, { x: 282, y: 137, w: 58, h: 58 }
      ]
    },
    boss_hourglass: {
      name: "Shattered Hourglass", theme: "void", width: 1180, height: 720,
      pillars: [
        { x: -590, y: -92, w: 200, h: 184 }, { x: 390, y: -92, w: 200, h: 184 },
        { x: -165, y: -165, w: 50, h: 50 }, { x: 115, y: -165, w: 50, h: 50 },
        { x: -165, y: 115, w: 50, h: 50 }, { x: 115, y: 115, w: 50, h: 50 }
      ]
    },
    boss_monolith: {
      name: "Eternal Monolith", theme: "obsidian", width: 1200, height: 740,
      pillars: [
        { x: -420, y: -220, w: 82, h: 82 }, { x: 338, y: -220, w: 82, h: 82 },
        { x: -420, y: 138, w: 82, h: 82 }, { x: 338, y: 138, w: 82, h: 82 },
        { x: -155, y: -30, w: 60, h: 60 }, { x: 95, y: -30, w: 60, h: 60 }
      ]
    },
    boss_sovereign: {
      name: "Sovereign Sanctum", theme: "sovereign", width: 1280, height: 800,
      pillars: [
        { x: -450, y: -245, w: 76, h: 76 }, { x: 374, y: -245, w: 76, h: 76 },
        { x: -450, y: 169, w: 76, h: 76 }, { x: 374, y: 169, w: 76, h: 76 },
        { x: -38, y: -255, w: 76, h: 52 }, { x: -38, y: 203, w: 76, h: 52 }
      ]
    }
  };

  const BEYOND_NAMES = {
    "Vestibule": "Inverted Vestibule",
    "Twin Bastions": "Ivory Bastions",
    "Crossroads": "Pale Crossroads",
    "Grand Hall": "Alabaster Hall",
    "Clockface Ring": "Blank Clockface",
    "Narrow Corridor": "Chalk Corridor",
    "Vertical Shaft": "Zero Shaft",
    "Labyrinth": "White Labyrinth",
    "Center Monolith": "Inverse Monolith",
    "Hourglass Chamber": "Silver Hourglass",
    "Octagon Vault": "Mirror Vault",
    "Gearwork Maze": "Voidless Maze"
  };

  const BEYOND_LAYOUTS = [
    {
      name: "Null Atrium", theme: "beyond", width: 1120, height: 680,
      pillars: [
        { x: -330, y: -155, w: 58, h: 130 }, { x: 272, y: -155, w: 58, h: 130 },
        { x: -330, y: 25, w: 58, h: 130 }, { x: 272, y: 25, w: 58, h: 130 }
      ]
    },
    {
      name: "Glass Prison", theme: "beyond", width: 1020, height: 680,
      pillars: [
        { x: -320, y: -210, w: 120, h: 50 }, { x: 200, y: -210, w: 120, h: 50 },
        { x: -320, y: 160, w: 120, h: 50 }, { x: 200, y: 160, w: 120, h: 50 },
        { x: -32, y: -32, w: 64, h: 64 }
      ]
    },
    {
      name: "Blank Spindle", theme: "beyond", width: 920, height: 740,
      pillars: [
        { x: -240, y: -200, w: 130, h: 46 }, { x: 110, y: -70, w: 130, h: 46 },
        { x: -240, y: 60, w: 130, h: 46 }, { x: 110, y: 190, w: 130, h: 46 }
      ]
    },
    {
      name: "Pale Crucible", theme: "beyond", width: 1080, height: 660,
      pillars: [
        { x: -185, y: -165, w: 66, h: 66 }, { x: 119, y: -165, w: 66, h: 66 },
        { x: -185, y: 99, w: 66, h: 66 }, { x: 119, y: 99, w: 66, h: 66 }
      ]
    },
    {
      name: "Invert Spire", theme: "beyond", width: 1180, height: 540,
      pillars: [
        { x: -380, y: -56, w: 64, h: 112 }, { x: -115, y: -165, w: 64, h: 100 },
        { x: 51, y: 65, w: 64, h: 100 }, { x: 316, y: -56, w: 64, h: 112 }
      ]
    },
    {
      name: "Shattered Dial", theme: "beyond", width: 1060, height: 700,
      pillars: [
        { x: -26, y: -225, w: 52, h: 52 }, { x: -26, y: 173, w: 52, h: 52 },
        { x: -265, y: -26, w: 52, h: 52 }, { x: 213, y: -26, w: 52, h: 52 },
        { x: -185, y: -175, w: 44, h: 44 }, { x: 141, y: -175, w: 44, h: 44 },
        { x: -185, y: 131, w: 44, h: 44 }, { x: 141, y: 131, w: 44, h: 44 }
      ]
    },
    {
      name: "Mirage Gallery", theme: "beyond", width: 1200, height: 600,
      pillars: [
        { x: -340, y: -155, w: 220, h: 42 }, { x: 120, y: -155, w: 220, h: 42 },
        { x: -110, y: -21, w: 220, h: 42 },
        { x: -340, y: 113, w: 220, h: 42 }, { x: 120, y: 113, w: 220, h: 42 }
      ]
    },
    {
      name: "Eclipse Vault", theme: "beyond", width: 1160, height: 720,
      pillars: [
        { x: -250, y: -120, w: 110, h: 240 }, { x: 140, y: -120, w: 110, h: 240 }
      ]
    }
  ];

  const BEYOND_BOSS_LAYOUTS = {
    boss_pale_architect: {
      name: "Architect's Plane", theme: "beyond", width: 1220, height: 760,
      pillars: [
        { x: -410, y: -210, w: 68, h: 140 }, { x: 342, y: -210, w: 68, h: 140 },
        { x: -410, y: 70, w: 68, h: 140 }, { x: 342, y: 70, w: 68, h: 140 }
      ]
    },
    boss_zero_pendulum: {
      name: "Zero Horizon", theme: "beyond", width: 1240, height: 760,
      pillars: [
        { x: -290, y: -44, w: 58, h: 88 }, { x: 232, y: -44, w: 58, h: 88 },
        { x: -44, y: -235, w: 88, h: 52 }, { x: -44, y: 183, w: 88, h: 52 }
      ]
    },
    boss_unwound: {
      name: "Unwound Expanse", theme: "beyond", width: 1260, height: 780,
      pillars: [
        { x: -440, y: -220, w: 80, h: 80 }, { x: 360, y: -220, w: 80, h: 80 },
        { x: -440, y: 140, w: 80, h: 80 }, { x: 360, y: 140, w: 80, h: 80 },
        { x: -165, y: -28, w: 56, h: 56 }, { x: 109, y: -28, w: 56, h: 56 }
      ]
    },
    boss_white_deadline: {
      name: "The White Deadline", theme: "beyond", width: 1300, height: 800,
      pillars: [
        { x: -470, y: -250, w: 72, h: 72 }, { x: 398, y: -250, w: 72, h: 72 },
        { x: -470, y: 178, w: 72, h: 72 }, { x: 398, y: 178, w: 72, h: 72 },
        { x: -36, y: -260, w: 72, h: 50 }, { x: -36, y: 210, w: 72, h: 50 }
      ]
    }
  };

  function getBossTypeForFloor(floorNum) {
    if (floorNum === 50) return "boss_furnace";
    if (floorNum === 60) return "boss_aegis";
    if (floorNum === 70) return "boss_stormcoil";
    if (floorNum === 80) return "boss_hourglass";
    if (floorNum === 90) return "boss_monolith";
    if (floorNum === 100) return "boss_sovereign";
    if (floorNum === 110) return "boss_pale_architect";
    if (floorNum === 120) return "boss_zero_pendulum";
    if (floorNum === 130) return "boss_unwound";
    if (floorNum === 140) return "boss_white_deadline";
    const bossIndex = Math.floor(floorNum / 10);
    if (floorNum > 140) {
      const beyondCycle = ["boss_pale_architect", "boss_zero_pendulum", "boss_unwound", "boss_white_deadline"];
      return beyondCycle[(bossIndex - 11) % beyondCycle.length];
    }
    return bossIndex % 2 === 1 ? "boss_warden" : "boss_pendulum";
  }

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

    const sawCount = floorNum >= 35 ? 5 : floorNum >= 22 ? 4 : floorNum >= 12 ? 3 : floorNum >= 5 ? 2 : 1;
    const halfW = room.width * 0.5 - 110;
    const halfH = room.height * 0.5 - 110;
    const yPositions = sawCount === 1 ? [0] : sawCount === 2 ? [-120, 120] : sawCount === 3 ? [-145, 0, 145] : [-165, -55, 55, 165];
    for (let i = 0; i < Math.min(sawCount, 4); i++) {
      hazards.push({
        type: "saw", axis: "x",
        x: i % 2 === 0 ? -halfW : halfW, y: yPositions[i],
        x1: -halfW, x2: halfW, y1: yPositions[i], y2: yPositions[i],
        radius: 23, speed: 125 + Math.min(120, floorNum * 6),
        dir: i % 2 === 0 ? 1 : -1, spin: 0, penalty: 6.5
      });
    }
    if (sawCount >= 5 || (floorNum >= 14 && floorNum % 3 === 0)) {
      const vx = (floorNum % 2 === 0 ? 1 : -1) * Math.min(halfW * 0.6, 200);
      hazards.push({
        type: "saw", axis: "y",
        x: vx, y: -halfH,
        x1: vx, x2: vx, y1: -halfH, y2: halfH,
        radius: 23, speed: 135 + Math.min(120, floorNum * 6),
        dir: 1, spin: 0, penalty: 6.5
      });
    }

    if (floorNum >= 3) {
      const ventCount = floorNum >= 25 ? 7 : floorNum >= 15 ? 6 : floorNum >= 6 ? 4 : 2;
      const coords = [
        { x: -165, y: 0 }, { x: 165, y: 0 },
        { x: 0, y: -135 }, { x: 0, y: 120 },
        { x: -245, y: -115 }, { x: 245, y: 105 },
        { x: 0, y: 0 }
      ];
      for (let i = 0; i < ventCount; i++) {
        hazards.push({
          type: "vent",
          x: coords[i].x, y: coords[i].y,
          radius: 38, cycle: 4.2, timer: (i * 1.1) % 4.2,
          state: "idle", penalty: 5.5
        });
      }
    }

    return hazards;
  }

  function generateFloor(floorNum) {
    const isBossFloor = floorNum > 0 && floorNum % 10 === 0;
    const isEliteFloor = !isBossFloor && floorNum > 0 && floorNum % 5 === 0;

    if (isBossFloor) {
      const bossType = getBossTypeForFloor(floorNum);
      const isBeyond = floorNum > 100;
      const layout = BEYOND_BOSS_LAYOUTS[bossType] || BOSS_LAYOUTS[bossType] || BOSS_LAYOUTS.boss_warden;
      const room = {
        floor: floorNum,
        name: isBeyond ? `Beyond · ${layout.name}` : layout.name,
        theme: isBeyond ? "beyond" : layout.theme,
        isBeyond,
        isBossFloor: true,
        isEliteFloor: false,
        width: layout.width,
        height: layout.height,
        wallThickness: 38,
        pillars: layout.pillars.map((p) => ({ ...p })),
        gateOpen: false,
        gateWidth: 132,
        exitCount: isBeyond ? 3 : 1,
        exits: isBeyond ? ["north", "west", "east"] : ["north"]
      };
      const enemySpecs = [bossType];
      if (floorNum === 100) {
        // Floor 100 Grand Gauntlet: all prior 10th-floor bosses appear as sub-bosses!
        enemySpecs.push(
          "sub_warden", "sub_pendulum", "sub_furnace",
          "sub_aegis", "sub_stormcoil", "sub_hourglass", "sub_monolith"
        );
      } else {
        if (floorNum >= 30) {
          enemySpecs.push(bossType === "boss_warden" ? "sub_pendulum" : "sub_warden");
        }
        if (floorNum >= 40) {
          enemySpecs.push(bossType === "boss_warden" ? "sub_warden" : "sub_pendulum");
        }
        if (floorNum >= 60) {
          enemySpecs.push("sub_furnace");
        }
        if (floorNum >= 80) {
          enemySpecs.push("sub_aegis");
        }
        if (floorNum >= 90) {
          enemySpecs.push("sub_stormcoil");
        }
        const escortCount = isBeyond ? 4 : floorNum >= 50 ? 10 : floorNum >= 40 ? 12 : floorNum >= 30 ? 8 : floorNum >= 20 ? 5 : 0;
        for (let i = 0; i < escortCount; i++) enemySpecs.push(pickEnemyType(floorNum));
      }
      return { room, hazards: [], enemySpecs };
    }

    const isBeyond = floorNum > 100;
    const pool = isBeyond ? [...LAYOUTS, ...BEYOND_LAYOUTS] : LAYOUTS;
    const layoutIdx = floorNum === 1 ? 0 : Math.floor(Math.random() * pool.length);
    const tpl = pool[layoutIdx];
    const isDedicatedBeyond = isBeyond && layoutIdx >= LAYOUTS.length;
    const roomName = isDedicatedBeyond ? tpl.name : (isBeyond ? (BEYOND_NAMES[tpl.name] || `Inverted ${tpl.name}`) : tpl.name);
    const room = {
      floor: floorNum,
      name: isEliteFloor ? `${isBeyond ? "White Sanctum" : "Sanctum"} · ${roomName}` : roomName,
      theme: isBeyond ? "beyond" : (tpl.theme || "brass"),
      isBeyond,
      isBossFloor: false,
      isEliteFloor,
      width: tpl.width,
      height: tpl.height,
      wallThickness: 34,
      pillars: tpl.pillars.map((p) => ({ ...p })),
      gateOpen: false,
      gateWidth: 118,
      exitCount: isBeyond ? 3 : 1,
      exits: isBeyond ? ["north", "west", "east"] : ["north"]
    };

    const hazards = generateHazards(floorNum, room);
    let baseCount;
    if (floorNum <= 4) {
      baseCount = 2 + floorNum;
    } else if (floorNum < 10) {
      baseCount = 3 + Math.floor(floorNum * 1.05) + (isEliteFloor ? 2 : 0);
    } else if (isBeyond) {
      // Lower initial spawn count in Beyond Time to minimize lag while exits stream reinforcements
      baseCount = Math.min(16, 10 + Math.floor((floorNum - 100) / 10) + (isEliteFloor ? 2 : 0));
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
    const subPool = ["sub_warden", "sub_pendulum"];
    if (floorNum >= 55) subPool.push("sub_furnace");
    if (floorNum >= 65) subPool.push("sub_aegis");
    if (floorNum >= 75) subPool.push("sub_stormcoil");
    if (floorNum >= 85) subPool.push("sub_hourglass");
    if (floorNum >= 95) subPool.push("sub_monolith");
    const pickSub = () => subPool[Math.floor(Math.random() * subPool.length)];

    if (isEliteFloor && floorNum >= 15) {
      enemySpecs.push(pickSub());
      if (floorNum >= 25) enemySpecs.push(pickSub());
      if (floorNum >= 35) enemySpecs.push(pickSub());
    } else if (floorNum >= 21) {
      const subChance = floorNum >= 30 ? 0.78 : 0.48;
      if (Math.random() < subChance) enemySpecs.push(pickSub());
      if (floorNum >= 32 && Math.random() < 0.35) enemySpecs.push(pickSub());
    }

    return { room, hazards, enemySpecs };
  }

  window.Tickfall.generateFloor = generateFloor;
  window.Tickfall.getBossTypeForFloor = getBossTypeForFloor;
  window.Tickfall.pickEnemyType = pickEnemyType;
})();
