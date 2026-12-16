/* ==========================================================================
   YOU ARE CURSED — scenes.js
   Scroll → one continuous camera move through the 3D world (world.js).
   Each chapter of the page owns a stretch of the camera path; the stretches
   are joined end to end, so the journey never cuts.

   Motion personalities per chapter (from the art direction and the camera
   study of the anime's first opening):
     Shibuya    slow and atmospheric: long calm takes, 1–2 % drift
     Anomaly    flash frames, then silence: the world stops
     Energy     the light follows your hand
     Jujutsu    a climb out of the city into dawn
     Arcs       a gallery walk past the official key visuals
     Sorcerers  whip-pans between characters, then a hold
     Domain     one long continuous fall through the domain
     Finale     the camera pulls back: the whole thread, at once
   ========================================================================== */
(function () {
  'use strict';
  const YAC = window.YAC;
  const { $, $$, env, wait, clamp } = YAC;

  let W, R, nav;
  const audio = () => YAC.audio;

  /* ---------- Rig tweening (colour arrays go through a proxy) ---------- */
  const colorTransitions = {};
  function setRig(vars, duration = 1, ease = 'power2.inOut') {
    const scalars = {};
    Object.keys(vars).forEach((k) => {
      const v = vars[k];
      if (Array.isArray(v) && Array.isArray(R[k])) {
        const from = R[k].slice(), proxy = { t: 0 };
        colorTransitions[k]?.kill();
        colorTransitions[k] = gsap.to(proxy, { t: 1, duration, ease, onUpdate: () => { for (let i = 0; i < v.length; i++) R[k][i] = from[i] + (v[i] - from[i]) * proxy.t; } });
      } else scalars[k] = v;
    });
    return gsap.to(R, Object.assign({ duration, ease, overwrite: 'auto' }, scalars));
  }

  /* ---------- Atmospheres ---------- */
  const NIGHT = { sky: [0.01, 0.012, 0.028], horizon: [0.035, 0.03, 0.055], skyInk: [0.14, 0.08, 0.22], skyInkAmt: 0.35, fog: [0.022, 0.02, 0.035] };
  const MOODS = {
    home: Object.assign({}, NIGHT, { threadReveal: 0, threadSwell: 0, motes: 0, fogDensity: 0.024, rain: 0.35, wet: 1, city: 1, signs: 0.9, cross: 1, thread: 0.9, threadDanger: 0, exposure: 0.95, saturation: 0.95, reveal: 0, curtain: 0, domain: 0, void: 0, shrine: 0, slash: 0, focusAmt: 0, freeze: 0, rainSpeed: 1 }),
    shibuya: Object.assign({}, NIGHT, { fogDensity: 0.026, rain: 0.8, wet: 1, city: 1, signs: 1, cross: 1, thread: 1, threadDanger: 0, exposure: 1, saturation: 1, reveal: 0, focusAmt: 0 }),
    energy: { motes: 1, moteColor: [0.62, 0.5, 0.9], fog: [0.03, 0.02, 0.045], fogDensity: 0.03, rain: 0.25, city: 0.6, signs: 0.35, thread: 1.3, threadDanger: 0.25, reveal: 1, exposure: 1.15, focusAmt: 0 },
    high: { motes: 0.35, moteColor: [0.9, 0.85, 0.8], sky: [0.09, 0.085, 0.14], horizon: [0.42, 0.34, 0.36], skyInk: [0.35, 0.28, 0.4], skyInkAmt: 0.5, fog: [0.2, 0.17, 0.21], fogDensity: 0.012, rain: 0, city: 0, signs: 0, thread: 1, threadDanger: 0, reveal: 0, curtain: 0, exposure: 1.05, saturation: 0.9, focusAmt: 0 },
    episodes: { motes: 0.6, moteColor: [0.62, 0.5, 0.9], sky: [0.02, 0.018, 0.03], horizon: [0.07, 0.055, 0.08], skyInk: [0.2, 0.12, 0.3], skyInkAmt: 0.5, fog: [0.035, 0.03, 0.045], fogDensity: 0.022, rain: 0.1, city: 0, thread: 1, threadDanger: 0, exposure: 1.05, saturation: 1, reveal: 0, curtain: 0 },
    sorcerers: { motes: 0.3, sky: [0.015, 0.015, 0.03], horizon: [0.05, 0.06, 0.1], fog: [0.04, 0.05, 0.09], fogDensity: 0.03, rain: 0, city: 0, thread: 1.1, threadDanger: 0, focusAmt: 0, reveal: 0 },
    techniques: { motes: 0.4, moteColor: [0.9, 0.2, 0.25], sky: [0.02, 0.01, 0.012], horizon: [0.1, 0.03, 0.04], fog: [0.06, 0.02, 0.025], fogDensity: 0.03, rain: 0, city: 0, thread: 0.8, threadDanger: 0.6, focusAmt: 0 },
    domain: { motes: 0.8, moteColor: [0.7, 0.6, 1.0], sky: [0.01, 0.01, 0.02], horizon: [0.03, 0.02, 0.05], fog: [0.02, 0.015, 0.03], fogDensity: 0.02, rain: 0, city: 0, thread: 1, threadDanger: 0.5, domain: 1, focusAmt: 0, reveal: 0 },
    finale: Object.assign({}, NIGHT, { motes: 0, fogDensity: 0.0035, rain: 0.35, wet: 1, city: 1, signs: 1, thread: 1.4, threadDanger: 1, threadReveal: 1, threadSwell: 1, focusX: 0, focusY: 2, focusZ: -190, focusAmt: 1, domain: 0, void: 0, shrine: 0, slash: 0, curtain: 0.35, exposure: 1, saturation: 0.95, reveal: 0 }),
  };
  const mood = (name, d = 1.4) => setRig(name === 'finale' ? MOODS[name] : Object.assign({ threadReveal: 0, threadSwell: 0 }, MOODS[name]), d);

  /* ---------- Chapters → camera path ---------- */
  const CHAPTERS = [
    { sel: '#home', from: 'heroStart', to: 'hero', mood: 'home' },
    { sel: '#shibuya', from: 'hero', to: 'crossing', mood: 'shibuya' },
    { sel: '#anomaly', from: 'crossing', to: 'curtain', mood: null },
    { sel: '#energy', from: 'curtain', to: 'energy', mood: 'energy' },
    { sel: '#jujutsu-high', from: 'energy', to: 'arcsIn', mood: 'high' },
    { sel: '#episodes', from: 'arcsIn', to: 'arcsOut', mood: 'episodes' },
    { sel: '#sorcerers', from: 'arcsOut', to: 'sorcerers', mood: 'sorcerers' },
    { sel: '#techniques', from: 'sorcerers', to: 'techniques', mood: 'techniques' },
    { sel: '#domain', from: 'techniques', to: 'domain', mood: 'domain' },
    { sel: '#finale', from: 'domainDeep', to: 'finale', mood: 'finale' },
  ];
  let bounds = [];
  const ease = (x) => x * x * (3 - 2 * x) * 0.35 + x * 0.65; // gentle in/out, never stalls
  function measure() {
    bounds = CHAPTERS.map((c) => {
      const el = $(c.sel);
      if (!el) return null;
      const wrap = el.parentElement && el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el;
      return { c, top: wrap.getBoundingClientRect().top + window.scrollY };
    }).filter(Boolean);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bounds.forEach((b, i) => { b.end = i < bounds.length - 1 ? bounds[i + 1].top : max; });
    bounds[0].top = 0;
  }
  function uAt(y) {
    if (!bounds.length) return 0;
    let b = bounds[0];
    for (const x of bounds) if (y >= x.top) b = x;
    let from = W.stopU(b.c.from), to = W.stopU(b.c.to);
    // the domain chapter continues through the descent only once a domain is open
    if (b.c.sel === '#domain' && document.documentElement.classList.contains('in-domain')) to = W.stopU('domainDeep');
    const k = clamp((y - b.top) / Math.max(1, b.end - b.top), 0, 1);
    return from + (to - from) * ease(k);
  }
  function driveCamera() {
    ScrollTrigger.create({
      start: 0, end: 'max',
      onUpdate: (self) => {
        if (anomalyRunning) return;
        R.u = uAt(self.scroll());
        // falling through an open domain: the world turns around you (one long take)
        const d = bounds.find((b) => b.c.sel === '#domain');
        if (d && document.documentElement.classList.contains('in-domain') && !env.reducedMotion) {
          const k = clamp((self.scroll() - d.top) / Math.max(1, d.end - d.top), 0, 1);
          R.roll = k * k * 1.6;
        }
      },
      onRefresh: (self) => { measure(); R.u = uAt(self.scroll()); },
    });
    measure();
  }

  /* ---------- Section → mood / audio / HUD ---------- */
  function sectionState(sel, onEnter) {
    const el = $(sel);
    if (!el) return;
    ScrollTrigger.create({
      trigger: el, start: 'top 55%', end: 'bottom 45%',
      onEnter: () => activate(el, onEnter, 1), onEnterBack: () => activate(el, onEnter, -1),
    });
  }
  function activate(el, fn, dir) {
    $$('[data-chapter-label]').forEach((n) => { n.textContent = el.dataset.chapter || ''; });
    document.documentElement.dataset.scene = el.id;
    if (el.dataset.audio && audio()) audio().setScene(el.dataset.audio);
    fn && fn(dir);
  }

  /* ---------- Typography reveals: one personality per chapter ---------- */
  function revealType(root) {
    // chars rise out of a mask (default)
    $$('[data-reveal="chars"]', root).forEach((el) => {
      const chars = YAC.split(el, 'chars');
      gsap.set(chars, { yPercent: 110, opacity: 0 });
      ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true,
        onEnter: () => gsap.to(chars, { yPercent: 0, opacity: 1, duration: env.reducedMotion ? 0.01 : 0.9, ease: 'expo.out', stagger: 0.022 }) });
    });
    // words surface from blur (cursed energy)
    $$('[data-reveal="words"]', root).forEach((el) => {
      const words = YAC.split(el, 'words');
      gsap.set(words, { opacity: 0, filter: 'blur(8px)' });
      ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true,
        onEnter: () => gsap.to(words, { opacity: 1, filter: 'blur(0px)', duration: env.reducedMotion ? 0.01 : 0.9, ease: 'power2.out', stagger: 0.03 }) });
    });
    // Animate only when a file enters the viewport. A jump to this chapter must never hide a file.
    if (!env.reducedMotion && 'IntersectionObserver' in window) {
      const files = new IntersectionObserver(entries=>{
        for(const {target,isIntersecting} of entries){
          if(!isIntersecting)continue;
          files.unobserve(target);
          target.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)'}],
            {duration:500, easing:'cubic-bezier(.16,1,.3,1)'});
        }
      });
      $$('[data-reveal="wipe"]',root).forEach(el=>files.observe(el));
    }
    // glitch-in for supernatural moments
    $$('[data-reveal="glitch"]', root).forEach((el) => {
      gsap.set(el, { opacity: 0 });
      ScrollTrigger.create({ trigger: el, start: 'top 80%', once: true,
        onEnter: () => { gsap.to(el, { opacity: 1, duration: 0.05, repeat: 5, yoyo: true, onComplete: () => gsap.set(el, { opacity: 1 }) }); YAC.effects.glitch(380, el); } });
    });
  }

  /* ---------- 01 Home ---------- */
  function home() {
    sectionState('#home', () => mood('home'));
  }

  /* ---------- 02 Shibuya: slow descent, words appear in the rain ---------- */
  function tokyo() {
    sectionState('#shibuya', () => mood('shibuya'));
  }

  /* ---------- 03 Reality breaks ---------- */
  let anomalyPlayed = false, anomalyRunning = false;
  async function playAnomaly(full) {
    if (anomalyRunning) return;
    anomalyRunning = true;
    const sec = $('#anomaly');
    const t1 = $('#anomalyLine1'), t2 = $('#anomalyLine2'), t3 = $('#anomalyLine3');
    [t1, t2, t3].forEach((t) => t && gsap.set(t, { opacity: 0 }));
    const rm = env.reducedMotion;
    if (full && !rm) {
      nav && nav.lock();
      for (let i = 0; i < 4; i++) {           // flash frames before silence
        R.flash = 0.5; R.glitch = 0.8; R.rgb = 1.4;
        YAC.effects.glitch(90, sec);
        await wait(80);
        R.flash = 0; R.glitch = 0; R.rgb = 0.4;
        await wait(70);
      }
    }
    // THE WORLD STOPS: rain hangs in the air, sound cuts, the camera stops
    R.rainSpeed = 0; R.freeze = 1;
    audio() && audio().cut(true);
    sec.classList.add('is-stopped');
    gsap.to(t1, { opacity: 1, duration: 0.2 });
    await YAC.scramble($('span', t1) || t1, '…DID YOU FEEL THAT?', rm ? 0 : 900);
    await wait(rm ? 300 : 1100);
    gsap.to(t1, { opacity: 0, duration: 0.4 });
    gsap.to(t2, { opacity: 1, duration: 0.6 });
    audio() && audio().sfx('whoosh');
    // the Curtain (帳) pours down over the crossing; the thread turns red
    setRig({ threadDanger: 1 }, 1.8);
    await new Promise((r) => gsap.to(R, { curtain: 1, duration: rm ? 0.4 : 2.2, ease: 'power2.in', onComplete: r }));
    if (!rm) { R.freeze = 0; R.rainSpeed = -2.4; YAC.effects.glitch(500, sec); await wait(420); }   // rain runs backwards
    R.rainSpeed = 1; R.freeze = 0;
    audio() && audio().cut(false);
    audio() && audio().sfx('heartbeat');
    sec.classList.remove('is-stopped');
    gsap.to(t2, { opacity: 0, duration: 0.3 });
    
    setRig({ signs: 0.55, skyInkAmt: 0.9, skyInk: [0.35, 0.1, 0.25], exposure: 1.05 }, 1.2);
    gsap.fromTo(t3, { opacity: 0, scale: 1.15, filter: 'blur(14px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: rm ? 0.2 : 0.9, ease: 'expo.out' });
    audio() && audio().sfx('impact', 0.9);
    nav && nav.unlock();
    anomalyPlayed = true;
    anomalyRunning = false;
    R.u = uAt(window.scrollY);
    YAC.apparitions && YAC.apparitions.enable();
  }
  function anomaly() {
    const st = ScrollTrigger.create({
      trigger: '#anomaly', start: 'top top', end: '+=160%', pin: true,
      onEnter: () => setTimeout(() => {
        // Skip the sequence on a menu jump. Leave the destination lighting intact.
        if (!st.isActive) { if (!anomalyPlayed) { anomalyPlayed = true; YAC.apparitions && YAC.apparitions.enable(); } return; }
        playAnomaly(!anomalyPlayed);
      }, 60),
      onEnterBack: () => setRig({ curtain: 1, threadDanger: 1 }, 0.8),
    });
    sectionState('#anomaly');
  }

  /* ---------- 04 Cursed energy ---------- */
  function energyScene() { sectionState('#energy', () => mood('energy', 1.2)); }

  /* ---------- 05 Jujutsu High: climb into dawn ---------- */
  function high() {
    sectionState('#jujutsu-high', () => { mood('high', 2); audio() && audio().sfx('whoosh'); });
  }

  /* ---------- 06 Arcs: scroll, tap or turn the seven windows ---------- */
  function episodes() {
    const list=YAC.ARCS, sec=$('#episodes'), idx=$('#arcIndex');
    const dialog=$('#arcDialog'), panel=$('#arcPanel'), print=$('.vault-print');
    const title=$('#openArc'), flat=$('.vault-flat'), n=list.length;
    const number=i=>String(i+1).padStart(2,'0');
    const wrap=i=>(i+n)%n;
    let current=-1, file=0, trigger;
    const summary=$('#arcSummary');
    idx.innerHTML=list.map((a,i)=>'<li><button type="button" data-arc="'+a.id+'" aria-label="'+number(i)+' '+YAC.esc(a.name)+'" title="'+YAC.esc(a.name)+'"><span lang="ja">'+YAC.esc(a.jp)+'</span><small>'+number(i)+'</small></button></li>').join('');
    const buttons=$$('button',idx);
    function rows(a){
      if(!a.episodes.length)return '';
      return '<ol class="eplist">'+a.episodes.map(([num,t,d])=>'<li><b>'+String(num).padStart(2,'0')+'</b><span>'+YAC.esc(t)+'</span><time>'+YAC.esc(d)+'</time></li>').join('')+'</ol>';
    }
    function show(i){
      if(current===i)return;
      current=i;
      const a=list[i];
      buttons.forEach((b,k)=>b.setAttribute('aria-current',String(k===i)));
      $('#arcName').textContent=a.name;
      $('#arcKanji').textContent=a.jp;
      $('#arcRange').textContent=a.season+' · '+a.range+' · '+a.aired;
      $('#arcSynopsis').textContent=a.text;
      $('#arcRows').innerHTML=rows(a);
      summary.scrollTop=0;
      title.setAttribute('aria-label','Open '+a.name+' poster and episodes');
      if(!W.ready){
        const img=$('img',flat);
        img.src=YAC.sceneArt(a.poster,true);
        img.alt=a.name;
      }
      if(!env.reducedMotion)gsap.fromTo(summary,{opacity:.58,x:10},{opacity:1,x:0,duration:.28,overwrite:true});
    }
    // The centre of each interval is a stop, with a smooth dolly to the next.
    let settle;
    function follow(self){
      const raw=clamp(self.progress*n-.5,0,n-1), start=Math.floor(raw);
      const t=clamp((raw-start-.21)/.58,0,1);
      const position=start+t*t*(3-2*t);
      const stop=Math.round(position);
      clearTimeout(settle);
      if(W.ready){
        W.walkArcs(env.reducedMotion ? stop : position);
        // Finish the turn when the wheel stops between two prints. The page stays put.
        if(!env.reducedMotion && stop!==position) settle=setTimeout(()=>W.walkArcs(stop),190);
      }
      show(stop);
    }
    show(0);
    trigger=ScrollTrigger.create({
      trigger:sec, start:'top top', end:()=>'+='+Math.round(innerHeight*n*.88), pin:true,
      onUpdate:follow, onRefresh:follow
    });
    function go(i){
      clearTimeout(settle);
      i=wrap(i);
      window.scrollTo({top:trigger.start+(trigger.end-trigger.start)*(i+.5)/n,behavior:'instant'});
      ScrollTrigger.update();
      if(W.ready)W.walkArcs(i);
      show(i);
    }
    buttons.forEach((b,i)=>b.addEventListener('click',()=>i===current?open(i):go(i)));
    $$('[data-step]',sec).forEach(b=>b.addEventListener('click',()=>go(current+Number(b.dataset.step))));
    function zoom(on){
      print.setAttribute('aria-pressed',String(on));
      $('span',print).textContent=on?'−':'+';
    }
    function aim(e){
      const r=print.getBoundingClientRect();
      print.style.setProperty('--mx',clamp((e.clientX-r.left)/r.width,0,1)*100+'%');
      print.style.setProperty('--my',clamp((e.clientY-r.top)/r.height,0,1)*100+'%');
    }
    print.addEventListener('pointermove',aim);
    print.addEventListener('click',e=>{
      if(e.detail)aim(e);
      else{print.style.setProperty('--mx','50%');print.style.setProperty('--my','50%');}
      zoom(print.getAttribute('aria-pressed')!=='true');
    });
    function display(i){
      file=wrap(i);
      const a=list[file];
      zoom(false);
      const image=$('img',print);
      image.src=YAC.sceneArt(a.poster,false);
      image.alt=a.name+' poster';
      $('#fileIndex').textContent='ARC '+number(file)+' / '+n.toString().padStart(2,'0');
      const episodes=rows(a);
      panel.innerHTML=`<p class="vault-date">${a.season} / ${a.range} · ${a.aired}</p>
        <h3 id="fileName">${YAC.esc(a.name)}</h3>
        <p class="vault-jp" lang="ja">${YAC.esc(a.jp)}</p>
        <p class="arc__text">${YAC.esc(a.text)}</p>${episodes}`;
      panel.scrollTop=0;
      $('.vault-spread').scrollTop=0;
      if(!env.reducedMotion){
        gsap.fromTo(print,{clipPath:'polygon(0 0,0 0,0 100%,0 100%)'},{clipPath:'polygon(0 0,130% 0,100% 100%,0 100%)',duration:.48,ease:'power3.out',overwrite:true});
        gsap.fromTo(panel,{opacity:.1,x:18},{opacity:1,x:0,duration:.38,overwrite:true});
      }
    }
    function open(i){
      display(i);
      dialog.showModal();
      document.documentElement.classList.add('reading-arc');
    }
    $('#closeArc').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>{zoom(false);document.documentElement.classList.remove('reading-arc');});
    $$('[data-turn]',dialog).forEach(b=>b.onclick=()=>display(file+Number(b.dataset.turn)));
    title.onclick=flat.onclick=()=>open(current);
    sec.addEventListener('click',e=>{
      if(dialog.open||e.target.closest('button,dialog,.arc-panel,.episodes__head')||!W.ready)return;
      const id=W.pickArc(e.clientX,e.clientY);
      const i=list.findIndex(a=>a.id===id);
      if(i===current) open(i);
      else if(i!==-1)go(i);
    });
    document.addEventListener('keydown',e=>{
      const dir=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
      if(!dir||e.altKey||e.metaKey||e.ctrlKey||e.target.closest('input,select,textarea'))return;
      if(dialog.open)display(file+dir);
      else if(trigger.isActive&&!document.documentElement.classList.contains('menu-open'))go(current+dir);
      else return;
      e.preventDefault();
    });
    let touch;
    sec.addEventListener('touchstart',e=>{
      touch=e.touches.length===1&&print.getAttribute('aria-pressed')!=='true'?e.touches[0]:null;
    },{passive:true});
    sec.addEventListener('touchend',e=>{
      if(!touch)return;
      const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
      touch=null;
      if(Math.abs(dx)<42||Math.abs(dx)<1.5*Math.abs(dy))return;
      const dir=dx<0?1:-1;
      if(dialog.open)display(file+dir);else go(current+dir);
    },{passive:true});
    sectionState('#episodes',()=>mood('episodes',.72));
  }

  /* ---------- 07 Character gallery ---------- */
  function sorcerers() {
    YAC.archive.mount();
    sectionState('#sorcerers', () => mood('sorcerers'));
  }
  function hexToRgb(hex) { const n = parseInt(hex.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; }

  /* ---------- 08 Techniques ---------- */
  function techniques() { sectionState('#techniques', () => mood('techniques')); }

  /* ---------- 09 Domain ---------- */
  function domain() {
    sectionState('#domain', () => { if (!document.documentElement.classList.contains('in-domain')) mood('domain', 1.2); });
  }
  async function expandDomain(kind) {
    const d = YAC.DOMAINS[kind];
    const root = document.documentElement;
    const full = kind === 'shrine' && YAC.interactions.foundFingers().length >= YAC.interactions.TOTAL_FINGERS;
    root.classList.add('in-domain');
    root.dataset.domain = kind;
    const portrait = $('#domainPortrait'); if (portrait) { portrait.src = 'assets/images/characters/' + d.owner + '.webp'; portrait.alt = d.owner === 'gojo' ? 'Satoru Gojo' : 'Ryomen Sukuna'; }
    window.dispatchEvent(new Event('yac-domain-sound')); 
    audio() && audio().setScene('domain');
    audio() && audio().sfx('domain');
    YAC.apparitions && YAC.apparitions.disable();
    const title = $('#domainTitle'), sub = $('#domainSub'), body = $('#domainText');
    if (title) title.textContent = '';
    if (!env.reducedMotion) { for (let i = 0; i < 3; i++) { W.pulse('glitch'); await wait(90); } }
    W.pulse('flash');
    if (kind === 'void') setRig({ void: 1, shrine: 0, slash: 0, threadDanger: 0, exposure: 1.05, fog: [0.7, 0.78, 0.9], fogDensity: 0.006 }, env.reducedMotion ? 0.3 : 1.6);
    else { setRig({ shrine: 1, void: 0, slash: full ? 1 : 0.6, threadDanger: 1, exposure: 1.1, fog: [0.25, 0.0, 0.02], fogDensity: 0.02 }, env.reducedMotion ? 0.3 : 1.2);  }
    $('#domainStage') && $('#domainStage').classList.add('is-expanded');
    if (sub) sub.textContent = 'Domain Expansion · 領域展開';
    if (title) await YAC.scramble(title, d.name, 900);
    const jp = $('#domainTitleJp'); if (jp) jp.textContent = d.jp;
    if (body) body.textContent = d.text + (full ? ' With six of Sukuna’s fingers sealed, the shrine cuts at full force.' : '');
    ScrollTrigger.refresh();
    YAC.toast(`<b>Domain Expansion · ${YAC.esc(d.name)}</b> Keep scrolling: the camera falls through the domain.`);
  }
  function closeDomain() {
    const root = document.documentElement;
    if (!root.classList.contains('in-domain')) return;
    root.classList.remove('in-domain');
    delete root.dataset.domain;
    setRig({ void: 0, shrine: 0, slash: 0, roll: 0 }, 1.2);
    $('#domainStage') && $('#domainStage').classList.remove('is-expanded');
    YAC.domainControls && YAC.domainControls.reset();
    YAC.apparitions && YAC.apparitions.enable();
    ScrollTrigger.refresh();
  }

  /* ---------- 10 Finale: pull back, the whole thread ---------- */
  function finale() {
    sectionState('#finale', () => {
      closeDomain();
      mood('finale', 1.6);
      const g = YAC.interactions.gradeFor(YAC.energy.get());
      $$('[data-final-grade]').forEach((n) => { n.textContent = g.name; });
      $$('[data-final-grade-jp]').forEach((n) => { n.textContent = g.jp; });
    });
    const lines = $$('#finale .final-line');
    gsap.timeline({ scrollTrigger: { trigger: '#finale', start: 'top 60%', end: 'center center', scrub: 1 } })
      .fromTo(lines[0], { opacity: 0, letterSpacing: '0.6em' }, { opacity: 1, letterSpacing: '0.04em', ease: 'none' })
      .fromTo(lines[1], { opacity: 0, scale: 1.3, filter: 'blur(12px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', ease: 'none' });
  }

  /* ---------- Replay ---------- */
  function replay() {
    closeDomain();
    anomalyPlayed = false;
    gsap.set('#anomaly .anomaly-line', { opacity: 0 });
    setRig({ curtain: 0, threadReveal: 0, threadDanger: 0 }, 0.6);
    nav && nav.scrollTo(0, { duration: env.reducedMotion ? 0 : 2.4 });
  }

  /* ---------- Intro after ENTER: fall from the sky into Shibuya ---------- */
  function intro() {
    mood('home', 2.4);
    R.u = 0;
    YAC.entrance?.start();
  }

  YAC.scenes = {
    init() {
      W = YAC.world; R = W.rig; nav = YAC.nav;
      gsap.registerPlugin(ScrollTrigger);
      revealType(document);
      home(); tokyo(); anomaly(); energyScene(); high(); episodes(); sorcerers(); techniques(); domain(); finale();
      $$('[data-replay]').forEach((b) => b.addEventListener('click', replay));
      $$('[data-close-domain]').forEach((b) => b.addEventListener('click', closeDomain));
      driveCamera();
      ScrollTrigger.refresh();
    },
    intro, expandDomain, closeDomain, playAnomaly,
  };
})();
