(function () {
  const LEGACY_SAVE_KEY = "emberguard_save_v1";
  const SLOT_KEY_PREFIX = "emberguard_save_slot_";
  const ACTIVE_SLOT_KEY = "emberguard_active_slot";
  const SLOT_COUNT = 5;

  const DEFAULT_KEYBINDS = {
    left: "KeyA",
    right: "KeyD",
    up: "KeyW",
    down: "KeyS",
    jump: "Space",
    light: "Mouse0",
    heavy: "Mouse2",
    block: "KeyL",
    dodge: "ShiftLeft",
    emberSlash: "KeyU",
    lanternBurst: "KeyI",
    isoldeAssist: "KeyE"
  };

  function defaultSave() {
    return {
      version: 1,
      level: 1,
      xp: 0,
      xpToNext: 50,
      statPoints: 0,
      stats: { health: 0, damage: 0, speed: 0 },
      unlockedChapters: [1],
      completedChapters: [],
      unlockedMoves: [],
      flags: { beatAldricCh1: false },
      keybinds: Object.assign({}, DEFAULT_KEYBINDS),
      muted: false,
      lastPlayedChapter: 1,
      updatedAt: null
    };
  }

  function clampSlot(slot) {
    const n = Number(slot);
    if (!Number.isFinite(n)) return 1;
    return Math.max(1, Math.min(SLOT_COUNT, Math.floor(n)));
  }

  function normalizeSave(parsed) {
    if (!parsed || typeof parsed !== "object") return null;
    const base = defaultSave();
    const kb = { ...base.keybinds, ...(parsed.keybinds || {}) };
    if (kb.light === "KeyJ") kb.light = "Mouse0";
    if (kb.heavy === "KeyK") kb.heavy = "Mouse2";
    return {
      ...base,
      ...parsed,
      stats: { ...base.stats, ...(parsed.stats || {}) },
      flags: { ...base.flags, ...(parsed.flags || {}) },
      keybinds: kb,
      unlockedChapters: Array.isArray(parsed.unlockedChapters) && parsed.unlockedChapters.length ? parsed.unlockedChapters : [1],
      completedChapters: Array.isArray(parsed.completedChapters) ? parsed.completedChapters : [],
      unlockedMoves: Array.isArray(parsed.unlockedMoves) ? parsed.unlockedMoves : [],
      updatedAt: parsed.updatedAt || null
    };
  }

  // One-time migration from old single-slot key into Slot 1
  function migrateLegacyIfNeeded() {
    try {
      const legacyRaw = localStorage.getItem(LEGACY_SAVE_KEY);
      if (!legacyRaw) return;
      const slot1Key = `${SLOT_KEY_PREFIX}1`;
      if (!localStorage.getItem(slot1Key)) {
        const parsed = normalizeSave(JSON.parse(legacyRaw));
        if (parsed) {
          parsed.updatedAt = parsed.updatedAt || Date.now();
          localStorage.setItem(slot1Key, JSON.stringify(parsed));
          if (!localStorage.getItem(ACTIVE_SLOT_KEY)) {
            localStorage.setItem(ACTIVE_SLOT_KEY, "1");
          }
        }
      }
    } catch {}
  }

  migrateLegacyIfNeeded();

  function getActiveSlot() {
    try {
      return clampSlot(localStorage.getItem(ACTIVE_SLOT_KEY) || 1);
    } catch {
      return 1;
    }
  }

  function setActiveSlot(slot) {
    const s = clampSlot(slot);
    try { localStorage.setItem(ACTIVE_SLOT_KEY, String(s)); } catch {}
    return s;
  }

  function loadSlot(slot) {
    try {
      const raw = localStorage.getItem(`${SLOT_KEY_PREFIX}${clampSlot(slot)}`);
      if (!raw) return null;
      return normalizeSave(JSON.parse(raw));
    } catch {
      return null;
    }
  }

  function writeSlot(slot, data) {
    const s = clampSlot(slot);
    try {
      const payload = { ...data, updatedAt: Date.now() };
      localStorage.setItem(`${SLOT_KEY_PREFIX}${s}`, JSON.stringify(payload));
      return payload;
    } catch {
      return data;
    }
  }

  function clearSlot(slot) {
    const s = clampSlot(slot);
    try {
      localStorage.removeItem(`${SLOT_KEY_PREFIX}${s}`);
      if (s === 1) localStorage.removeItem(LEGACY_SAVE_KEY);
    } catch {}
  }

  function listSlots() {
    const out = [];
    for (let i = 1; i <= SLOT_COUNT; i++) {
      out.push({ slot: i, data: loadSlot(i) });
    }
    return out;
  }

  // Backward-compatible active-slot helpers
  function loadSave() {
    return loadSlot(getActiveSlot());
  }

  function writeSave(data) {
    return writeSlot(getActiveSlot(), data);
  }

  function clearSave() {
    clearSlot(getActiveSlot());
  }

  function formatKeyCode(code) {
    if (!code) return "?";
    if (code === "Mouse0") return "LMB";
    if (code === "Mouse2") return "RMB";
    if (code === "Mouse1") return "MMB";
    if (code.startsWith("Key")) return code.slice(3);
    if (code.startsWith("Digit")) return code.slice(5);
    if (code === "ShiftLeft" || code === "ShiftRight") return "SHIFT";
    if (code === "Space") return "SPACE";
    if (code === "ArrowLeft") return "←";
    if (code === "ArrowRight") return "→";
    if (code === "ArrowUp") return "↑";
    if (code === "ArrowDown") return "↓";
    if (code === "ControlLeft" || code === "ControlRight") return "CTRL";
    return code.toUpperCase();
  }

  window.Storage = {
    SLOT_COUNT,
    DEFAULT_KEYBINDS,
    defaultSave,
    getActiveSlot,
    setActiveSlot,
    loadSlot,
    writeSlot,
    clearSlot,
    listSlots,
    loadSave,
    writeSave,
    clearSave,
    formatKeyCode
  };
})();
