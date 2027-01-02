(function () {
  window.Tickfall = window.Tickfall || {};

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.tickToggle = false;
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    }

    setMuted(muted) { this.muted = muted; }
    toggleMute() { this.muted = !this.muted; return this.muted; }

    playTick(intensity = 0.25, urgency = 0) {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator(), gain = this.ctx.createGain(), filter = this.ctx.createBiquadFilter();
      const baseFreq = (this.tickToggle ? 1180 : 940) * (1 + urgency * 0.42);
      this.tickToggle = !this.tickToggle;
      osc.type = urgency > 0.5 ? "square" : "triangle";
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.36, now + 0.036);
      filter.type = "bandpass"; filter.frequency.setValueAtTime(baseFreq * 1.1, now); filter.Q.value = urgency > 0.5 ? 2.4 : 3.2;
      const vol = Math.min(0.18, intensity * (0.14 + urgency * 0.14));
      gain.gain.setValueAtTime(0.0001, now); gain.gain.linearRampToValueAtTime(vol, now + 0.003); gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);
      osc.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
      osc.start(now); osc.stop(now + 0.055);
    }

    playShoot() {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
      osc.type = "triangle"; osc.frequency.setValueAtTime(840 + Math.random() * 90, now); osc.frequency.exponentialRampToValueAtTime(240, now + 0.085);
      gain.gain.setValueAtTime(0.085, now); gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      osc.connect(gain); gain.connect(this.ctx.destination); osc.start(now); osc.stop(now + 0.095);
    }

    playCrit() {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
      osc.type = "sine"; osc.frequency.setValueAtTime(1260, now); osc.frequency.exponentialRampToValueAtTime(640, now + 0.12);
      gain.gain.setValueAtTime(0.09, now); gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
      osc.connect(gain); gain.connect(this.ctx.destination); osc.start(now); osc.stop(now + 0.14);
    }

    playEnemyHit() {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
      osc.type = "square"; osc.frequency.setValueAtTime(320 + Math.random() * 60, now); osc.frequency.exponentialRampToValueAtTime(110, now + 0.05);
      gain.gain.setValueAtTime(0.055, now); gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      osc.connect(gain); gain.connect(this.ctx.destination); osc.start(now); osc.stop(now + 0.06);
    }

    playEnemyKill() {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      const dur = 0.14, count = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, count, this.ctx.sampleRate), data = buf.getChannelData(0);
      for (let i = 0; i < count; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / count, 1.5);
      const noise = this.ctx.createBufferSource(); noise.buffer = buf;
      const filter = this.ctx.createBiquadFilter(); filter.type = "bandpass"; filter.frequency.setValueAtTime(1400, now); filter.Q.value = 1.6;
      const ng = this.ctx.createGain(); ng.gain.setValueAtTime(0.13, now); ng.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      noise.connect(filter); filter.connect(ng); ng.connect(this.ctx.destination); noise.start(now);
      const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
      osc.type = "triangle"; osc.frequency.setValueAtTime(520, now); osc.frequency.exponentialRampToValueAtTime(1040, now + 0.11);
      gain.gain.setValueAtTime(0.075, now); gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc.connect(gain); gain.connect(this.ctx.destination); osc.start(now); osc.stop(now + 0.17);
    }

    playPlayerHurt() {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
      osc.type = "sawtooth"; osc.frequency.setValueAtTime(190, now); osc.frequency.exponentialRampToValueAtTime(55, now + 0.22);
      const filter = this.ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.setValueAtTime(900, now); filter.frequency.exponentialRampToValueAtTime(180, now + 0.22);
      gain.gain.setValueAtTime(0.16, now); gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      osc.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination); osc.start(now); osc.stop(now + 0.25);
    }

    playShieldBlock() {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
      osc.type = "sine"; osc.frequency.setValueAtTime(620, now); osc.frequency.exponentialRampToValueAtTime(1180, now + 0.18);
      gain.gain.setValueAtTime(0.1, now); gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      osc.connect(gain); gain.connect(this.ctx.destination); osc.start(now); osc.stop(now + 0.25);
    }

    playFreeze() {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
      osc.type = "sine"; osc.frequency.setValueAtTime(1400, now); osc.frequency.exponentialRampToValueAtTime(320, now + 0.28);
      gain.gain.setValueAtTime(0.09, now); gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
      osc.connect(gain); gain.connect(this.ctx.destination); osc.start(now); osc.stop(now + 0.34);
    }

    playUpgradePick(tier) {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      const chord = tier === "cursed" ? [220, 261.63, 311.13] : tier === "legendary" ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
      chord.forEach((f, i) => {
        const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
        osc.type = "triangle"; osc.frequency.setValueAtTime(f, now + i * 0.055);
        gain.gain.setValueAtTime(0.0001, now + i * 0.055); gain.gain.linearRampToValueAtTime(0.08, now + i * 0.055 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.055 + 0.42);
        osc.connect(gain); gain.connect(this.ctx.destination); osc.start(now + i * 0.055); osc.stop(now + i * 0.055 + 0.44);
      });
    }

    playRewind() {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
      osc.type = "triangle"; osc.frequency.setValueAtTime(220, now); osc.frequency.exponentialRampToValueAtTime(1180, now + 0.42);
      gain.gain.setValueAtTime(0.14, now); gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
      osc.connect(gain); gain.connect(this.ctx.destination); osc.start(now); osc.stop(now + 0.5);
    }

    playGearPickup() {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
      osc.type = "sine"; osc.frequency.setValueAtTime(987.77, now); osc.frequency.setValueAtTime(1318.5, now + 0.045);
      gain.gain.setValueAtTime(0.055, now); gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
      osc.connect(gain); gain.connect(this.ctx.destination); osc.start(now); osc.stop(now + 0.16);
    }

    playGateOpen() {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      [392.0, 493.88, 587.33, 783.99].forEach((freq, i) => {
        const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
        osc.type = "triangle"; osc.frequency.setValueAtTime(freq, now + i * 0.07);
        gain.gain.setValueAtTime(0.0001, now + i * 0.07); gain.gain.linearRampToValueAtTime(0.08, now + i * 0.07 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.07 + 0.45);
        osc.connect(gain); gain.connect(this.ctx.destination); osc.start(now + i * 0.07); osc.stop(now + i * 0.07 + 0.48);
      });
    }

    playDescend() {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
      osc.type = "sine"; osc.frequency.setValueAtTime(340, now); osc.frequency.exponentialRampToValueAtTime(95, now + 0.42);
      gain.gain.setValueAtTime(0.12, now); gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      osc.connect(gain); gain.connect(this.ctx.destination); osc.start(now); osc.stop(now + 0.48);
    }

    playDash() {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      const duration = 0.18, sampleCount = Math.floor(this.ctx.sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate), data = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
      const noise = this.ctx.createBufferSource(); noise.buffer = buffer;
      const filter = this.ctx.createBiquadFilter(); filter.type = "bandpass";
      filter.frequency.setValueAtTime(600, now); filter.frequency.exponentialRampToValueAtTime(2600, now + 0.06); filter.frequency.exponentialRampToValueAtTime(380, now + duration); filter.Q.value = 1.4;
      const gain = this.ctx.createGain(); gain.gain.setValueAtTime(0.18, now); gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      noise.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination); noise.start(now);
      const chime = this.ctx.createOscillator(), cg = this.ctx.createGain();
      chime.type = "sine"; chime.frequency.setValueAtTime(520, now); chime.frequency.exponentialRampToValueAtTime(860, now + 0.09);
      cg.gain.setValueAtTime(0.05, now); cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
      chime.connect(cg); cg.connect(this.ctx.destination); chime.start(now); chime.stop(now + 0.14);
    }

    playWallBump() {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
      osc.type = "sine"; osc.frequency.setValueAtTime(140, now); osc.frequency.exponentialRampToValueAtTime(55, now + 0.07);
      gain.gain.setValueAtTime(0.09, now); gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      osc.connect(gain); gain.connect(this.ctx.destination); osc.start(now); osc.stop(now + 0.085);
    }

    playChime() {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      [440, 659.25, 880].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
        osc.type = "triangle"; osc.frequency.setValueAtTime(freq, now + idx * 0.045);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.045); gain.gain.linearRampToValueAtTime(0.07, now + idx * 0.045 + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + 0.35);
        osc.connect(gain); gain.connect(this.ctx.destination); osc.start(now + idx * 0.045); osc.stop(now + idx * 0.045 + 0.36);
      });
    }

    playGameOver() {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      [330, 261.63, 196, 130.81].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
        osc.type = "sawtooth"; const filter = this.ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 650;
        osc.frequency.setValueAtTime(freq, now + idx * 0.12);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.12); gain.gain.linearRampToValueAtTime(0.07, now + idx * 0.12 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.12 + 0.45);
        osc.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination); osc.start(now + idx * 0.12); osc.stop(now + idx * 0.12 + 0.48);
      });
    }

    playBossSpawn() {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      [110, 146.83, 164.81, 220].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
        osc.type = "sawtooth";
        const filter = this.ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 520;
        osc.frequency.setValueAtTime(freq, now + idx * 0.09);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.09);
        gain.gain.linearRampToValueAtTime(0.09, now + idx * 0.09 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.09 + 0.65);
        osc.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
        osc.start(now + idx * 0.09); osc.stop(now + idx * 0.09 + 0.7);
      });
    }

    playBossPhase() {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.35);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      osc.connect(gain); gain.connect(this.ctx.destination);
      osc.start(now); osc.stop(now + 0.45);
    }

    playParallaxVoice(kind) {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      const presets = {
        timestop: { f1: 290, f2: 118, dur: 0.62, fm1: 860, fm2: 310, gain: 0.16, pulses: 1 },
        siphon: { f1: 210, f2: 145, dur: 0.52, fm1: 620, fm2: 980, gain: 0.15, pulses: 2 },
        warp: { f1: 165, f2: 410, dur: 0.58, fm1: 420, fm2: 1120, gain: 0.15, pulses: 1 },
        beam: { f1: 240, f2: 520, dur: 0.42, fm1: 720, fm2: 1280, gain: 0.14, pulses: 1 }
      };
      const pr = presets[kind] || presets.timestop;
      // Muffled master low-pass so it sounds like a distant distorted scream
      const muffle = this.ctx.createBiquadFilter();
      muffle.type = "lowpass";
      muffle.frequency.setValueAtTime(1150, now);
      muffle.Q.value = 1.6;
      const master = this.ctx.createGain();
      master.gain.setValueAtTime(pr.gain, now);
      muffle.connect(master);
      master.connect(this.ctx.destination);

      const count = pr.pulses || 1;
      for (let i = 0; i < count; i++) {
        const t0 = now + i * (pr.dur * 0.52);
        const seg = pr.dur / count;
        // Vocal cord sawtooth
        const osc = this.ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(pr.f1, t0);
        osc.frequency.exponentialRampToValueAtTime(pr.f2, t0 + seg);
        // Subtle pitch wobble (scream vibrato)
        const lfo = this.ctx.createOscillator();
        const lfoG = this.ctx.createGain();
        lfo.frequency.value = kind === "warp" ? 19 : 13;
        lfoG.gain.value = 26;
        lfo.connect(lfoG);
        lfoG.connect(osc.frequency);
        // Formant bandpass filter
        const fmt = this.ctx.createBiquadFilter();
        fmt.type = "bandpass";
        fmt.frequency.setValueAtTime(pr.fm1, t0);
        fmt.frequency.exponentialRampToValueAtTime(pr.fm2, t0 + seg);
        fmt.Q.value = 4.2;
        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.0001, t0);
        env.gain.linearRampToValueAtTime(0.95, t0 + 0.045);
        env.gain.exponentialRampToValueAtTime(0.0001, t0 + seg);
        osc.connect(fmt);
        fmt.connect(env);
        env.connect(muffle);
        osc.start(t0); lfo.start(t0);
        osc.stop(t0 + seg + 0.03); lfo.stop(t0 + seg + 0.03);
      }

      // Breath/rasp noise layer for screaming texture
      const nLen = Math.floor(this.ctx.sampleRate * pr.dur);
      const buf = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < nLen; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / nLen);
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const nFmt = this.ctx.createBiquadFilter();
      nFmt.type = "bandpass";
      nFmt.frequency.setValueAtTime(pr.fm1 * 0.85, now);
      nFmt.Q.value = 2.4;
      const nEnv = this.ctx.createGain();
      nEnv.gain.setValueAtTime(0.26, now);
      nEnv.gain.exponentialRampToValueAtTime(0.0001, now + pr.dur);
      noise.connect(nFmt);
      nFmt.connect(nEnv);
      nEnv.connect(muffle);
      noise.start(now);
    }

    playBossDefeat() {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      [261.63, 329.63, 392.0, 523.25, 659.25].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.08);
        gain.gain.linearRampToValueAtTime(0.1, now + idx * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.75);
        osc.connect(gain); gain.connect(this.ctx.destination);
        osc.start(now + idx * 0.08); osc.stop(now + idx * 0.08 + 0.78);
      });
    }

    playWorkshopBuy() {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      [587.33, 880, 1174.66].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.05);
        gain.gain.setValueAtTime(0.075, now + idx * 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.05 + 0.24);
        osc.connect(gain); gain.connect(this.ctx.destination);
        osc.start(now + idx * 0.05); osc.stop(now + idx * 0.05 + 0.26);
      });
    }
  }

  window.Tickfall.AudioEngine = AudioEngine;
})();
