/* ==========================================================================
   YOU ARE CURSED — core.js
   Shared helpers for both pages: DOM utils, safe storage, environment,
   text splitting (SplitType), the asset loader, art lookups and the toast.
   Classic script (no ES modules) so the site also runs from file://.
   ========================================================================== */
(function () {
  'use strict';
  const YAC = (window.YAC = window.YAC || {});

  /* ---------- DOM + maths ---------- */
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------- Storage: never throws (private mode / blocked storage) ---------- */
  const KEYS = {
    character: 'yac:selectedCharacter',
    sound: 'yac:sound',            // 'on' | 'off'
    volume: 'yac:volume',          // 0..1
    energy: 'yac:energy',          // cursed energy 0..100
    fingers: 'yac:fingers',        // JSON array of found finger ids
    exorcised: 'yac:exorcised',    // apparitions exorcised
    blackFlash: 'yac:blackFlashBest',
    domains: 'yac:domains',        // JSON array of expanded domains
    vow: 'yac:vow',
  };
  const store = {
    get(key, fallback = null) {
      try { const v = localStorage.getItem(key); return v === null ? fallback : v; } catch (e) { return fallback; }
    },
    set(key, value) { try { localStorage.setItem(key, String(value)); return true; } catch (e) { return false; } },
    json(key, fallback) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; } },
    setJSON(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; } },
    remove(key) { try { localStorage.removeItem(key); } catch (e) { /* ignore */ } },
  };

  /* ---------- Environment ---------- */
  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const env = {
    reducedMotion: mqReduce.matches,
    touch: window.matchMedia('(pointer: coarse)').matches || ('ontouchstart' in window && navigator.maxTouchPoints > 0),
    small: () => window.innerWidth < 768,
    webgl: (() => {
      try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
    })(),
  };
  const root = document.documentElement;
  root.classList.add('js');
  root.classList.toggle('reduce-motion', env.reducedMotion);
  root.classList.toggle('is-touch', env.touch);
  if (!env.webgl) root.classList.add('no-webgl');
  if (mqReduce.addEventListener) {
    mqReduce.addEventListener('change', (e) => { env.reducedMotion = e.matches; root.classList.toggle('reduce-motion', e.matches); });
  }

  /* ---------- Text splitting ----------
     Uses SplitType when present; otherwise a tiny fallback. The original text
     stays available to assistive tech through aria-label. */
  function split(el, types = 'chars') {
    if (!el) return [];
    if (el.dataset.split) return $$('.char, .word', el);
    const label = el.textContent.trim();
    el.dataset.split = types;
    if (window.SplitType) {
      const s = new window.SplitType(el, { types: types === 'words' ? 'words' : 'words,chars', tagName: 'span' });
      el.setAttribute('aria-label', label);
      (s.words || []).forEach((w) => w.setAttribute('aria-hidden', 'true'));
      return types === 'words' ? s.words : s.chars;
    }
    el.setAttribute('aria-label', label);
    el.textContent = '';
    const out = [];
    label.split(/(\s+)/).forEach((word) => {
      if (/^\s+$/.test(word)) { el.appendChild(document.createTextNode(' ')); return; }
      const w = document.createElement('span');
      w.className = 'word'; w.setAttribute('aria-hidden', 'true');
      if (types === 'words') { w.textContent = word; out.push(w); }
      else Array.from(word).forEach((ch) => { const c = document.createElement('span'); c.className = 'char'; c.textContent = ch; w.appendChild(c); out.push(c); });
      el.appendChild(w);
    });
    return out;
  }

  // Random glyphs that settle into the real text (decode effect)
  const NOISE = '呪術廻戦領域展開黒閃無量空処解捌釘影残穢帳#%&*+=<>/';
  function scramble(el, finalText, duration = 900) {
    return new Promise((resolve) => {
      if (env.reducedMotion) { el.textContent = finalText; resolve(); return; }
      const start = performance.now();
      const step = (now) => {
        const k = clamp((now - start) / duration, 0, 1);
        const settled = Math.floor(finalText.length * k);
        let out = finalText.slice(0, settled);
        for (let i = settled; i < finalText.length; i++) out += finalText[i] === ' ' ? ' ' : NOISE[(Math.random() * NOISE.length) | 0];
        el.textContent = out;
        if (k < 1) requestAnimationFrame(step); else resolve();
      };
      requestAnimationFrame(step);
    });
  }

  /* ---------- Asset loader with real progress ----------
     Each task is a promise; a failing asset resolves to null and never blocks. */
  function createLoader(onProgress) {
    const tasks = [];
    let done = 0;
    const track = (p) => {
      tasks.push(p);
      p.then(() => { done++; if (onProgress) onProgress(done / tasks.length, done, tasks.length); });
      return p;
    };
    return {
      image(src) {
        return track(new Promise((res) => {
          const img = new Image();
          img.decoding = 'async';
          img.onload = () => { (img.decode ? img.decode() : Promise.resolve()).catch(() => {}).then(() => res(img)); };
          img.onerror = () => res(null);
          img.src = src;
        }));
      },
      fonts() {
        if (!document.fonts || !document.fonts.ready) return track(Promise.resolve(null));
        return track(Promise.race([document.fonts.ready, wait(3000)]).then(() => true));
      },
      add(promise) { return track(Promise.resolve(promise).catch(() => null)); },
      all() { return Promise.all(tasks); },
    };
  }

  /* ---------- Official art (provided by the site owner) ----------
     js/art-manifest.js lists what exists. Small screens get the -sm file. */
  const ART = window.YAC_ART || { scenes: {}, characters: {} };
  function artSrc(entry, preferSmall) {
    if (!entry) return null;
    if (entry.ext) return entry.src + "." + entry.ext;
    const small = preferSmall === undefined ? (window.innerWidth < 760 || (window.devicePixelRatio || 1) < 1.5 && window.innerWidth < 1100) : preferSmall;
    return entry.src + (small ? '-sm' : '') + '.webp';
  }
  const sceneArt = (key, small) => artSrc(ART.scenes[key], small);
  const characterArt = (id) => ART.characters[id] || null;

  /* Image with a typographic fallback: host gets .is-fallback on error. */
  function bindImageFallback(img) {
    const host = img.closest('[data-fallback-host]') || img.parentElement;
    const fail = () => { host.classList.add('is-fallback'); img.hidden = true; };
    img.addEventListener('error', fail);
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) fail();
  }

  /* ---------- Characters ---------- */
  const getCharacter = (id) => (YAC.CHARACTERS || []).find((c) => c.id === id) || null;
  function selectCharacter(id) {
    if (!getCharacter(id)) return false;
    return store.set(KEYS.character, id);
  }

  /* ---------- Cursed energy (shared progression) ---------- */
  const energyListeners = new Set();
  const energy = {
    get: () => clamp(parseInt(store.get(KEYS.energy, '0'), 10) || 0, 0, 100),
    add(n, reason) {
      const v = clamp(energy.get() + n, 0, 100);
      store.set(KEYS.energy, v);
      energyListeners.forEach((fn) => fn(v, n, reason));
      return v;
    },
    set(v) { store.set(KEYS.energy, clamp(v, 0, 100)); energyListeners.forEach((fn) => fn(energy.get(), 0)); },
    onChange(fn) { energyListeners.add(fn); fn(energy.get(), 0); },
  };

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(msg, tone = '') {
    let el = $('#toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast'; el.className = 'toast';
      el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.innerHTML = msg;
    el.dataset.tone = tone;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-on'), 3400);
  }

  Object.assign(YAC, {
    $, $$, clamp, lerp, rand, pick, esc, wait, store, KEYS, env, split, scramble,
    createLoader, ART, sceneArt, characterArt, bindImageFallback, getCharacter, selectCharacter, energy, toast,
  });
})();
