/* ==========================================================================
   YOU ARE CURSED — main.js (home page boot)
   Order: loader → world → content from data → interactions → scenes → gate.
   The visitor must press ENTER before any sound plays.
   ========================================================================== */
(function () {
  'use strict';
  const YAC = window.YAC;
  const { $, $$, esc, env } = YAC;

  /* ---------- Content rendered from data.js ---------- */
  function renderShow() {
    const s = YAC.SHOW;
    $$('[data-show="title"]').forEach((el) => { el.textContent = s.title; });
    $$('[data-show="description"]').forEach((el) => { el.textContent = s.description; });
    $$('[data-show="year"]').forEach((el) => { el.textContent = s.releaseYear; });
    $$('[data-show="seasons"]').forEach((el) => { el.textContent = s.seasons; });
    $$('[data-show="studio"]').forEach((el) => { el.textContent = s.studio; });
    $$('[data-show="creator"]').forEach((el) => { el.textContent = s.creator; });
    const g = $('[data-show="genre"]');
    if (g) g.innerHTML = s.genre.map((x) => `<li>${esc(x)}</li>`).join('');
    const list = $('[data-show="seasonList"]');
    if (list) list.innerHTML = s.seasonList.map((x) => `<li><b>${esc(x.label)}</b><span>${esc(x.arc)}</span><time>${esc(x.years)}</time></li>`).join('') + `<li class="is-next"><b>Next</b><span>${esc(s.upcoming)}</span></li>`;
  }

  // The banner is a fan of the official key visuals; each one is an arc
  function renderBanner() {
    let any = false;
    $$('[data-fan]').forEach((img) => {
      const art = YAC.ART.scenes[img.dataset.fan];
      if (!art) { img.remove(); return; }
      any = true;
      img.src = YAC.sceneArt(img.dataset.fan, true);
      if (!art.ext) img.srcset = `${art.src}-sm.webp 820w, ${art.src}.webp 1500w`;
      img.sizes = '(max-width: 760px) 58vw, 420px';
      YAC.bindImageFallback(img);
    });
    if (!any && !$('#openingFilm')) document.documentElement.classList.add('no-art');
    const last = YAC.ARCS[YAC.ARCS.length - 1];
    const n = last && (last.range.match(/(\d+)\s*$/) || [])[1];
    if (n) $$('[data-show="episodes"]').forEach((el) => { el.textContent = n; });
  }

  /* ---------- Merch catalogue + local wishlist ---------- */
  function renderMerch() {
    const grid = $('#merchGrid'); if (!grid) return;
    const items = [
      ['gojo-hoodie.webp','Marshmello Balance Black Hoodie','APPAREL','JJK streetwear'],
      ['fifth-anniversary-art.webp','5th Anniversary Collection','ARTWORK','Anniversary visual'],
      ['collectible-item.webp','Jujutsu Kaisen Collectible','COLLECTIBLE','Character goods'],
      ['ball-chain-mascots.webp','Ball Chain Mascots','MASCOTS','Six character lineup'],
      ['mini-pouch.webp','Jujutsu Kaisen Mini Pouch','ACCESSORY','Shibuya × Culling Game'],
      ['anime-apparel.webp','Official Anime Apparel','APPAREL','TOHO animation Store'],
      ['choso-figure.webp','Choso Maximatic Figure','FIGURE','Bandai Spirits'],
      ['gojo-nendoroid-news.webp','Gojo Nendoroid','FIGURE','Satoru Gojo'],
      ['gojo-nendoroid.webp','Gojo — Tokyo Jujutsu High','FIGURE','Nendoroid collection']
    ];
    let saved=[]; try { saved=JSON.parse(localStorage.getItem('yac-merch-wishlist')||'[]'); } catch(e) {}
    grid.innerHTML=items.map((item,i)=>`<article class="merch-card" data-reveal="up"><div class="merch-card__visual"><span class="merch-card__index">OBJ. ${String(i+1).padStart(2,'0')}</span><span class="merch-card__type">${item[2]}</span><img src="assets/images/merch/${item[0]}" alt="${esc(item[1])}" loading="lazy" decoding="async"></div><div class="merch-card__body"><div><h3 class="merch-card__name">${esc(item[1])}</h3><p class="merch-card__detail">${esc(item[3])}</p></div><button class="merch-card__save" type="button" data-save-merch="${i}" aria-label="Save ${esc(item[1])} to wishlist" aria-pressed="${saved.includes(i)}">${saved.includes(i)?'♥':'＋'}</button></div></article>`).join('');
    grid.addEventListener('click',e=>{const b=e.target.closest('[data-save-merch]');if(!b)return;const id=Number(b.dataset.saveMerch);saved=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];try{localStorage.setItem('yac-merch-wishlist',JSON.stringify(saved));}catch(err){}b.setAttribute('aria-pressed',String(saved.includes(id)));b.textContent=saved.includes(id)?'♥':'＋';});
    if (window.gsap && window.ScrollTrigger && !env.reducedMotion) { gsap.fromTo('.merch-card',{y:34,opacity:0},{y:0,opacity:1,duration:.7,stagger:.08,ease:'power3.out',scrollTrigger:{trigger:'#merchGrid',start:'top 82%'}}); }
  }

  /* ---------- Loader + gate ---------- */
  async function boot() {
    const bar = $('#loaderBar'), pct = $('#loaderPct');
    const loader = YAC.createLoader((p) => {
      if (bar) bar.style.transform = `scaleX(${p})`;
      if (pct) pct.textContent = String(Math.round(p * 100)).padStart(3, '0');
    });
    loader.fonts();

    if (YAC.ART.scenes.shibuya) loader.image(YAC.sceneArt('shibuya', true));
    loader.add(YAC.entrance.loaded);

    YAC.effects.init();
    let ok = false;
    try { ok = await YAC.world.init($('#world')); } catch (err) { console.warn('3D world unavailable:', err); }
    if (!ok) document.documentElement.classList.add('no-webgl');

    renderShow();
    renderBanner();

    renderMerch();
    YAC.nav.init();
    YAC.interactions.init();
    YAC.techniques.init();
    YAC.audio.bindControls();
    try { YAC.audio.setScene('tokyo', 0); YAC.audio.start(); } catch (err) { console.warn(err); }
    YAC.scenes.init();

    await loader.all();
    document.documentElement.classList.remove('is-loading');
    YAC.nav.unlock();
    YAC.scenes.intro();
    YAC.perf.startMonitor();
  }

  document.addEventListener('DOMContentLoaded', () => {
    boot().catch((err) => {
      // never leave the visitor stuck behind the loader
      console.error(err);
      document.documentElement.classList.remove('is-loading', 'gate-open');
      const gate = $('#gate'); if (gate) gate.hidden = true;
    });
  });
})();
