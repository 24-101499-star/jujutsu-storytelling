/* ==========================================================================
   YOU ARE CURSED — techniques.js
   Original interactions built on canonical cursed techniques.
   Everything is drawn as abstract energy, light and typography: no
   character, shikigami or prop artwork is recreated here.
     gojo    Infinity (things slow and never arrive) · Blue · Red · Hollow Purple
     sukuna  Dismantle (drag slashes) · Cleave (hold: adapts to toughness)
     megumi  Ten Shadows: summon the ten shikigami by name from the shadow
     yuji    Black Flash timing · Divergent Fist on a near miss
     nobara  Nails · Resonance through the straw doll · Hairpin
   Plus the Domain barrier you draw yourself (domain section).
   ========================================================================== */
(function () {
  'use strict';
  const YAC = window.YAC;
  const { $, $$, clamp, rand, esc, store, KEYS, env, energy } = YAC;
  const sfx = (n, ...a) => YAC.audio && YAC.audio.sfx(n, ...a);
  const TAU = Math.PI * 2;

  let st = null;            // shared Stage for the lab canvas
  let mode = 'gojo';
  const modes = {};
  const info = () => $('#labInfo');
  const pointer = { x: 0, y: 0, down: false, has: false, downAt: 0 };

  function setInfo(title, jp, text, extra = '') {
    const el = info();
    if (!el) return;
    el.innerHTML = `<p class="lab-info__jp" lang="ja">${esc(jp)}</p><h4 class="lab-info__title">${esc(title)}</h4><p class="lab-info__text">${esc(text)}</p>${extra}`;
  }
  const ability = (id, name) => (YAC.getCharacter(id).abilities.find((a) => a.name === name) || {});

  /* ======================= GOJO — Limitless ======================= */
  modes.gojo = (() => {
    const P = []; let orb = null; let purple = null; let shake = 0;
    const N = () => (env.touch ? 110 : 190);
    function spawn(s) {
      const side = Math.floor(Math.random() * 4);
      const x = side === 0 ? -10 : side === 1 ? s.w + 10 : rand(0, s.w);
      const y = side === 2 ? -10 : side === 3 ? s.h + 10 : rand(0, s.h);
      return { x, y, px: x, py: y, sp: rand(70, 150), alive: true };
    }
    return {
      enter(s) {
        P.length = 0; for (let i = 0; i < N(); i++) { const p = spawn(s); p.x = rand(0, s.w); p.y = rand(0, s.h); P.push(p); }
        if (!pointer.has) { pointer.x = s.w / 2; pointer.y = s.h / 2; }
        const a = ability('gojo', 'Infinity');
        setInfo('Infinity', '無下限', a.text + ' Move the pointer: everything rushes toward you, and none of it arrives.');
      },
      actions: [
        { id: 'blue', label: 'Blue', jp: '蒼', key: '1' }, { id: 'red', label: 'Red', jp: '赫', key: '2' }, { id: 'purple', label: 'Hollow Purple', jp: '茈', key: '3' },
      ],
      act(id, s) {
        const t = s.t;
        if (id === 'blue') { orb = { kind: 'blue', x: pointer.x, y: pointer.y, t0: t }; sfx('energy'); setInfo('Blue', '蒼', 'The Limitless amplified: a point of attraction that drags everything into itself and crushes it.'); }
        if (id === 'red') { orb = { kind: 'red', x: pointer.x, y: pointer.y, t0: t }; shake = 1; sfx('burst'); setInfo('Red', '赫', 'The reversal, powered by positive energy: a point of repulsion that blows everything away.'); }
        if (id === 'purple') {
          purple = { x: -60, y: pointer.y || s.h / 2, t0: t, trail: [] }; sfx('domain');
          setInfo('Hollow Purple', '虚式「茈」', 'Blue and Red collide. The imaginary mass erases whatever stands in its path.');
          if (YAC.world && YAC.world.ready) YAC.world.pulse('flash');
          energy.add(2, 'purple');
        }
      },
      frame(s, dt, frozen) {
        const { ctx, w, h } = s;
        ctx.fillStyle = 'rgba(2, 6, 14, 0.35)'; ctx.fillRect(0, 0, w, h);
        const cx = pointer.x, cy = pointer.y, R0 = 46, R1 = 170;
        // Infinity rings
        for (let i = 0; i < 6; i++) {
          const r = R0 + Math.pow(i / 6, 1.6) * R1 + (frozen ? 0 : (s.t * 18) % 12);
          ctx.strokeStyle = `rgba(150, 220, 255, ${0.16 - i * 0.022})`;
          ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
        }
        if (shake > 0) shake = Math.max(0, shake - dt * 2.5);
        for (const p of P) {
          if (!p.alive) continue;
          p.px = p.x; p.py = p.y;
          if (!frozen) {
            let tx = cx, ty = cy, sp = p.sp;
            const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1;
            // Zeno's paradox: speed shrinks as the remaining distance halves
            sp *= clamp((d - R0) / R1, 0, 1);
            if (orb) {
              const ox = orb.x - p.x, oy = orb.y - p.y, od = Math.hypot(ox, oy) || 1, age = s.t - orb.t0;
              if (orb.kind === 'blue' && age < 1.8) { p.x += (ox / od) * 420 * dt + (-oy / od) * 160 * dt; p.y += (oy / od) * 420 * dt + (ox / od) * 160 * dt; if (od < 14) Object.assign(p, spawn(s)); continue; }
              if (orb.kind === 'red' && age < 0.7) { p.x -= (ox / od) * (900 / Math.max(0.3, od / 120)) * dt; p.y -= (oy / od) * (900 / Math.max(0.3, od / 120)) * dt; continue; }
            }
            p.x += (dx / d) * sp * dt; p.y += (dy / d) * sp * dt;
            if (p.x < -40 || p.y < -40 || p.x > w + 40 || p.y > h + 40) Object.assign(p, spawn(s));
          }
          const v = Math.hypot(p.x - p.px, p.y - p.py);
          ctx.strokeStyle = `rgba(200, 240, 255, ${0.35 + clamp(v / 4, 0, 0.6)})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(p.px - (p.x - p.px) * 3, p.py - (p.y - p.py) * 3); ctx.lineTo(p.x, p.y); ctx.stroke();
          ctx.fillStyle = 'rgba(230, 248, 255, 0.9)'; ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
        }
        if (orb) {
          const age = s.t - orb.t0, life = orb.kind === 'blue' ? 1.8 : 0.7;
          if (age > life) orb = null;
          else {
            const k = 1 - age / life;
            const g = ctx.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, 70 + (orb.kind === 'red' ? (1 - k) * 260 : 0));
            const c = orb.kind === 'blue' ? '70, 140, 255' : '255, 40, 60';
            g.addColorStop(0, `rgba(255,255,255,${0.9 * k})`); g.addColorStop(0.25, `rgba(${c},${0.8 * k})`); g.addColorStop(1, `rgba(${c},0)`);
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(orb.x, orb.y, 340, 0, TAU); ctx.fill();
          }
        }
        if (purple) {
          if (!frozen) purple.x += 900 * dt;
          purple.trail.push({ x: purple.x, y: purple.y });
          const r = 64;
          for (const p of P) if (Math.hypot(p.x - purple.x, p.y - purple.y) < r * 1.2) Object.assign(p, spawn(s));
          ctx.fillStyle = 'rgba(0,0,0,0.85)';
          purple.trail.forEach((q, i) => { ctx.globalAlpha = i / purple.trail.length; ctx.beginPath(); ctx.arc(q.x, q.y, r * 0.9, 0, TAU); ctx.fill(); });
          ctx.globalAlpha = 1;
          const g = ctx.createRadialGradient(purple.x, purple.y, 0, purple.x, purple.y, r * 1.8);
          g.addColorStop(0, 'rgba(255,240,255,1)'); g.addColorStop(0.35, 'rgba(170,70,255,0.95)'); g.addColorStop(1, 'rgba(90,0,160,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(purple.x, purple.y, r * 1.8, 0, TAU); ctx.fill();
          if (purple.x > w + 200) purple = null;
        }
        if (shake > 0) s.canvas.style.transform = `translate(${rand(-6, 6) * shake}px, ${rand(-6, 6) * shake}px)`; else s.canvas.style.transform = '';
      },
    };
  })();

  /* ======================= SUKUNA — Shrine ======================= */
  modes.sukuna = (() => {
    let cells = [], pieces = [], slashes = [], drag = null, hold = null;
    const TOUGH = ['', '弱', '中', '強'];
    function build(s) {
      cells = []; pieces = [];
      const cols = s.w < 600 ? 3 : 5, rows = s.w < 600 ? 4 : 3;
      const gw = s.w * 0.84, gh = s.h * 0.72, cw = gw / cols, ch = gh / rows, ox = (s.w - gw) / 2, oy = (s.h - gh) / 2;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const x = ox + c * cw + 8, y = oy + r * ch + 8, w = cw - 16, h = ch - 16;
        cells.push({ poly: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], tough: 1 + Math.floor(Math.random() * 3), cracks: [] });
      }
    }
    // split a convex polygon by the line through a,b (Sutherland–Hodgman half-planes)
    function clip(poly, a, b, keepLeft) {
      const side = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
      const out = [];
      for (let i = 0; i < poly.length; i++) {
        const p = poly[i], q = poly[(i + 1) % poly.length];
        const sp = side(p) * (keepLeft ? 1 : -1), sq = side(q) * (keepLeft ? 1 : -1);
        if (sp >= 0) out.push(p);
        if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
      }
      return out;
    }
    function crosses(poly, a, b) {
      const side = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
      let pos = 0, neg = 0; poly.forEach((p) => (side(p) > 0 ? pos++ : neg++));
      if (!pos || !neg) return false;
      // segment must actually pass over the polygon's bounding box
      const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
      const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
      return !(Math.max(a[0], b[0]) < minX || Math.min(a[0], b[0]) > maxX || Math.max(a[1], b[1]) < minY || Math.min(a[1], b[1]) > maxY);
    }
    function cut(cell, a, b) {
      const L = clip(cell.poly, a, b, true), R = clip(cell.poly, a, b, false);
      const nx = -(b[1] - a[1]), ny = b[0] - a[0], nl = Math.hypot(nx, ny) || 1;
      [[L, 1], [R, -1]].forEach(([poly, sgn]) => { if (poly.length > 2) pieces.push({ poly, vx: (nx / nl) * 60 * sgn, vy: (ny / nl) * 60 * sgn + 20, rot: 0, vr: rand(-1, 1), life: 1.6 }); });
      cells.splice(cells.indexOf(cell), 1);
    }
    function dismantle(a, b) {
      let hit = 0;
      [...cells].forEach((c) => {
        if (!crosses(c.poly, a, b)) return;
        hit++;
        if (c.tough <= 1) cut(c, a, b);
        else { c.tough -= 1; c.cracks.push([a, b]); }
      });
      slashes.push({ a, b, life: 0.5, red: false });
      sfx('slash');
      if (hit) energy.add(1, 'dismantle');
    }
    return {
      enter(s) {
        build(s);
        const a = ability('sukuna', 'Dismantle');
        setInfo('Dismantle', '解', a.text + ' Drag across the talismans to slash. Tough ones (強) only crack: hold on them to Cleave.');
      },
      actions: [{ id: 'reset', label: 'New talismans', jp: '再', key: 'r' }],
      act(id, s) { if (id === 'reset') build(s); },
      down(p, s) { drag = { a: [p.x, p.y], b: [p.x, p.y], t0: s.t }; const c = cells.find((k) => inPoly([p.x, p.y], k.poly)); hold = c ? { cell: c, t0: s.t, x: p.x, y: p.y } : null; },
      move(p) { if (drag) drag.b = [p.x, p.y]; if (hold && Math.hypot(p.x - hold.x, p.y - hold.y) > 14) hold = null; },
      up(p, s) {
        if (drag && Math.hypot(drag.b[0] - drag.a[0], drag.b[1] - drag.a[1]) > 40) {
          const a = drag.a, b = drag.b, dx = b[0] - a[0], dy = b[1] - a[1];
          dismantle([a[0] - dx * 2, a[1] - dy * 2], [b[0] + dx * 2, b[1] + dy * 2]);
        }
        drag = null; hold = null;
      },
      frame(s, dt, frozen) {
        const { ctx, w, h } = s;
        ctx.clearRect(0, 0, w, h);
        // Cleave: hold still on a talisman, the cut adapts to its toughness
        if (hold && !frozen) {
          const k = clamp((s.t - hold.t0) / 0.6, 0, 1);
          ctx.strokeStyle = 'rgba(255,60,80,0.9)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(hold.x, hold.y, 30, -Math.PI / 2, -Math.PI / 2 + k * TAU); ctx.stroke();
          if (k >= 1) {
            const c = hold.cell; const ang = rand(0, Math.PI);
            const a = [hold.x - Math.cos(ang) * 2000, hold.y - Math.sin(ang) * 2000], b = [hold.x + Math.cos(ang) * 2000, hold.y + Math.sin(ang) * 2000];
            if (cells.includes(c)) cut(c, a, b);
            slashes.push({ a, b, life: 0.7, red: true });
            sfx('slash'); sfx('impact', 0.6);
            const cl = ability('sukuna', 'Cleave');
            setInfo('Cleave', '捌', cl.text);
            energy.add(2, 'cleave');
            hold = null; drag = null;
          }
        }
        cells.forEach((c) => {
          drawPoly(ctx, c.poly, 'rgba(232, 222, 205, 0.92)', 'rgba(120, 20, 30, 0.6)');
          const [x0, y0] = c.poly[0], [x1, y1] = c.poly[2];
          ctx.fillStyle = 'rgba(150, 20, 30, 0.75)'; ctx.font = `700 ${Math.min(x1 - x0, y1 - y0) * 0.38}px "Yuji Syuku", serif`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('呪', (x0 + x1) / 2, (y0 + y1) / 2);
          ctx.font = '600 12px "JetBrains Mono", monospace'; ctx.fillStyle = 'rgba(60, 10, 15, 0.8)';
          ctx.fillText(TOUGH[c.tough], x1 - 14, y0 + 14);
          ctx.save(); ctx.beginPath(); c.poly.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.clip();
          c.cracks.forEach(([a, b]) => { ctx.strokeStyle = 'rgba(120, 10, 20, 0.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); });
          ctx.restore();
        });
        pieces = pieces.filter((p) => (p.life -= frozen ? 0 : dt) > 0);
        pieces.forEach((p) => {
          if (!frozen) { p.vy += 240 * dt; p.rot += p.vr * dt; p.poly = p.poly.map(([x, y]) => [x + p.vx * dt, y + p.vy * dt]); }
          ctx.globalAlpha = clamp(p.life, 0, 1);
          drawPoly(ctx, p.poly, 'rgba(232, 222, 205, 0.9)', 'rgba(255, 40, 60, 0.95)');
          ctx.globalAlpha = 1;
        });
        slashes = slashes.filter((l) => (l.life -= dt) > 0);
        slashes.forEach((l) => {
          ctx.strokeStyle = l.red ? `rgba(255, 50, 70, ${l.life * 1.4})` : `rgba(255, 255, 255, ${l.life * 2})`;
          ctx.lineWidth = l.red ? 4 : 2;
          ctx.shadowColor = '#ff2040'; ctx.shadowBlur = 18;
          ctx.beginPath(); ctx.moveTo(l.a[0], l.a[1]); ctx.lineTo(l.b[0], l.b[1]); ctx.stroke();
          ctx.shadowBlur = 0;
        });
        if (drag && Math.hypot(drag.b[0] - drag.a[0], drag.b[1] - drag.a[1]) > 10) {
          ctx.strokeStyle = 'rgba(255,80,90,0.5)'; ctx.setLineDash([6, 8]); ctx.beginPath(); ctx.moveTo(drag.a[0], drag.a[1]); ctx.lineTo(drag.b[0], drag.b[1]); ctx.stroke(); ctx.setLineDash([]);
        }
        if (!cells.length && !pieces.length) build(s);
      },
    };
  })();
  function drawPoly(ctx, poly, fill, stroke) {
    ctx.beginPath(); poly.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke();
  }
  function inPoly(pt, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }

  /* ======================= MEGUMI — Ten Shadows ======================= */
  modes.megumi = (() => {
    let selected = 'dogs', summons = [], ripples = [], mahoragaArmed = false, adaptations = 0;
    const list = () => YAC.SHIKIGAMI;
    function renderPicker() {
      const host = $('#labPicker');
      if (!host) return;
      host.hidden = false;
      host.innerHTML = list().map((s) => `<button type="button" class="shiki${s.id === selected ? ' is-on' : ''}" data-shiki="${s.id}" aria-pressed="${s.id === selected}"><span lang="ja">${esc(s.jp)}</span><small>${esc(s.name)}</small></button>`).join('');
      $$('[data-shiki]', host).forEach((b) => b.addEventListener('click', () => { selected = b.dataset.shiki; mahoragaArmed = false; renderPicker(); describe(); }));
    }
    function describe() {
      const s = list().find((x) => x.id === selected);
      setInfo(s.name, s.jp, s.text + (s.id === 'mahoraga' ? ' Summoning it starts an exorcism ritual: in canon, no user of the Ten Shadows has ever tamed it.' : ' Tap or click the shadow to summon.'));
    }
    return {
      enter() { renderPicker(); describe(); },
      leave() { const host = $('#labPicker'); if (host) { host.hidden = true; host.innerHTML = ''; } },
      actions: [],
      down(p, s) {
        const sh = list().find((x) => x.id === selected);
        if (sh.id === 'mahoraga' && !mahoragaArmed) {
          mahoragaArmed = true;
          setInfo('Divine General Mahoraga', '魔虚羅', 'Are you sure? Click again to begin the ritual. Every further summon makes it adapt.');
          sfx('heartbeat');
          return;
        }
        if (sh.id === 'mahoraga') {
          adaptations++;
          setInfo('Divine General Mahoraga', '魔虚羅', `Adaptation ${adaptations}. The wheel turns: whatever hurt it once will not work the same way again.`);
          if (YAC.world && YAC.world.ready) YAC.world.pulse('shake');
          sfx('impact', 1);
        } else sfx('whoosh');
        summons.push({ x: p.x, y: p.y, t0: s.t, sh });
        ripples.push({ x: p.x, y: p.y, t0: s.t });
        energy.add(1, 'summon');
      },
      frame(s, dt, frozen) {
        const { ctx, w, h } = s;
        ctx.fillStyle = 'rgba(1, 2, 8, 0.5)'; ctx.fillRect(0, 0, w, h);
        // the shadow under the pointer
        const cx = pointer.has ? pointer.x : w / 2, cy = pointer.has ? pointer.y : h * 0.62;
        for (let i = 0; i < 26; i++) {
          const a = (i / 26) * TAU + Math.sin(s.t * 0.7 + i) * 0.2;
          const len = 60 + Math.sin(s.t * 2 + i * 1.7) * 26 + (i % 3) * 18;
          ctx.strokeStyle = `rgba(30, 45, 110, ${0.35})`; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.quadraticCurveTo(cx + Math.cos(a) * len * 0.6 + Math.sin(s.t + i) * 10, cy + Math.sin(a) * len * 0.3, cx + Math.cos(a) * len, cy + Math.sin(a) * len * 0.45); ctx.stroke();
        }
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 110);
        g.addColorStop(0, 'rgba(0,0,0,0.95)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.save(); ctx.translate(cx, cy); ctx.scale(1, 0.42); ctx.beginPath(); ctx.arc(0, 0, 110, 0, TAU); ctx.fill(); ctx.restore();
        ripples = ripples.filter((r) => s.t - r.t0 < 1.2);
        ripples.forEach((r) => { const k = (s.t - r.t0) / 1.2; ctx.strokeStyle = `rgba(110, 140, 255, ${1 - k})`; ctx.lineWidth = 2; ctx.save(); ctx.translate(r.x, r.y); ctx.scale(1, 0.4); ctx.beginPath(); ctx.arc(0, 0, 20 + k * 180, 0, TAU); ctx.stroke(); ctx.restore(); });
        summons = summons.filter((m) => s.t - m.t0 < 3.4);
        summons.forEach((m) => {
          const age = s.t - m.t0, rise = clamp(age / 0.7, 0, 1), sink = clamp((age - 2.6) / 0.8, 0, 1);
          const y = m.y - 40 - rise * 70 + sink * 90, a = rise * (1 - sink);
          const big = m.sh.id === 'mahoraga';
          ctx.save();
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.font = `400 ${big ? 120 : 76}px "Yuji Syuku", serif`;
          ctx.shadowColor = big ? '#ffd27a' : '#5b7cff'; ctx.shadowBlur = 30;
          ctx.fillStyle = `rgba(235, 240, 255, ${a})`;
          ctx.fillText(m.sh.jp, m.x, y);
          ctx.shadowBlur = 0;
          ctx.font = '600 12px "JetBrains Mono", monospace'; ctx.fillStyle = `rgba(170, 190, 255, ${a})`;
          ctx.fillText(m.sh.name.toUpperCase(), m.x, y + (big ? 86 : 60));
          ctx.restore();
        });
      },
    };
  })();

  /* ======================= YUJI — Black Flash ======================= */
  modes.yuji = (() => {
    let cycleStart = 0, period = 1.25, result = null, streak = 0, zone = false, bolts = [];
    let best = parseInt(store.get(KEYS.blackFlash, '0'), 10) || 0;
    const R_START = 210, R_TARGET = 46;
    function score() { const el = $('#labScore'); if (el) el.innerHTML = `Streak <b>${streak}</b> · Best <b>${best}</b>${zone ? ' · <span class="zone">The zone</span>' : ''}`; }
    function bolt(cx, cy) {
      const pts = [[cx, cy]]; let a = rand(0, TAU), x = cx, y = cy;
      for (let i = 0; i < 9; i++) { a += rand(-0.9, 0.9); const l = rand(18, 46); x += Math.cos(a) * l; y += Math.sin(a) * l; pts.push([x, y]); }
      return pts;
    }
    function strike(s) {
      const k = ((s.t - cycleStart) % period) / period;
      const r = R_START - (R_START - R_TARGET) * k;
      const win = (zone ? 14 : 9);
      const cx = s.w / 2, cy = s.h / 2;
      if (Math.abs(r - R_TARGET) <= win) {
        streak++; zone = true;
        if (streak > best) { best = streak; store.set(KEYS.blackFlash, best); }
        result = { ok: true, t0: s.t };
        bolts = Array.from({ length: 9 }, () => ({ pts: bolt(cx, cy), t0: s.t }));
        if (YAC.world && YAC.world.ready) YAC.world.pulse('smash');
        sfx('impact', 1.3);
        energy.add(5, 'black-flash');
        const a = ability('yuji', 'Black Flash');
        setInfo('Black Flash', '黒閃', a.text);
      } else {
        streak = 0; zone = false;
        result = { ok: false, t0: s.t };
        sfx('impact', 0.5);
        setTimeout(() => sfx('impact', 0.35), 130);
        const a = ability('yuji', 'Divergent Fist');
        setInfo('Divergent Fist', '逕庭拳', a.text + ' Not quite a Black Flash: the energy arrived a beat late.');
      }
      cycleStart = s.t; period = rand(0.95, 1.35);
      score();
    }
    return {
      enter(s) { cycleStart = s.t; score(); const a = ability('yuji', 'Black Flash'); setInfo('Black Flash', '黒閃', a.text + ' Strike (click, tap, Space or Enter) the instant the ring meets the fist.'); },
      leave() { const el = $('#labScore'); if (el) el.textContent = ''; },
      actions: [{ id: 'strike', label: 'Strike', jp: '撃', key: 'Enter' }],
      act(id, s) { if (id === 'strike') strike(s); },
      down(p, s) { strike(s); },
      frame(s, dt, frozen) {
        const { ctx, w, h } = s; const cx = w / 2, cy = h / 2;
        ctx.fillStyle = 'rgba(8, 2, 2, 0.4)'; ctx.fillRect(0, 0, w, h);
        const k = ((s.t - cycleStart) % period) / period;
        const r = R_START - (R_START - R_TARGET) * k;
        // the fist (target)
        ctx.strokeStyle = 'rgba(255, 90, 70, 0.9)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(cx, cy, R_TARGET, 0, TAU); ctx.stroke();
        ctx.strokeStyle = zone ? 'rgba(255, 30, 60, 0.35)' : 'rgba(255, 90, 70, 0.2)'; ctx.lineWidth = (zone ? 14 : 9) * 2;
        ctx.beginPath(); ctx.arc(cx, cy, R_TARGET, 0, TAU); ctx.stroke();
        // incoming cursed energy ring
        ctx.strokeStyle = 'rgba(255, 220, 200, 0.85)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
        if (result) {
          const age = s.t - result.t0;
          if (result.ok && age < 0.9) {
            ctx.fillStyle = `rgba(0,0,0,${0.85 * (1 - age / 0.9)})`; ctx.fillRect(0, 0, w, h);
            bolts.forEach((b) => {
              ctx.lineWidth = 6; ctx.strokeStyle = `rgba(230, 20, 40, ${1 - age / 0.9})`; ctx.beginPath(); b.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
              ctx.lineWidth = 2.5; ctx.strokeStyle = `rgba(0, 0, 0, ${1 - age / 0.9})`; ctx.stroke();
            });
            ctx.textAlign = 'center'; ctx.font = '400 64px "Yuji Syuku", serif'; ctx.fillStyle = `rgba(255,255,255,${1 - age / 0.9})`;
            ctx.fillText('黒閃', cx, cy - 110);
          } else if (!result.ok && age < 0.6) {
            [0, 0.13].forEach((d) => { const a = age - d; if (a < 0) return; ctx.strokeStyle = `rgba(255,180,160,${1 - a / 0.5})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, R_TARGET + a * 260, 0, TAU); ctx.stroke(); });
          }
        }
      },
    };
  })();

  /* ======================= NOBARA — Straw Doll ======================= */
  modes.nobara = (() => {
    let targets = [], waves = [], bursts = [];
    const doll = { x: 0, y: 0, r: 52 };
    function build(s) {
      doll.x = s.w * (s.w < 600 ? 0.5 : 0.2); doll.y = s.w < 600 ? s.h * 0.78 : s.h * 0.5;
      targets = [0, 1, 2].map((i) => ({
        x: s.w < 600 ? s.w * (0.22 + i * 0.28) : s.w * 0.62 + (i - 1) * s.w * 0.12,
        y: s.w < 600 ? s.h * 0.3 : s.h * 0.5, base: 0, phase: rand(0, TAU), nails: [], hp: 3, shake: 0, gone: 0,
      }));
    }
    const tSize = (s) => (s.w < 600 ? 56 : 70);
    return {
      enter(s) { build(s); const a = ability('nobara', 'Resonance'); setInfo('Straw Doll Technique', '芻霊呪法', 'Click a target to hammer a nail in. Then strike the straw doll seal: ' + a.text.charAt(0).toLowerCase() + a.text.slice(1)); },
      actions: [{ id: 'hairpin', label: 'Hairpin', jp: '簪', key: 'h' }],
      act(id, s) {
        if (id !== 'hairpin') return;
        let any = 0;
        targets.forEach((t) => { t.nails.forEach((n) => { bursts.push({ x: t.x + n.x, y: t.y + n.y, t0: s.t }); any++; }); if (t.nails.length) { t.hp = 0; t.gone = s.t; } t.nails = []; });
        if (any) { sfx('burst'); energy.add(2, 'hairpin'); const a = ability('nobara', 'Hairpin'); setInfo('Hairpin', '簪', a.text); }
        else setInfo('Hairpin', '簪', 'No nails embedded yet: hammer some into the targets first.');
      },
      down(p, s) {
        if (Math.hypot(p.x - doll.x, p.y - doll.y) < doll.r) {
          const linked = targets.filter((t) => t.nails.length && !t.gone);
          sfx('nail');
          if (!linked.length) { setInfo('Resonance', '共鳴り', 'Nothing is linked: a nail needs to be in a target before the doll can resonate.'); return; }
          linked.forEach((t) => { waves.push({ x0: doll.x, y0: doll.y, t: t, t0: s.t }); t.hp -= 2; t.shake = 1; if (t.hp <= 0) t.gone = s.t + 0.35; });
          energy.add(3, 'resonance');
          if (YAC.world && YAC.world.ready) YAC.world.pulse('shake');
          const a = ability('nobara', 'Resonance'); setInfo('Resonance', '共鳴り', a.text);
          return;
        }
        const S = tSize(s);
        const t = targets.find((k) => !k.gone && Math.abs(p.x - k.x) < S / 2 && Math.abs(p.y - (k.y + Math.sin(s.t + k.phase) * 10)) < S * 0.7);
        if (t && t.nails.length < 4) { t.nails.push({ x: p.x - t.x, y: p.y - (t.y + Math.sin(s.t + t.phase) * 10), a: rand(-0.4, 0.4) }); t.shake = 0.5; sfx('nail'); energy.add(1, 'nail'); }
      },
      frame(s, dt, frozen) {
        const { ctx, w, h } = s; const S = tSize(s);
        ctx.clearRect(0, 0, w, h);
        // straw doll seal (typographic, not a drawing of the prop)
        ctx.save(); ctx.translate(doll.x, doll.y);
        ctx.strokeStyle = 'rgba(255, 210, 120, 0.85)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, doll.r, 0, TAU); ctx.stroke();
        ctx.setLineDash([3, 6]); ctx.beginPath(); ctx.arc(0, 0, doll.r + 10 + Math.sin(s.t * 3) * 3, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(255, 220, 150, 0.95)'; ctx.font = '400 52px "Yuji Syuku", serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('芻', 0, 2);
        ctx.font = '600 10px "JetBrains Mono", monospace'; ctx.fillStyle = 'rgba(255, 220, 150, 0.7)'; ctx.fillText('STRAW DOLL · STRIKE', 0, doll.r + 26);
        ctx.restore();
        targets.forEach((t) => {
          if (t.gone && s.t - t.gone > 1.6) { t.gone = 0; t.hp = 3; t.nails = []; }
          const ty = t.y + Math.sin((frozen ? 0 : s.t) + t.phase) * 10;
          const fade = t.gone ? clamp(1 - (s.t - t.gone) / 0.5, 0, 1) : 1;
          if (fade <= 0) return;
          t.shake = Math.max(0, t.shake - dt * 2);
          const ox = rand(-4, 4) * t.shake;
          ctx.globalAlpha = fade;
          ctx.fillStyle = 'rgba(236, 226, 210, 0.95)'; ctx.fillRect(t.x - S / 2 + ox, ty - S * 0.7, S, S * 1.4);
          ctx.strokeStyle = 'rgba(160, 30, 50, 0.8)'; ctx.lineWidth = 2; ctx.strokeRect(t.x - S / 2 + ox + 5, ty - S * 0.7 + 5, S - 10, S * 1.4 - 10);
          ctx.fillStyle = 'rgba(160, 30, 50, 0.85)'; ctx.font = `400 ${S * 0.6}px "Yuji Syuku", serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('呪', t.x + ox, ty);
          if (t.hp < 3) { ctx.strokeStyle = 'rgba(40,0,5,0.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(t.x - S * 0.4 + ox, ty - S * 0.3); ctx.lineTo(t.x + ox, ty + 4); ctx.lineTo(t.x + S * 0.35 + ox, ty - S * 0.1); ctx.stroke(); }
          t.nails.forEach((n) => {
            ctx.save(); ctx.translate(t.x + n.x + ox, ty + n.y); ctx.rotate(n.a);
            ctx.strokeStyle = 'rgba(200, 210, 220, 1)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-16, -16); ctx.lineTo(0, 0); ctx.stroke();
            ctx.fillStyle = 'rgba(220, 230, 240, 1)'; ctx.beginPath(); ctx.arc(-17, -17, 4, 0, TAU); ctx.fill();
            ctx.restore();
          });
          ctx.globalAlpha = 1;
        });
        waves = waves.filter((v) => s.t - v.t0 < 0.6);
        waves.forEach((v) => {
          const k = (s.t - v.t0) / 0.6; const tx = v.t.x, ty = v.t.y;
          ctx.strokeStyle = `rgba(255, 60, 110, ${1 - k})`; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(v.x0, v.y0); ctx.lineTo(v.x0 + (tx - v.x0) * Math.min(1, k * 2), v.y0 + (ty - v.y0) * Math.min(1, k * 2)); ctx.stroke();
          ctx.beginPath(); ctx.arc(tx, ty, 20 + k * 120, 0, TAU); ctx.stroke();
        });
        bursts = bursts.filter((b) => s.t - b.t0 < 0.7);
        bursts.forEach((b) => { const k = (s.t - b.t0) / 0.7; ctx.fillStyle = `rgba(255, ${120 + k * 100}, 90, ${1 - k})`; ctx.beginPath(); ctx.arc(b.x, b.y, 8 + k * 60, 0, TAU); ctx.fill(); });
      },
    };
  })();

  /* ======================= Lab wiring ======================= */
  function switchMode(next) {
    if (!modes[next] || !st) return;
    if (modes[mode] && modes[mode].leave) modes[mode].leave(st);
    mode = next;
    $$('[data-lab-tab]').forEach((b) => { const on = b.dataset.labTab === next; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    const lab = $('#lab');
    if (lab) lab.dataset.mode = next;
    const ch = YAC.getCharacter(next);
    if (lab && ch) { lab.style.setProperty('--c1', ch.theme.primary); lab.style.setProperty('--c2', ch.theme.secondary); }
    const bar = $('#labActions');
    if (bar) {
      bar.innerHTML = (modes[next].actions || []).map((a) => `<button type="button" class="lab-act" data-lab-act="${a.id}"><span lang="ja">${esc(a.jp)}</span> ${esc(a.label)} <kbd>${esc(a.key)}</kbd></button>`).join('');
      $$('[data-lab-act]', bar).forEach((b) => b.addEventListener('click', () => modes[mode].act(b.dataset.labAct, st)));
    }
    st.ctx.clearRect(0, 0, st.w, st.h);
    modes[next].enter(st);
    sfx('whoosh');
  }

  function initLab() {
    const canvas = $('#labCanvas');
    if (!canvas) return;
    st = YAC.interactions.Stage(canvas, {
      onFrame(s, dt, frozen) { modes[mode].frame(s, dt, frozen); },
      onResize(s) { if (modes[mode] && s.w > 1) modes[mode].enter(s); },
    });
    const pos = (e) => st.point(e);
    canvas.addEventListener('pointermove', (e) => { const p = pos(e); pointer.x = p.x; pointer.y = p.y; pointer.has = true; modes[mode].move && modes[mode].move(p, st); });
    canvas.addEventListener('pointerdown', (e) => { const p = pos(e); pointer.x = p.x; pointer.y = p.y; pointer.has = true; pointer.down = true; canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId); modes[mode].down && modes[mode].down(p, st); });
    const up = (e) => { pointer.down = false; modes[mode].up && modes[mode].up(pos(e), st); };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('keydown', (e) => {
      const acts = modes[mode].actions || [];
      const a = acts.find((x) => x.key.toLowerCase() === e.key.toLowerCase());
      if (a) { e.preventDefault(); modes[mode].act(a.id, st); }
      else if ((e.key === 'Enter') && modes[mode].down) { e.preventDefault(); modes[mode].down({ x: st.w / 2, y: st.h / 2 }, st); }
    });
    const tabs = $$('[data-lab-tab]');
    tabs.forEach((b, i) => {
      b.addEventListener('click', () => switchMode(b.dataset.labTab));
      b.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
        n.focus(); switchMode(n.dataset.labTab);
      });
    });
    switchMode('gojo');
  }

  /* ======================================================================
     DOMAIN — draw the barrier (Unlimited Void) or release it (Malevolent
     Shrine, which needs no barrier). The climax itself lives in scenes.js.
     ====================================================================== */
  function initDomain() {
    const canvas = $('#domainCanvas');
    if (!canvas) return;
    const COST = 40;
    let kind = 'void', path = [], drawing = false, hold = null, done = false;
    const core = { x: 0, y: 0, r: 34 };
    const msg = $('#domainMsg');
    const say = (t) => { if (msg) msg.innerHTML = t; };
    const stage = YAC.interactions.Stage(canvas, {
      onResize(s) { core.x = s.w / 2; core.y = s.h / 2; core.r = Math.max(26, Math.min(s.w, s.h) * 0.06); },
      onFrame(s, dt) {
        const { ctx, w, h } = s;
        ctx.clearRect(0, 0, w, h);
        const unstable = 0.5 + 0.5 * Math.sin(s.t * 9);
        const col = kind === 'void' ? '120, 200, 255' : '255, 40, 60';
        const g = ctx.createRadialGradient(core.x, core.y, 0, core.x, core.y, core.r * 3);
        g.addColorStop(0, `rgba(255,255,255,${0.9})`); g.addColorStop(0.3, `rgba(${col},${0.6 + unstable * 0.3})`); g.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(core.x + Math.sin(s.t * 31) * 1.5, core.y, core.r * 3, 0, TAU); ctx.fill();
        for (let i = 0; i < 3; i++) { ctx.strokeStyle = `rgba(${col},${0.25 - i * 0.06})`; ctx.beginPath(); ctx.arc(core.x, core.y, core.r * (1.8 + i * 0.9 + unstable * 0.2), 0, TAU); ctx.stroke(); }
        if (path.length > 1) {
          ctx.strokeStyle = `rgba(${col},0.95)`; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.shadowColor = `rgb(${col})`; ctx.shadowBlur = 14;
          ctx.beginPath(); path.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); ctx.shadowBlur = 0;
        }
        if (hold) {
          const k = clamp((s.t - hold) / 1.2, 0, 1);
          ctx.strokeStyle = 'rgba(255,60,80,0.95)'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(core.x, core.y, core.r * 2.2, -Math.PI / 2, -Math.PI / 2 + k * TAU); ctx.stroke();
          if (k >= 1) { hold = null; expand(); }
        }
      },
    });
    function setKind(k) {
      kind = k; path = [];
      $$('[data-domain-pick]').forEach((b) => { const on = b.dataset.domainPick === k; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); });
      const d = YAC.DOMAINS[k];
      const t = $('#domainHow');
      if (t) t.textContent = k === 'void'
        ? 'Draw a closed circle around the unstable core to close the barrier.'
        : 'Malevolent Shrine needs no barrier. Press and hold the core to release it.';
      $('#domainChoiceText') && ($('#domainChoiceText').textContent = d.text);
      canvas.setAttribute('aria-label', `${d.name}: ${t ? t.textContent : ''}`);
    }
    function closedAroundCore() {
      if (path.length < 12) return false;
      const a = path[0], b = path[path.length - 1];
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 60) return false;
      let len = 0; for (let i = 1; i < path.length; i++) len += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
      return len > core.r * 6 && inPoly([core.x, core.y], path);
    }
    function expand(forced) {
      const e = energy.get();
      if (!forced && e < COST) {
        say(`Not enough cursed energy: <b>${e}</b> / ${COST}. Absorb residuals, exorcise curses, land a Black Flash… <button type="button" class="link-btn" id="domainForce">or force it anyway</button>`);
        const f = $('#domainForce'); if (f) f.addEventListener('click', () => expand(true));
        sfx('glitch'); path = [];
        return;
      }
      if (!forced) energy.add(-COST, 'domain');
      done = true; path = [];
      say('');
      const list = store.json(KEYS.domains, []); if (!list.includes(kind)) { list.push(kind); store.setJSON(KEYS.domains, list); }
      if (YAC.scenes && YAC.scenes.expandDomain) YAC.scenes.expandDomain(kind);
    }
    canvas.addEventListener('pointerdown', (e) => {
      const p = stage.point(e);
      canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
      if (kind === 'shrine') { if (Math.hypot(p.x - core.x, p.y - core.y) < core.r * 2.5) { hold = stage.t; sfx('heartbeat'); } return; }
      drawing = true; path = [[p.x, p.y]];
    });
    canvas.addEventListener('pointermove', (e) => { if (!drawing) return; const p = stage.point(e); const last = path[path.length - 1]; if (Math.hypot(p.x - last[0], p.y - last[1]) > 4) path.push([p.x, p.y]); });
    const end = () => {
      hold = null;
      if (!drawing) return;
      drawing = false;
      if (closedAroundCore()) expand();
      else if (path.length > 6) { say('The barrier did not close. Draw one continuous loop that surrounds the core.'); path = []; }
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    $$('[data-domain-pick]').forEach((b) => b.addEventListener('click', () => setKind(b.dataset.domainPick)));
    // keyboard / accessibility path: a plain button does the same thing
    const kb = $('#domainExpandBtn');
    if (kb) kb.addEventListener('click', () => expand(true));
    setKind('void');
    YAC.domainControls = { reset() { done = false; path = []; say(''); }, get kind() { return kind; } };
  }

  YAC.techniques = { init() { initLab(); initDomain(); }, switchMode };
})();
