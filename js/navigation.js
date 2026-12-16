(function () {
  'use strict';
  const YAC = window.YAC;
  const { $, $$, env } = YAC;

  let lenis = null;

  function initLenis() {
    if (lenis || env.reducedMotion || !window.Lenis || !window.ScrollTrigger || !window.gsap) return lenis;
    lenis = new Lenis({ lerp: 0.14, smoothWheel: true, allowNestedScroll: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    return lenis;
  }

  function scrollTo(target, opts = {}) {
    const el = typeof target === 'string' ? $(target) : target;
    if (lenis) { lenis.scrollTo(el == null ? 0 : el, { offset: 0, duration: opts.duration ?? 0.95, immediate: !!opts.immediate, easing: (t) => 1 - Math.pow(1 - t, 4), force: true }); return; }
    const y = typeof el === 'number' ? el : el ? el.getBoundingClientRect().top + window.scrollY : 0;
    window.scrollTo({ top: y, behavior: env.reducedMotion || opts.immediate ? 'auto' : 'smooth' });
  }

  function lock() { document.documentElement.classList.add('is-locked'); if (lenis) lenis.stop(); }
  function unlock() { document.documentElement.classList.remove('is-locked'); if (lenis) lenis.start(); }

  function initMenu() {
    const btn = $('#menuBtn'), nav = $('#siteNav');
    if (!btn || !nav) return;
    const close = () => { btn.setAttribute('aria-expanded', 'false'); document.documentElement.classList.remove('menu-open'); };
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      document.documentElement.classList.toggle('menu-open', open);
      if (open) { const first = $('a', nav); first && first.focus(); }
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { close(); btn.focus(); } });
    return close;
  }

  function initLinks(closeMenu) {
    $$('a[href^="#"]').forEach((a) => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      a.addEventListener('click', (e) => {
        const target = $(id);
        if (!target) return;
        e.preventDefault();
        closeMenu && closeMenu();
        scrollTo(target);
        history.replaceState(null, '', id);

        target.setAttribute('tabindex', '-1');
        setTimeout(() => target.focus({ preventScroll: true }), 900);
      });
    });

    $$('#siteNav a[href^="#"]').forEach((a) => {
      const sec = $(a.getAttribute('href'));
      if (!sec || !window.ScrollTrigger) return;
      ScrollTrigger.create({
        trigger: sec, start: 'top 50%', end: 'bottom 50%',
        onToggle: (self) => { if (self.isActive) { $$('#siteNav a').forEach((x) => x.removeAttribute('aria-current')); a.setAttribute('aria-current', 'true'); } },
      });
    });
  }


  function goToCharacter(id) {
    if (!YAC.getCharacter(id)) return;
    const stored=YAC.selectCharacter(id);
    YAC.audio && YAC.audio.sfx('whoosh');
    const veil = $('#pageVeil');
    const c = YAC.getCharacter(id);
    if (veil) {
      veil.style.setProperty('--c1', c.theme.primary);
      veil.querySelector('[data-veil-glyph]').textContent = c.glyph;
      veil.querySelector('[data-veil-name]').textContent = c.name;
      veil.classList.add('is-on');
    }
    setTimeout(() => { window.location.href = 'character.html' + (stored?'':'?id='+encodeURIComponent(id)); }, env.reducedMotion ? 60 : 720);
  }
  function initCharacterLinks(root = document) {
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-select-character]');
      if (!b) return;
      e.preventDefault();
      goToCharacter(b.dataset.selectCharacter);
    });
  }

  YAC.nav = {
    init() {
      initLenis();
      const closeMenu = initMenu();
      initLinks(closeMenu);
      initCharacterLinks();
    },
    initCharacterPage() {
      initLenis();
      initMenu();
    },
    scrollTo, lock, unlock, goToCharacter,
    get lenis() { return lenis; },
  };
})();
