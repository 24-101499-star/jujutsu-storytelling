(()=>{
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const clips=[...document.querySelectorAll('.chapter-video')];
 const active=new Set();let frame=0;
 function draw(){frame=0;for(const video of active){const section=video.parentElement;const r=section.getBoundingClientRect();const p=Math.max(0,Math.min(1,(innerHeight-r.top)/(innerHeight+r.height)));const t=reduced.matches?0:p;section.style.setProperty('--film-scale',1.015+t*.06);section.style.setProperty('--film-x',`${Math.sin(t*Math.PI*2)*.65}%`);section.style.setProperty('--film-y',`${-t*.75}%`);}}
 function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
 const observer=new IntersectionObserver(entries=>{for(const e of entries){const v=e.target.matches('video')?e.target:e.target.querySelector('video');if(e.isIntersecting){active.add(v);if(!reduced.matches)v.play().catch(()=>{});}else{active.delete(v);v.pause();}}schedule();},{threshold:0});
 clips.forEach(v=>observer.observe(v.closest('#shibuya')||v));
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});
 reduced.addEventListener('change',()=>{for(const v of active){if(reduced.matches)v.pause();else v.play().catch(()=>{});}schedule()});
})();