(function () {
  'use strict';
  const YAC = window.YAC;
  const { store, KEYS, clamp } = YAC;


  if (YAC.audio) return;
  const soundtrack = new Audio();
  soundtrack.preload = 'none';
  soundtrack.loop = false;
  soundtrack.muted = true;
  if (window.YAC_MUSIC?.length) soundtrack.src = window.YAC_MUSIC[0];

  const listeners = new Set();
  let enabled = false;
  let controlsBound = false;
  let generation = 0;
  let volume = clamp(Number(store.get(KEYS.volume, '0.7')), 0, 1);
  let scene = 'gate';
  let ctx, out;
  const now = () => ctx.currentTime;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  function updateVolume() {
    soundtrack.volume = volume * 0.65;
    if (out) out.gain.value = enabled ? volume : 0;
  }

  function setVolume(v) {
    volume = clamp(v, 0, 1);
    store.set(KEYS.volume, volume.toFixed(2));
    updateVolume();
    emit();
  }

  function setEnabled(on) {
    if (enabled === !!on) return;
    enabled = !!on;
    const request = ++generation;
    soundtrack.muted = !enabled;
    updateVolume();
    if (enabled) {
      store.set(KEYS.sound, 'on');
      soundtrack.play().catch(() => {
        if (request === generation) setEnabled(false);
      });
    } else {
      soundtrack.pause();
      if (ctx) ctx.close().catch(() => {});
      ctx = out = null;
      if (store.get(KEYS.sound) !== 'off') store.set(KEYS.sound, 'off');
    }
    emit();
  }

  function toggle() { setEnabled(!enabled); }
  function setScene(name) { scene = name; }
  function cut() {}

  for (const event of ['pause', 'ended', 'error']) {
    soundtrack.addEventListener(event, () => {
      if (soundtrack.paused || soundtrack.ended || soundtrack.error) setEnabled(false);
    });
  }
  soundtrack.addEventListener('playing', () => {
    if (!enabled) soundtrack.pause();
    emit();
  });
  window.addEventListener('pagehide', () => setEnabled(false));
  window.addEventListener('storage', event => {
    if (event.key === KEYS.sound && event.newValue === 'off') setEnabled(false);
  });

  function noiseBuffer(seconds, color = 'white') {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (color === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      else d[i] = w;
    }
    return buf;
  }

  function env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  const SFX = {
    glitch() {
      const t = now();
      for (let i = 0; i < 6; i++) {
        const s = ctx.createBufferSource(); s.buffer = noiseBuffer(0.12);
        const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 400 + Math.random() * 5000; f.Q.value = 8;
        const g = ctx.createGain(); env(g, t + i * 0.055, 0.002, 0.35, 0.05);
        s.connect(f).connect(g).connect(out); s.start(t + i * 0.055);
      }
      const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = 'square';
      o.frequency.setValueAtTime(1800, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.3);
      env(g, t, 0.005, 0.08, 0.3); o.connect(g).connect(out); o.start(t); o.stop(t + 0.35);
    },
    impact(power = 1) {
      const t = now();
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(140 * power, t); o.frequency.exponentialRampToValueAtTime(32, t + 0.6);
      env(g, t, 0.005, 0.7 * power, 0.9); o.connect(g).connect(out); o.start(t); o.stop(t + 1);
      const s = ctx.createBufferSource(); s.buffer = noiseBuffer(0.4, 'brown');
      const sg = ctx.createGain(); env(sg, t, 0.002, 0.6, 0.35); s.connect(sg).connect(out); s.start(t);
    },
    energy() {
      const t = now(); const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(320 + Math.random() * 300, t); o.frequency.exponentialRampToValueAtTime(1400 + Math.random() * 600, t + 0.18);
      env(g, t, 0.01, 0.08, 0.25); o.connect(g).connect(out); o.start(t); o.stop(t + 0.3);
    },
    burst() {
      const t = now(); const s = ctx.createBufferSource(); s.buffer = noiseBuffer(1);
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(6000, t); f.frequency.exponentialRampToValueAtTime(200, t + 0.8);
      const g = ctx.createGain(); env(g, t, 0.005, 0.35, 0.8); s.connect(f).connect(g).connect(out); s.start(t);
      SFX.impact(0.5);
    },
    slash() {
      const t = now(); const s = ctx.createBufferSource(); s.buffer = noiseBuffer(0.4);
      const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.setValueAtTime(800, t); f.frequency.exponentialRampToValueAtTime(7000, t + 0.15);
      const g = ctx.createGain(); env(g, t, 0.004, 0.3, 0.2); s.connect(f).connect(g).connect(out); s.start(t);
    },
    nail() {
      const t = now();
      [880, 1320, 2093].forEach((fq, i) => {
        const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = fq * (1 + Math.random() * 0.01);
        env(g, t, 0.001, 0.12 / (i + 1), 0.6); o.connect(g).connect(out); o.start(t); o.stop(t + 0.7);
      });
      SFX.impact(0.35);
    },
    whoosh() {
      const t = now(); const s = ctx.createBufferSource(); s.buffer = noiseBuffer(1.2);
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4;
      f.frequency.setValueAtTime(200, t); f.frequency.exponentialRampToValueAtTime(3000, t + 0.5); f.frequency.exponentialRampToValueAtTime(300, t + 1.1);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.25, t + 0.45); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.15);
      s.connect(f).connect(g).connect(out); s.start(t);
    },
    tick() {
      const t = now(); const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = 'square'; o.frequency.value = 2400; env(g, t, 0.001, 0.04, 0.03); o.connect(g).connect(out); o.start(t); o.stop(t + 0.05);
    },
    heartbeat() {
      const t = now();
      [0, 0.22].forEach((d, i) => {
        const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = 'sine';
        o.frequency.setValueAtTime(70, t + d); o.frequency.exponentialRampToValueAtTime(38, t + d + 0.18);
        env(g, t + d, 0.004, i ? 0.35 : 0.5, 0.2); o.connect(g).connect(out); o.start(t + d); o.stop(t + d + 0.3);
      });
    },
    domain() {
      const t = now();

      [0, 3, 7, 10, 14].forEach((st, i) => {
        const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = 'sawtooth';
        o.frequency.setValueAtTime(mtof(33 + st), t); o.frequency.exponentialRampToValueAtTime(mtof(45 + st), t + 2.4);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.06, t + 2.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.4);
        const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(4000, t + 2.4);
        o.connect(f).connect(g).connect(out); o.start(t + i * 0.02); o.stop(t + 3.5);
      });
      const request = generation;
      setTimeout(() => {
        if (enabled && generation === request) SFX.impact(1.4);
      }, 2300);
    },
  };
  function sfx(name, ...args) {
    if (!enabled || name !== 'domain') return;
    try {
      if (!ctx) {
        ctx = new AudioContext();
        out = ctx.createGain();
        out.connect(ctx.destination);
        updateVolume();
      }
      SFX.domain();
    } catch (err) { console.warn(err); }
  }

  function emit() { listeners.forEach(fn => fn(api.state())); }
  const api = {
    setScene, cut, toggle, setEnabled, setVolume, sfx,
    onChange(fn) { listeners.add(fn); fn(api.state()); return () => listeners.delete(fn); },
    state: () => ({ enabled, volume, scene, playing: enabled && !soundtrack.paused }),
  };

  api.bindControls = function () {
    if (controlsBound) return;
    controlsBound = true;
    YAC.$$('[data-audio-toggle]').forEach(btn => btn.addEventListener('click', toggle));
    YAC.$$('[data-audio-volume]').forEach((input) => {
      input.value = Math.round(volume * 100);
      input.addEventListener('input', () => setVolume(input.value / 100));
    });
    api.onChange((s) => {
      YAC.$$('[data-audio-toggle]').forEach((btn) => {
        const on = s.enabled;
        btn.setAttribute('aria-label', on ? 'Pause music' : 'Play music');
        btn.setAttribute('aria-pressed', String(on));
        btn.classList.toggle('is-on', on);
        const label = btn.querySelector('[data-audio-label]');
        if (label) label.textContent = on ? 'Sound on' : 'Sound off';
      });
    });
  };

  YAC.audio = api;
  api.bindControls();
})();
