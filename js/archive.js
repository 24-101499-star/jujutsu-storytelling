/* A single 3D character selector with direct links to profiles. */
(() => {
  const { $, $$, CHARACTERS:list, world, env, characterArt, nav }=window.YAC;
  function mount(){
    const section=$('#sorcerers'), index=$('#personIndex');
    const count=list.length, num=i=>String(i+1).padStart(2,'0');
    let current=-1, trigger, gesture=null, lock=false;
    $('#characterTotal').textContent=num(count-1);
    const keys=list.map((c,i)=>{
      const li=document.createElement('li'),b=document.createElement('button');
      b.type='button';b.textContent=num(i);b.title=c.name;
      b.setAttribute('aria-label','Select '+c.name);
      b.onclick=()=>go(i);
      li.append(b);index.append(li);return b;
    });
    function align(){
      const key=keys[current];
      const delta=key.getBoundingClientRect().left-index.getBoundingClientRect().left+key.offsetWidth/2-index.clientWidth/2;
      index.scrollLeft+=delta;
    }
    function show(i){
      if(i===current)return;
      current=i;
      const c=list[i];
      if(world.ready)world.choosePerson(i);
      $('#flatCharacter img').src=characterArt(c.id).src+'.webp';
      $('#characterNumber').textContent=num(i);
      $('#personLine').textContent=c.epithet;
      $('#personName').textContent=c.name;
      $('#openCharacter').setAttribute('aria-label','Open '+c.name+' file');
      section.style.setProperty('--file-accent',c.theme.primary);
      keys.forEach((b,j)=>b.setAttribute('aria-current',String(i===j)));
      align();
      if(!env.reducedMotion)gsap.fromTo($('.vault-caption',section),{opacity:.4,y:9},{opacity:1,y:0,duration:.32,overwrite:true});
    }
    function follow(t){show(Math.min(count-1,Math.floor(t.progress*count)));}
    function go(i){
      i=(i+count)%count;
      window.scrollTo({top:trigger.start+(trigger.end-trigger.start)*(i+.5)/count,behavior:'instant'});
      ScrollTrigger.update();show(i);
    }
    function open(){
      if(lock)return;
      lock=true;
      nav.goToCharacter(list[current].id);
    }
    window.addEventListener('pageshow',()=>{lock=false;$('#pageVeil').classList.remove('is-on');});
    show(0);
    trigger=ScrollTrigger.create({
      trigger:section,start:'top top',end:'+=520%',pin:true,refreshPriority:0,
      onUpdate:follow,onRefresh:t=>{follow(t);align();}
    });
    $('#flatCharacter').onclick=$('#openCharacter').onclick=open;
    $$('[data-person-step]',section).forEach(b=>b.onclick=()=>go(current+Number(b.dataset.personStep)));
    section.addEventListener('click',e=>{
      if(!world.ready||e.target.closest('button,a,ol,.vault-head'))return;
      const hit=world.pickPerson(e.clientX,e.clientY);
      const i=list.findIndex(c=>c.id===hit);
      if(i===current)open();
      else if(i!==-1)go(i);
    });
    section.addEventListener('touchstart',e=>{
      gesture=e.touches.length===1&&!e.target.closest('ol,button')?e.touches[0]:null;
    },{passive:true});
    section.addEventListener('touchend',e=>{
      if(!gesture)return;
      const dx=e.changedTouches[0].clientX-gesture.clientX,dy=e.changedTouches[0].clientY-gesture.clientY;
      gesture=null;
      if(Math.abs(dx)>42&&Math.abs(dx)>1.5*Math.abs(dy))go(current+(dx<0?1:-1));
    },{passive:true});
    section.addEventListener('touchcancel',()=>{gesture=null;});
    document.addEventListener('keydown',e=>{
      if(document.querySelector('dialog[open]')||document.documentElement.classList.contains('menu-open'))return;
      if(e.altKey||e.metaKey||e.ctrlKey||e.target.closest('input,select,textarea'))return;
      if(Math.abs(section.getBoundingClientRect().top)>1)return;
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();go(current+(e.key==='ArrowLeft'?-1:1));
        if(index.contains(e.target))keys[current].focus({preventScroll:true});
      }else if(e.key==='Enter'&&!e.target.closest('button,a')){e.preventDefault();open();}
    });
  }
  YAC.archive={mount};
})();
