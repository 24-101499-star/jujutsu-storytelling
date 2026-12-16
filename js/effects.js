/* ==========================================================================
   YOU ARE CURSED — effects.js
   DOM-side effects shared by both pages:
   - cursed cursor (ring + core + trail), contextual labels
   - "The world stops for you": hold SPACE (or long-press the HUD button)
     to freeze time. Frozen, hidden residuals and Sukuna's fingers appear.
   - DOM glitch (RGB split text, slice jitter) synced with the WebGL post
   - film grain layer (generated once into a tiny tile)
   ========================================================================== */
(function () {
  'use strict';
  const YAC = window.YAC;
  const { $, $$, env, clamp } = YAC;

  /* ---------- Grain: a 128px noise tile generated at runtime ---------- */
  function initGrain() {
    const layer = $('.grain');
    if (!layer) return;
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(128, 128);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = (Math.random() * 255) | 0;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 22;
    }
    ctx.putImageData(img, 0, 0);
    layer.style.backgroundImage = `url(${c.toDataURL()})`;
  }

  /* ---------- Cursor ---------- */
  const cursor = { x: innerWidth / 2, y: innerHeight / 2, rx: innerWidth / 2, ry: innerHeight / 2, el: null, ring: null, label: null };
  function initCursor() {
    if (env.touch) return;
    const el = document.createElement('div');
    el.className = 'cursor';
    el.setAttribute('aria-hidden', 'true');
    // Sukuna's finger, cut from the Season 1 teaser visual supplied by the site owner
    el.innerHTML = '<span class="cursor__ring"></span><img class="cursor__finger" src="assets/images/cursor/sukuna-finger-120.png" alt="" width="120" height="120" draggable="false"><span class="cursor__label"></span>';
    document.body.appendChild(el);
    cursor.el = el; cursor.ring = el.querySelector('.cursor__ring'); cursor.label = el.querySelector('.cursor__label');
    document.documentElement.classList.add('has-cursor');
    window.addEventListener('pointermove', (e) => { cursor.x = e.clientX; cursor.y = e.clientY; }, { passive: true });
    document.addEventListener('pointerdown', () => el.classList.add('is-down'));
    document.addEventListener('pointerup', () => el.classList.remove('is-down'));
    document.addEventListener('pointerover', (e) => {
      const t = e.target.closest('[data-cursor], a, button, area, input, select, [role="button"]');
      el.classList.toggle('is-hover', !!t);
      const label = t && t.getAttribute('data-cursor');
      cursor.label.textContent = label || '';
      el.classList.toggle('has-label', !!label);
    });
    document.addEventListener('pointerleave', () => el.classList.add('is-hidden'));
    document.addEventListener('pointerenter', () => el.classList.remove('is-hidden'));
    const tick = () => {
      cursor.rx += (cursor.x - cursor.rx) * 0.2;
      cursor.ry += (cursor.y - cursor.ry) * 0.2;
      el.style.transform = `translate3d(${cursor.x}px, ${cursor.y}px, 0)`;
      cursor.ring.style.transform = `translate3d(${cursor.rx - cursor.x}px, ${cursor.ry - cursor.y}px, 0)`;
      // the finger leans into the direction of travel
      const lean = Math.max(-18, Math.min(18, (cursor.x - cursor.rx) * 0.35));
      el.style.setProperty('--lean', lean.toFixed(1) + 'deg');
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ---------- Time stop ---------- */
  const freezeListeners = new Set();
  let frozen = false, freezeHint = false;
  function setFrozen(on, source) {
    if (on === frozen) return;
    frozen = on;
    document.documentElement.classList.toggle('is-frozen', on);
    if (YAC.world && YAC.world.ready) YAC.world.rig.freeze = on ? 1 : 0;
    if (YAC.audio) YAC.audio.cut(on);
    if (on && YAC.audio) YAC.audio.sfx('heartbeat');
    $$('[data-freeze-toggle]').forEach((b) => b.setAttribute('aria-pressed', String(on)));
    freezeListeners.forEach((fn) => fn(on, source));
    if (on && !freezeHint && !['episodes','sorcerers'].includes(document.documentElement.dataset.scene)) {
      freezeHint = true;
      YAC.toast('<b>Time stopped.</b> Look closely: residuals and hidden fingers only show while the world is frozen.');
    }
  }
  function initTimeStop() {
    const typing = (e) => /input|textarea|select/i.test(e.target.tagName) || e.target.isContentEditable;
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'Space' || e.target.closest?.('dialog, #episodes button, #sorcerers button, #home button, #home a, .topbar button') || typing(e) || e.repeat) return;
      if (document.documentElement.classList.contains('gate-open')) return;
      e.preventDefault();
      setFrozen(true, 'key');
    });
    window.addEventListener('keyup', (e) => { if (e.code === 'Space') setFrozen(false, 'key'); });
    window.addEventListener('blur', () => setFrozen(false, 'blur'));
    // HUD button: press-and-hold on touch, toggle on click for keyboards
    $$('[data-freeze-toggle]').forEach((btn) => {
      let held = false, timer;
      btn.addEventListener('pointerdown', (e) => { held = false; timer = setTimeout(() => { held = true; setFrozen(true, 'hold'); }, 160); btn.setPointerCapture && btn.setPointerCapture(e.pointerId); });
      const end = () => { clearTimeout(timer); if (held) setFrozen(false, 'hold'); };
      btn.addEventListener('pointerup', end);
      btn.addEventListener('pointercancel', end);
      btn.addEventListener('click', (e) => { if (held) { e.preventDefault(); held = false; return; } setFrozen(!frozen, 'click'); });
    });
  }

  /* ---------- DOM glitch ---------- */
  function glitch(duration = 600, el = document.body) {
    if (env.reducedMotion) return;
    el.classList.add('is-glitching');
    clearTimeout(el._glitchTimer);
    el._glitchTimer = setTimeout(() => el.classList.remove('is-glitching'), duration);
    if (YAC.world && YAC.world.ready) YAC.world.pulse('glitch');
    if (YAC.audio) YAC.audio.sfx('glitch');
  }

  /* Glitch text: data-glitch-text elements get layered RGB copies via CSS */
  function prepareGlitchText(root = document) {
    $$('[data-glitch-text]', root).forEach((el) => { if (!el.dataset.text) el.dataset.text = el.textContent.trim(); });
  }

  /* ---------- Magnetic hover for buttons (desktop) ---------- */
  function initMagnetic() {
    if (env.touch || env.reducedMotion) return;
    $$('[data-magnetic]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) / r.width;
        const y = (e.clientY - r.top - r.height / 2) / r.height;
        el.style.transform = `translate(${x * 10}px, ${y * 8}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  YAC.effects = {
    init() { initGrain(); initCursor(); initTimeStop(); prepareGlitchText(); initMagnetic(); },
    glitch, prepareGlitchText, setFrozen,
    get frozen() { return frozen; },
    onFreeze(fn) { freezeListeners.add(fn); },
    cursor,
  };
})();
