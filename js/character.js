/* ==========================================================================
   YOU ARE CURSED — character.js (character.html)
   1. read the selected id from localStorage
   2. find the matching object in YAC.CHARACTERS
   3. render every section from it and restyle the page in its colours
   4. let the visitor move between characters without leaving the page
   Missing or invalid storage never breaks the page: it falls back to the
   first file and says so.
   ========================================================================== */
(function () {
  'use strict';
  const YAC = window.YAC;
  const { $, $$, esc, store, KEYS, env, wait } = YAC;

  let current = null;
  let fx = null;

  /* ---------- Which character? ---------- */
  function resolveCharacter() {
    const id = new URLSearchParams(location.search).get('id') || store.get(KEYS.character, null);
    const found = id ? YAC.getCharacter(id) : null;
    if (found) return { c: found, note: null };
    const available = YAC.CHARACTERS.filter((c) => YAC.characterArt(c.id)?.cutout);
    const fallback = available[0] || YAC.CHARACTERS[0];
    const note = id
      ? `The saved file “${esc(id)}” does not exist. Showing ${esc(fallback.name)} instead.`
      : `No file was selected (or this browser blocks storage). Showing ${esc(fallback.name)}.`;
    store.set(KEYS.character, fallback.id);
    return { c: fallback, note };
  }

  /* ---------- Rendering ---------- */
  const byId = (id) => YAC.getCharacter(id);
  function portrait(c, cls = '') {
    const art = YAC.characterArt(c.id);
    const img = art ? `<img src="${art.src}.webp" srcset="${art.src}-sm.webp 420w, ${art.src}.webp 900w" sizes="(max-width: 760px) 80vw, 40vw" width="${art.w}" height="${art.h}" alt="${esc(c.name)}, official artwork" decoding="async">` : '';
    return `<div class="portrait ${cls}${art && art.cutout ? ' is-cutout' : ''}${art ? '' : ' is-fallback'}" data-fallback-host>
      ${img}<span class="portrait__fallback" lang="ja" aria-hidden="true">${esc(c.nameJP.replace(/\s/g, ''))}</span>
    </div>`;
  }

  function render(c) {
    const root = document.documentElement;
    root.style.setProperty('--c1', c.theme.primary);
    root.style.setProperty('--c2', c.theme.secondary);
    root.style.setProperty('--cink', c.theme.ink);
    root.dataset.theme = c.theme.key;
    document.title = `${c.name} · YOU ARE CURSED`;
    $('meta[name="description"]').setAttribute('content', `${c.name} (${c.nameJP}): ${c.epithet}. File from YOU ARE CURSED, a Jujutsu Kaisen fan experience.`);

    // hero
    $('#charGlyph').textContent = c.glyph;
    $('#charEyebrow').textContent = c.group;
    $('#charName').textContent = c.name;
    $('#charNameJp').textContent = c.nameJP;
    $('#charEpithet').textContent = c.epithet;
    $('#charPortrait').innerHTML = portrait(c, 'portrait--hero');
    $$('#charPortrait img').forEach(YAC.bindImageFallback);
    const art = YAC.characterArt(c.id);
    $('#charArtCredit').textContent = art ? `${art.label} · ©芥見下々/集英社・呪術廻戦製作委員会` : 'Artwork slot: add an official image to show it here.';

    // dossier (required: voice actor)
    $('#charFacts').innerHTML = [
      ['Grade', c.grade], ['Affiliation', c.affiliation], ['Birthday', c.birthday], ['Technique', c.technique],
    ].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
    $('#charVoice').innerHTML = `
      <div><dt><span lang="ja">日本語</span> Japanese voice</dt><dd>${esc(c.voice.jp)}</dd></div>
      <div><dt>English dub</dt><dd>${esc(c.voice.en)}</dd></div>`;

    // biography + role
    $('#charBio').textContent = c.bio;
    $('#charRole').textContent = c.role;

    // abilities: tap / click / keyboard to expand
    $('#charAbilities').innerHTML = c.abilities.map((a, i) => `
      <li class="ability">
        <button type="button" class="ability__head" aria-expanded="${i === 0}" aria-controls="ab-${i}" id="abh-${i}">
          <span class="ability__jp" lang="ja">${esc(a.jp)}</span>
          <span class="ability__name">${esc(a.name)}</span>
          <span class="ability__idx">${String(i + 1).padStart(2, '0')}</span>
        </button>
        <div class="ability__body" id="ab-${i}" role="region" aria-labelledby="abh-${i}" ${i === 0 ? '' : 'hidden'}><p>${esc(a.text)}</p></div>
      </li>`).join('');
    $$('.ability__head').forEach((b) => b.addEventListener('click', () => {
      const open = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', String(open));
      $('#' + b.getAttribute('aria-controls')).hidden = !open;
      if (open) { fx && fx.burst(); YAC.audio.sfx('energy'); }
    }));

    // signature / domain
    $('#sigLabel').textContent = c.signature.label;
    $('#sigName').textContent = c.signature.name;
    $('#sigJp').textContent = c.signature.jp;

    // relationships → switch in place
    $('#charRelations').innerHTML = c.relations.map((r) => {
      const o = byId(r.id);
      if (!o || !YAC.characterArt(o.id)?.cutout) return '';
      return `<li><button type="button" class="relation" data-switch="${o.id}" style="--rc:${o.theme.primary}" data-cursor="Open">
        ${portrait(o, 'portrait--mini')}
        <span class="relation__name">${esc(o.name)} <span lang="ja">${esc(o.nameJP)}</span></span>
        <span class="relation__note">${esc(r.note)}</span>
      </button></li>`;
    }).join('');
    $$('#charRelations img').forEach(YAC.bindImageFallback);

    // classified (spoilers)
    $('#charClassified').innerHTML = c.classified.map((t, i) => `
      <li><button type="button" class="redacted" aria-expanded="false" aria-label="Classified entry ${i + 1}: reveal the spoiler">
        <span class="redacted__bar" aria-hidden="true"></span><span class="redacted__text">${esc(t)}</span>
      </button></li>`).join('');
    $$('.redacted').forEach((b) => b.addEventListener('click', () => {
      const on = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', String(on));
      b.setAttribute('aria-label', on ? 'Hide the spoiler' : `Reveal the spoiler`);
      YAC.audio.sfx('glitch');
    }));

    // navigation rail
    $$('.rail__item').forEach((b) => { const on = b.dataset.switch === c.id; b.classList.toggle('is-on', on); b.setAttribute('aria-current', on ? 'true' : 'false'); });
    const featured = YAC.CHARACTERS.filter((item) => YAC.characterArt(item.id)?.cutout);
    const i = featured.findIndex((item) => item.id === c.id), n = featured.length;
    const prev = featured[(i - 1 + n) % n], next = featured[(i + 1) % n];
    $('#prevChar').dataset.switch = prev.id; $('#prevChar .navbtn__name').textContent = prev.name;
    $('#nextChar').dataset.switch = next.id; $('#nextChar .navbtn__name').textContent = next.name;
    $('#charCounter').textContent = `${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`;

    if (fx) fx.setTheme(c.theme);
    current = c;
  }

  function buildRail() {
    const featured = YAC.CHARACTERS.filter((c) => YAC.characterArt(c.id)?.cutout);
    $('#charRail').innerHTML = featured.map((c) => `
      <li><button type="button" class="rail__item" data-switch="${c.id}" style="--rc:${c.theme.primary}" aria-label="${esc(c.name)}" data-cursor="${esc(c.name)}">
        <span lang="ja" aria-hidden="true">${esc(c.glyph)}</span>
      </button></li>`).join('');
  }

  /* ---------- Switching characters without reloading ---------- */
  let switching = false;
  async function switchTo(id) {
    const next = byId(id);
    if (!next || !YAC.characterArt(next.id)?.cutout || switching || (current && next.id === current.id)) return;
    switching = true;
    YAC.selectCharacter(id);
    YAC.audio.sfx('whoosh');
    const veil = $('#pageVeil');
    veil.style.setProperty('--c1', next.theme.primary);
    veil.querySelector('[data-veil-glyph]').textContent = next.glyph;
    veil.querySelector('[data-veil-name]').textContent = next.name;
    veil.classList.add('is-on');
    await wait(env.reducedMotion ? 30 : 650);
    render(next);
    if (YAC.nav.lenis) YAC.nav.lenis.scrollTo(0, { immediate: true }); else window.scrollTo(0, 0);
    enterAnimation();
    veil.classList.remove('is-on');
    switching = false;
  }

  function enterAnimation() {
    if (!window.gsap || env.reducedMotion) return;
    gsap.fromTo('.char-hero__glyph', { scale: 1.3, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.6, ease: 'expo.out' });
    gsap.fromTo('#charName', { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.1, ease: 'expo.out', delay: 0.1 });
    gsap.fromTo('#charNameJp', { y: -40, opacity: 0 }, { y: 0, opacity: 1, duration: 1.2, ease: 'expo.out', delay: 0.2 });
    gsap.fromTo('.portrait--hero', { y: 80, opacity: 0, scale: 1.05 }, { y: 0, opacity: 1, scale: 1, duration: 1.4, ease: 'expo.out', delay: 0.15 });
    gsap.fromTo('.char-hero__meta > *', { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.07, delay: 0.4, ease: 'power3.out' });
  }

  function scrollReveals() {
    if (!window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    $$('[data-reveal="fade"]').forEach((el) => {
      gsap.from(el, { y: 40, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });
    // portrait parallax while scrolling the hero
    gsap.to('#charPortrait', { yPercent: -10, ease: 'none', scrollTrigger: { trigger: '.char-hero', start: 'top top', end: 'bottom top', scrub: 1 } });
    gsap.to('.char-hero__glyph', { yPercent: 25, ease: 'none', scrollTrigger: { trigger: '.char-hero', start: 'top top', end: 'bottom top', scrub: 1 } });
  }

  /* ---------- Audio: respect the visitor's earlier choice ---------- */
  function initAudio() {
    YAC.audio.bindControls();
    YAC.audio.setScene('character', 0);
    if (store.get(KEYS.sound, 'on') !== 'off') YAC.audio.start();
  }

  document.addEventListener('DOMContentLoaded', async () => {
    YAC.effects.init();
    YAC.nav.initCharacterPage();
    YAC.interactions.initCharacterPage();
    initAudio();
    buildRail();
    fx = YAC.characterFX ? YAC.characterFX($('#charFx')) : null;

    const { c, note } = resolveCharacter();
    render(c);
    if (note) {
      const n = $('#charNotice');
      n.innerHTML = note;
      n.hidden = false;
    }
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-switch]');
      if (b) { e.preventDefault(); switchTo(b.dataset.switch); }
    });
    document.addEventListener('keydown', (e) => {
      if (/input|textarea/i.test(e.target.tagName)) return;
      if (e.key === 'ArrowRight') $('#nextChar').click();
      if (e.key === 'ArrowLeft') $('#prevChar').click();
    });
    $('#sigBtn').addEventListener('click', () => { fx && fx.signature(); YAC.audio.sfx('domain'); });

    document.documentElement.classList.remove('is-loading');
    await wait(60);
    $('#pageVeil').classList.remove('is-on');
    enterAnimation();
    scrollReveals();
  });
})();
