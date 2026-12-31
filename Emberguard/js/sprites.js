(function () {
  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function opx(ctx, x, y, w, h, fill, outline = "#131722", hi = null, shade = null) {
    const rx = Math.round(x);
    const ry = Math.round(y);
    const rw = Math.round(w);
    const rh = Math.round(h);
    ctx.fillStyle = outline;
    ctx.fillRect(rx - 1, ry, rw + 2, rh);
    ctx.fillRect(rx, ry - 1, rw, rh + 2);
    ctx.fillStyle = fill;
    ctx.fillRect(rx, ry, rw, rh);
    if (hi) {
      ctx.fillStyle = hi;
      ctx.fillRect(rx, ry, Math.max(1, rw - 1), 1);
    }
    if (shade) {
      ctx.fillStyle = shade;
      ctx.fillRect(rx, ry + rh - 1, rw, 1);
    }
  }

  // ==================== PNG ASSET LOADER ====================
  const ASSET_FILES = {
    // Backgrounds
    title_bg: "assets/backgrounds/title_bg.png",
    bg_sanctuary: "assets/backgrounds/bg_sanctuary.png",
    bg_village: "assets/backgrounds/bg_village.png",
    bg_road: "assets/backgrounds/bg_road.png",
    bg_woods: "assets/backgrounds/bg_woods.png",
    bg_watchtower: "assets/backgrounds/bg_watchtower.png",
    bg_castle_rooftop: "assets/backgrounds/bg_castle_rooftop.png",

    // Portraits
    portrait_elara: "assets/portraits/portrait_elara.png",
    portrait_aldric: "assets/portraits/portrait_aldric.png",
    portrait_maren: "assets/portraits/portrait_maren.png",
    portrait_babyRowan: "assets/portraits/portrait_babyRowan.png",
    portrait_rowan: "assets/portraits/portrait_rowan.png",
    portrait_pip: "assets/portraits/portrait_pip.png",
    portrait_isolde: "assets/portraits/portrait_isolde.png",

    // Elara
    sprite_elara: "assets/sprites/elara/sprite_elara.png",
    sprite_elara_walk_sheet: "assets/sprites/elara/sprite_elara_walk_sheet.png",
    sprite_elara_walk: "assets/sprites/elara/sprite_elara_walk.png",
    sprite_elara_attack: "assets/sprites/elara/sprite_elara_attack.png",
    sprite_elara_block: "assets/sprites/elara/sprite_elara_block.png",
    sprite_elara_injured: "assets/sprites/elara/sprite_elara_injured.png",
    sprite_elara_jump: "assets/sprites/elara/sprite_elara_jump.png",
    sprite_elara_fall: "assets/sprites/elara/sprite_elara_fall.png",
    sprite_elara_dash_fwd: "assets/sprites/elara/sprite_elara_dash_fwd.png",
    sprite_elara_dash_back: "assets/sprites/elara/sprite_elara_dash_back.png",
    sprite_elara_ember_slash: "assets/sprites/elara/sprite_elara_ember_slash.png",
    sprite_elara_lantern_burst: "assets/sprites/elara/sprite_elara_lantern_burst.png",
    sprite_elara_hurt: "assets/sprites/elara/sprite_elara_hurt.png",

    // Rowan
    sprite_rowan: "assets/sprites/rowan/sprite_rowan.png",
    sprite_rowan_walk_sheet: "assets/sprites/rowan/sprite_rowan_walk_sheet.png",
    sprite_rowan_walk: "assets/sprites/rowan/sprite_rowan_walk.png",
    sprite_rowan_attack: "assets/sprites/rowan/sprite_rowan_attack.png",
    sprite_rowan_block: "assets/sprites/rowan/sprite_rowan_block.png",
    sprite_rowan_jump: "assets/sprites/rowan/sprite_rowan_jump.png",
    sprite_rowan_fall: "assets/sprites/rowan/sprite_rowan_fall.png",
    sprite_rowan_dash_fwd: "assets/sprites/rowan/sprite_rowan_dash_fwd.png",
    sprite_rowan_dash_back: "assets/sprites/rowan/sprite_rowan_dash_back.png",
    sprite_rowan_ember_slash: "assets/sprites/rowan/sprite_rowan_ember_slash.png",
    sprite_rowan_lantern_burst: "assets/sprites/rowan/sprite_rowan_lantern_burst.png",
    sprite_rowan_hurt: "assets/sprites/rowan/sprite_rowan_hurt.png",

    // Sir Aldric
    sprite_aldric: "assets/sprites/aldric/sprite_aldric.png",
    sprite_sir_aldric: "assets/sprites/aldric/sprite_aldric.png",
    sprite_aldric_walk_sheet: "assets/sprites/aldric/sprite_aldric_walk_sheet.png",
    sprite_aldric_walk: "assets/sprites/aldric/sprite_aldric_walk.png",
    sprite_aldric_attack: "assets/sprites/aldric/sprite_aldric_attack.png",
    sprite_aldric_slam: "assets/sprites/aldric/sprite_aldric_slam.png",
    sprite_aldric_lunge: "assets/sprites/aldric/sprite_aldric_lunge.png",
    portrait_aldric_p2: "assets/portraits/portrait_aldric_p2.png",
    portrait_aldric_unmasked: "assets/portraits/portrait_aldric_unmasked.png",
    sprite_aldric_p2: "assets/sprites/aldric/sprite_aldric_p2.png",
    sprite_aldric_p2_attack: "assets/sprites/aldric/sprite_aldric_p2_attack.png",
    sprite_aldric_p2_walk_sheet: "assets/sprites/aldric/sprite_aldric_p2_walk_sheet.png",
    sprite_aldric_unmasked: "assets/sprites/aldric/sprite_aldric_unmasked.png",

    // Ser Isolde
    sprite_ser_isolde: "assets/sprites/isolde/sprite_isolde.png",
    sprite_isolde_walk_sheet: "assets/sprites/isolde/sprite_isolde_walk_sheet.png",
    sprite_isolde_walk: "assets/sprites/isolde/sprite_isolde_walk.png",
    sprite_isolde_attack: "assets/sprites/isolde/sprite_isolde_attack.png",
    sprite_isolde_block: "assets/sprites/isolde/sprite_isolde_block.png",

    // Allies / NPCs
    sprite_maren: "assets/sprites/maren/sprite_maren.png",
    sprite_pip: "assets/sprites/pip/sprite_pip.png",

    // Enemies
    sprite_gloomling: "assets/sprites/gloomling/sprite_gloomling.png",
    sprite_gloomling_walk_sheet: "assets/sprites/gloomling/sprite_gloomling_walk_sheet.png",
    sprite_gloomling_walk: "assets/sprites/gloomling/sprite_gloomling_walk.png",
    sprite_hollow_wolf: "assets/sprites/hollow_wolf/sprite_hollow_wolf.png",
    sprite_hollow_wolf_walk_sheet: "assets/sprites/hollow_wolf/sprite_hollow_wolf_walk_sheet.png",
    sprite_hollow_wolf_walk: "assets/sprites/hollow_wolf/sprite_hollow_wolf_walk.png",
    sprite_hollow_wolf_attack: "assets/sprites/hollow_wolf/sprite_hollow_wolf_attack.png",
    sprite_frost_archer: "assets/sprites/frost_archer/sprite_frost_archer.png",
    sprite_frost_archer_walk_sheet: "assets/sprites/frost_archer/sprite_frost_archer_walk_sheet.png",
    sprite_frost_archer_walk: "assets/sprites/frost_archer/sprite_frost_archer_walk.png",
    sprite_frost_archer_attack: "assets/sprites/frost_archer/sprite_frost_archer_attack.png",
    sprite_ashen_shieldbearer: "assets/sprites/ashen_shieldbearer/sprite_ashen_shieldbearer.png",
    sprite_ashen_shieldbearer_walk_sheet: "assets/sprites/ashen_shieldbearer/sprite_ashen_shieldbearer_walk_sheet.png",
    sprite_ashen_shieldbearer_walk: "assets/sprites/ashen_shieldbearer/sprite_ashen_shieldbearer_walk.png",
    sprite_ashen_shieldbearer_broken: "assets/sprites/ashen_shieldbearer/sprite_ashen_shieldbearer_broken.png",
    sprite_frost_warden: "assets/sprites/frost_warden/sprite_frost_warden.png",
    sprite_frost_warden_walk_sheet: "assets/sprites/frost_warden/sprite_frost_warden_walk_sheet.png",
    sprite_frost_warden_walk: "assets/sprites/frost_warden/sprite_frost_warden_walk.png",
    sprite_ash_wraith: "assets/sprites/ash_wraith/sprite_ash_wraith.png",

    // Effects
    sprite_ice_spike: "assets/sprites/effects/sprite_ice_spike.png",

    // ==================== ACT 2: THE SUNLESS SANDS ====================
    // Backgrounds
    bg_sea_ship: "assets/backgrounds/bg_sea_ship.png",
    bg_dunes_night: "assets/backgrounds/bg_dunes_night.png",
    bg_oasis_village: "assets/backgrounds/bg_oasis_village.png",
    bg_sinking_market: "assets/backgrounds/bg_sinking_market.png",
    bg_ashen_camp: "assets/backgrounds/bg_ashen_camp.png",
    bg_buried_archive: "assets/backgrounds/bg_buried_archive.png",
    bg_glass_canyon: "assets/backgrounds/bg_glass_canyon.png",
    bg_first_flame: "assets/backgrounds/bg_first_flame.png",

    // Portraits
    portrait_lyra: "assets/portraits/portrait_lyra.png",
    portrait_samira: "assets/portraits/portrait_samira.png",
    portrait_idris: "assets/portraits/portrait_idris.png",
    portrait_cinder_warden: "assets/portraits/portrait_cinder_warden.png",
    portrait_cinder_warden_p2: "assets/portraits/portrait_cinder_warden_p2.png",

    // NPCs
    sprite_lyra: "assets/sprites/lyra/sprite_lyra.png",
    sprite_samira: "assets/sprites/samira/sprite_samira.png",
    sprite_idris: "assets/sprites/idris/sprite_idris.png",

    // Enemies & Bosses
    sprite_sand_husk: "assets/sprites/sand_husk/sprite_sand_husk.png",
    sprite_sand_husk_walk_sheet: "assets/sprites/sand_husk/sprite_sand_husk_walk_sheet.png",
    sprite_sand_husk_attack: "assets/sprites/sand_husk/sprite_sand_husk_attack.png",
    sprite_dune_stalker: "assets/sprites/dune_stalker/sprite_dune_stalker.png",
    sprite_dune_stalker_walk_sheet: "assets/sprites/dune_stalker/sprite_dune_stalker_walk_sheet.png",
    sprite_dune_stalker_attack: "assets/sprites/dune_stalker/sprite_dune_stalker_attack.png",
    sprite_dune_stalker_burrowed: "assets/sprites/dune_stalker/sprite_dune_stalker_burrowed.png",
    sprite_glass_archer: "assets/sprites/glass_archer/sprite_glass_archer.png",
    sprite_glass_archer_walk_sheet: "assets/sprites/glass_archer/sprite_glass_archer_walk_sheet.png",
    sprite_glass_archer_attack: "assets/sprites/glass_archer/sprite_glass_archer_attack.png",
    sprite_lantern_priest: "assets/sprites/lantern_priest/sprite_lantern_priest.png",
    sprite_lantern_priest_walk_sheet: "assets/sprites/lantern_priest/sprite_lantern_priest_walk_sheet.png",
    sprite_lantern_priest_attack: "assets/sprites/lantern_priest/sprite_lantern_priest_attack.png",
    sprite_cinder_warden: "assets/sprites/cinder_warden/sprite_cinder_warden.png",
    sprite_cinder_warden_walk_sheet: "assets/sprites/cinder_warden/sprite_cinder_warden_walk_sheet.png",
    sprite_cinder_warden_attack: "assets/sprites/cinder_warden/sprite_cinder_warden_attack.png",
    sprite_cinder_warden_lunge: "assets/sprites/cinder_warden/sprite_cinder_warden_lunge.png",
    sprite_cinder_warden_p2: "assets/sprites/cinder_warden/sprite_cinder_warden_p2.png",
    sprite_cinder_warden_p2_walk_sheet: "assets/sprites/cinder_warden/sprite_cinder_warden_p2_walk_sheet.png",
    sprite_cinder_warden_p2_attack: "assets/sprites/cinder_warden/sprite_cinder_warden_p2_attack.png",

    // Projectile / Attack Effects
    sprite_flame_wave: "assets/sprites/effects/sprite_flame_wave.png",
    sprite_ember_wave: "assets/sprites/effects/sprite_ember_wave.png",
    sprite_glass_bolt: "assets/sprites/effects/sprite_glass_bolt.png",
    sprite_frost_arrow: "assets/sprites/effects/sprite_frost_arrow.png"
  };

  const images = {};
  const loaded = {};

  function preloadAssets() {
    for (const [key, src] of Object.entries(ASSET_FILES)) {
      const img = new Image();
      img.onload = () => { loaded[key] = true; };
      img.onerror = () => { loaded[key] = false; };
      img.src = src;
      images[key] = img;
    }
  }
  preloadAssets();

  function getAsset(key) {
    return loaded[key] ? images[key] : null;
  }

  // ==================== SHARED SKY & SNOW ====================
  function drawSnowAndStars(ctx, W, H, time, stormLevel = 1) {
    for (let i = 0; i < 42; i++) {
      const sx = (i * 73 + 17) % W;
      const sy = (i * 31 + 11) % 118;
      const twinkle = 0.4 + 0.6 * Math.sin(time * 1.9 + i * 2.1);
      ctx.fillStyle = `rgba(215, 232, 255, ${twinkle * 0.65})`;
      ctx.fillRect(sx, sy, i % 5 === 0 ? 2 : 1, 1);
    }

    ctx.fillStyle = "#121829";
    ctx.beginPath();
    ctx.moveTo(0, 195); ctx.lineTo(44, 134); ctx.lineTo(96, 168); ctx.lineTo(164, 106);
    ctx.lineTo(240, 148); ctx.lineTo(318, 98); ctx.lineTo(395, 146); ctx.lineTo(446, 118);
    ctx.lineTo(480, 142); ctx.lineTo(480, 270); ctx.lineTo(0, 270);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = "#192238";
    ctx.beginPath();
    ctx.moveTo(0, 200); ctx.lineTo(68, 148); ctx.lineTo(132, 178); ctx.lineTo(212, 128);
    ctx.lineTo(286, 166); ctx.lineTo(366, 126); ctx.lineTo(432, 162); ctx.lineTo(480, 138);
    ctx.lineTo(480, 270); ctx.lineTo(0, 270);
    ctx.closePath(); ctx.fill();

    const count = Math.floor(42 * stormLevel);
    ctx.fillStyle = "rgba(220, 236, 255, 0.72)";
    for (let i = 0; i < count; i++) {
      const speed = 22 + (i % 5) * 9;
      const drift = stormLevel > 1.2 ? -36 : -15;
      const x = ((i * 59 + time * drift + Math.sin(time + i) * 8) % W + W) % W;
      const y = ((i * 37 + time * speed) % (H - 36));
      ctx.fillRect(Math.round(x), Math.round(y), i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1);
    }
  }

  function drawSkyBase(ctx, W, H, floorY, time, stormLevel = 1) {
    const sky = ctx.createLinearGradient(0, 0, 0, floorY);
    sky.addColorStop(0, "#090d1a");
    sky.addColorStop(0.55, "#141d33");
    sky.addColorStop(1, "#222c44");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "rgba(218, 234, 255, 0.85)";
    ctx.beginPath(); ctx.arc(386, 48, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#0e1528";
    ctx.beginPath(); ctx.arc(391, 45, 11, 0, Math.PI * 2); ctx.fill();

    drawSnowAndStars(ctx, W, H, time, stormLevel);
  }

  function drawGroundAndPlatforms(ctx, W, H, floorY, platforms = []) {
    for (const pl of platforms) {
      opx(ctx, pl.x, pl.y, pl.w, 8, "#3e3c47", "#14151e", "#767282", "#26252e");
      px(ctx, pl.x + 1, pl.y - 1, 14, 1, "#b8cfe6");
      px(ctx, pl.x + pl.w - 13, pl.y - 1, 12, 1, "#b8cfe6");
    }

    px(ctx, 0, floorY, W, H - floorY, "#1e1d26");
    px(ctx, 0, floorY, W, 2, "#635f70");
    px(ctx, 0, floorY + 2, W, 1, "#3d3a47");
    for (let x = 0; x < W; x += 24) {
      px(ctx, x, floorY + 3, 22, 13, x % 48 === 0 ? "#2e2c38" : "#282633");
      px(ctx, x, floorY + 17, 22, 20, x % 48 === 0 ? "#22202b" : "#262430");
      if (x < 96 || x > 365) px(ctx, x + 2, floorY, 16, 2, "#9bbbd6");
    }
  }

  function drawBrazier(ctx, ex, ey, time, emberPower = 1) {
    const flicker = 0.92 + 0.08 * Math.sin(time * 9.5) + 0.05 * Math.cos(time * 16.3);
    const radius = 155 * emberPower * flicker;
    if (emberPower > 0.05) {
      const emberLight = ctx.createRadialGradient(ex, ey - 32, 6, ex, ey - 32, radius);
      emberLight.addColorStop(0, `rgba(255, 214, 118, ${0.45 * emberPower})`);
      emberLight.addColorStop(0.45, `rgba(232, 107, 44, ${0.22 * emberPower})`);
      emberLight.addColorStop(1, "rgba(232, 107, 44, 0)");
      ctx.fillStyle = emberLight;
      ctx.fillRect(ex - radius, ey - 32 - radius, radius * 2, radius * 2);
    }

    opx(ctx, ex - 25, ey - 10, 50, 10, "#46424c", "#18161f", "#686270", "#2f2c36");
    opx(ctx, ex - 18, ey - 22, 36, 12, "#59535e", "#18161f", "#7d7585", "#3b3640");
    opx(ctx, ex - 22, ey - 26, 44, 4, "#756d7a", "#18161f", "#9e94a3", "#4a444f");
    opx(ctx, ex - 14, ey - 32, 28, 6, "#2c2930", "#141218", "#4d4752");
    px(ctx, ex - 11, ey - 29, 22, 3, emberPower > 0.15 ? "#ff9933" : "#4a2e22");

    const fH = Math.round((27 + Math.sin(time * 12) * 3 + Math.cos(time * 19) * 2) * emberPower);
    if (fH > 4) {
      px(ctx, ex - 11, ey - 32 - Math.round(fH * 0.5), 22, Math.round(fH * 0.5), "#c93f18");
      px(ctx, ex - 9, ey - 32 - Math.round(fH * 0.78), 18, Math.round(fH * 0.78), "#f58a2c");
      px(ctx, ex - 6, ey - 32 - fH, 12, fH, "#ffc857");
      px(ctx, ex - 3, ey - 32 - Math.round(fH * 0.65), 6, Math.round(fH * 0.65), "#fff4bf");
      const off = Math.round(Math.sin(time * 15) * 2);
      px(ctx, ex - 2 + off, ey - 32 - fH - 6, 4, 7, "#ffaa33");
      px(ctx, ex - 6 - off, ey - 32 - Math.round(fH * 0.75) - 4, 3, 5, "#e86b2c");
    }

    if (emberPower > 0.25) {
      for (let i = 0; i < 14; i++) {
        const p = (time * 0.35 + i * 0.17) % 1;
        const sx = ex - 30 + ((i * 19) % 60) + Math.sin(time * 3 + i) * 6;
        const sy = ey - 34 - p * 92;
        ctx.fillStyle = p < 0.5 ? "rgba(255, 224, 128, 0.9)" : "rgba(232, 107, 44, 0.65)";
        ctx.fillRect(Math.round(sx), Math.round(sy), 2, 2);
      }
    }
  }

  // ==================== SCENES ====================
  function drawSanctuary(ctx, W, H, floorY, time, emberPower = 1, platforms = [], scene = "sanctuary") {
    const bgKey = `bg_${scene || "sanctuary"}`;
    const bgImg = getAsset(bgKey);
    if (bgImg) {
      ctx.drawImage(bgImg, 0, 0, W, H);
      // Slight winter snow drift overlay so every backdrop feels alive
      for (let i = 0; i < 28; i++) {
        const speedMult = scene === "castle_rooftop" || emberPower < 0.75 ? 1.55 : 1.0;
        const sx = ((i * 59 + time * (7 + (i % 4) * 3) * speedMult + Math.sin(time * 1.5 + i) * 5) % (W + 10)) - 5;
        const sy = ((i * 41 + time * (10 + (i % 5) * 3) * speedMult) % (H + 10)) - 5;
        ctx.fillStyle = i % 3 === 0 ? "rgba(230, 244, 255, 0.45)" : "rgba(195, 220, 248, 0.25)";
        ctx.fillRect(Math.round(sx), Math.round(sy), i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1);
      }
      // Subtle darkening dim when Aldric steals the Ember in Ch.1 outcome
      if (emberPower < 0.75 && scene === "sanctuary") {
        ctx.fillStyle = "rgba(8, 14, 28, 0.28)";
        ctx.fillRect(0, 0, W, H);
      }
      // Draw only elevated platforms (the painted image provides the floor!)
      for (const pl of platforms) {
        opx(ctx, pl.x, pl.y, pl.w, 8, "#3e3c47", "#14151e", "#767282", "#26252e");
        px(ctx, pl.x + 1, pl.y - 1, 14, 1, "#b8cfe6");
        px(ctx, pl.x + pl.w - 13, pl.y - 1, 12, 1, "#b8cfe6");
      }
      return;
    }

    drawSkyBase(ctx, W, H, floorY, time, emberPower < 0.75 ? 1.55 : 1.0);

    if (scene === "village") {
      // Cinderby village silhouette + smithy + dying town flame
      for (let i = 0; i < 3; i++) {
        const hx = 20 + i * 162;
        const hw = i === 0 ? 110 : 88;
        const hh = i === 0 ? 78 : 62;
        px(ctx, hx, floorY - hh, hw, hh, "#232533");
        px(ctx, hx + 4, floorY - hh + 4, hw - 8, hh - 4, "#2f2c36");
        ctx.fillStyle = "#191a24";
        ctx.beginPath();
        ctx.moveTo(hx - 10, floorY - hh); ctx.lineTo(hx + hw / 2, floorY - hh - 28); ctx.lineTo(hx + hw + 10, floorY - hh);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#c4d8ea";
        ctx.beginPath();
        ctx.moveTo(hx - 8, floorY - hh); ctx.lineTo(hx + hw / 2, floorY - hh - 28); ctx.lineTo(hx + hw + 8, floorY - hh);
        ctx.lineTo(hx + hw, floorY - hh + 2); ctx.lineTo(hx + hw / 2, floorY - hh - 21); ctx.lineTo(hx, floorY - hh + 2);
        ctx.closePath(); ctx.fill();
        // Warm forge window on first cottage
        px(ctx, hx + 18, floorY - 38, 16, 16, i === 0 ? "#ff9f38" : "#5e4a38");
      }
      drawBrazier(ctx, 250, floorY, time, 0.32);
      drawGroundAndPlatforms(ctx, W, H, floorY, platforms);
      return;
    }

    if (scene === "road") {
      // The King's Road: ruined mile markers & snow-dusted pines
      for (let x = 18; x < W; x += 68) {
        px(ctx, x + 12, floorY - 58, 8, 58, "#1b2429");
        ctx.fillStyle = "#192b2e";
        ctx.beginPath(); ctx.moveTo(x - 10, floorY - 36); ctx.lineTo(x + 16, floorY - 92); ctx.lineTo(x + 42, floorY - 36); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#1f373b";
        ctx.beginPath(); ctx.moveTo(x - 4, floorY - 58); ctx.lineTo(x + 16, floorY - 96); ctx.lineTo(x + 36, floorY - 58); ctx.closePath(); ctx.fill();
      }
      // Old stone road lantern post
      opx(ctx, 240, floorY - 64, 5, 64, "#3b3a47", "#14151c");
      opx(ctx, 245, floorY - 64, 16, 4, "#3b3a47", "#14151c");
      opx(ctx, 253, floorY - 58, 9, 11, "#ffca66", "#14151c", "#fff5cc");
      const g = ctx.createRadialGradient(257, floorY - 52, 4, 257, floorY - 52, 70);
      g.addColorStop(0, "rgba(255, 200, 100, 0.38)"); g.addColorStop(1, "rgba(255, 140, 40, 0)");
      ctx.fillStyle = g; ctx.fillRect(187, floorY - 122, 140, 140);
      drawGroundAndPlatforms(ctx, W, H, floorY, platforms);
      return;
    }

    if (scene === "woods") {
      // The Dark Woods: dense looming pines & misty blue floor glow
      for (let x = 0; x < W + 40; x += 42) {
        const h = 115 + (x * 17) % 45;
        px(ctx, x + 14, floorY - h, 10, h, "#11161f");
        ctx.fillStyle = "#132028";
        ctx.beginPath(); ctx.moveTo(x - 10, floorY - 40); ctx.lineTo(x + 19, floorY - h - 18); ctx.lineTo(x + 48, floorY - 40); ctx.closePath(); ctx.fill();
      }
      const mist = ctx.createLinearGradient(0, floorY - 48, 0, floorY);
      mist.addColorStop(0, "rgba(95, 130, 175, 0)");
      mist.addColorStop(1, "rgba(95, 130, 175, 0.25)");
      ctx.fillStyle = mist; ctx.fillRect(0, floorY - 48, W, 48);
      drawGroundAndPlatforms(ctx, W, H, floorY, platforms);
      return;
    }

    if (scene === "watchtower") {
      // Dawnwatch Tower parapet & huge central beacon brazier
      px(ctx, 0, 124, W, floorY - 124, "#1e2334");
      for (let x = 0; x < W; x += 38) {
        opx(ctx, x, 114, 22, 14, "#2d3347", "#11141f", "#4a5370");
      }
      drawBrazier(ctx, 260, floorY, time, 0.85);
      drawGroundAndPlatforms(ctx, W, H, floorY, platforms);
      return;
    }

    if (scene === "castle_rooftop") {
      // Frosthold Keep rooftop: high mountain peaks, towering spires, crenellated battlements, wind-whipped banners
      // Distant icy mountain ridge
      ctx.fillStyle = "#162038";
      ctx.beginPath();
      ctx.moveTo(0, floorY);
      ctx.lineTo(0, 152);
      ctx.lineTo(48, 108);
      ctx.lineTo(98, 142);
      ctx.lineTo(156, 92);
      ctx.lineTo(220, 134);
      ctx.lineTo(278, 84);
      ctx.lineTo(342, 128);
      ctx.lineTo(405, 96);
      ctx.lineTo(W, 138);
      ctx.lineTo(W, floorY);
      ctx.closePath();
      ctx.fill();

      // Icy moonlight highlights on mountain slopes
      ctx.fillStyle = "#2b4269";
      const peaks = [[48, 108, 72, 128], [156, 92, 186, 116], [278, 84, 308, 110], [405, 96, 434, 118]];
      for (const [px1, py1, px2, py2] of peaks) {
        ctx.beginPath();
        ctx.moveTo(px1, py1);
        ctx.lineTo(px2, py2);
        ctx.lineTo(px1 + 6, py2 - 4);
        ctx.closePath();
        ctx.fill();
      }

      // Lower distant castle spires rising from below the rooftop
      const spires = [
        { x: 56, w: 30, top: 102 },
        { x: 392, w: 32, top: 96 },
        { x: 128, w: 18, top: 132 },
        { x: 330, w: 20, top: 128 }
      ];
      for (const s of spires) {
        px(ctx, s.x, s.top + 18, s.w, floorY - (s.top + 18), "#141826");
        px(ctx, s.x + s.w - 6, s.top + 18, 6, floorY - (s.top + 18), "#0d101a");
        ctx.fillStyle = "#1d2438";
        ctx.beginPath();
        ctx.moveTo(s.x - 4, s.top + 18);
        ctx.lineTo(s.x + s.w / 2, s.top - 10);
        ctx.lineTo(s.x + s.w + 4, s.top + 18);
        ctx.closePath();
        ctx.fill();
        // Snow edge on spire roof
        ctx.fillStyle = "#88a9cc";
        ctx.beginPath();
        ctx.moveTo(s.x + s.w / 2, s.top - 10);
        ctx.lineTo(s.x + s.w + 2, s.top + 16);
        ctx.lineTo(s.x + s.w / 2 + 2, s.top + 10);
        ctx.closePath();
        ctx.fill();
        // Dim cold arrow-slit window
        px(ctx, Math.round(s.x + s.w / 2 - 2), s.top + 32, 4, 10, "#4a6fa3");
      }

      // Subtle aurora / cold moonlight glow behind the center arena
      const roofGlow = ctx.createRadialGradient(240, floorY - 76, 10, 240, floorY - 76, 175);
      roofGlow.addColorStop(0, "rgba(110, 175, 235, 0.22)");
      roofGlow.addColorStop(0.55, "rgba(65, 110, 175, 0.08)");
      roofGlow.addColorStop(1, "rgba(30, 50, 90, 0)");
      ctx.fillStyle = roofGlow;
      ctx.fillRect(65, floorY - 250, 350, 250);

      // Castle rooftop parapet / battlement wall
      px(ctx, 0, floorY - 40, W, 40, "#1d2233");
      px(ctx, 0, floorY - 40, W, 3, "#495675");
      for (let y = floorY - 30; y < floorY; y += 10) px(ctx, 0, y, W, 1, "#121622");
      for (let x = 0; x < W; x += 28) {
        // Crenellated merlons
        opx(ctx, x, floorY - 56, 18, 16, "#283047", "#0f131f", "#53648a", "#171c2b");
        // Snow cap on merlon
        px(ctx, x + 1, floorY - 56, 16, 2, "#b8d2ea");
        // Small icicles under ledge
        if ((x / 28) % 2 === 0) {
          px(ctx, x + 4, floorY - 40, 2, 5, "#8dbbe0");
          px(ctx, x + 12, floorY - 40, 2, 3, "#a8cff0");
        }
      }

      // Framing corner castle turrets on far left & right
      for (const tx of [4, W - 36]) {
        opx(ctx, tx, 82, 32, floorY - 82, "#22293d", "#0e111b", "#485575", "#141826");
        opx(ctx, tx - 4, 74, 40, 10, "#2f3852", "#0e111b", "#64759c", "#1b2133");
        px(ctx, tx - 2, 74, 36, 2, "#c2daf0");
        // Narrow frost-lit window
        px(ctx, tx + 13, 106, 6, 16, "#101420");
        px(ctx, tx + 14, 108, 4, 12, "#7ab8eb");
        // Wind-whipped Frosthold banner
        const bx = tx < 100 ? tx + 32 : tx - 10;
        const wave = Math.sin(time * 5.2 + tx) * 3;
        px(ctx, bx, 102, 10, 42, "#1c243b");
        px(ctx, bx + 2, 104, 6, 36, "#3a5178");
        px(ctx, bx + 4, 112, 2, 12, "#9bc7f0");
        px(ctx, bx + 2 + wave * 0.4, 140, 6, 12, "#2b3e5e");
        px(ctx, bx + 4 + wave * 0.6, 150, 4, 7, "#1c243b");
      }

      // Frozen Ashen Keep central hearth/brazier emitting icy blue sparks
      const cx = 240;
      opx(ctx, cx - 22, floorY - 10, 44, 10, "#2e354a", "#10131e", "#58688c", "#1b2030");
      opx(ctx, cx - 15, floorY - 22, 30, 12, "#39425c", "#10131e", "#6c7fa8", "#22283b");
      opx(ctx, cx - 19, floorY - 26, 38, 4, "#4b5778", "#10131e", "#8fa8d4", "#2a3147");
      px(ctx, cx - 12, floorY - 29, 24, 3, "#5eb8f2");
      const iceFlicker = 0.85 + 0.15 * Math.sin(time * 10);
      const iceGlow = ctx.createRadialGradient(cx, floorY - 34, 4, cx, floorY - 34, 92 * iceFlicker);
      iceGlow.addColorStop(0, "rgba(130, 215, 255, 0.36)");
      iceGlow.addColorStop(0.5, "rgba(70, 150, 225, 0.12)");
      iceGlow.addColorStop(1, "rgba(50, 100, 180, 0)");
      ctx.fillStyle = iceGlow;
      ctx.fillRect(cx - 100, floorY - 134, 200, 160);
      const fH = Math.round((16 + Math.sin(time * 11) * 3) * (emberPower < 0.75 ? 0.65 : 1));
      px(ctx, cx - 8, floorY - 29 - Math.round(fH * 0.6), 16, Math.round(fH * 0.6), "#2e7ab8");
      px(ctx, cx - 5, floorY - 29 - fH, 10, fH, "#72caff");
      px(ctx, cx - 2, floorY - 29 - Math.round(fH * 0.65), 4, Math.round(fH * 0.65), "#e0f6ff");
      for (let i = 0; i < 10; i++) {
        const p = (time * 0.42 + i * 0.21) % 1;
        const sx = cx - 20 + ((i * 17) % 40) + Math.sin(time * 4 + i) * 5;
        const sy = floorY - 34 - p * 68;
        ctx.fillStyle = p < 0.5 ? "rgba(195, 240, 255, 0.85)" : "rgba(100, 185, 245, 0.55)";
        ctx.fillRect(Math.round(sx), Math.round(sy), 2, 2);
      }

      drawGroundAndPlatforms(ctx, W, H, floorY, platforms);
      // Extra snow drift dusting across the rooftop flagstones
      for (let x = 8; x < W; x += 36) {
        px(ctx, x, floorY, 20, 2, "#b5cee8");
      }
      return;
    }

    if (scene === "sea_ship") {
      // Dim bruised-gold Qasr horizon sky
      const sky = ctx.createLinearGradient(0, 0, 0, floorY);
      sky.addColorStop(0, "#121728");
      sky.addColorStop(0.55, "#2b2938");
      sky.addColorStop(1, "#5c4a38");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Distant sea waves
      for (let w = 0; w < 3; w++) {
        const wy = 166 + w * 18;
        ctx.fillStyle = w === 0 ? "#162a3a" : (w === 1 ? "#112233" : "#0b1926");
        ctx.fillRect(0, wy, W, H - wy);
        for (let x = -24; x < W + 24; x += 36) {
          const shift = Math.sin(time * (1.8 + w * 0.4) + x * 0.05) * 4;
          px(ctx, x + shift, wy, 22, 2, w === 0 ? "#2d556e" : "#1f3e54");
        }
      }

      // Main mast & billowing sail
      px(ctx, 232, 28, 14, floorY - 28, "#3b2618");
      px(ctx, 234, 28, 4, floorY - 28, "#5c3d26");
      px(ctx, 130, 56, 220, 6, "#4d321f");
      const billow = Math.sin(time * 2.5) * 4;
      ctx.fillStyle = "#b5a68c";
      ctx.beginPath();
      ctx.moveTo(148, 62);
      ctx.lineTo(332, 62);
      ctx.quadraticCurveTo(348 + billow, 108, 326 + billow, 152);
      ctx.lineTo(154, 152);
      ctx.quadraticCurveTo(170 + billow * 0.6, 108, 148, 62);
      ctx.closePath();
      ctx.fill();
      // Sail shadow fold
      ctx.fillStyle = "rgba(30,22,16,0.22)";
      ctx.fillRect(228, 62, 18, 90);

      // Rigging ropes
      ctx.strokeStyle = "#4d3d2e";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(239, 32); ctx.lineTo(32, floorY - 28);
      ctx.moveTo(239, 32); ctx.lineTo(448, floorY - 28);
      ctx.stroke();

      // Deck railing
      px(ctx, 0, floorY - 26, W, 4, "#4f3420");
      for (let x = 18; x < W; x += 38) {
        px(ctx, x, floorY - 26, 6, 26, "#3b2618");
        px(ctx, x + 1, floorY - 26, 2, 26, "#5e3e27");
      }

      // Swaying blue glass deck lanterns (Qasr motif)
      for (const lx of [96, 384]) {
        const sway = Math.sin(time * 2.8 + lx) * 2.5;
        const gx = lx + sway;
        const gy = floorY - 40;
        const glow = ctx.createRadialGradient(gx, gy, 2, gx, gy, 42);
        glow.addColorStop(0, "rgba(110, 215, 255, 0.52)");
        glow.addColorStop(1, "rgba(60, 150, 220, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(gx - 42, gy - 42, 84, 84);
        px(ctx, lx - 1, floorY - 56, 2, 14, "#241912");
        opx(ctx, gx - 4, gy - 5, 8, 10, "#7ce2ff", "#101e2b", "#d8f8ff", "#2e84a8");
      }

      // Wooden plank deck
      px(ctx, 0, floorY, W, H - floorY, "#261a11");
      px(ctx, 0, floorY, W, 3, "#6b472b");
      px(ctx, 0, floorY + 3, W, 1, "#3b2618");
      for (let x = 0; x < W; x += 32) {
        px(ctx, x, floorY + 4, 30, 14, x % 64 === 0 ? "#382517" : "#302014");
        px(ctx, x, floorY + 19, 30, 18, x % 64 === 0 ? "#24180f" : "#2b1d12");
      }

      // Blowing sandstorm streaks
      ctx.fillStyle = "rgba(222, 188, 120, 0.42)";
      for (let i = 0; i < 38; i++) {
        const speed = 130 + (i % 5) * 28;
        const sx = ((i * 61 - time * speed) % W + W) % W;
        const sy = (i * 29 + Math.sin(time * 2 + i) * 14) % (H - 12);
        ctx.fillRect(Math.round(sx), Math.round(sy), 6 + (i % 4) * 3, 1);
      }

      drawGroundAndPlatforms(ctx, W, H, floorY, platforms);
      return;
    }

    // Default: Chapter 1 Ember's Sanctuary
    px(ctx, 0, 134, W, floorY - 134, "#191d2d");
    for (let y = 144; y < floorY; y += 12) px(ctx, 0, y, W, 1, "#121521");

    for (let x = 22; x < W; x += 64) {
      px(ctx, x, 90, 16, floorY - 90, "#24293b");
      px(ctx, x + 2, 90, 4, floorY - 90, "#373f57");
      px(ctx, x + 13, 90, 3, floorY - 90, "#171a26");
      px(ctx, x - 3, 88, 22, 6, "#3b4259");
      px(ctx, x - 2, 87, 20, 2, "#515a75");
      px(ctx, x + 16, 100, 48, 8, "#222738");
      px(ctx, x + 22, 108, 36, 6, "#1b1f2e");

      if (((x - 22) / 64) % 2 === 1) {
        const sway = Math.sin(time * 2.2 + x) * 1.3;
        px(ctx, x + 3, 108, 10, 32, "#191117");
        px(ctx, x + 4, 108, 8, 30, "#752328");
        px(ctx, x + 5, 110, 5, 22, "#9c3034");
        px(ctx, x + 7 + sway * 0.4, 136, 3, 9, "#752328");
        px(ctx, x + 6, 115, 4, 5, "#e0a243");
        px(ctx, x + 7, 116, 2, 2, "#ffe18f");
      }
    }

    // Small Chapel where baby Rowan sleeps
    const cx = 14, cy = floorY - 98;
    px(ctx, cx, cy + 26, 78, 72, "#24222b");
    px(ctx, cx + 4, cy + 28, 70, 70, "#342f3a");
    px(ctx, cx + 6, cy + 30, 66, 3, "#494352");
    ctx.fillStyle = "#1f1d26";
    ctx.beginPath(); ctx.moveTo(cx - 8, cy + 28); ctx.lineTo(cx + 39, cy - 2); ctx.lineTo(cx + 86, cy + 28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#c7d9ea";
    ctx.beginPath(); ctx.moveTo(cx - 6, cy + 25); ctx.lineTo(cx + 39, cy - 2); ctx.lineTo(cx + 84, cy + 25); ctx.lineTo(cx + 76, cy + 27); ctx.lineTo(cx + 39, cy + 6); ctx.lineTo(cx + 2, cy + 27); ctx.closePath(); ctx.fill();

    px(ctx, cx + 22, floorY - 46, 34, 46, "#120f16");
    px(ctx, cx + 24, floorY - 48, 30, 4, "#5c4d42");
    const chapelGlow = ctx.createRadialGradient(cx + 39, floorY - 18, 4, cx + 39, floorY - 18, 52);
    chapelGlow.addColorStop(0, "rgba(255, 198, 102, 0.5)"); chapelGlow.addColorStop(1, "rgba(255, 140, 45, 0)");
    ctx.fillStyle = chapelGlow; ctx.fillRect(cx - 10, floorY - 72, 100, 74);

    px(ctx, cx + 32, cy + 27, 14, 18, "#18151d");
    px(ctx, cx + 33, cy + 28, 12, 16, "#ffbe55");
    px(ctx, cx + 35, cy + 30, 8, 12, "#ffe8a3");
    px(ctx, cx + 38, cy + 28, 2, 16, "#342f3a");
    px(ctx, cx + 33, cy + 35, 12, 2, "#342f3a");

    const breath = Math.sin(time * 2.4) > 0.35 ? 1 : 0;
    opx(ctx, cx + 28, floorY - 13, 22, 9, "#6e4326", "#2b190d", "#9e673e", "#4d2d18");
    px(ctx, cx + 28, floorY - 4, 4, 4, "#3d2212");
    px(ctx, cx + 46, floorY - 4, 4, 4, "#3d2212");
    px(ctx, cx + 31, floorY - 14 - breath, 15, 5, "#c95b45");
    px(ctx, cx + 32, floorY - 14 - breath, 13, 2, "#e07d60");
    px(ctx, cx + 42, floorY - 16, 5, 4, "#f2c9a6");
    px(ctx, cx + 43, floorY - 17, 4, 2, "#593524");

    drawBrazier(ctx, 280, floorY, time, emberPower);
    drawGroundAndPlatforms(ctx, W, H, floorY, platforms);
  }

  function drawSpriteImage(ctx, img, x, y, drawHeight, facing, opts = {}) {
    const scaleX = (opts.scaleX || 1) * facing;
    const scaleY = opts.scaleY || 1;
    const tilt = opts.tilt || 0;
    const offsetY = opts.offsetY || 0;
    const frameCount = opts.frameCount || 1;
    const frameIndex = opts.frameIndex || 0;
    const srcW = img.naturalWidth / frameCount;
    const srcH = Math.max(1, img.naturalHeight);
    const srcX = frameIndex * srcW;
    const aspect = srcW / srcH;
    const drawW = drawHeight * aspect;

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y + offsetY));
    ctx.rotate(tilt * facing);
    ctx.scale(scaleX, scaleY);
    if (opts.hitFlash) {
      ctx.filter = "brightness(2.4) contrast(1.2)";
    }
    ctx.imageSmoothingEnabled = false;
    if (frameCount > 1) {
      ctx.drawImage(img, srcX, 0, srcW, srcH, -drawW / 2, -drawHeight, drawW, drawHeight);
    } else {
      ctx.drawImage(img, -drawW / 2, -drawHeight, drawW, drawHeight);
    }
    ctx.restore();
  }

  // ==================== HEROES (ELARA & ROWAN) ====================
  function drawHero(ctx, e, time, heroId = "elara") {
    const x = Math.round(e.x);
    const y = Math.round(e.y);
    const facing = e.facing || 1;
    const isMoving = Math.abs(e.vx || 0) > 8 && e.grounded;
    const hitFlash = e.hitFlash > 0;

    if (e.grounded !== false) {
      ctx.fillStyle = "rgba(0,0,0,0.42)";
      ctx.fillRect(x - 16, y - 2, 32, 4);
    }

    let img = null;
    if (heroId === "elara") {
      if (e.oneArmed) {
        img = getAsset("sprite_elara_injured") || getAsset("sprite_elara");
      } else if (e.hitFlash > 0 && e.state !== "dodge") {
        img = getAsset("sprite_elara_hurt") || getAsset("sprite_elara");
      } else if (e.state === "emberSlash" && e.statePhase !== "recovery") {
        img = getAsset("sprite_elara_ember_slash") || getAsset("sprite_elara_attack") || getAsset("sprite_elara");
      } else if (e.state === "lanternBurst" && e.statePhase !== "recovery") {
        img = getAsset("sprite_elara_lantern_burst") || getAsset("sprite_elara_attack") || getAsset("sprite_elara");
      } else if (e.state === "block") {
        img = getAsset("sprite_elara_block") || getAsset("sprite_elara");
      } else if (e.state === "dodge") {
        const backstep = (e.vx || 0) * facing < 0;
        img = getAsset(backstep ? "sprite_elara_dash_back" : "sprite_elara_dash_fwd") || getAsset("sprite_elara");
      } else if (["light", "heavy"].includes(e.state) && e.statePhase !== "recovery") {
        img = getAsset("sprite_elara_attack") || getAsset("sprite_elara");
      } else if (e.grounded === false) {
        img = getAsset((e.vy || 0) < 0 ? "sprite_elara_jump" : "sprite_elara_fall") || getAsset("sprite_elara");
      } else if (isMoving) {
        img = getAsset("sprite_elara_walk_sheet") || getAsset("sprite_elara_walk") || getAsset("sprite_elara");
      } else {
        img = getAsset("sprite_elara");
      }
    } else {
      if (e.hitFlash > 0 && e.state !== "dodge") {
        img = getAsset("sprite_rowan_hurt") || getAsset("sprite_rowan");
      } else if (e.state === "emberSlash" && e.statePhase !== "recovery") {
        img = getAsset("sprite_rowan_ember_slash") || getAsset("sprite_rowan_attack") || getAsset("sprite_rowan");
      } else if (e.state === "lanternBurst" && e.statePhase !== "recovery") {
        img = getAsset("sprite_rowan_lantern_burst") || getAsset("sprite_rowan_attack") || getAsset("sprite_rowan");
      } else if (e.state === "block") {
        img = getAsset("sprite_rowan_block") || getAsset("sprite_rowan");
      } else if (e.state === "dodge") {
        const backstep = (e.vx || 0) * facing < 0;
        img = getAsset(backstep ? "sprite_rowan_dash_back" : "sprite_rowan_dash_fwd") || getAsset("sprite_rowan");
      } else if (["light", "heavy"].includes(e.state) && e.statePhase !== "recovery") {
        img = getAsset("sprite_rowan_attack") || getAsset("sprite_rowan");
      } else if (e.grounded === false) {
        img = getAsset((e.vy || 0) < 0 ? "sprite_rowan_jump" : "sprite_rowan_fall") || getAsset("sprite_rowan");
      } else if (isMoving) {
        img = getAsset("sprite_rowan_walk_sheet") || getAsset("sprite_rowan_walk") || getAsset("sprite_rowan");
      } else {
        img = getAsset("sprite_rowan");
      }
    }

    if (img) {
      let tilt = 0, scaleX = 1, scaleY = 1, offsetY = 0;
      let frameCount = 1, frameIndex = 0;
      const usingSheet = isMoving && (img === getAsset("sprite_rowan_walk_sheet") || img === getAsset("sprite_elara_walk_sheet"));
      if (usingSheet) {
        frameCount = 4;
        frameIndex = Math.floor(time * 8) % 4;
        tilt = 0.03;
      } else if (isMoving) {
        const s = Math.sin(time * 16);
        offsetY = -Math.abs(s) * 2.5;
        tilt = 0.08 + s * 0.04;
      } else {
        const b = Math.sin(time * 3.2);
        scaleY = 1 + b * 0.02;
        scaleX = 1 - b * 0.01;
      }
      if (e.state === "light") { tilt = e.statePhase === "startup" ? -0.08 : 0.14; scaleX = 1.05; }
      else if (e.state === "heavy") { tilt = e.statePhase === "startup" ? -0.14 : 0.2; scaleY = e.statePhase === "startup" ? 1.05 : 0.94; scaleX = 1.08; }
      else if (e.state === "dodge") { tilt = 0.26; scaleY = 0.88; scaleX = 1.1; }
      else if (e.state === "block") { tilt = -0.04; }

      drawSpriteImage(ctx, img, x, y, 48, facing, { scaleX, scaleY, tilt, offsetY, hitFlash, frameCount, frameIndex });
    } else {
      opx(ctx, x - 8, y - 34, 16, 34, hitFlash ? "#fff" : "#8ea2bd", "#141824");
    }

    if (e.state === "block") {
      ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1);
      ctx.strokeStyle = "rgba(122, 199, 240, 0.9)"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(14, -21, 18, -1.0, 1.0); ctx.stroke();
      ctx.restore();
    }

    if (e.state === "light" && e.statePhase === "active") {
      ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1);
      ctx.strokeStyle = "#fff4cc"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(12, -20, 26, -0.95, 0.72); ctx.stroke();
      ctx.strokeStyle = "#8fd4ff"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(12, -20, 29, -0.85, 0.65); ctx.stroke();
      ctx.restore();
    } else if (e.state === "heavy" && e.statePhase === "active") {
      ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1);
      ctx.strokeStyle = "#e86b2c"; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(12, -18, 32, -1.25, 0.9); ctx.stroke();
      ctx.strokeStyle = "#ffe596"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(12, -18, 31, -1.15, 0.8); ctx.stroke();
      ctx.restore();
    }
  }

  function drawElara(ctx, e, time) {
    drawHero(ctx, e, time, "elara");
  }

  function drawNPC(ctx, key, x, y, facing, time, drawH = 50, withLanternGlow = false) {
    ctx.fillStyle = "rgba(0,0,0,0.44)";
    ctx.fillRect(Math.round(x) - 16, Math.round(y) - 2, 32, 4);
    if (withLanternGlow) {
      const gx = Math.round(x) + facing * 18;
      const gy = Math.round(y) - 28;
      const glow = ctx.createRadialGradient(gx, gy, 2, gx, gy, 28);
      glow.addColorStop(0, "rgba(255, 205, 105, 0.48)"); glow.addColorStop(1, "rgba(255, 160, 40, 0)");
      ctx.fillStyle = glow; ctx.fillRect(gx - 28, gy - 28, 56, 56);
    }
    const img = getAsset(key);
    if (img) {
      const b = Math.sin(time * 2.8);
      drawSpriteImage(ctx, img, x, y, drawH, facing, { scaleY: 1 + b * 0.02, scaleX: 1 - b * 0.01 });
    }
  }

  function drawMaren(ctx, x, y, facing, time) {
    drawNPC(ctx, "sprite_maren", x, y, facing, time, 52, true);
  }

  function drawPip(ctx, x, y, facing, time) {
    drawNPC(ctx, "sprite_pip", x, y, facing, time, 46, true);
  }

  // ==================== ENEMIES & BOSSES ====================
  function drawEnemy(ctx, en, time) {
    const x = Math.round(en.x);
    const y = Math.round(en.y);
    const facing = en.facing || -1;
    const hitFlash = en.hitFlash > 0;
    const isMoving = Math.abs(en.vx || 0) > 6;

    const shadowW = en.type === "sir_aldric" ? 42 : (en.type === "gloomling" ? 22 : (en.type === "hollow_wolf" ? 38 : (en.type === "dune_stalker" && en.burrowed ? 24 : 30)));
    ctx.fillStyle = "rgba(0,0,0,0.44)";
    ctx.fillRect(x - shadowW / 2, y - 2, shadowW, 4);

    let img = getAsset(`sprite_${en.type}`);
    let usingWalkSheet = false;
    const pickWalk = (sheetKey, w1, fallback) => {
      const sh = getAsset(sheetKey);
      if (sh) { usingWalkSheet = true; return sh; }
      return getAsset(w1) || fallback;
    };
    const isAttacking = en.state === "active" || en.state === "windup";
    if (en.type === "sir_aldric") {
      if (en.unmasked) {
        img = getAsset("sprite_aldric_unmasked") || getAsset("sprite_aldric_p2") || img;
      } else if (en.phase === 2) {
        if (isAttacking) {
          img = getAsset("sprite_aldric_p2_attack") || getAsset("sprite_aldric_p2") || getAsset("sprite_aldric_attack") || img;
        } else if (isMoving) {
          img = pickWalk("sprite_aldric_p2_walk_sheet", "sprite_aldric_p2", img);
        } else {
          img = getAsset("sprite_aldric_p2") || img;
        }
      } else {
        if (isAttacking) {
          if (en.attackType === "slam") img = getAsset("sprite_aldric_slam") || getAsset("sprite_aldric_attack") || img;
          else if (en.attackType === "lunge") img = getAsset("sprite_aldric_lunge") || getAsset("sprite_aldric_attack") || img;
          else img = getAsset("sprite_aldric_attack") || img;
        } else if (isMoving) {
          img = pickWalk("sprite_aldric_walk_sheet", "sprite_aldric_walk", img);
        }
      }
    } else if (en.type === "ser_isolde") {
      if (en.state === "block") img = getAsset("sprite_isolde_block") || img;
      else if (isAttacking) img = getAsset("sprite_isolde_attack") || img;
      else if (isMoving) img = pickWalk("sprite_isolde_walk_sheet", "sprite_isolde_walk", img);
    } else if (en.type === "hollow_wolf") {
      if (isAttacking) img = getAsset("sprite_hollow_wolf_attack") || img;
      else if (isMoving) img = pickWalk("sprite_hollow_wolf_walk_sheet", "sprite_hollow_wolf_walk", img);
    } else if (en.type === "frost_archer") {
      if (isAttacking) img = getAsset("sprite_frost_archer_attack") || img;
      else if (isMoving) img = pickWalk("sprite_frost_archer_walk_sheet", "sprite_frost_archer_walk", img);
    } else if (en.type === "ashen_shieldbearer") {
      if (!en.shieldActive) img = getAsset("sprite_ashen_shieldbearer_broken") || img;
      else if (isMoving) img = pickWalk("sprite_ashen_shieldbearer_walk_sheet", "sprite_ashen_shieldbearer_walk", img);
    } else if (en.type === "frost_warden") {
      if (!isAttacking && isMoving) img = pickWalk("sprite_frost_warden_walk_sheet", "sprite_frost_warden_walk", img);
    } else if (en.type === "gloomling") {
      if (!isAttacking && isMoving) img = pickWalk("sprite_gloomling_walk_sheet", "sprite_gloomling_walk", img);
    } else if (en.type === "sand_husk") {
      if (isAttacking) img = getAsset("sprite_sand_husk_attack") || img;
      else if (isMoving) img = pickWalk("sprite_sand_husk_walk_sheet", "sprite_sand_husk", img);
    } else if (en.type === "dune_stalker") {
      if (isAttacking) img = getAsset("sprite_dune_stalker_attack") || img;
      else if (isMoving) img = pickWalk("sprite_dune_stalker_walk_sheet", "sprite_dune_stalker", img);
    } else if (en.type === "glass_archer") {
      if (isAttacking) img = getAsset("sprite_glass_archer_attack") || img;
      else if (isMoving) img = pickWalk("sprite_glass_archer_walk_sheet", "sprite_glass_archer", img);
    } else if (en.type === "lantern_priest") {
      if (isAttacking) img = getAsset("sprite_lantern_priest_attack") || img;
      else if (isMoving) img = pickWalk("sprite_lantern_priest_walk_sheet", "sprite_lantern_priest", img);
    } else if (en.type === "cinder_warden") {
      if (en.phase === 2) {
        if (isAttacking) img = getAsset("sprite_cinder_warden_p2_attack") || getAsset("sprite_cinder_warden_p2") || img;
        else if (isMoving) img = pickWalk("sprite_cinder_warden_p2_walk_sheet", "sprite_cinder_warden_p2", img);
        else img = getAsset("sprite_cinder_warden_p2") || img;
      } else {
        if (isAttacking) {
          if (en.attackType === "lunge") img = getAsset("sprite_cinder_warden_lunge") || getAsset("sprite_cinder_warden_attack") || img;
          else img = getAsset("sprite_cinder_warden_attack") || img;
        } else if (isMoving) img = pickWalk("sprite_cinder_warden_walk_sheet", "sprite_cinder_warden", img);
      }
    } else if (en.type === "rowan_reflection") {
      if (isAttacking) img = getAsset("sprite_rowan_attack") || getAsset("sprite_rowan");
      else if (isMoving) img = pickWalk("sprite_rowan_walk_sheet", "sprite_rowan_walk", getAsset("sprite_rowan"));
      else img = getAsset("sprite_rowan");
    } else if (en.type === "isolde_reflection") {
      if (isAttacking) img = getAsset("sprite_isolde_attack") || getAsset("sprite_ser_isolde");
      else if (isMoving) img = pickWalk("sprite_isolde_walk_sheet", "sprite_isolde_walk", getAsset("sprite_ser_isolde"));
      else img = getAsset("sprite_ser_isolde");
    }

    let drawH = 44;
    if (en.type === "gloomling") drawH = 30;
    else if (en.type === "hollow_wolf") drawH = 38;
    else if (en.type === "ashen_shieldbearer") drawH = 50;
    else if (en.type === "frost_warden") drawH = 58;
    else if (en.type === "ash_wraith") drawH = 50;
    else if (en.type === "frost_archer") drawH = 47;
    else if (en.type === "ser_isolde" || en.type === "isolde_reflection") drawH = 50;
    else if (en.type === "rowan_reflection") drawH = 48;
    else if (en.type === "sir_aldric" || en.type === "cinder_warden") drawH = 62;
    else if (en.type === "sand_husk") drawH = 46;
    else if (en.type === "dune_stalker") drawH = en.burrowed ? 16 : 36;
    else if (en.type === "glass_archer") drawH = 46;
    else if (en.type === "lantern_priest") drawH = 48;

    if (en.type === "dune_stalker" && en.burrowed) {
      const burImg = getAsset("sprite_dune_stalker_burrowed");
      if (burImg) {
        const bob = Math.sin(time * 16 + (en.id || 0)) * 1.2;
        drawSpriteImage(ctx, burImg, x, y, 30, facing, { scaleX: 1 + Math.sin(time * 14) * 0.04, scaleY: 1, tilt: 0, offsetY: bob, hitFlash: false, frameCount: 1, frameIndex: 0 });
      } else {
        const bob = Math.sin(time * 18 + (en.id || 0)) * 2;
        opx(ctx, x - 16, y - 6, 32, 6, "#8c6638", "#3b2814", "#b88a50", "#593e21");
        opx(ctx, x - 11, y - 10 - bob * 0.4, 22, 5, "#b3844a", "#3b2814", "#dec08a", "#78552c");
      }
      const t1 = Math.round(((time * 28 + (en.id || 0) * 7) % 12));
      px(ctx, x - facing * (10 + t1), y - 6 - (t1 % 5), 3, 2, "#e8cf9d");
      px(ctx, x - facing * (6 + ((t1 + 5) % 12)), y - 11 - ((t1 + 2) % 4), 2, 2, "#cfa870");
    } else if (img) {
      let tilt = 0, scaleX = 1, scaleY = 1, offsetY = 0;
      let frameCount = 1, frameIndex = 0;
      if (usingWalkSheet) {
        const fps = (en.type === "hollow_wolf" || en.type === "gloomling") ? 9 : 7;
        frameCount = 4;
        frameIndex = Math.floor(time * fps + (en.id || 0)) % 4;
        tilt = 0.03;
      } else if (isMoving) {
        const s = Math.sin(time * (en.type === "gloomling" ? 18 : 12) + en.id);
        offsetY = -Math.abs(s) * (en.type === "gloomling" || en.type === "hollow_wolf" ? 3.5 : 2);
        tilt = 0.06 + s * 0.04;
      } else {
        const b = Math.sin(time * 3 + en.id);
        scaleY = 1 + b * 0.02;
      }
      if (en.state === "windup") { tilt = -0.14; scaleY = 1.06; scaleX = 0.94; }
      else if (en.state === "active") { tilt = 0.18; scaleX = 1.08; scaleY = 0.94; }
      else if (en.state === "stagger") { tilt = -0.22; }

      drawSpriteImage(ctx, img, x, y, drawH, facing, { scaleX, scaleY, tilt, offsetY, hitFlash, frameCount, frameIndex });
    } else if (en.type === "sand_husk") {
      ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1);
      const bob = isMoving ? Math.sin(time * 6 + en.id) * 1.5 : 0;
      opx(ctx, -8, -28 + bob, 15, 22, hitFlash ? "#fff" : "#9c8866", "#1f1810", "#c7b490", "#69573b");
      opx(ctx, -6, -38 + bob, 12, 11, hitFlash ? "#fff" : "#b3a07d", "#1f1810", "#d6c4a0", "#786649");
      px(ctx, 1, -34 + bob, 3, 2, "#b8f4ff");
      px(ctx, -3, -24 + bob, 10, 2, "#5c4d35");
      px(ctx, -2, -18 + bob, 9, 2, "#5c4d35");
      px(ctx, 6, -24 + bob, 8, 4, hitFlash ? "#fff" : "#8c7857");
      px(ctx, 12, -23 + bob, 3, 3, "#c7b490");
      px(ctx, -6, -8, 5, 8, "#5c4d35");
      px(ctx, 1, -8, 5, 8, "#4a3d29");
      ctx.restore();
    } else if (en.type === "dune_stalker") {
      ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1);
      const sk = isMoving ? Math.sin(time * 16 + en.id) * 2 : 0;
      opx(ctx, -11, -18 + sk * 0.3, 22, 12, hitFlash ? "#fff" : "#705236", "#1a120a", "#a88258", "#422f1c");
      opx(ctx, 4, -22 + sk * 0.3, 10, 10, hitFlash ? "#fff" : "#8c6642", "#1a120a", "#bd966b", "#523b24");
      px(ctx, 10, -25, 4, 3, "#d9c4a3");
      px(ctx, 8, -19, 3, 2, "#ffbe55");
      px(ctx, -10, -7, 3, 7 - sk * 0.5, "#3d2b19");
      px(ctx, -3, -7, 3, 7 + sk * 0.5, "#3d2b19");
      px(ctx, 4, -7, 3, 7 - sk * 0.5, "#3d2b19");
      ctx.restore();
    } else if (en.type === "glass_archer") {
      ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1);
      const bob = isMoving ? Math.sin(time * 10 + en.id) * 1.5 : 0;
      opx(ctx, -7, -28 + bob, 14, 21, hitFlash ? "#fff" : "#3b5a73", "#0f1924", "#5e86a6", "#243b4d");
      opx(ctx, -6, -40 + bob, 12, 13, hitFlash ? "#fff" : "#4c7391", "#0f1924", "#8ab8db", "#2c485e");
      px(ctx, 1, -34 + bob, 3, 2, "#aef2ff");
      px(ctx, -4, -8, 4, 8, "#243b4d");
      px(ctx, 1, -8, 4, 8, "#1b2e3d");
      ctx.fillStyle = "#7ad8ff";
      ctx.fillRect(7, -30 + bob, 2, 18);
      ctx.fillRect(5, -31 + bob, 3, 2);
      ctx.fillRect(5, -13 + bob, 3, 2);
      if (en.state === "windup") { px(ctx, 8, -22 + bob, 6, 2, "#e8fcff"); }
      ctx.restore();
    } else if (en.type === "lantern_priest") {
      ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1);
      const bob = Math.sin(time * 4 + en.id) * 1.2;
      opx(ctx, -8, -32 + bob, 16, 28, hitFlash ? "#fff" : "#27415c", "#0a131f", "#426a94", "#182a3d");
      opx(ctx, -5, -42 + bob, 10, 11, hitFlash ? "#fff" : "#325375", "#0a131f", "#6995c2", "#1c3247");
      px(ctx, 0, -37 + bob, 3, 2, "#b3f0ff");
      px(ctx, 6, -34 + bob, 2, 24, "#8f6e44");
      const glow = 0.5 + 0.5 * Math.sin(time * 7);
      ctx.fillStyle = `rgba(90, 210, 255, ${0.28 + glow * 0.2})`;
      ctx.beginPath(); ctx.arc(10, -28 + bob, 9 + glow * 2, 0, Math.PI * 2); ctx.fill();
      opx(ctx, 7, -31 + bob, 6, 7, "#82e4ff", "#12344d", "#e6fbff", "#2d8cb8");
      ctx.restore();
    } else {
      opx(ctx, x - 9, y - 34, 18, 34, hitFlash ? "#fff" : "#3a4052", "#0f121c");
    }

    if (en.type === "ashen_shieldbearer" && !en.shieldActive) {
      px(ctx, x - 6, y - drawH - 8, 3, 3, "#ffd266");
      px(ctx, x + 3, y - drawH - 8, 3, 3, "#ffd266");
    }
    if (en.type === "frost_archer" && en.state === "windup") {
      ctx.fillStyle = "#d9f4ff";
      ctx.fillRect(x + facing * 18 - 4, y - 24, 9, 2);
      ctx.fillRect(x + facing * 18, y - 28, 2, 10);
    }
    if (en.type === "glass_archer" && en.state === "windup") {
      ctx.fillStyle = "#7ad8ff";
      ctx.fillRect(x + facing * 18 - 5, y - 24, 11, 2);
      ctx.fillRect(x + facing * 18, y - 29, 2, 12);
    }
    if (en.type === "lantern_priest" && en.state === "windup") {
      ctx.strokeStyle = "rgba(110, 220, 255, 0.75)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y - 24, 18 + Math.sin(time * 22) * 5, 0, Math.PI * 2); ctx.stroke();
    }
    if (en.type === "sir_aldric" && en.state === "windup") {
      ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1);
      ctx.strokeStyle = en.attackType === "lunge" ? "#ff884d" : "#7ad0ff"; ctx.lineWidth = 2;
      if (en.attackType === "lunge") { ctx.beginPath(); ctx.moveTo(16, -24); ctx.lineTo(132, -24); ctx.stroke(); }
      else if (en.attackType === "slam") { ctx.beginPath(); ctx.arc(0, -56, 12 + Math.sin(time * 28) * 3, 0, Math.PI * 2); ctx.stroke(); }
      ctx.restore();
    }

    if (en.type !== "sir_aldric" && en.type !== "ser_isolde" && en.hp < en.maxHp) {
      const bw = 26, by = y - drawH - 8;
      px(ctx, x - bw / 2 - 1, by - 1, bw + 2, 5, "#0d0f17");
      px(ctx, x - bw / 2, by, bw, 3, "#261a1f");
      px(ctx, x - bw / 2, by, Math.max(0, bw * (en.hp / en.maxHp)), 3, "#e05046");
    }
  }

  function drawCrestOnGround(ctx, x, y, time) {
    const glint = Math.sin(time * 6) > 0.4;
    opx(ctx, x - 5, y - 5, 10, 5, "#c9963a", "#1a1410", "#ffe085", "#7d5418");
    if (glint) px(ctx, x - 1, y - 9, 2, 3, "#fff8d6");
  }

  // ==================== PORTRAITS ====================
  function drawPortrait(canvas, portraitId) {
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = false;

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    if ((portraitId && portraitId.startsWith("aldric")) || portraitId === "isolde") {
      bg.addColorStop(0, "#111726"); bg.addColorStop(1, "#1e3047");
    } else if (portraitId === "maren") {
      bg.addColorStop(0, "#1b2436"); bg.addColorStop(1, "#2f2a24");
    } else if (portraitId === "babyRowan" || portraitId === "pip") {
      bg.addColorStop(0, "#2b1d17"); bg.addColorStop(1, "#4d3020");
    } else {
      bg.addColorStop(0, "#1c2338"); bg.addColorStop(1, "#362321");
    }
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    const img = getAsset(`portrait_${portraitId}`);
    if (img) {
      ctx.drawImage(img, 0, 0, W, H);
    } else {
      const key = `portrait_${portraitId}`;
      if (images[key] && !loaded[key]) {
        images[key].addEventListener("load", () => { drawPortrait(canvas, portraitId); }, { once: true });
      }
    }
  }

  function drawTitleBg(ctx, W, H, time) {
    const img = getAsset("title_bg");
    if (!img) {
      drawSanctuary(ctx, W, H, Math.round(H * 0.85), time, 1.0, [], "castle_rooftop");
      return;
    }
    ctx.drawImage(img, 0, 0, W, H);

    // Subtle animated ember sparks rising from the castle watchtower beacon
    const bx = W * 0.722;
    const by = H * 0.16;
    for (let i = 0; i < 16; i++) {
      const p = (time * 0.24 + i * 0.13) % 1;
      const ex = bx + Math.sin(time * 2.1 + i * 1.9) * 18 + (i % 3 - 1) * 4;
      const ey = by - p * 44;
      const alpha = (1 - p) * 0.85;
      ctx.fillStyle = p < 0.45 ? `rgba(255, 224, 130, ${alpha})` : `rgba(232, 118, 46, ${alpha * 0.8})`;
      ctx.fillRect(Math.round(ex), Math.round(ey), 1.5, 1.5);
    }

    // Gentle drifting winter snow across the scene
    for (let i = 0; i < 34; i++) {
      const sx = ((i * 53 + time * (8 + (i % 4) * 3) + Math.sin(time * 1.4 + i) * 6) % (W + 10)) - 5;
      const sy = ((i * 37 + time * (11 + (i % 5) * 3)) % (H + 10)) - 5;
      ctx.fillStyle = i % 3 === 0 ? "rgba(230, 242, 255, 0.55)" : "rgba(195, 220, 248, 0.32)";
      ctx.fillRect(Math.round(sx), Math.round(sy), i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1);
    }
  }

  window.Sprites = {
    drawTitleBg,
    drawSanctuary,
    drawHero,
    drawElara,
    drawMaren,
    drawPip,
    drawEnemy,
    drawCrestOnGround,
    drawPortrait,
    getAsset
  };
})();
