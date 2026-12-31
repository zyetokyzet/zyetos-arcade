/* Last Lantern — tiny WebAudio synthesizer. No asset files, all sounds generated. */
(function (global) {
  'use strict';

  let ac = null, master = null, noiseBuf = null, muted = false;
  const MASTER_GAIN = 0.28;

  function ensure() {
    if (ac) return true;
    try {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return false;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = muted ? 0 : MASTER_GAIN;
      master.connect(ac.destination);
      return true;
    } catch (e) { ac = null; return false; }
  }

  function unlock() {
    if (!ensure()) return;
    if (ac.state === 'suspended') { try { ac.resume(); } catch (e) { /* ignore */ } }
  }

  function setMuted(m) {
    muted = !!m;
    if (master) master.gain.value = muted ? 0 : MASTER_GAIN;
  }

  function getNoise() {
    if (!noiseBuf) {
      const len = Math.floor(ac.sampleRate * 1.0);
      noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  }

  function env(g, t0, attack, dur, peak) {
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  }

  function tone(o) {
    const t0 = ac.currentTime + (o.delay || 0);
    const dur = o.dur || 0.15;
    const osc = ac.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.freq, t0);
    if (o.endFreq) osc.frequency.exponentialRampToValueAtTime(o.endFreq, t0 + dur);
    const g = ac.createGain();
    env(g, t0, o.attack || 0.01, dur, o.gain || 0.06);
    if (o.lowpass) {
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lowpass;
      osc.connect(f); f.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.04);
  }

  function hiss(o) {
    const t0 = ac.currentTime + (o.delay || 0);
    const src = ac.createBufferSource();
    src.buffer = getNoise(); src.loop = true;
    const flt = ac.createBiquadFilter();
    flt.type = o.type || 'bandpass';
    flt.frequency.setValueAtTime(o.freq || 1000, t0);
    if (o.endFreq) flt.frequency.exponentialRampToValueAtTime(o.endFreq, t0 + o.dur);
    flt.Q.value = o.q || 1;
    const g = ac.createGain();
    env(g, t0, o.attack || 0.008, o.dur, o.gain || 0.1);
    src.connect(flt); flt.connect(g); g.connect(master);
    src.start(t0, Math.random() * 0.4); src.stop(t0 + o.dur + 0.05);
  }

  function play(name) {
    if (muted || !ensure()) return;
    if (ac.state === 'suspended') { try { ac.resume(); } catch (e) { /* ignore */ } }
    const T = ac.currentTime;
    try {
      switch (name) {
        case 'step':
          hiss({ dur: 0.045, gain: 0.05, freq: 480, endFreq: 280, q: 1.1 });
          tone({ freq: 105, endFreq: 70, dur: 0.055, type: 'sine', gain: 0.035 });
          break;
        case 'wait':
          tone({ freq: 88, endFreq: 74, dur: 0.06, type: 'sine', gain: 0.03 });
          break;
        case 'invalid':
          tone({ freq: 150, endFreq: 112, dur: 0.13, type: 'triangle', gain: 0.07 });
          break;
        case 'aimOpen':
          tone({ freq: 620, endFreq: 780, dur: 0.08, type: 'sine', gain: 0.05 });
          break;
        case 'aimMove':
          tone({ freq: 720, dur: 0.035, type: 'sine', gain: 0.035 });
          break;
        case 'aimCancel':
          tone({ freq: 520, endFreq: 360, dur: 0.08, type: 'sine', gain: 0.04 });
          break;
        case 'ui':
          tone({ freq: 520, dur: 0.045, type: 'sine', gain: 0.04 });
          break;
        case 'attack':
          hiss({ dur: 0.07, gain: 0.11, freq: 1900, endFreq: 900, q: 0.9 });
          tone({ freq: 200, endFreq: 90, dur: 0.11, type: 'triangle', gain: 0.07 });
          break;
        case 'enemyHit':
          hiss({ dur: 0.09, gain: 0.12, freq: 1400, endFreq: 500, q: 0.8 });
          tone({ freq: 240, endFreq: 110, dur: 0.14, type: 'square', gain: 0.045, lowpass: 900 });
          break;
        case 'enemyDie':
          tone({ freq: 320, endFreq: 90, dur: 0.2, type: 'triangle', gain: 0.075 });
          hiss({ dur: 0.18, gain: 0.08, freq: 800, endFreq: 250, q: 0.7 });
          break;
        case 'sear':
          hiss({ dur: 0.16, gain: 0.12, freq: 2000, endFreq: 600, q: 0.6 });
          tone({ freq: 280, endFreq: 120, dur: 0.16, type: 'sawtooth', gain: 0.045, lowpass: 800 });
          break;
        case 'hurt':
          tone({ freq: 125, endFreq: 52, dur: 0.24, type: 'sawtooth', gain: 0.11, lowpass: 500 });
          hiss({ dur: 0.14, gain: 0.11, freq: 240, q: 0.8, type: 'lowpass' });
          break;
        case 'fire':
          hiss({ dur: 0.5, gain: 0.15, freq: 260, endFreq: 2400, q: 0.8, attack: 0.03 });
          tone({ freq: 70, endFreq: 42, dur: 0.35, type: 'sine', gain: 0.12 });
          hiss({ dur: 0.06, gain: 0.09, freq: 3200, q: 2, delay: 0.08 });
          hiss({ dur: 0.05, gain: 0.07, freq: 2600, q: 2, delay: 0.2 });
          hiss({ dur: 0.05, gain: 0.055, freq: 3600, q: 2, delay: 0.32 });
          break;
        case 'steam':
          hiss({ dur: 0.4, gain: 0.12, freq: 3200, endFreq: 1500, q: 0.6, type: 'highpass', attack: 0.015 });
          break;
        case 'oil':
          tone({ freq: 660, dur: 0.12, type: 'triangle', gain: 0.065 });
          tone({ freq: 990, dur: 0.2, type: 'sine', gain: 0.055, delay: 0.08 });
          tone({ freq: 1320, dur: 0.16, type: 'sine', gain: 0.025, delay: 0.13 });
          break;
        case 'oilFull':
          tone({ freq: 300, endFreq: 250, dur: 0.11, type: 'sine', gain: 0.035 });
          break;
        case 'oilBurned':
          hiss({ dur: 0.32, gain: 0.075, freq: 520, endFreq: 220, q: 1.2 });
          break;
        case 'descend':
          hiss({ dur: 0.6, gain: 0.075, freq: 240, endFreq: 95, q: 0.9, type: 'lowpass', attack: 0.05 });
          tone({ freq: 392, endFreq: 196, dur: 0.5, type: 'sine', gain: 0.06 });
          tone({ freq: 587, endFreq: 294, dur: 0.5, type: 'sine', gain: 0.035, delay: 0.06 });
          break;
        case 'upgrade':
          [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
            tone({ freq: f, dur: 0.5, type: 'triangle', gain: 0.06, delay: i * 0.085, attack: 0.012 });
            tone({ freq: f * 2, dur: 0.3, type: 'sine', gain: 0.018, delay: i * 0.085 });
          });
          break;
        case 'restart':
          [329.63, 440, 554.37].forEach(function (f, i) {
            tone({ freq: f, dur: 0.38, type: 'sine', gain: 0.055, delay: i * 0.08 });
          });
          break;
        case 'win':
          [261.63, 329.63, 392, 523.25, 659.25, 783.99].forEach(function (f, i) {
            tone({ freq: f, dur: 1.5 + i * 0.18, type: 'triangle', gain: 0.052, delay: i * 0.075, attack: 0.03 });
          });
          tone({ freq: 1046.5, dur: 1.9, type: 'sine', gain: 0.045, delay: 0.5 });
          tone({ freq: 1568, dur: 1.6, type: 'sine', gain: 0.025, delay: 0.62 });
          break;
        case 'lose':
          tone({ freq: 196, endFreq: 164.8, dur: 1.1, type: 'sawtooth', gain: 0.055, lowpass: 420 });
          tone({ freq: 146.8, endFreq: 110, dur: 1.3, type: 'triangle', gain: 0.07, delay: 0.28 });
          tone({ freq: 98, endFreq: 65.4, dur: 1.8, type: 'sine', gain: 0.09, delay: 0.6 });
          hiss({ dur: 1.5, gain: 0.055, freq: 300, endFreq: 80, q: 0.7, type: 'lowpass', delay: 0.2 });
          break;
        default:
          break;
      }
    } catch (e) { /* audio must never break gameplay */ }
    void T;
  }

  global.LLAudio = {
    unlock: unlock, setMuted: setMuted, isMuted: function () { return muted; }, play: play
  };
})(typeof window !== 'undefined' ? window : globalThis);
