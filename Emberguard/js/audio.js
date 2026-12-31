(function () {
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMuted(m) {
      this.muted = !!m;
    }

    tone(type, freqStart, freqEnd, duration, volume = 0.12, delay = 0) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    }

    noise(duration, volume = 0.1, filterFreq = 900) {
      const ctx = this.ensure();
      if (!ctx) return;
      const bufSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = filterFreq;
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
    }

    play(name) {
      if (this.muted) return;
      switch (name) {
        case "light":
          this.noise(0.08, 0.08, 1800);
          this.tone("triangle", 320, 140, 0.08, 0.08);
          break;
        case "heavy":
          this.noise(0.14, 0.13, 850);
          this.tone("sawtooth", 190, 68, 0.18, 0.11);
          break;
        case "hit":
          this.noise(0.07, 0.12, 1200);
          this.tone("square", 150, 65, 0.08, 0.09);
          break;
        case "block":
          this.tone("square", 620, 420, 0.09, 0.1);
          this.tone("triangle", 980, 740, 0.08, 0.07);
          break;
        case "shieldBreak":
          this.noise(0.22, 0.16, 1500);
          this.tone("sawtooth", 520, 120, 0.24, 0.12);
          break;
        case "dodge":
          this.noise(0.11, 0.06, 2200);
          this.tone("sine", 260, 480, 0.09, 0.04);
          break;
        case "emberSlash":
          this.noise(0.26, 0.14, 700);
          this.tone("sawtooth", 260, 95, 0.26, 0.11);
          this.tone("triangle", 520, 220, 0.22, 0.07, 0.03);
          break;
        case "lanternBurst":
          this.noise(0.32, 0.18, 420);
          this.tone("sawtooth", 210, 48, 0.34, 0.15);
          this.tone("triangle", 640, 180, 0.28, 0.1);
          break;
        case "arrow":
          this.tone("triangle", 760, 320, 0.1, 0.06);
          this.noise(0.05, 0.04, 2400);
          break;
        case "hurt":
          this.noise(0.12, 0.15, 500);
          this.tone("sawtooth", 140, 58, 0.16, 0.13);
          break;
        case "bossSlam":
          this.noise(0.35, 0.2, 280);
          this.tone("sawtooth", 110, 36, 0.38, 0.18);
          break;
        case "jump":
          this.tone("sine", 200, 360, 0.09, 0.05);
          break;
        case "levelUp":
          this.tone("triangle", 440, 440, 0.11, 0.11, 0);
          this.tone("triangle", 554, 554, 0.11, 0.11, 0.09);
          this.tone("triangle", 659, 659, 0.14, 0.12, 0.18);
          this.tone("triangle", 880, 880, 0.28, 0.12, 0.27);
          break;
        case "waveStart":
          this.tone("sawtooth", 196, 196, 0.16, 0.09, 0);
          this.tone("sawtooth", 293, 293, 0.28, 0.1, 0.14);
          break;
        case "victory":
          this.tone("triangle", 392, 392, 0.14, 0.1, 0);
          this.tone("triangle", 494, 494, 0.14, 0.1, 0.12);
          this.tone("triangle", 587, 587, 0.18, 0.11, 0.24);
          this.tone("triangle", 784, 784, 0.4, 0.12, 0.36);
          break;
        case "blip":
          this.tone("square", 520, 440, 0.03, 0.025);
          break;
      }
    }
  }

  window.SoundEngine = SoundEngine;
})();
