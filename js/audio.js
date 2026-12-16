/* ==========================================================================
   YOU ARE CURSED — audio.js
   One audio system for the whole site, built on Howler.js.
   - Music: the soundtrack files listed in SOUNDTRACK (assets/audio/music/).
     These are supplied by the site owner. If none exist, the site simply has
     no music: nothing synthesized pretends to be the soundtrack.
   - Ambience (rain, wind, city rumble, cursed drone) and interface effects
     are sound design, synthesized live on Howler's AudioContext and routed
     through Howler.masterGain, so ONE mute/volume control rules everything.
   - Audio never starts before a user gesture. Mute choice is remembered.
   ========================================================================== */
(function () {
  'use strict';
  const YAC = window.YAC;
  const { store, KEYS, clamp } = YAC;

  /* Music files are listed in js/audio-manifest.js (window.YAC_MUSIC).
     The first file that loads becomes the soundtrack (looped, crossfaded).
     An empty list means no music and no network requests. */
  const SOUNDTRACK = (window.YAC_MUSIC || []).slice();
  const SCENES = {
    //            rain  city  drone music  wind   filterHz  (target mix levels, 0..1)
    gate:      [0.00, 0.00, 0.25, 0.00, 0.10,  420],
    tokyo:     [0.55, 0.40, 0.25, 0.55, 0.05, 900],
    anomaly:   [0.00, 0.00, 0.60, 0.00, 0.00, 260],
    energy:    [0.25, 0.10, 0.55, 0.45, 0.15, 620],
    high:      [0.10, 0.00, 0.30, 0.55, 0.40, 1400],
    characters:[0.05, 0.00, 0.35, 0.50, 0.25, 1100],
    techniques:[0.00, 0.00, 0.40, 0.40, 0.15, 900],
    domain:    [0.00, 0.00, 0.90, 0.30, 0.30, 520],
    finale:    [0.30, 0.15, 0.50, 0.35, 0.20, 700],
    character: [0.00, 0.00, 0.45, 0.50, 0.15, 900],
  };

  let ctx = null;        // Howler.ctx
  let out = null;        // our bus -> Howler.masterGain
  let layers = null;     // synthesized ambience layers
  let soundtrack = null; // Howl or null
  let musicMissing = false;
  let started = false;
  const positionKey = 'yac:music-position';
  let restored = false;
  function savePosition() {
    if (soundtrack && restored && soundtrack.state() === 'loaded') {
      const t = soundtrack.seek();
      if (typeof t === 'number' && Number.isFinite(t)) store.set(positionKey, String(t));
    }
  }
  window.addEventListener('pagehide', savePosition);
  document.addEventListener('visibilitychange', () => { if (document.hidden) savePosition(); });
  let enabled = store.get(KEYS.sound, 'on') !== 'off';
  let volume = clamp(parseFloat(store.get(KEYS.volume, '0.7')) || 0.7, 0, 1);
  let scene = 'gate';
  let ducked = false;
  const listeners = new Set();

  const now = () => (ctx ? ctx.currentTime : 0);
  function ramp(param, value, time = 1.2) {
    if (param && param.gain) param = param.gain; // accept a GainNode too
    if (!param || !param.cancelScheduledValues) return;
    const t = now();
    param.cancelScheduledValues(t);
    param.setValueAtTime(param.value, t);
    param.linearRampToValueAtTime(value, t + time);
  }

  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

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

  function loopNoise(color, filterType, freq, q) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(4, color);
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = filterType; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(f).connect(g).connect(out);
    src.start();
    return { src, f, g };
  }

  function buildLayers() {
    // Rain: band-passed white noise + a high "hiss" for drops
    const rain = loopNoise('white', 'bandpass', 2600, 0.6);
    // City: brown noise rumble, low-passed (traffic, distance)
    const city = loopNoise('brown', 'lowpass', 300, 0.7);
    // Wind for Jujutsu High (mountain air)
    const wind = loopNoise('brown', 'bandpass', 520, 1.8);
    const windLfo = ctx.createOscillator(); const windDepth = ctx.createGain();
    windLfo.frequency.value = 0.09; windDepth.gain.value = 260;
    windLfo.connect(windDepth).connect(wind.f.frequency); windLfo.start();

    // Cursed drone: detuned low oscillators through a breathing low-pass
    const droneF = ctx.createBiquadFilter(); droneF.type = 'lowpass'; droneF.frequency.value = 420; droneF.Q.value = 6;
    const droneG = ctx.createGain(); droneG.gain.value = 0;
    droneF.connect(droneG).connect(out);
    [[41.2, 'sawtooth', 0.16, -6], [61.7, 'triangle', 0.14, 4], [82.4, 'sawtooth', 0.05, 9], [123.5, 'sine', 0.05, -3]].forEach(([f, type, gain, det]) => {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = type; o.frequency.value = f; o.detune.value = det; g.gain.value = gain;
      o.connect(g).connect(droneF); o.start();
    });
    const lfo = ctx.createOscillator(); const lfoG = ctx.createGain();
    lfo.frequency.value = 0.06; lfoG.gain.value = 160;
    lfo.connect(lfoG).connect(droneF.frequency); lfo.start();

    layers = { rain, city, wind, drone: { f: droneF, g: droneG } };
  }

  function loadSoundtrack(i = 0) {
    if (i >= SOUNDTRACK.length) { soundtrack = null; musicMissing = true; emit(); return; }
    const h = new Howl({
      src: [SOUNDTRACK[i]], loop: true, volume: 0, preload: true,
      onload: () => { soundtrack = h; musicMissing = false; applyScene(); if (enabled && !h.playing()) h.play(); emit(); },
      onplay: (id) => { if (!restored) { restored = true; const t = Number(store.get(positionKey, '0')); if (Number.isFinite(t) && t > 0 && h.duration() > 0) h.seek(t % h.duration(), id); } emit(); },
      onpause: emit,
      onstop: emit,
      onplayerror: () => { emit(); },
      onloaderror: () => { h.unload(); loadSoundtrack(i + 1); },
    });
  }

  function applyScene(time = 1.6) {
    if (soundtrack && soundtrack.state() === 'loaded') soundtrack.volume(0.65);
  }

  /* ---------- Public API ---------- */
  function start() {
    if (typeof Howl === 'undefined') return false;
    Howler.volume(enabled ? volume : 0);
    if (!ctx) {
      ctx = Howler.ctx;
      if (!ctx) return false;
      out = ctx.createGain(); out.gain.value = 1;
      out.connect(Howler.masterGain);
      // No ambient loops: keep the soundtrack uninterrupted.
      loadSoundtrack();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    started = true;
    if (enabled && soundtrack && soundtrack.state() === 'loaded' && !soundtrack.playing()) soundtrack.play();
    applyScene(2.5);
    emit();
    return true;
  }

  function setScene(name, time) {
    if (scene === name) return;
    scene = name;
    applyScene(time);
  }

  // Briefly cut everything (used by the "Something is wrong" freeze)
  function cut(on) {
    ducked = false;
  }

  function setEnabled(on) {
    enabled = !!on;
    store.set(KEYS.sound, enabled ? 'on' : 'off');
    if (enabled) start();
    if (typeof Howler !== 'undefined') {
      const target = enabled ? volume : 0;
      if (ctx) { ramp(Howler.masterGain.gain, target, 0.4); } else Howler.volume(target);
    }
    emit();
  }
  function toggle() { setEnabled(!enabled); }
  function setVolume(v) {
    volume = clamp(v, 0, 1);
    store.set(KEYS.volume, volume.toFixed(2));
    if (enabled && typeof Howler !== 'undefined' && ctx) ramp(Howler.masterGain.gain, volume, 0.15);
    emit();
  }

  /* ---------- Sound effects (all synthesized) ---------- */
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
      // rising cluster, then a sub drop
      [0, 3, 7, 10, 14].forEach((st, i) => {
        const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = 'sawtooth';
        o.frequency.setValueAtTime(mtof(33 + st), t); o.frequency.exponentialRampToValueAtTime(mtof(45 + st), t + 2.4);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.06, t + 2.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.4);
        const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(4000, t + 2.4);
        o.connect(f).connect(g).connect(out); o.start(t + i * 0.02); o.stop(t + 3.5);
      });
      setTimeout(() => SFX.impact(1.4), 2300);
    },
  };
  function sfx(name, ...args) {
    if (!started || !enabled || !ctx || !SFX[name] || name !== "domain") return;
    try { SFX[name](...args); } catch (e) { /* audio must never break the page */ }
  }

  function emit() { listeners.forEach((fn) => fn(api.state())); }
  const api = {
    start, setScene, cut, toggle, setEnabled, setVolume, sfx,
    onChange(fn) { listeners.add(fn); fn(api.state()); return () => listeners.delete(fn); },
    state: () => ({ started, enabled, volume, scene, playing: !!(soundtrack && soundtrack.playing() && ctx && ctx.state === 'running'), music: soundtrack ? 'soundtrack' : musicMissing ? 'missing' : 'loading' }),
  };

  /* Wire every [data-audio-toggle] button and [data-audio-volume] slider. */
  api.bindControls = function () {
    YAC.$$('[data-audio-toggle]').forEach((btn) => btn.addEventListener('click', () => { if (!enabled || !api.state().playing) setEnabled(true); else toggle(); }));
    YAC.$$('[data-audio-volume]').forEach((input) => {
      input.value = Math.round(volume * 100);
      input.addEventListener('input', () => setVolume(input.value / 100));
    });
    api.onChange((s) => {
      YAC.$$('[data-audio-toggle]').forEach((btn) => {
        const on = s.playing && s.enabled;
        btn.setAttribute('aria-pressed', String(on));
        btn.classList.toggle('is-on', on);
        const label = btn.querySelector('[data-audio-label]');
        if (label) label.textContent = on ? 'Sound on' : 'Sound off';
      });
    });
  };

  function unlockMusic(event) {
    if (event.target && event.target.closest && event.target.closest('[data-audio-toggle]')) return;
    if (enabled && !api.state().playing) start();
  }
  window.addEventListener('pointerdown', unlockMusic);
  window.addEventListener('keydown', unlockMusic);
  YAC.audio = api;
})();
