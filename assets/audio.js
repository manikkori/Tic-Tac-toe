/* =========================================================
   SoundFX — Procedural Web Audio Synthesizer
   Zero external audio files; subtle, tactile ceramic/wood cues.
   ========================================================= */

const SoundFX = (() => {
  let ctx = null;
  let enabled = true;

  function ensureContext() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone({ freq, endFreq = null, duration = 0.09, type = 'sine', gain = 0.08, delay = 0 }) {
    const ac = ensureContext();
    if (!ac) return;

    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const vol = ac.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    vol.gain.setValueAtTime(0.0001, now);
    vol.gain.linearRampToValueAtTime(gain, now + 0.008);
    vol.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(vol);
    vol.connect(ac.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function noiseBurst({ duration = 0.14, freq = 600, gain = 0.09 }) {
    const ac = ensureContext();
    if (!ac) return;

    const bufferSize = Math.floor(ac.sampleRate * duration);
    const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
    }

    const source = ac.createBufferSource();
    source.buffer = buffer;

    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, ac.currentTime);
    filter.Q.setValueAtTime(1.2, ac.currentTime);

    const vol = ac.createGain();
    vol.gain.setValueAtTime(gain, ac.currentTime);
    vol.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);

    source.connect(filter);
    filter.connect(vol);
    vol.connect(ac.destination);
    source.start();
  }

  return {
    setEnabled(val) {
      enabled = Boolean(val);
    },
    isEnabled() {
      return enabled;
    },
    placeX() {
      tone({ freq: 440, endFreq: 520, duration: 0.075, type: 'triangle', gain: 0.09 });
      tone({ freq: 880, endFreq: 660, duration: 0.045, type: 'sine', gain: 0.03 });
    },
    placeO() {
      tone({ freq: 330, endFreq: 390, duration: 0.09, type: 'sine', gain: 0.1 });
      tone({ freq: 660, endFreq: 520, duration: 0.05, type: 'triangle', gain: 0.025 });
    },
    vanish() {
      tone({ freq: 580, endFreq: 210, duration: 0.13, type: 'sine', gain: 0.05, delay: 0.03 });
    },
    blast() {
      noiseBurst({ duration: 0.18, freq: 380, gain: 0.13 });
      tone({ freq: 170, endFreq: 52, duration: 0.18, type: 'triangle', gain: 0.14 });
    },
    lock() {
      tone({ freq: 720, duration: 0.045, type: 'square', gain: 0.025 });
      tone({ freq: 490, duration: 0.06, type: 'triangle', gain: 0.06, delay: 0.045 });
    },
    claimSub() {
      tone({ freq: 523.25, duration: 0.12, type: 'triangle', gain: 0.07 });
      tone({ freq: 659.25, duration: 0.16, type: 'triangle', gain: 0.07, delay: 0.06 });
    },
    win() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        tone({ freq: n, duration: 0.24, type: 'triangle', gain: 0.085, delay: i * 0.075 });
      });
    },
    draw() {
      tone({ freq: 392, duration: 0.16, type: 'sine', gain: 0.07 });
      tone({ freq: 349.23, duration: 0.22, type: 'sine', gain: 0.07, delay: 0.12 });
    },
    click() {
      tone({ freq: 620, endFreq: 480, duration: 0.032, type: 'sine', gain: 0.035 });
    },
    timeout() {
      tone({ freq: 260, endFreq: 190, duration: 0.18, type: 'sawtooth', gain: 0.045 });
    },
    tick() {
      tone({ freq: 920, duration: 0.022, type: 'sine', gain: 0.022 });
    }
  };
})();
