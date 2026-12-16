(() => {
 const portal = document.getElementById('heroPortal');
 if (!portal) return;
 const button = portal.querySelector('.portal-switch');
 const name = document.getElementById('portalName');
 const power = document.getElementById('portalPower');
 const glyph = portal.querySelector('.portal-glyph');
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 button.addEventListener('click', () => {
   const active = portal.classList.toggle('is-sukuna');
   button.setAttribute('aria-pressed', String(active));
   name.textContent = active ? 'RYOMEN SUKUNA' : 'SATORU GOJO';
   power.textContent = active ? 'MALEVOLENT SHRINE' : 'SIX EYES / LIMITLESS';
   glyph.textContent = active ? '伏魔御厨子' : '無量空処';
   portal.querySelector('.portal-gojo').setAttribute('aria-hidden', String(active));
   portal.querySelector('.portal-sukuna').setAttribute('aria-hidden', String(!active));
 });
 portal.addEventListener('pointermove', e => {
   if (reduced.matches || e.pointerType !== 'mouse') return;
   const r = portal.getBoundingClientRect();
   portal.style.setProperty('--mx', `${((e.clientX-r.left)/r.width-.5)*18}px`);
   portal.style.setProperty('--my', `${((e.clientY-r.top)/r.height-.5)*12}px`);
 });
 portal.addEventListener('pointerleave', () => {portal.style.setProperty('--mx','0px');portal.style.setProperty('--my','0px');});
})();
