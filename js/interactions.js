/* ==========================================================================
   YOU ARE CURSED — interactions.js
   Gameplay that is not tied to one technique:
   - Stage helper: DPR-aware canvases that only animate while on screen
   - Cursed energy field (残穢 residuals): reveal, absorb, drag, channel
   - Image map: responsive <map>/<area> + dossier panel + highlight layer
   - Random elements: roaming Fly Heads and the sealed cursed-object box
   - Sukuna's fingers hidden across both pages + HUD meters
   ========================================================================== */
(function () {
  'use strict';
  const YAC = window.YAC;
  const { $, $$, clamp, rand, pick, esc, store, KEYS, env, energy } = YAC;
  const sfx = (n, ...a) => YAC.audio && YAC.audio.sfx(n, ...a);

  /* ---------- Stage: a canvas that sizes itself and sleeps off-screen ---------- */
  function Stage(canvas, { onFrame, onResize, dprCap = 2 } = {}) {
    const ctx = canvas.getContext('2d');
    const st = { canvas, ctx, w: 0, h: 0, dpr: 1, visible: false, raf: 0, t: 0, last: 0 };
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      st.dpr = Math.min(window.devicePixelRatio || 1, dprCap, YAC.perf ? YAC.perf.dpr() + 0.25 : 2);
      st.w = Math.max(1, r.width); st.h = Math.max(1, r.height);
      canvas.width = Math.round(st.w * st.dpr); canvas.height = Math.round(st.h * st.dpr);
      ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
      onResize && onResize(st);
    };
    const frame = (now) => {
      if (!st.visible) return;
      st.raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - (st.last || now)) / 1000);
      st.last = now;
      if (!(YAC.effects && YAC.effects.frozen)) st.t += dt;
      onFrame(st, dt, YAC.effects && YAC.effects.frozen);
    };
    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(([e]) => {
      st.visible = e.isIntersecting;
      if (st.visible) { st.last = 0; cancelAnimationFrame(st.raf); st.raf = requestAnimationFrame(frame); }
    }, { rootMargin: '80px' }).observe(canvas);
    resize();
    st.point = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    return st;
  }

  /* ======================================================================
     CURSED ENERGY FIELD — residuals hidden in the dark
     ====================================================================== */
  function initEnergyField() {
    const canvas = $('#energyCanvas');
    if (!canvas) return;
    const count = YAC.perf ? YAC.perf.settings.energy : 260;
    const parts = [];
    const pointer = { x: -999, y: -999, down: false, inside: false };
    let absorbed = 0, revealed = false, channelling = 0;
    const core = { x: 0, y: 0, r: 46, pulse: 0 };
    const status = $('#energyStatus');
    const goal = 18;

    const st = Stage(canvas, {
      onResize(s) {
        core.x = s.w * 0.5; core.y = s.h * 0.55; core.r = Math.min(s.w, s.h) * 0.07 + 22;
        if (!parts.length) for (let i = 0; i < count; i++) parts.push(spawn(s, true));
      },
      onFrame(s, dt, frozen) {
        const { ctx, w, h } = s;
        ctx.clearRect(0, 0, w, h);
        const lightR = env.touch ? 120 : 150;
        // core ring: where dragged energy is channelled
        core.pulse = Math.max(0, core.pulse - dt * 1.5);
        ctx.save();
        ctx.translate(core.x, core.y);
        ctx.rotate(s.t * 0.3);
        ctx.strokeStyle = `rgba(170, 145, 230, ${0.25 + core.pulse * 0.6})`;
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 10]);
        ctx.beginPath(); ctx.arc(0, 0, core.r + core.pulse * 30, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        let held = 0;
        for (const p of parts) {
          if (!frozen) {
            const dx = pointer.x - p.x, dy = pointer.y - p.y, d = Math.hypot(dx, dy) || 1;
            if (pointer.down && d < 190) { p.vx += (dx / d) * 260 * dt; p.vy += (dy / d) * 260 * dt; p.held = true; }
            else p.held = false;
            p.vx += Math.sin(s.t * 0.6 + p.seed * 9) * 4 * dt; p.vy += Math.cos(s.t * 0.5 + p.seed * 7) * 4 * dt - 2 * dt;
            p.vx *= 0.96; p.vy *= 0.96;
            p.x += p.vx * dt; p.y += p.vy * dt;
            if (p.y < -20 || p.x < -20 || p.x > w + 20 || p.y > h + 20) Object.assign(p, spawn(s));
          }
          if (p.held) held++;
          const ld = Math.hypot(pointer.x - p.x, pointer.y - p.y);
          // visible near the light, or everywhere while time is frozen
          const vis = frozen ? 0.9 : clamp(1 - ld / lightR, 0, 1) + (p.held ? 0.6 : 0);
          if (vis <= 0.01) continue;
          const r = p.size * (p.node ? 2.4 : 1);
          ctx.fillStyle = p.node ? `rgba(226, 27, 53, ${0.95 * vis})` : `rgba(${p.seed > 0.5 ? '200, 180, 245' : '232, 227, 218'}, ${0.75 * vis})`;
          ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
          if (p.node) {
            ctx.strokeStyle = `rgba(226, 27, 53, ${0.55 * vis})`;
            ctx.beginPath(); ctx.arc(p.x, p.y, r + 5 + Math.sin(s.t * 5 + p.seed * 10) * 2, 0, Math.PI * 2); ctx.stroke();
          }
        }
        // channel dragged energy into the core
        const dCore = Math.hypot(pointer.x - core.x, pointer.y - core.y);
        if (pointer.down && held > 6 && dCore < core.r * 1.4) {
          channelling += dt;
          if (channelling > 0.45) { channelling = 0; channel(held); }
        } else channelling = 0;
        // pointer light ring
        if (pointer.inside && !frozen) {
          ctx.strokeStyle = 'rgba(155,130,207,0.22)';
          ctx.beginPath(); ctx.arc(pointer.x, pointer.y, lightR, 0, Math.PI * 2); ctx.stroke();
        }
      },
    });

    function spawn(s, anywhere) {
      return {
        x: rand(0, s.w), y: anywhere ? rand(0, s.h) : s.h + 10, vx: 0, vy: 0,
        size: rand(0.8, 2.2), seed: Math.random(), node: Math.random() < 0.06, held: false,
      };
    }
    function absorb(p) {
      Object.assign(p, spawn(st));
      absorbed++;
      sfx('energy');
      energy.add(1, 'residual');
      progress();
    }
    function channel(n) {
      core.pulse = 1;
      parts.forEach((p) => { if (p.held) { Object.assign(p, spawn(st)); } });
      absorbed += Math.min(6, Math.round(n / 4));
      energy.add(4, 'channel');
      sfx('burst');
      if (YAC.world && YAC.world.ready) YAC.world.pulse('flash');
      progress();
    }
    function progress() {
      if (status) status.textContent = `${Math.min(absorbed, goal)} / ${goal} residuals absorbed`;
      if (!revealed && absorbed >= goal) {
        revealed = true;
        $('#energySecret') && $('#energySecret').classList.add('is-revealed');
        YAC.toast('<b>呪力 · Cursed energy</b> unlocked: it flows from negative emotion, and now it flows through you.');
        sfx('impact', 0.6);
      }
    }

    canvas.addEventListener('pointermove', (e) => { const p = st.point(e); pointer.x = p.x; pointer.y = p.y; pointer.inside = true; });
    canvas.addEventListener('pointerleave', () => { pointer.inside = false; pointer.down = false; pointer.x = pointer.y = -999; });
    canvas.addEventListener('pointerdown', (e) => {
      const p = st.point(e);
      pointer.x = p.x; pointer.y = p.y; pointer.down = true; pointer.inside = true;
      canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
      // click: absorb residual nodes under the pointer
      parts.forEach((q) => { if (q.node && Math.hypot(q.x - p.x, q.y - p.y) < 22) absorb(q); });
    });
    const up = () => { pointer.down = false; };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    // keyboard: Enter/Space on the canvas channels whatever is nearby
    canvas.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); parts.slice(0, 8).forEach(absorb); }
    });
    progress();
  }

  /* ======================================================================
     IMAGE MAP — story locations (responsive <area> coordinates)
     ====================================================================== */
  function initImageMap() {
    const img = $('#missionMapImg');
    const map = $('#missionMap');
    if (!img || !map) return;
    const layer = $('#missionMapLayer');
    const panel = $('#missionDossier');
    // Build <area> hotspots, highlight marks and touch-friendly chips from the
    // generated map data (same projection as the image) + the location text.
    const MAPD = window.YAC_MAP || { areas: [] };
    map.innerHTML = MAPD.areas.map((a) => {
      const loc = YAC.LOCATIONS.find((l) => l.id === a.id);
      return loc ? `<area shape="${a.shape}" coords="${a.coords.join(',')}" href="#loc-${a.id}" data-id="${a.id}" alt="${esc(loc.name)}, ${esc(loc.place)}" data-cursor="${esc(loc.kanji)}">` : '';
    }).join('');
    if (layer) {
      layer.innerHTML = MAPD.areas.map((a) => {
        const [x, y, r] = a.coords;
        return `<g class="map-mark" data-id="${a.id}"><circle cx="${x}" cy="${y}" r="${r}"/><circle class="map-mark__pulse" cx="${x}" cy="${y}" r="${r}"/><circle class="map-mark__dot" cx="${x}" cy="${y}" r="5"/></g>`;
      }).join('');
    }
    const chips = $('.loc-chips');
    if (chips) chips.innerHTML = YAC.LOCATIONS.map((l) => `<li><button type="button" data-location="${l.id}"><span lang="ja">${esc(l.kanji)}</span> ${esc(l.name)}</button></li>`).join('');
    const areas = $$('area', map);
    const natW = parseInt(img.getAttribute('width'), 10), natH = parseInt(img.getAttribute('height'), 10);
    areas.forEach((a) => { a.dataset.coords = a.getAttribute('coords'); });

    function rescale() {
      const w = img.clientWidth, h = img.clientHeight;
      if (!w) return;
      const sx = w / natW, sy = h / natH;
      areas.forEach((a) => {
        const c = a.dataset.coords.split(',').map(Number);
        const scaled = c.map((v, i) => Math.round(a.shape === 'circle' && i === 2 ? v * Math.min(sx, sy) : v * (i % 2 ? sy : sx)));
        a.setAttribute('coords', scaled.join(','));
      });
      if (layer) {
        layer.setAttribute('viewBox', `0 0 ${natW} ${natH}`);
      }
    }
    new ResizeObserver(rescale).observe(img);
    img.addEventListener('load', rescale);
    rescale();

    function open(id, focusPanel) {
      const loc = YAC.LOCATIONS.find((l) => l.id === id);
      if (!loc || !panel) return;
      $$('.map-mark', layer).forEach((m) => m.classList.toggle('is-active', m.dataset.id === id));
      panel.innerHTML = `
        <p class="dossier__eyebrow"><span lang="ja">${esc(loc.kanji)}</span> · ${esc(loc.arc)}</p>
        <h4 class="dossier__title">${esc(loc.name)}</h4>
        <p class="dossier__place">${esc(loc.place)}${loc.fictional ? ' <em>(fictional location)</em>' : ''}</p>
        <p class="dossier__text">${esc(loc.text)}</p>`;
      panel.classList.remove('is-in'); void panel.offsetWidth; panel.classList.add('is-in');
      sfx('tick');
      if (focusPanel) panel.focus();
    }
    areas.forEach((a) => {
      a.addEventListener('click', (e) => { e.preventDefault(); open(a.dataset.id, e.detail === 0); });
      a.addEventListener('mouseenter', () => { $$('.map-mark', layer).forEach((m) => m.classList.toggle('is-hover', m.dataset.id === a.dataset.id)); });
      a.addEventListener('mouseleave', () => { $$('.map-mark', layer).forEach((m) => m.classList.remove('is-hover')); });
      a.addEventListener('focus', () => { $$('.map-mark', layer).forEach((m) => m.classList.toggle('is-hover', m.dataset.id === a.dataset.id)); });
    });
    // Location chips (accessible duplicates of the hotspots)
    $$('[data-location]').forEach((b) => b.addEventListener('click', () => open(b.dataset.location)));
    open('tokyo-high');
  }

  /* ======================================================================
     RANDOM ELEMENT 1 — Fly Heads (蠅頭) wander in. Exorcise them.
     ====================================================================== */
  function initApparitions() {
    const host = $('#apparitions');
    if (!host) return;
    let timer = 0, active = null, enabled = false;
    let exorcised = parseInt(store.get(KEYS.exorcised, '0'), 10) || 0;
    const schedule = () => { clearTimeout(timer); timer = setTimeout(spawn, rand(16000, 34000)); };
    function spawn() {
      if (!enabled || document.hidden || active || document.documentElement.classList.contains('in-domain')) { schedule(); return; }
      const kind = Math.random() < 0.8 ? YAC.APPARITIONS[0] : pick(YAC.APPARITIONS);
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'apparition';
      el.setAttribute('aria-label', `Exorcise the ${kind.name} (${kind.grade})`);
      el.dataset.cursor = 'Exorcise';
      el.innerHTML = `<span class="apparition__glyph" lang="ja" aria-hidden="true">${kind.glyph}</span><span class="apparition__tag">${esc(kind.grade)}</span>`;
      const x = rand(8, 82), y = rand(18, 78);
      el.style.left = x + 'vw'; el.style.top = y + 'vh';
      el.style.setProperty('--dx', rand(-12, 12) + 'vw');
      el.style.setProperty('--dy', rand(-8, 8) + 'vh');
      el.addEventListener('click', () => {
        exorcised++;
        store.set(KEYS.exorcised, exorcised);
        energy.add(3, 'exorcise');
        sfx('slash');
        el.classList.add('is-exorcised');
        YAC.toast(`<b>${esc(kind.name)}</b> <span lang="ja">${esc(kind.jp)}</span> exorcised. ${esc(kind.text)} <span class="toast__count">Exorcised: ${exorcised}</span>`);
        setTimeout(() => el.remove(), 600);
        active = null; schedule();
      });
      host.appendChild(el);
      active = el;
      sfx('glitch');
      setTimeout(() => { if (active === el) { el.classList.add('is-gone'); setTimeout(() => el.remove(), 800); active = null; schedule(); } }, 9000);
    }
    YAC.apparitions = { enable() { enabled = true; schedule(); }, disable() { enabled = false; clearTimeout(timer); }, spawn };
  }

  /* ======================================================================
     RANDOM ELEMENT 2 — the sealed box: draw a canonical cursed object
     ====================================================================== */
  function initSealedBox() {
    const btn = $('#sealedBoxBtn');
    const out = $('#sealedBoxOut');
    if (!btn || !out) return;
    let lastIndex = -1;
    btn.addEventListener('click', async () => {
      let i;
      do { i = Math.floor(Math.random() * YAC.CURSED_OBJECTS.length); } while (i === lastIndex && YAC.CURSED_OBJECTS.length > 1);
      lastIndex = i;
      const o = YAC.CURSED_OBJECTS[i];
      btn.disabled = true;
      out.classList.remove('is-open');
      sfx('glitch');
      out.innerHTML = '<p class="box__grade">Breaking the seal…</p><h4 class="box__name"></h4>';
      await YAC.scramble($('.box__name', out), o.name, 700);
      out.innerHTML = `
        <p class="box__grade">${esc(o.grade)}</p>
        <h4 class="box__name">${esc(o.name)} <span lang="ja">${esc(o.jp)}</span></h4>
        <p class="box__text">${esc(o.text)}</p>`;
      out.classList.add('is-open');
      sfx('impact', 0.4);
      btn.disabled = false;
      btn.querySelector('span').textContent = 'Open another box';
    });
  }

  /* ======================================================================
     SUKUNA'S FINGERS — hidden seals, clearest while time is frozen
     ====================================================================== */
  const TOTAL_FINGERS = 6;
  function foundFingers() { return store.json(KEYS.fingers, []).filter((x) => typeof x === 'string'); }
  function initFingers() {
    const update = () => {
      const n = foundFingers().length;
      $$('[data-finger-count]').forEach((el) => { el.textContent = `${n}/${TOTAL_FINGERS}`; });
      $$('[data-finger]').forEach((el) => el.classList.toggle('is-found', foundFingers().includes(el.dataset.finger)));
    };
    $$('[data-finger]').forEach((el) => {
      el.setAttribute('aria-label', 'A sealed finger of Ryomen Sukuna. Collect it.');
      el.dataset.cursor = '指';
      el.addEventListener('click', () => {
        const list = foundFingers();
        if (list.includes(el.dataset.finger)) { YAC.toast('You already sealed this finger.'); return; }
        list.push(el.dataset.finger);
        store.setJSON(KEYS.fingers, list);
        energy.add(6, 'finger');
        sfx('impact', 0.8);
        if (YAC.effects) YAC.effects.glitch(400);
        const n = list.length;
        YAC.toast(n >= TOTAL_FINGERS
          ? '<b>All six hidden fingers found.</b> Sukuna’s twenty fingers are Special Grade cursed objects… and you just carried six. Malevolent Shrine now expands at full force.'
          : `<b>Sukuna’s finger</b> <span lang="ja">両面宿儺の指</span> sealed · ${n}/${TOTAL_FINGERS} hidden in this site (twenty exist).`);
        update();
      });
    });
    update();
  }

  /* ======================================================================
     HUD — cursed energy meter + sorcerer grade
     ====================================================================== */
  const GRADES = [
    [0, 'Non-sorcerer', '一般人'], [15, 'Grade 4', '四級'], [35, 'Grade 3', '三級'], [55, 'Grade 2', '二級'],
    [75, 'Grade 1', '一級'], [95, 'Special Grade', '特級'],
  ];
  function gradeFor(v) { let g = GRADES[0]; GRADES.forEach((x) => { if (v >= x[0]) g = x; }); return { name: g[1], jp: g[2] }; }
  function initHUD() {
    energy.onChange((v, delta) => {
      $$('[data-energy-value]').forEach((el) => { el.textContent = v; });
      $$('[data-energy-bar]').forEach((el) => { el.style.setProperty('--v', v / 100); });
      const g = gradeFor(v);
      $$('[data-grade]').forEach((el) => { el.textContent = g.name; });
      $$('[data-grade-jp]').forEach((el) => { el.textContent = g.jp; });
      if (delta > 0) $$('.hud-energy').forEach((el) => { el.classList.remove('is-gain'); void el.offsetWidth; el.classList.add('is-gain'); });
    });
  }

  YAC.interactions = {
    Stage, gradeFor, foundFingers, TOTAL_FINGERS,
    init() { initHUD(); initEnergyField(); initImageMap(); initApparitions(); initSealedBox(); initFingers(); },
    initCharacterPage() { initHUD(); initFingers(); },
  };
})();
