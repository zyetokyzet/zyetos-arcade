(function () {
  window.Tickfall = window.Tickfall || {};

  // 74 unique, stackable clockwork upgrades across 9 tiers:
  // Common (11), Uncommon (9), Rare (11), Epic (7), Legendary (10), Cursed (8), Mini (6), Relic (6), Mythic (6)
  const UPGRADES = [
    // ================= COMMON (20) =================
    { id: "brass_barrel", name: "Brass Barrel", tier: "common", icon: "◆", desc: "+20% bolt damage." },
    { id: "oiled_mainspring", name: "Oiled Mainspring", tier: "common", icon: "↻", desc: "+14% fire rate." },
    { id: "feather_greaves", name: "Feather Greaves", tier: "common", icon: "»", desc: "+11% move speed." },
    { id: "quick_escapement", name: "Quick Escapement", tier: "common", icon: "⚡", desc: "-14% dash cooldown." },
    { id: "borrowed_seconds", name: "Borrowed Seconds", tier: "common", icon: "⧗", desc: "+0.8s gained per kill." },
    { id: "long_pendulum", name: "Long Pendulum", tier: "common", icon: "→", desc: "+16% bolt speed." },
    { id: "reinforced_bezel", name: "Reinforced Bezel", tier: "common", icon: "⬡", desc: "-12% time lost when hit." },
    { id: "gear_magnet", name: "Gear Magnet", tier: "common", icon: "◎", desc: "+60px gear pull radius." },
    { id: "heavy_bolts", name: "Heavy Clockbolts", tier: "uncommon", icon: "●", desc: "+28% bolt size & +10% dmg." },
    { id: "extra_wound", name: "Extra Winding", tier: "uncommon", icon: "⊕", desc: "Instant +8.0s and +2.0s clear bonus." },
    { id: "spring_coil", name: "Spring Coil", tier: "common", icon: "⟿", desc: "+15% dash speed & reach." },
    { id: "clockmakers_edge", name: "Clockmaker's Edge", tier: "uncommon", icon: "✦", desc: "+12% critical hit chance (2× dmg)." },
    { id: "copper_capacitor", name: "Copper Capacitor", tier: "uncommon", icon: "▲", desc: "+25% critical hit damage." },
    { id: "steady_hand", name: "Steady Hand", tier: "common", icon: "⌖", desc: "+8% fire rate & +8% dmg." },
    { id: "spare_cogs", name: "Spare Cogs", tier: "uncommon", icon: "⚙", desc: "40% chance for +1 extra gear per kill." },
    { id: "brass_plating", name: "Brass Plating", tier: "uncommon", icon: "⛨", desc: "+0.28s invulnerability after hits." },
    { id: "tick_siphon", name: "Tick Siphon", tier: "uncommon", icon: "⌛", desc: "+1.8s bonus on Brute kills." },
    { id: "kinetic_winding", name: "Kinetic Winding", tier: "uncommon", icon: "⟲", desc: "Moving recharges dash 20% faster." },
    { id: "twin_ticks", name: "Twin Ticks", tier: "common", icon: "∥", desc: "+10% damage & +6% fire rate." },
    { id: "pocket_sundial", name: "Pocket Sundial", tier: "uncommon", icon: "☼", desc: "+3.0s bonus when clearing a floor." },

    // ================= RARE (16) =================
    { id: "ricochet_gears", name: "Ricochet Gears", tier: "rare", icon: "⤾", desc: "Bolts bounce +1 time off walls & pillars." },
    { id: "twin_clockhands", name: "Twin Clockhands", tier: "rare", icon: "⑂", desc: "Fire +1 additional bolt per shot." },
    { id: "piercing_needle", name: "Piercing Needle", tier: "rare", icon: "➹", desc: "Bolts pierce through +1 enemy." },
    { id: "streak_pendulum", name: "Streak Pendulum", tier: "rare", icon: "🔥", desc: "Every 3 kills in a row grants +2.5s." },
    { id: "frost_escapement", name: "Frost Escapement", tier: "rare", icon: "❄", desc: "Dashing slows nearby foes 35% (bosses 15%) for 1.6s." },
    { id: "aftershock_spring", name: "Aftershock Spring", tier: "rare", icon: "✺", desc: "Dashing damages enemies you pass through." },
    { id: "vampiric_chime", name: "Vampiric Chime", tier: "epic", icon: "♪", desc: "Every 10th shot steals +1.0s on hit." },
    { id: "chain_lightning", name: "Arcing Coil", tier: "epic", icon: "↯", desc: "28% chance on hit to zap a nearby foe." },
    { id: "explosive_cogs", name: "Explosive Cogs", tier: "epic", icon: "✸", desc: "Killed foes detonate for AoE damage." },
    { id: "chrono_dash", name: "Chrono Dash", tier: "rare", icon: "⏩", desc: "Dashing grants +35% fire rate for 1.8s." },
    { id: "giant_pendulum", name: "Giant Pendulum", tier: "epic", icon: "◉", desc: "+32% damage & +38% bolt size." },
    { id: "rapid_metronome", name: "Rapid Metronome", tier: "rare", icon: "♩", desc: "+28% fire rate & +12% bolt speed." },
    { id: "golden_magnet", name: "Golden Magnet", tier: "rare", icon: "⬟", desc: "+1 gear on every kill & wider pull." },
    { id: "time_buffer", name: "Time Buffer", tier: "rare", icon: "⛊", desc: "Negate the first hit you take each floor." },
    { id: "seeking_hand", name: "Seeking Hand", tier: "epic", icon: "✧", desc: "Bolts gently home toward nearby foes." },
    { id: "momentum_engine", name: "Momentum Engine", tier: "epic", icon: "»", desc: "Consecutive hits ramp fire rate up to +45%." },

    // ================= LEGENDARY (10) =================
    { id: "chrono_freeze", name: "Chrono Freeze", tier: "legendary", icon: "⏸", desc: "Dashing freezes non-bosses 0.9s (7.5s CD)." },
    { id: "hourglass_fan", name: "Hourglass Fan", tier: "legendary", icon: "⧖", desc: "Fire +2 extra bolts in a wide clockwork fan." },
    { id: "infinity_ricochet", name: "Infinity Ricochet", tier: "legendary", icon: "∞", desc: "+3 bounces; each bounce adds +25% dmg." },
    { id: "reapers_chime", name: "Reaper's Chime", tier: "legendary", icon: "☠", desc: "+2.0s per kill & kill shockwave blast." },
    { id: "overclocked_core", name: "Overclocked Core", tier: "legendary", icon: "☢", desc: "+45% fire rate and +35% bolt damage." },
    { id: "zero_point_dash", name: "Zero-Point Dash", tier: "legendary", icon: "◈", desc: "-45% dash CD & drop an explosive time-mine." },
    { id: "gilded_tempest", name: "Gilded Tempest", tier: "legendary", icon: "✹", desc: "Every 4th shot fires an 8-bolt radial nova." },
    { id: "second_wind", name: "Second Wind", tier: "legendary", icon: "↺", desc: "Once per run, hitting 0s rewinds to 22.0s." },
    { id: "eternal_hand", name: "Eternal Hand", tier: "legendary", icon: "❄", desc: "Crits freeze non-bosses 0.6s (CD) & add +0.25s." },
    { id: "master_clockwork", name: "Master Clockwork", tier: "legendary", icon: "❂", desc: "Kills release 4 piercing clockbolts." },

    // ================= CURSED (8) =================
    { id: "glass_hourglass", name: "Glass Hourglass", tier: "cursed", icon: "⚠", desc: "+75% bolt damage.", drawback: "Take +45% more time loss when hit." },
    { id: "bloody_mainspring", name: "Bloody Mainspring", tier: "cursed", icon: "⚠", desc: "+60% fire rate.", drawback: "Kills grant -1.0s less time." },
    { id: "cursed_pendulum", name: "Cursed Pendulum", tier: "cursed", icon: "⚠", desc: "+2 bolts per shot.", drawback: "-18% move speed." },
    { id: "greeds_cog", name: "Greed's Cog", tier: "cursed", icon: "⚠", desc: "2× gear drops & +35% crit chance.", drawback: "Enemies move +22% faster." },
    { id: "void_escapement", name: "Void Escapement", tier: "cursed", icon: "⚠", desc: "-50% dash CD & 0.65s freeze on dash (7.5s CD).", drawback: "-20% bolt damage." },
    { id: "doomsday_dial", name: "Doomsday Dial", tier: "cursed", icon: "⚠", desc: "+95% damage & +2 pierce.", drawback: "Timer drains 25% faster." },
    { id: "shattered_spring", name: "Shattered Spring", tier: "cursed", icon: "⚠", desc: "+32% move speed & +4s clear bonus.", drawback: "Take +35% more time loss when hit." },
    { id: "abyssal_toll", name: "Abyssal Toll", tier: "cursed", icon: "⚠", desc: "+4.5s gained per kill.", drawback: "Immediately lose 12.0s when taken." },

    // ================= MINI (6 — Floors 100+ only) =================
    { id: "mini_shard", name: "Brass Shard", tier: "mini", icon: "·", desc: "+4% bolt damage." },
    { id: "mini_oil", name: "Oil Drop", tier: "mini", icon: "·", desc: "+3% fire rate." },
    { id: "mini_spring", name: "Fine Spring", tier: "mini", icon: "·", desc: "+2.5% move speed." },
    { id: "mini_tick", name: "Spare Second", tier: "mini", icon: "·", desc: "+0.2s gained per kill." },
    { id: "mini_edge", name: "Filed Edge", tier: "mini", icon: "·", desc: "+3% critical hit chance." },
    { id: "mini_bezel", name: "Thin Shim", tier: "mini", icon: "·", desc: "-3% time lost when hit." },

    // ================= UNIQUE COMBAT / RELIC (6) & MYTHIC (6) =================
    { id: "rear_turret", name: "Rear Guard", tier: "rare", icon: "⇄", desc: "Fire an extra bolt behind you. Scales with +bolts." },
    { id: "ember_rounds", name: "Ember Rounds", tier: "epic", icon: "♨", desc: "Ignite foes for burn DoT. Scales with +bolts." },
    { id: "prism_split", name: "Prism Split", tier: "relic", icon: "⑂", desc: "Hits fork into 2 angled shards. Scales with +bolts." },
    { id: "orbiting_cogs", name: "Orbiting Cogs", tier: "relic", icon: "☸", desc: "Brass blades orbit you & slice foes. Scales with +bolts." },
    { id: "sunder_gear", name: "Sunder Gear", tier: "relic", icon: "⊕", desc: "Every 5th hit unleashes a brass shockwave ring. Scales with +bolts." },
    { id: "chronos_snare", name: "Chronos Snare", tier: "relic", icon: "⛓", desc: "Hits can briefly freeze non-bosses & deal shatter dmg." },
    { id: "aether_capacitor", name: "Aether Capacitor", tier: "relic", icon: "⚡", desc: "Dashing arcs lightning to 4 nearby foes. Scales with +bolts." },
    { id: "pendulum_ward", name: "Pendulum Ward", tier: "relic", icon: "⛨", desc: "Every 12 kills restores Time Buffer shield & +1.5s." },
    { id: "chrono_beam", name: "Chrono Beam", tier: "mythic", icon: "═", desc: "Converts shots into a piercing beam. Scales with +bolts." },
    { id: "temporal_volley", name: "Temporal Volley", tier: "mythic", icon: "⟳", desc: "Every 3rd shot fires an echo volley. Scales with +bolts." },
    { id: "solar_core", name: "Solar Core", tier: "mythic", icon: "☼", desc: "+40% beam & bolt dmg; burns spread on kill." },
    { id: "twin_eclipse", name: "Twin Eclipse", tier: "mythic", icon: "◐", desc: "Every 2nd shot sweeps twin crescent arcs. Scales with +bolts." },
    { id: "astral_cascade", name: "Astral Cascade", tier: "mythic", icon: "✧", desc: "Every 6th hit calls a chrono star burst. Scales with +bolts." },
    { id: "epoch_breaker", name: "Epoch Breaker", tier: "mythic", icon: "⌛", desc: "+55% crit dmg, crit echo burst & +15% boss dmg." }
  ];

  const UPGRADE_MAP = {};
  for (const u of UPGRADES) UPGRADE_MAP[u.id] = u;

  function getCursedTimeCost(timeLeft) {
    const t = Math.max(0, Number(timeLeft) || 0);
    // Scales smoothly: ~25s at 1,000s, capped at 90s, minimum 12s
    return Math.min(90, Math.max(12, Math.round(t * 0.025)));
  }

  function isCursedEligible(floorNum, lastCursedFloor) {
    if (floorNum < 3) return false;
    const last = typeof lastCursedFloor === "number" ? lastCursedFloor : -99;
    const gap = floorNum >= 70 ? 10 : 5;
    return floorNum - last >= gap;
  }

  function isRelicEligible(floorNum, lastRelicFloor) {
    if (floorNum < 5) return false;
    const last = typeof lastRelicFloor === "number" ? lastRelicFloor : -99;
    return floorNum - last >= 10;
  }

  function isMythicEligible(floorNum, lastMythicFloor) {
    if (floorNum < 8) return false;
    const last = typeof lastMythicFloor === "number" ? lastMythicFloor : -99;
    const gap = floorNum >= 100 ? 15 : 10;
    return floorNum - last >= gap;
  }

  function pickTier(floorNum, allowCursed, allowRelic, allowMythic) {
    const r = Math.random();
    if (floorNum >= 100) {
      // Floors 100+: Mini dominates; all other tiers (including Relic & Mythic) are much rarer
      const miniChance = Math.min(0.66, 0.56 + (floorNum - 100) * 0.002);
      if (r < miniChance) return "mini";
      const sub = (r - miniChance) / (1 - miniChance);
      if (allowCursed && sub < 0.025) return "cursed";
      if (allowMythic && sub < 0.045) return "mythic";
      if (sub < 0.08) return "legendary";
      if (allowRelic && sub < 0.13) return "relic";
      if (sub < 0.21) return "epic";
      if (sub < 0.36) return "rare";
      if (sub < 0.62) return "uncommon";
      return "common";
    }
    const cursedChance = allowCursed ? Math.min(0.055, 0.015 + (floorNum - 3) * 0.0012) : 0;
    const mythicChance = allowMythic ? Math.min(0.035, 0.006 + (floorNum - 8) * 0.0008) : 0;
    const legChance = floorNum < 3 ? 0.004 : Math.min(0.06, 0.008 + floorNum * 0.0018);
    const relicChance = allowRelic ? Math.min(0.068, 0.015 + (floorNum - 5) * 0.0018) : 0;
    const epicChance = floorNum < 2 ? 0.02 : Math.min(0.12, 0.025 + floorNum * 0.0038);
    const rareChance = Math.min(0.24, 0.1 + floorNum * 0.005);
    const uncommonChance = Math.max(0.22, 0.28 - floorNum * 0.0015);
    let acc = cursedChance;
    if (r < acc) return "cursed";
    acc += mythicChance;
    if (r < acc) return "mythic";
    acc += legChance;
    if (r < acc) return "legendary";
    acc += relicChance;
    if (r < acc) return "relic";
    acc += epicChance;
    if (r < acc) return "epic";
    acc += rareChance;
    if (r < acc) return "rare";
    acc += uncommonChance;
    if (r < acc) return "uncommon";
    return "common";
  }

  function getFloorCaps(floorNum) {
    const f = Math.max(1, floorNum || 1);
    if (f <= 20) {
      return {
        maxExtraBolts: 2, // 3 total bolts
        maxPierce: 2,
        maxBounces: 2,
        maxBulletSizeMult: 1.6,
        maxBlastStacks: 1,
        maxDashCdStacks: 2,
        maxFreezeStacks: 1,
        maxFreezeTime: 1.5
      };
    }
    if (f <= 30) {
      return {
        maxExtraBolts: 4, // 5 total bolts
        maxPierce: 3,
        maxBounces: 3,
        maxBulletSizeMult: 1.9,
        maxBlastStacks: 2,
        maxDashCdStacks: 3,
        maxFreezeStacks: 2,
        maxFreezeTime: 2.0
      };
    }
    if (f <= 40) {
      return {
        maxExtraBolts: 7, // 8 total bolts
        maxPierce: 4,
        maxBounces: 4,
        maxBulletSizeMult: 2.1,
        maxBlastStacks: 3,
        maxDashCdStacks: 4,
        maxFreezeStacks: 2,
        maxFreezeTime: 2.5
      };
    }
    if (f <= 50) {
      return {
        maxExtraBolts: 9, // 10 total bolts
        maxPierce: 5,
        maxBounces: 5,
        maxBulletSizeMult: 2.3,
        maxBlastStacks: 3,
        maxDashCdStacks: 4,
        maxFreezeStacks: 2,
        maxFreezeTime: 2.5
      };
    }
    return {
      maxExtraBolts: 11, // 12 total bolts (full 360° ring — permanent cap)
      maxPierce: 6,
      maxBounces: 6,
      maxBulletSizeMult: 2.4,
      maxBlastStacks: 4,
      maxDashCdStacks: 5,
      maxFreezeStacks: 2,
      maxFreezeTime: 3.0
    };
  }

  function canOfferUpgrade(u, floorNum, owned) {
    const c = (id) => (owned && owned[id]) || 0;
    const caps = getFloorCaps(floorNum);
    if (u.tier === "mini" && (floorNum || 1) < 100) return false;
    if (u.id === "second_wind" && c("second_wind") >= 1) return false;

    const curExtraBolts = c("twin_clockhands") + c("hourglass_fan") * 2 + c("cursed_pendulum") * 2;
    if ((u.id === "twin_clockhands" || u.id === "hourglass_fan" || u.id === "cursed_pendulum") && curExtraBolts >= caps.maxExtraBolts) {
      return false;
    }

    const curPierce = c("piercing_needle") + c("doomsday_dial") * 2;
    if ((u.id === "piercing_needle" || u.id === "doomsday_dial") && curPierce >= caps.maxPierce) {
      return false;
    }

    const curBounces = c("ricochet_gears") + c("infinity_ricochet") * 3;
    if ((u.id === "ricochet_gears" || u.id === "infinity_ricochet") && curBounces >= caps.maxBounces) {
      return false;
    }

    const curBulletSize = 1 + c("heavy_bolts") * 0.28 + c("giant_pendulum") * 0.38;
    if ((u.id === "heavy_bolts" || u.id === "giant_pendulum") && curBulletSize >= caps.maxBulletSizeMult) {
      return false;
    }

    if (u.id === "explosive_cogs" && c("explosive_cogs") >= caps.maxBlastStacks) return false;
    if (u.id === "reapers_chime" && c("reapers_chime") >= caps.maxBlastStacks) return false;

    const curDashCdStacks = c("quick_escapement") + c("zero_point_dash") + c("void_escapement");
    if ((u.id === "quick_escapement" || u.id === "zero_point_dash" || u.id === "void_escapement") && curDashCdStacks >= caps.maxDashCdStacks) {
      return false;
    }

    const curFreezeStacks = c("chrono_freeze") + c("void_escapement");
    if ((u.id === "chrono_freeze" || u.id === "void_escapement") && curFreezeStacks >= caps.maxFreezeStacks) {
      return false;
    }

    if (u.id === "greeds_cog" && c("greeds_cog") >= 4) return false;
    if (u.id === "orbiting_cogs" && c("orbiting_cogs") >= 4) return false;
    if (u.id === "chrono_beam" && c("chrono_beam") >= 2) return false;
    if (u.id === "rear_turret" && c("rear_turret") >= 2) return false;
    if (u.id === "prism_split" && c("prism_split") >= 2) return false;
    if (u.id === "sunder_gear" && c("sunder_gear") >= 2) return false;
    if (u.id === "chronos_snare" && c("chronos_snare") >= 2) return false;
    if (u.id === "aether_capacitor" && c("aether_capacitor") >= 2) return false;
    if (u.id === "pendulum_ward" && c("pendulum_ward") >= 2) return false;
    if (u.id === "solar_core" && c("solar_core") >= 2) return false;
    if (u.id === "twin_eclipse" && c("twin_eclipse") >= 2) return false;
    if (u.id === "astral_cascade" && c("astral_cascade") >= 2) return false;
    if (u.id === "epoch_breaker" && c("epoch_breaker") >= 1) return false;

    return true;
  }

  function pickFromTiers(tiers, floorNum, ownedCounts, usedIds) {
    const pool = UPGRADES.filter((u) => tiers.includes(u.tier) && !usedIds.has(u.id) && canOfferUpgrade(u, floorNum, ownedCounts));
    if (pool.length === 0) return null;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function rollUpgradeChoices(floorNum, ownedCounts, lastCursedFloor, lastRelicFloor, lastMythicFloor) {
    const picked = [];
    const usedIds = new Set();
    const allowCursed = isCursedEligible(floorNum, lastCursedFloor);
    const allowRelic = isRelicEligible(floorNum, lastRelicFloor);
    const allowMythic = isMythicEligible(floorNum, lastMythicFloor);
    let cursedPicked = false;
    let relicPicked = false;
    let mythicPicked = false;

    // Guaranteed slot algorithm:
    // - Floors 1-99: 1-2 slots guaranteed from Common / Uncommon / Rare
    // - Floors 100+: 1-2 slots guaranteed from Mini instead
    const guaranteedCount = Math.random() < 0.5 ? 1 : 2;
    const guaranteedTiers = floorNum >= 100 ? ["mini"] : ["common", "uncommon", "rare"];
    for (let i = 0; i < guaranteedCount; i++) {
      const choice = pickFromTiers(guaranteedTiers, floorNum, ownedCounts, usedIds);
      if (choice) {
        usedIds.add(choice.id);
        picked.push(choice);
      }
    }

    const isTierBlocked = (t) =>
      (t === "cursed" && (!allowCursed || cursedPicked)) ||
      (t === "relic" && (!allowRelic || relicPicked)) ||
      (t === "mythic" && (!allowMythic || mythicPicked));

    let attempts = 0;
    while (picked.length < 3 && attempts < 100) {
      attempts++;
      let tier = pickTier(floorNum, allowCursed && !cursedPicked, allowRelic && !relicPicked, allowMythic && !mythicPicked);
      if (isTierBlocked(tier)) tier = "rare";
      let pool = UPGRADES.filter((u) => u.tier === tier && !usedIds.has(u.id) && canOfferUpgrade(u, floorNum, ownedCounts));
      if (pool.length === 0) {
        pool = UPGRADES.filter((u) =>
          !usedIds.has(u.id) &&
          canOfferUpgrade(u, floorNum, ownedCounts) &&
          !isTierBlocked(u.tier)
        );
      }
      if (pool.length === 0) break;
      const choice = pool[Math.floor(Math.random() * pool.length)];
      if (choice.tier === "cursed") cursedPicked = true;
      if (choice.tier === "relic") relicPicked = true;
      if (choice.tier === "mythic") mythicPicked = true;
      usedIds.add(choice.id);
      picked.push(choice);
    }
    return picked;
  }

  function computeMods(owned) {
    const c = (id) => owned[id] || 0;
    return {
      damageMult:
        1 +
        c("brass_barrel") * 0.2 +
        c("heavy_bolts") * 0.1 +
        c("steady_hand") * 0.08 +
        c("twin_ticks") * 0.1 +
        c("giant_pendulum") * 0.32 +
        c("overclocked_core") * 0.35 +
        c("glass_hourglass") * 0.75 +
        c("doomsday_dial") * 0.95 -
        c("void_escapement") * 0.2 +
        c("solar_core") * 0.4 +
        c("mini_shard") * 0.04,
      fireRateMult:
        1 +
        c("oiled_mainspring") * 0.14 +
        c("steady_hand") * 0.08 +
        c("twin_ticks") * 0.06 +
        c("rapid_metronome") * 0.28 +
        c("overclocked_core") * 0.45 +
        c("bloody_mainspring") * 0.6 +
        c("mini_oil") * 0.03,
      moveSpeedMult:
        Math.max(
          0.55,
          1 +
            c("feather_greaves") * 0.11 +
            c("shattered_spring") * 0.32 -
            c("cursed_pendulum") * 0.18 +
            c("mini_spring") * 0.025
        ),
      dashCdMult:
        Math.max(
          0.42,
          Math.pow(0.86, c("quick_escapement")) *
            Math.pow(0.55, c("zero_point_dash")) *
            Math.pow(0.5, c("void_escapement"))
        ),
      dashSpeedMult: 1 + c("spring_coil") * 0.15,
      bulletSpeedMult: 1 + c("long_pendulum") * 0.16 + c("rapid_metronome") * 0.12,
      bulletSizeMult: Math.min(2.4, 1 + c("heavy_bolts") * 0.28 + c("giant_pendulum") * 0.38),
      extraBolts: Math.min(11, c("twin_clockhands") + c("hourglass_fan") * 2 + c("cursed_pendulum") * 2),
      pierce: Math.min(6, c("piercing_needle") + c("doomsday_dial") * 2),
      bounces: Math.min(6, c("ricochet_gears") + c("infinity_ricochet") * 3),
      bounceDmgBonus: Math.min(0.75, c("infinity_ricochet") * 0.25),
      homing: c("seeking_hand"),
      critChance: Math.min(0.95, c("clockmakers_edge") * 0.12 + c("greeds_cog") * 0.35 + c("mini_edge") * 0.03),
      critMult: 2.0 + c("copper_capacitor") * 0.25 + c("epoch_breaker") * 0.55,
      killTimeBonus:
        c("borrowed_seconds") * 0.8 +
        c("reapers_chime") * 2.0 +
        c("abyssal_toll") * 4.5 +
        c("mini_tick") * 0.2,
      killTimeMult: Math.max(0.35, Math.pow(0.85, c("bloody_mainspring"))),
      bruteTimeBonus: c("tick_siphon") * 1.8,
      clearTimeBonus: c("extra_wound") * 2.0 + c("pocket_sundial") * 3.0 + c("shattered_spring") * 4.0,
      takenMult:
        Math.max(
          0.35,
          Math.pow(0.88, c("reinforced_bezel")) *
            Math.pow(0.97, c("mini_bezel")) *
            (1 + c("glass_hourglass") * 0.45 + c("shattered_spring") * 0.35)
        ),
      drainRate: Math.pow(1.25, c("doomsday_dial")),
      enemySpeedMult: 1 + c("greeds_cog") * 0.22,
      invulnBonus: c("brass_plating") * 0.28,
      magnetRadius: 130 + c("gear_magnet") * 60 + c("golden_magnet") * 90,
      extraGearChance: c("spare_cogs") * 0.4,
      guaranteedExtraGears: c("golden_magnet"),
      gearMult: 1 + Math.min(2.0, c("greeds_cog") * 0.5),
      kineticDash: c("kinetic_winding") * 0.2,
      streakBonus: c("streak_pendulum") * 2.5,
      frostDash: c("frost_escapement"),
      aftershockDash: c("aftershock_spring"),
      vampiricChime: c("vampiric_chime"),
      chainLightning: c("chain_lightning"),
      explosiveCogs: Math.min(4, c("explosive_cogs")),
      chronoDash: c("chrono_dash"),
      timeBuffer: c("time_buffer"),
      momentumEngine: c("momentum_engine"),
      freezeOnDash: Math.min(1.2, c("chrono_freeze") * 0.9 + c("void_escapement") * 0.65),
      reapersShock: Math.min(4, c("reapers_chime")),
      zeroPointMine: c("zero_point_dash"),
      gildedTempest: c("gilded_tempest"),
      secondWind: c("second_wind"),
      eternalHand: c("eternal_hand"),
      masterClockwork: c("master_clockwork"),
      rearTurret: Math.min(2, c("rear_turret")),
      emberRounds: c("ember_rounds"),
      prismSplit: Math.min(2, c("prism_split")),
      orbitingCogs: Math.min(4, c("orbiting_cogs")),
      sunderGear: Math.min(2, c("sunder_gear")),
      chronosSnare: Math.min(2, c("chronos_snare")),
      aetherCapacitor: Math.min(2, c("aether_capacitor")),
      pendulumWard: Math.min(2, c("pendulum_ward")),
      chronoBeam: Math.min(2, c("chrono_beam")),
      temporalVolley: c("temporal_volley"),
      solarCore: Math.min(2, c("solar_core")),
      twinEclipse: Math.min(2, c("twin_eclipse")),
      astralCascade: Math.min(2, c("astral_cascade")),
      epochBreaker: Math.min(1, c("epoch_breaker"))
    };
  }

  window.Tickfall.UPGRADES = UPGRADES;
  window.Tickfall.UPGRADE_MAP = UPGRADE_MAP;
  window.Tickfall.getFloorCaps = getFloorCaps;
  window.Tickfall.canOfferUpgrade = canOfferUpgrade;
  window.Tickfall.getCursedTimeCost = getCursedTimeCost;
  window.Tickfall.isCursedEligible = isCursedEligible;
  window.Tickfall.isRelicEligible = isRelicEligible;
  window.Tickfall.isMythicEligible = isMythicEligible;
  window.Tickfall.rollUpgradeChoices = rollUpgradeChoices;
  window.Tickfall.computeMods = computeMods;
})();
