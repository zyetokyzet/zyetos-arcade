(async function () {
  const $ = (id) => document.getElementById(id);

  const [chapterIndex, characters, enemies, moves] = await Promise.all([
    fetch("data/chapters/index.json", { cache: "no-store" }).then((r) => r.json()),
    fetch("data/characters.json", { cache: "no-store" }).then((r) => r.json()),
    fetch("data/enemies.json", { cache: "no-store" }).then((r) => r.json()),
    fetch("data/moves.json", { cache: "no-store" }).then((r) => r.json())
  ]);

  // Dynamically load all playable chapter JSON files (no-store prevents stale cutscene data)
  const chapterDataMap = {};
  await Promise.all(
    chapterIndex.chapters
      .filter((c) => c.status === "playable" && c.file)
      .map(async (c) => {
        chapterDataMap[c.number] = await fetch(`${c.file}?v=p2aldric2`, { cache: "no-store" }).then((r) => r.json());
      })
  );

  let activeSlot = Storage.getActiveSlot();
  let save = Storage.loadSlot(activeSlot) || Storage.defaultSave();
  let hasSavedGame = !!Storage.loadSlot(activeSlot);

  const sound = new SoundEngine();
  sound.setMuted(save.muted);

  const input = new InputManager(save.keybinds);
  const canvas = $("game-canvas");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  Sprites.drawPortrait($("hud-portrait-canvas"), "elara");

  const cutsceneUi = {
    root: $("cutscene-ui"),
    location: $("cutscene-location"),
    speaker: $("dialogue-speaker"),
    text: $("dialogue-text"),
    portraitCanvas: $("portrait-canvas"),
    dialogueBox: document.querySelector(".dialogue-dock"),
    skipBtn: $("btn-skip-cutscene")
  };
  const cutscene = new CutscenePlayer(cutsceneUi, sound);

  let mode = "title";
  let bannerTimer = 0;
  let globalTime = 0;
  let lastBeatAldric = false;
  let activeChapter = chapterDataMap[1];

  function showBanner(text, duration = 2.0) {
    const el = $("wave-banner");
    el.textContent = text;
    el.classList.remove("hidden");
    bannerTimer = duration;
  }

  function updateHud(info) {
    $("hud-char-name").textContent = info.charName;
    $("hud-level").textContent = `${info.level}`;
    const hpPct = `${Math.max(0, (info.hp / info.maxHp) * 100)}%`;
    $("hud-hp-fill").style.width = hpPct;
    $("hud-hp-lag").style.width = hpPct;
    $("hud-hp-text").textContent = `${info.hp} / ${info.maxHp}`;
    $("hud-xp-fill").style.width = `${Math.min(100, (info.xp / info.xpToNext) * 100)}%`;
    $("hud-wave-label").textContent = info.waveLabel;
    $("hud-chapter-sub").textContent = info.chapterSub;
    $("hud-guard-label").classList.toggle("hidden", !info.guarding);

    const badge = $("btn-stat-badge");
    if (info.statPoints > 0) {
      badge.textContent = `▲ ${info.statPoints}`;
      badge.classList.remove("hidden");
    } else badge.classList.add("hidden");

    const bossHud = $("boss-hud");
    if (info.boss) {
      bossHud.classList.remove("hidden");
      $("boss-name").textContent = info.boss.name;
      const bPct = `${Math.max(0, (info.boss.hp / info.boss.maxHp) * 100)}%`;
      $("boss-hp-fill").style.width = bPct;
      $("boss-hp-lag").style.width = bPct;
    } else bossHud.classList.add("hidden");

    for (const slot of document.querySelectorAll(".hotbar-slot")) {
      const action = slot.dataset.action;
      if (info.activeMoves && action) {
        slot.style.opacity = info.activeMoves.has(action) ? "1" : "0.28";
      }
    }

    for (const key of ["light", "heavy", "dodge", "emberSlash", "lanternBurst", "isoldeAssist"]) {
      const ov = $(`cd-${key}`);
      if (!ov) continue;
      const cd = info.cooldowns[key] || 0;
      if (cd > 0.12) { ov.textContent = cd >= 1 ? cd.toFixed(0) : cd.toFixed(1); ov.classList.add("active"); }
      else ov.classList.remove("active");
    }
  }

  function syncKeyCaps() {
    for (const action of ["light", "heavy", "block", "dodge", "emberSlash", "lanternBurst", "isoldeAssist"]) {
      const el = $(`key-${action}`);
      if (el) el.textContent = Storage.formatKeyCode(save.keybinds[action]);
    }
  }

  function formatSaveTimestamp(ts) {
    if (!ts) return "";
    try {
      const d = new Date(ts);
      return d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
    } catch {
      return "";
    }
  }

  function persist() {
    hasSavedGame = true;
    save = Storage.writeSlot(activeSlot, save);
    if (typeof engine !== "undefined" && engine) engine.save = save;
    refreshTitleSaveInfo();
  }

  function applyLoadedSave(slot, loadedData, isSaved) {
    activeSlot = Storage.setActiveSlot(slot);
    save = loadedData || Storage.defaultSave();
    hasSavedGame = !!isSaved;
    engine.save = save;
    sound.setMuted(save.muted);
    $("btn-mute").textContent = save.muted ? "MUTE" : "SFX";
    input.setKeybinds(save.keybinds);
    syncKeyCaps();
    refreshTitleSaveInfo();
  }

  function refreshTitleSaveInfo() {
    const sum = $("save-summary");
    const cont = $("btn-continue");
    const reset = $("btn-reset-save");
    if (hasSavedGame) {
      const bonus = save.flags.beatAldricCh1 ? "  •  Ch.1 Bonus Unlocked" : "";
      sum.textContent = `Slot ${activeSlot}  •  LV ${save.level}  •  Chapters ${save.unlockedChapters.length}/12${bonus}`;
      cont.classList.remove("hidden");
      reset.classList.remove("hidden");
    } else {
      sum.textContent = `Slot ${activeSlot}  •  Empty`;
      cont.classList.add("hidden");
      reset.classList.add("hidden");
    }
  }

  function triggerOutcomeCutscene(playerWon = false) {
    lastBeatAldric = !!playerWon;
    if (activeChapter.boss && activeChapter.boss.winFlag && playerWon) {
      save.flags[activeChapter.boss.winFlag] = true;
      sound.play("victory");
    } else if (playerWon) {
      sound.play("victory");
    }
    persist();
    setGameplayHudVisible(false);
    mode = "cutscene_outcome";
    cutscene.start(activeChapter.outcomeCutscene || [], activeChapter.location, save.flags, () => {
      finishActiveChapter();
    }, activeChapter.scene || "sanctuary", activeChapter.playableCharacter || "elara");
  }

  function triggerPhase2Cutscene() {
    if (!activeChapter || !Array.isArray(activeChapter.phase2Cutscene) || activeChapter.phase2Cutscene.length === 0) return;
    setGameplayHudVisible(false);
    mode = "cutscene_mid";
    cutscene.start(activeChapter.phase2Cutscene, activeChapter.location, save.flags, () => {
      mode = "playing";
      setGameplayHudVisible(true);
    }, activeChapter.scene || "sanctuary", activeChapter.playableCharacter || "rowan");
  }

  const engine = new GameEngine({
    canvas, input, sound, moves, enemyDefs: enemies, charDefs: characters, save,
    onHudUpdate: updateHud, onSaveChange: persist, onWaveBanner: showBanner,
    onPlayerFallInWave: () => { mode = "retry"; $("retry-screen").classList.remove("hidden"); },
    onBossEnded: (playerWon) => triggerOutcomeCutscene(playerWon),
    onBossPhase2: () => triggerPhase2Cutscene(),
    onChapterCleared: () => triggerOutcomeCutscene(true)
  });

  function setGameplayHudVisible(visible) {
    $("hud").classList.toggle("hidden", !visible);
    $("ability-bar").classList.toggle("hidden", !visible);
    $("top-actions").classList.toggle("hidden", !visible);
    if (!visible) $("boss-hud").classList.add("hidden");
  }

  function hideAllOverlays() {
    for (const id of ["title-screen", "saves-screen", "chapters-screen", "controls-screen", "pause-screen", "retry-screen", "complete-screen"]) {
      $(id).classList.add("hidden");
    }
  }

  function startChapter(chapterNum) {
    const ch = chapterDataMap[chapterNum] || chapterDataMap[1];
    activeChapter = ch;
    sound.ensure();
    hideAllOverlays();
    setGameplayHudVisible(false);
    syncKeyCaps();
    Sprites.drawPortrait($("hud-portrait-canvas"), ch.playableCharacter || "elara");
    mode = "cutscene_intro";
    cutscene.start(ch.introCutscene || [], ch.location, save.flags, () => {
      mode = "playing";
      setGameplayHudVisible(true);
      engine.startChapter(ch);
    }, ch.scene || "sanctuary", ch.playableCharacter || "elara");
  }

  function finishActiveChapter() {
    const ch = activeChapter;
    engine.grantXp((ch.rewards && ch.rewards.xp) || 60);
    if (!save.completedChapters.includes(ch.number)) save.completedChapters.push(ch.number);
    if (ch.rewards && ch.rewards.unlockChapter && !save.unlockedChapters.includes(ch.rewards.unlockChapter)) {
      save.unlockedChapters.push(ch.rewards.unlockChapter);
    }
    let unlockNote = "";
    if (ch.rewards && ch.rewards.unlockMove) {
      if (!save.unlockedMoves.includes(ch.rewards.unlockMove)) {
        save.unlockedMoves.push(ch.rewards.unlockMove);
      }
      unlockNote = ` New move unlocked: ${ch.rewards.unlockMove === "emberSlash" ? "Ember Slash (U)" : "Lantern Burst (I)"}!`;
    }
    if (ch.unlockIsoldeAssist && !save.unlockedMoves.includes("isoldeAssist")) {
      save.unlockedMoves.push("isoldeAssist");
      unlockNote += " New assist unlocked: Isolde's Twin Slash (E)!";
    }
    save.lastPlayedChapter = ch.number;
    persist();

    mode = "complete";
    document.querySelector(".complete-eyebrow").textContent = `◆ CHAPTER ${ch.number} COMPLETE ◆`;
    $("complete-title").textContent = ch.title;

    if (ch.number === 1) {
      $("complete-outcome-note").textContent = lastBeatAldric
        ? "You defeated Sir Aldric! Elara still lost her sword arm protecting the Ember, but your victory unlocked an extra dialogue line for Chapter 12."
        : "Elara lost her sword arm protecting the Ember, Maren drove Aldric back, and she gave up her crest so Rowan would never join the order.";
    } else {
      $("complete-outcome-note").textContent = `Chapter ${ch.number} complete.${unlockNote}`;
    }

    $("complete-stats").innerHTML = `
      <span>Level: <strong>${save.level}</strong></span>
      <span>Slain: <strong>${engine.kills}</strong></span>
      <span>XP Earned: <strong>+${engine.xpEarned}</strong></span>
    `;
    const nextBtn = $("btn-next-chapter");
    const nextChNum = ch.nextChapter;
    if (nextBtn) {
      if (nextChNum && chapterDataMap[nextChNum]) {
        nextBtn.textContent = `Next: Ch. ${nextChNum}`;
        nextBtn.classList.remove("hidden");
      } else {
        nextBtn.classList.add("hidden");
      }
    }
    refreshUpgradeUI();
    $("complete-screen").classList.remove("hidden");
  }

  function refreshUpgradeUI() {
    $("up-level").textContent = save.level;
    $("up-points").textContent = save.statPoints;
    $("up-hp-val").textContent = save.stats.health;
    $("up-dmg-val").textContent = save.stats.damage;
    $("up-spd-val").textContent = save.stats.speed;

    $("comp-points").textContent = save.statPoints;
    $("comp-hp-val").textContent = save.stats.health;
    $("comp-dmg-val").textContent = save.stats.damage;
    $("comp-spd-val").textContent = save.stats.speed;

    const disabled = save.statPoints <= 0;
    for (const id of ["btn-up-hp", "btn-up-dmg", "btn-up-spd", "btn-comp-hp", "btn-comp-dmg", "btn-comp-spd"]) {
      $(id).disabled = disabled;
    }
  }

  function spendStat(stat) {
    if (save.statPoints <= 0) return;
    save.statPoints -= 1;
    save.stats[stat] = (save.stats[stat] || 0) + 1;
    sound.play("levelUp");
    engine.applyStatsToPlayer(stat === "health");
    persist();
    refreshUpgradeUI();
  }

  function renderChaptersGrid() {
    const grid = $("chapters-grid");
    grid.innerHTML = "";
    for (const ch of chapterIndex.chapters) {
      const unlocked = save.unlockedChapters.includes(ch.number);
      const completed = save.completedChapters.includes(ch.number);
      const playable = ch.status === "playable" && !!chapterDataMap[ch.number] && unlocked;
      const card = document.createElement("div");
      card.className = `chapter-card ${playable ? "playable" : "locked"}`;
      let statusLabel = ch.status === "planned" ? "Coming Next" : "Locked";
      if (completed) statusLabel = "Cleared • Replay";
      else if (playable) statusLabel = "Playable";
      card.innerHTML = `
        <div class="ch-num">CHAPTER ${ch.number}</div>
        <div class="ch-title">${ch.title}</div>
        <div class="ch-status">${statusLabel}</div>
      `;
      if (playable) card.addEventListener("click", () => startChapter(ch.number));
      grid.appendChild(card);
    }
  }

  function renderKeybinds() {
    const list = $("keybind-list");
    list.innerHTML = "";
    for (const [action, label] of Object.entries(window.ACTION_LABELS)) {
      const row = document.createElement("div");
      row.className = "kb-row";
      const nameSpan = document.createElement("span");
      nameSpan.textContent = label;
      const btn = document.createElement("button");
      btn.className = "kb-btn";
      btn.textContent = Storage.formatKeyCode(save.keybinds[action]);
      btn.addEventListener("click", () => {
        btn.classList.add("listening");
        btn.textContent = "...";
        input.listenForRebind((newCode) => {
          save.keybinds[action] = newCode;
          input.setKeybinds(save.keybinds);
          persist();
          syncKeyCaps();
          renderKeybinds();
        });
      });
      row.appendChild(nameSpan); row.appendChild(btn); list.appendChild(row);
    }
  }

  function togglePause() {
    if (mode === "playing") {
      mode = "paused"; refreshUpgradeUI(); $("pause-screen").classList.remove("hidden");
    } else if (mode === "paused") {
      $("pause-screen").classList.add("hidden"); $("controls-screen").classList.add("hidden"); mode = "playing";
    }
  }

  window.addEventListener("keydown", (e) => {
    if (mode === "cutscene_intro" || mode === "cutscene_mid" || mode === "cutscene_outcome") {
      if (e.code === "Escape") cutscene.skip();
      else if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); cutscene.advance(); }
      return;
    }
    if (e.code === "Escape" && (mode === "playing" || mode === "paused")) togglePause();
  });

  $("btn-play-ch1").addEventListener("click", () => startChapter(1));
  $("btn-continue").addEventListener("click", () => {
    const next = Math.max(...save.unlockedChapters.filter((n) => !!chapterDataMap[n]), 1);
    startChapter(next);
  });
  $("btn-replay-ch1").addEventListener("click", () => startChapter(activeChapter.number));
  $("btn-next-chapter").addEventListener("click", () => {
    const nextChNum = activeChapter && activeChapter.nextChapter;
    if (nextChNum && chapterDataMap[nextChNum]) startChapter(nextChNum);
  });

  function renderSavesList() {
    const list = $("saves-list");
    if (!list) return;
    list.innerHTML = "";
    const slots = Storage.listSlots();
    for (const { slot, data } of slots) {
      const isActive = slot === activeSlot;
      const row = document.createElement("div");
      row.className = `save-slot-row${isActive ? " active" : ""}${!data ? " empty" : ""}`;

      const info = document.createElement("div");
      info.className = "save-slot-info";
      const head = document.createElement("div");
      head.className = "save-slot-head";
      head.textContent = `SLOT ${slot}`;
      if (isActive) {
        const pill = document.createElement("span");
        pill.className = "slot-active-pill";
        pill.textContent = "ACTIVE";
        head.appendChild(pill);
      }
      const meta = document.createElement("div");
      meta.className = "save-slot-meta";
      if (data) {
        const bonus = data.flags && data.flags.beatAldricCh1 ? " • Ch.1 Bonus" : "";
        const timeStr = data.updatedAt ? ` • ${formatSaveTimestamp(data.updatedAt)}` : "";
        meta.textContent = `LV ${data.level} • Chapters ${data.unlockedChapters.length}/12 • Cleared ${data.completedChapters.length}/12${bonus}${timeStr}`;
      } else {
        meta.textContent = "Empty Slot";
      }
      info.appendChild(head);
      info.appendChild(meta);

      const actions = document.createElement("div");
      actions.className = "save-slot-actions";

      if (data) {
        const loadBtn = document.createElement("button");
        loadBtn.className = "iron-btn accent";
        loadBtn.textContent = isActive ? "Loaded" : "Load";
        loadBtn.disabled = isActive;
        loadBtn.addEventListener("click", () => {
          applyLoadedSave(slot, data, true);
          renderSavesList();
        });
        actions.appendChild(loadBtn);

        if (hasSavedGame) {
          const ovBtn = document.createElement("button");
          ovBtn.className = "iron-btn";
          ovBtn.textContent = "Overwrite";
          ovBtn.addEventListener("click", () => {
            const ok = window.confirm(`Overwrite Slot ${slot} with your current progress (LV ${save.level}, ${save.unlockedChapters.length}/12 chapters)?`);
            if (!ok) return;
            const copy = JSON.parse(JSON.stringify(save));
            Storage.writeSlot(slot, copy);
            applyLoadedSave(slot, Storage.loadSlot(slot), true);
            renderSavesList();
          });
          actions.appendChild(ovBtn);
        }

        const delBtn = document.createElement("button");
        delBtn.className = "iron-btn danger";
        delBtn.textContent = "Delete";
        delBtn.addEventListener("click", () => {
          const ok = window.confirm(`Delete Slot ${slot}? This cannot be undone.`);
          if (!ok) return;
          Storage.clearSlot(slot);
          if (slot === activeSlot) {
            applyLoadedSave(slot, Storage.defaultSave(), false);
          }
          renderSavesList();
        });
        actions.appendChild(delBtn);
      } else {
        const newBtn = document.createElement("button");
        newBtn.className = "iron-btn accent";
        newBtn.textContent = "New";
        newBtn.addEventListener("click", () => {
          const fresh = Storage.defaultSave();
          applyLoadedSave(slot, fresh, false);
          $("saves-screen").classList.add("hidden");
          startChapter(1);
        });
        actions.appendChild(newBtn);

        if (hasSavedGame) {
          const saveHereBtn = document.createElement("button");
          saveHereBtn.className = "iron-btn";
          saveHereBtn.textContent = "Save Here";
          saveHereBtn.addEventListener("click", () => {
            const copy = JSON.parse(JSON.stringify(save));
            Storage.writeSlot(slot, copy);
            applyLoadedSave(slot, Storage.loadSlot(slot), true);
            renderSavesList();
          });
          actions.appendChild(saveHereBtn);
        }
      }

      row.appendChild(info);
      row.appendChild(actions);
      list.appendChild(row);
    }
  }

  $("btn-saves").addEventListener("click", () => {
    renderSavesList(); $("title-screen").classList.add("hidden"); $("saves-screen").classList.remove("hidden");
  });
  $("btn-close-saves").addEventListener("click", () => {
    $("saves-screen").classList.add("hidden"); $("title-screen").classList.remove("hidden");
  });

  $("btn-chapters").addEventListener("click", () => {
    renderChaptersGrid(); $("title-screen").classList.add("hidden"); $("chapters-screen").classList.remove("hidden");
  });
  $("btn-close-chapters").addEventListener("click", () => {
    $("chapters-screen").classList.add("hidden"); $("title-screen").classList.remove("hidden");
  });

  let controlsReturn = "title";
  $("btn-controls").addEventListener("click", () => {
    controlsReturn = "title"; renderKeybinds(); $("title-screen").classList.add("hidden"); $("controls-screen").classList.remove("hidden");
  });
  $("btn-pause-controls").addEventListener("click", () => {
    controlsReturn = "pause"; renderKeybinds(); $("pause-screen").classList.add("hidden"); $("controls-screen").classList.remove("hidden");
  });
  $("btn-close-controls").addEventListener("click", () => {
    input.rebindCallback = null; $("controls-screen").classList.add("hidden");
    if (controlsReturn === "pause") $("pause-screen").classList.remove("hidden");
    else $("title-screen").classList.remove("hidden");
  });
  $("btn-reset-keys").addEventListener("click", () => {
    save.keybinds = { ...Storage.DEFAULT_KEYBINDS }; input.setKeybinds(save.keybinds);
    persist(); syncKeyCaps(); renderKeybinds();
  });

  $("btn-reset-save").addEventListener("click", () => {
    if (!window.confirm(`Reset Slot ${activeSlot}? This cannot be undone.`)) return;
    Storage.clearSlot(activeSlot);
    applyLoadedSave(activeSlot, Storage.defaultSave(), false);
  });

  $("btn-pause").addEventListener("click", togglePause);
  $("btn-stat-badge").addEventListener("click", togglePause);
  $("btn-resume").addEventListener("click", togglePause);

  $("btn-mute").textContent = save.muted ? "MUTE" : "SFX";
  $("btn-mute").addEventListener("click", () => {
    save.muted = !save.muted; sound.setMuted(save.muted);
    $("btn-mute").textContent = save.muted ? "MUTE" : "SFX"; persist();
  });

  $("btn-up-hp").addEventListener("click", () => spendStat("health"));
  $("btn-up-dmg").addEventListener("click", () => spendStat("damage"));
  $("btn-up-spd").addEventListener("click", () => spendStat("speed"));
  $("btn-comp-hp").addEventListener("click", () => spendStat("health"));
  $("btn-comp-dmg").addEventListener("click", () => spendStat("damage"));
  $("btn-comp-spd").addEventListener("click", () => spendStat("speed"));

  $("btn-retry-wave").addEventListener("click", () => {
    $("retry-screen").classList.add("hidden"); mode = "playing"; engine.retryCurrentWave();
  });

  function returnToTitle() {
    hideAllOverlays(); setGameplayHudVisible(false); cutsceneUi.root.classList.add("hidden");
    mode = "title"; refreshTitleSaveInfo(); $("title-screen").classList.remove("hidden");
  }
  $("btn-pause-title").addEventListener("click", returnToTitle);
  $("btn-retry-title").addEventListener("click", returnToTitle);
  $("btn-complete-title").addEventListener("click", returnToTitle);

  syncKeyCaps();
  refreshTitleSaveInfo();

  let lastTs = performance.now();
  function frame(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts; globalTime += dt;

    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) $("wave-banner").classList.add("hidden");
    }

    const { W, H, FLOOR_Y } = window.GAME_CONSTANTS;
    ctx.setTransform(3, 0, 0, 3, 0, 0);
    ctx.imageSmoothingEnabled = false;
    if (mode === "title") {
      Sprites.drawTitleBg(ctx, W, H, globalTime);
    } else if (mode === "cutscene_intro" || mode === "cutscene_mid" || mode === "cutscene_outcome") {
      cutscene.update(dt);
      cutscene.drawStage(ctx, W, H, FLOOR_Y, globalTime);
    } else if (mode === "playing") {
      engine.update(dt);
      engine.render();
    } else if (mode === "paused" || mode === "retry" || mode === "complete") {
      engine.render();
    }

    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
