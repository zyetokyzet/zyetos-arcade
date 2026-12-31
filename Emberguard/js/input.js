(function () {
  const ACTION_LABELS = {
    left: "Move Left",
    right: "Move Right",
    up: "Look / Climb",
    down: "Drop / Crouch",
    jump: "Jump",
    light: "Light Attack",
    heavy: "Heavy Attack",
    block: "Block",
    dodge: "Dodge",
    emberSlash: "Ember Slash",
    lanternBurst: "Lantern Burst",
    isoldeAssist: "Isolde Assist"
  };

  class InputManager {
    constructor(keybinds) {
      this.keybinds = { ...keybinds };
      this.held = new Set();
      this.justPressed = new Set();
      this.rebindCallback = null;

      this.onKeyDown = (e) => {
        if (this.rebindCallback) {
          e.preventDefault();
          const cb = this.rebindCallback;
          this.rebindCallback = null;
          cb(e.code);
          return;
        }
        if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
          e.preventDefault();
        }
        if (!this.held.has(e.code)) {
          this.justPressed.add(e.code);
        }
        this.held.add(e.code);
      };

      this.onKeyUp = (e) => {
        this.held.delete(e.code);
      };

      this.onMouseDown = (e) => {
        const code = `Mouse${e.button}`;
        if (this.rebindCallback) {
          e.preventDefault();
          const cb = this.rebindCallback;
          this.rebindCallback = null;
          cb(code);
          return;
        }
        // Only treat mouse clicks as combat inputs on the game canvas
        if (e.target && e.target.id === "game-canvas") {
          if (e.button === 2) e.preventDefault();
          if (!this.held.has(code)) {
            this.justPressed.add(code);
          }
          this.held.add(code);
        }
      };

      this.onMouseUp = (e) => {
        this.held.delete(`Mouse${e.button}`);
      };

      this.onContextMenu = (e) => {
        if (e.target && e.target.id === "game-canvas") {
          e.preventDefault();
        }
      };

      this.onBlur = () => {
        this.held.clear();
        this.justPressed.clear();
      };

      window.addEventListener("keydown", this.onKeyDown);
      window.addEventListener("keyup", this.onKeyUp);
      window.addEventListener("mousedown", this.onMouseDown);
      window.addEventListener("mouseup", this.onMouseUp);
      window.addEventListener("contextmenu", this.onContextMenu);
      window.addEventListener("blur", this.onBlur);
    }

    setKeybinds(kb) {
      this.keybinds = { ...kb };
    }

    listenForRebind(cb) {
      this.rebindCallback = cb;
    }

    matches(code, bound) {
      if (!bound) return false;
      if (bound === "ShiftLeft" && code === "ShiftRight") return true;
      if (bound === "ShiftRight" && code === "ShiftLeft") return true;
      return code === bound;
    }

    isHeld(action) {
      const bound = this.keybinds[action];
      for (const code of this.held) {
        if (this.matches(code, bound)) return true;
      }
      return false;
    }

    wasPressed(action) {
      const bound = this.keybinds[action];
      for (const code of this.justPressed) {
        if (this.matches(code, bound)) return true;
      }
      return false;
    }

    endFrame() {
      this.justPressed.clear();
    }
  }

  window.InputManager = InputManager;
  window.ACTION_LABELS = ACTION_LABELS;
})();
