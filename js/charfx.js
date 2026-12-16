/* ==========================================================================
   YOU ARE CURSED — charfx.js
   The living background of character.html. Every character gets an
   atmosphere built from their technique, rendered as abstract light,
   lines and particles (no character or prop artwork is drawn):
     impact  Yuji     shockwaves and sparks     infinity Gojo   rings that never close
     shadow  Megumi   ink tendrils              nail     Nobara falling nails, ripples
     cleave  Sukuna   slashes                   copy     Yuta   mirrored energy
     tool    Maki     speed lines               speech   Toge   sound waves
     ratio   Nanami   the 7:3 line              soul     Mahito shifting outlines
     spirits Geto     a spiral of spirits       corpse   Panda  three pulsing cores
     blood   Choso    converging blood
   ========================================================================== */
(function () {
  'use strict';
  const YAC = window.YAC;
  const { env, rand, clamp } = YAC;
  const TAU = Math.PI * 2;

  function hexRGB(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }

  YAC.characterFX = function (canvas) {
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = 1, t = 0, last = 0, raf = 0;
    let key = 'impact', c1 = [255, 60, 60], c2 = [255, 200, 120];
    let P = [], events = [];
    const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    }
    function seed() {
      const n = env.small() ? 60 : 130;
      P = Array.from({ length: n }, () => ({ x: rand(0, w), y: rand(0, h), vx: 0, vy: 0, s: rand(0.6, 2.2), a: rand(0, TAU), r: rand(40, Math.max(w, h) * 0.6), k: Math.random() }));
    }

    const DRAW = {
      impact(dt) {
        if (Math.random() < dt * 0.8) events.push({ type: 'ring', x: rand(0.2, 0.8) * w, y: rand(0.3, 0.8) * h, t0: t, life: 1.6 });
        P.forEach((p) => { p.y -= (20 + p.k * 40) * dt; p.x += Math.sin(t + p.k * 9) * 10 * dt; if (p.y < -10) { p.y = h + 10; p.x = rand(0, w); }
          ctx.fillStyle = rgba(p.k > 0.6 ? c2 : c1, 0.5 * p.k); ctx.fillRect(p.x, p.y, p.s, p.s * 3); });
      },
      infinity(dt) {
        const cx = w * 0.68, cy = h * 0.45;
        for (let i = 0; i < 9; i++) { const r = 40 + Math.pow(i / 9, 1.7) * Math.max(w, h) * 0.55 + ((t * 14) % 20); ctx.strokeStyle = rgba(c1, 0.12 - i * 0.011); ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke(); }
        P.forEach((p) => { const dx = cx - p.x, dy = cy - p.y, d = Math.hypot(dx, dy) || 1; const sp = 90 * clamp((d - 70) / 260, 0, 1); p.x += (dx / d) * sp * dt; p.y += (dy / d) * sp * dt;
          if (d < 72 && Math.random() < 0.002) { p.x = rand(0, w); p.y = Math.random() < 0.5 ? -5 : h + 5; }
          ctx.fillStyle = rgba(c2, 0.7); ctx.fillRect(p.x, p.y, 1.6, 1.6); });
      },
      shadow(dt) {
        for (let i = 0; i < 18; i++) {
          const x = (i / 18) * w + Math.sin(t * 0.4 + i) * 30, len = h * (0.25 + 0.2 * Math.sin(t * 0.6 + i * 1.7));
          ctx.strokeStyle = rgba([5, 8, 25], 0.55); ctx.lineWidth = 18 + (i % 4) * 6;
          ctx.beginPath(); ctx.moveTo(x, h + 20); ctx.bezierCurveTo(x + 40 * Math.sin(t + i), h - len * 0.4, x - 50 * Math.cos(t * 0.7 + i), h - len * 0.8, x + 20 * Math.sin(t * 1.3 + i), h - len); ctx.stroke();
        }
        ctx.lineWidth = 1;
        P.forEach((p) => { p.y -= 8 * dt * p.k; if (p.y < 0) p.y = h; ctx.fillStyle = rgba(c1, 0.35 * p.k); ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, TAU); ctx.fill(); });
      },
      nail(dt) {
        P.forEach((p) => { p.y += (60 + p.k * 80) * dt; p.x += 30 * dt; if (p.y > h + 20) { p.y = -20; p.x = rand(-100, w); }
          ctx.strokeStyle = rgba([220, 225, 235], 0.25 + p.k * 0.3); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 7, p.y - 14); ctx.stroke(); });
        if (Math.random() < dt * 0.6) events.push({ type: 'ring', x: rand(0, w), y: rand(0, h), t0: t, life: 1.2, col: c1 });
      },
      cleave(dt) {
        if (Math.random() < dt * 2.2) { const a = rand(-0.8, 0.8); const x = rand(0, w), y = rand(0, h); events.push({ type: 'slash', x, y, a, len: rand(200, Math.max(w, h)), t0: t, life: 0.5 }); }
        P.forEach((p) => { p.y += 12 * dt; if (p.y > h) p.y = 0; ctx.fillStyle = rgba(c1, 0.3 * p.k); ctx.fillRect(p.x, p.y, 1.5, 1.5); });
      },
      copy(dt) {
        P.forEach((p) => { p.a += dt * (0.2 + p.k * 0.3); const x = w / 2 + Math.cos(p.a) * p.r * 0.9, y = h / 2 + Math.sin(p.a * 1.3) * p.r * 0.5;
          ctx.fillStyle = rgba(c1, 0.5 * p.k); ctx.fillRect(x, y, 2, 2); ctx.fillStyle = rgba(c2, 0.35 * p.k); ctx.fillRect(w - x, y, 2, 2); });
      },
      tool(dt) {
        P.forEach((p) => { p.x += (400 + p.k * 600) * dt; if (p.x > w + 200) { p.x = -200; p.y = rand(0, h); }
          ctx.strokeStyle = rgba(c1, 0.12 + p.k * 0.25); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 80 - p.k * 160, p.y); ctx.stroke(); });
      },
      speech(dt) {
        if (Math.random() < dt * 1.3) events.push({ type: 'ring', x: w * 0.3, y: h * 0.42, t0: t, life: 2.4, col: c1, max: Math.max(w, h) });
        P.forEach((p) => { p.y -= 6 * dt; if (p.y < 0) p.y = h; ctx.fillStyle = rgba(c2, 0.25 * p.k); ctx.fillRect(p.x, p.y, 1.5, 1.5); });
      },
      ratio() {
        const x = w * 0.7;
        ctx.strokeStyle = rgba(c1, 0.35); ctx.setLineDash([2, 8]); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); ctx.setLineDash([]);
        for (let i = 1; i < 10; i++) { const xx = (i / 10) * w; ctx.strokeStyle = rgba(c2, i === 7 ? 0 : 0.05); ctx.beginPath(); ctx.moveTo(xx, 0); ctx.lineTo(xx, h); ctx.stroke(); }
        ctx.fillStyle = rgba(c1, 0.6); ctx.font = '600 12px "JetBrains Mono", monospace'; ctx.fillText('7 : 3', x + 10, h * 0.5);
      },
      soul() {
        for (let k = 0; k < 4; k++) {
          const cx = w * (0.25 + k * 0.18), cy = h * (0.45 + Math.sin(t * 0.3 + k) * 0.1), R = 80 + k * 30;
          ctx.strokeStyle = rgba(k % 2 ? c2 : c1, 0.22); ctx.lineWidth = 1.5; ctx.beginPath();
          for (let i = 0; i <= 60; i++) { const a = (i / 60) * TAU; const r = R + Math.sin(a * 3 + t * (1 + k * 0.2)) * 18 + Math.sin(a * 5 - t) * 10; const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
          ctx.stroke();
        }
      },
      spirits(dt) {
        const cx = w * 0.62, cy = h * 0.5;
        P.forEach((p) => { p.a += dt * (0.6 + 40 / (p.r + 20)); p.r -= dt * 12; if (p.r < 8) p.r = Math.max(w, h) * 0.6;
          const x = cx + Math.cos(p.a) * p.r, y = cy + Math.sin(p.a) * p.r * 0.7; ctx.fillStyle = rgba(p.k > 0.7 ? c2 : c1, 0.5); ctx.beginPath(); ctx.arc(x, y, p.s * 1.6, 0, TAU); ctx.fill(); });
      },
      corpse() {
        [[0.28, 0.45], [0.5, 0.6], [0.72, 0.42]].forEach(([fx, fy], i) => {
          const beat = 0.5 + 0.5 * Math.sin(t * 2.2 + i * 2.1);
          ctx.strokeStyle = rgba(i === 1 ? c2 : c1, 0.15 + beat * 0.25); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(fx * w, fy * h, 40 + beat * 26, 0, TAU); ctx.stroke();
        });
      },
      blood(dt) {
        const cx = w * 0.66, cy = h * 0.46;
        P.forEach((p) => { const dx = cx - p.x, dy = cy - p.y, d = Math.hypot(dx, dy) || 1; p.x += (dx / d) * 40 * dt; p.y += (dy / d) * 40 * dt; if (d < 30) { p.x = rand(0, w); p.y = rand(0, h); }
          ctx.fillStyle = rgba(c1, 0.55 * p.k); ctx.beginPath(); ctx.arc(p.x, p.y, p.s * 1.4, 0, TAU); ctx.fill(); });
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 60); g.addColorStop(0, rgba(c1, 0.5)); g.addColorStop(1, rgba(c1, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 60, 0, TAU); ctx.fill();
      },
    };

    function drawEvents() {
      events = events.filter((e) => t - e.t0 < e.life);
      events.forEach((e) => {
        const k = (t - e.t0) / e.life;
        if (e.type === 'ring') { ctx.strokeStyle = rgba(e.col || c1, 0.5 * (1 - k)); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y, 10 + k * (e.max || 320), 0, TAU); ctx.stroke(); }
        if (e.type === 'slash') {
          ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.a);
          ctx.strokeStyle = rgba([255, 255, 255], 0.9 * (1 - k)); ctx.lineWidth = 1.5; ctx.shadowColor = rgba(c1, 1); ctx.shadowBlur = 16;
          ctx.beginPath(); ctx.moveTo(-e.len / 2, 0); ctx.lineTo(e.len / 2, 0); ctx.stroke(); ctx.restore();
        }
        if (e.type === 'flash') { ctx.fillStyle = rgba(e.col, 0.5 * (1 - k)); ctx.fillRect(0, 0, w, h); }
        if (e.type === 'sweep') { const x = -200 + k * (w + 400); const g = ctx.createRadialGradient(x, e.y, 0, x, e.y, 160); g.addColorStop(0, 'rgba(255,240,255,0.9)'); g.addColorStop(0.4, rgba(e.col, 0.7)); g.addColorStop(1, rgba(e.col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, e.y, 160, 0, TAU); ctx.fill(); }
      });
    }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (document.hidden) return;
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      const frozen = YAC.effects && YAC.effects.frozen;
      if (!frozen) t += dt;
      ctx.clearRect(0, 0, w, h);
      (DRAW[key] || DRAW.impact)(frozen || env.reducedMotion ? 0 : dt);
      drawEvents();
    }

    window.addEventListener('resize', resize);
    resize();
    raf = requestAnimationFrame(frame);

    return {
      setTheme(theme) { key = theme.key; c1 = hexRGB(theme.primary); c2 = hexRGB(theme.secondary); events = []; seed(); },
      burst() { events.push({ type: 'ring', x: w * 0.5, y: h * 0.5, t0: t, life: 1, col: c1, max: Math.max(w, h) }); },
      signature() {
        if (key === 'cleave') for (let i = 0; i < 14; i++) events.push({ type: 'slash', x: rand(0, w), y: rand(0, h), a: rand(-1, 1), len: rand(300, w), t0: t + i * 0.03, life: 0.6 });
        else if (key === 'infinity') events.push({ type: 'sweep', y: h * 0.5, t0: t, life: 1.2, col: [170, 70, 255] });
        else if (key === 'impact') { events.push({ type: 'flash', t0: t, life: 0.25, col: [0, 0, 0] }); for (let i = 0; i < 4; i++) events.push({ type: 'ring', x: w * 0.5, y: h * 0.5, t0: t + i * 0.12, life: 1, col: i % 2 ? [0, 0, 0] : c1, max: Math.max(w, h) }); }
        else { events.push({ type: 'flash', t0: t, life: 0.5, col: c1 }); for (let i = 0; i < 3; i++) events.push({ type: 'ring', x: w * 0.5, y: h * 0.5, t0: t + i * 0.15, life: 1.4, col: c2, max: Math.max(w, h) }); }
      },
    };
  };
})();
