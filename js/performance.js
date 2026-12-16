/* ==========================================================================
   YOU ARE CURSED — performance.js
   Adaptive quality. Picks a starting tier from the device, then watches the
   real frame rate and steps quality down (never up mid-session) so the
   experience never turns into a slideshow.
     tier 2 = high (desktop GPU), 1 = medium, 0 = low (phones / weak GPUs)
   ========================================================================== */
(function () {
  'use strict';
  const YAC = window.YAC;
  const { env } = YAC;

  function initialTier() {
    if (!env.webgl) return 0;
    const cores = navigator.hardwareConcurrency || 4;
    const mem = navigator.deviceMemory || 4;
    const px = window.screen.width * window.screen.height * Math.pow(window.devicePixelRatio || 1, 2);
    if (env.touch && env.small()) return cores >= 8 && mem >= 6 ? 1 : 0;
    if (cores <= 4 || mem <= 4) return 1;
    if (px > 8.5e6 && cores < 8) return 1; // 4K screens on mid CPUs
    return 2;
  }

  const SETTINGS = [
    { dpr: 1.0, rain: 1, dust: 35, postfx: false, energy: 160 },
    { dpr: 1.35, rain: 1100, dust: 140, postfx: true, energy: 260 },
    { dpr: 1.75, rain: 2200, dust: 260, postfx: true, energy: 380 },
  ];

  let tier = 0;
  const listeners = new Set();
  const perf = {
    get tier() { return tier; },
    get settings() { return SETTINGS[tier]; },
    dpr() { return Math.min(window.devicePixelRatio || 1, SETTINGS[tier].dpr); },
    onChange(fn) { listeners.add(fn); },
    downgrade(reason) {
      if (tier === 0) return false;
      tier -= 1;
      document.documentElement.dataset.quality = tier;
      listeners.forEach((fn) => fn(tier, reason));
      return true;
    },
  };
  document.documentElement.dataset.quality = tier;

  /* Frame-rate watchdog: averages over 2.5 s windows while the page is
     visible. Two bad windows in a row drop one tier. */
  let frames = 0, windowStart = 0, bad = 0, running = false;
  function tick(now) {
    if (!running) return;
    if (!windowStart) windowStart = now;
    frames++;
    const elapsed = now - windowStart;
    if (elapsed > 2500) {
      const fps = (frames * 1000) / elapsed;
      perf.fps = Math.round(fps);
      bad = fps < 42 ? bad + 1 : 0;
      if (bad >= 2) { perf.downgrade('fps ' + perf.fps); bad = 0; }
      frames = 0; windowStart = now;
    }
    requestAnimationFrame(tick);
  }
  perf.startMonitor = function () {
    if (running) return;
    running = true; windowStart = 0; frames = 0;
    requestAnimationFrame(tick);
  };
  document.addEventListener('visibilitychange', () => {
    // a hidden tab throttles rAF: never judge performance from it
    windowStart = 0; frames = 0; bad = 0;
  });

  YAC.perf = perf;
})();
