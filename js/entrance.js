/* The wallpaper loops at its own speed. Scroll moves the title and reveals Shibuya. */
(() => {
  const $=s=>document.querySelector(s);
  const root=document.documentElement, home=$('#home'), reel=$('.reel'), story=$('#shibuya');
  const film=$('#openingFilm'), toggle=$('#moonToggle'), type=$('.moon-type');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=x=>Math.min(1,Math.max(0,x));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
  let running=false, wanted=!reduced.matches, inView=true, frame=0;
  let height=1, distance=1, offset=0, prior=-1;

  const loaded=new Promise(resolve=>{
    if(film.readyState>=2||film.error)return resolve();
    film.addEventListener('loadeddata',resolve,{once:true});
    film.addEventListener('error',resolve,{once:true});
    setTimeout(resolve,2300);
  });
  function status(){
    const paused=film.paused;
    toggle.classList.toggle('is-paused',paused);
    toggle.title=paused?'Play wallpaper':'Pause wallpaper';
    toggle.setAttribute('aria-label',toggle.title);
  }
  function sync(){
    if(running && wanted && inView && !document.hidden && !YAC.effects.frozen){
      if(film.paused)film.play().catch(status);
    }else film.pause();
    status();
  }
  toggle.onclick=()=>{wanted=film.paused;sync()};
  film.addEventListener('play',status);
  film.addEventListener('pause',status);
  document.addEventListener('visibilitychange',sync);
  YAC.effects.onFreeze(sync);

  // The left edge of Yuji's silhouette in the 1440 x 810 artwork. Apply the
  // same cover crop as the film, so the letters slide behind his hair and coat.
  const profile=[[695,439],[707,447],[718,450],[715,440],[725,449],[745,449],[741,453],
    [770,460],[757,464],[780,470],[773,476],[786,476],[773,487],[777,499],[770,498],
    [760,546],[774,554],[801,545],[818,558],[838,573],[823,597],[846,604],[822,634],
    [833,672],[822,713],[808,750],[806,810],[652,810],[635,762],[611,719],[609,703],
    [585,657],[560,641],[559,631],[591,649],[560,620],[604,647],[629,680],[651,702],
    [686,728],[688,664],[699,638],[685,641],[700,623],[688,625],[723,585],[716,584],
    [705,592],[678,576],[670,568],[671,551],[662,546],[655,529],[643,532],[647,527],
    [636,526],[642,521],[630,518],[640,514],[632,506],[640,506],[632,497],[645,501],
    [638,490],[646,485],[635,481],[656,482],[645,473],[663,473],[650,463],[675,465],
    [661,455],[684,458],[670,449],[698,453]];
  function measure(){
    const width=reel.clientWidth;
    height=reel.offsetHeight;
    distance=Math.max(1,home.offsetHeight-height);
    offset=home.getBoundingClientRect().top+scrollY;
    const scale=Math.max(width/1440,height/810);
    const left=(width-1440*scale)*.5, top=(height-810*scale)*.48;
    const points=profile.map(([x,y])=>(left+x*scale).toFixed(1)+'px '+(top+y*scale).toFixed(1)+'px');
    type.style.clipPath='polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,'+points.join(',')+','+points[0]+')';
    reel.style.setProperty('--edge',(left+657*scale)+'px');
    prior=-1;
    paint();
  }
  function paint(){
    frame=0;
    const y=scrollY-offset, rm=reduced.matches;
    const p=clamp(y/(rm?height:distance));
    if(prior===p)return;
    prior=p;
    const entering=rm?p<.75:p<.975;
    root.classList.toggle('at-entrance',entering);
    if(!entering && inView && root.classList.contains('menu-open')){
      root.classList.remove('menu-open');
      $('#menuBtn').setAttribute('aria-expanded','false');
    }
    if(entering!==inView){inView=entering;sync()}
    const mix=rm?1:smooth((p-.38)/.59);
    const fade=rm?0:smooth((p-.04)/.47);
    const controls=rm?1:1-smooth(p/.29);
    reel.style.setProperty('--drift',rm?0:smooth(p/.64));
    reel.style.setProperty('--zoom',rm?1:1+.23*smooth(p/.86));
    reel.style.setProperty('--copy',1-fade);
    reel.style.setProperty('--controls',controls);
    $('.reel-foot').inert=controls<.12;
    story.style.setProperty('--dy',rm?'0px':Math.max(-height,Math.min(0,y-distance))+'px');
    story.style.setProperty('--mix',Math.min(1,4*mix));
    story.style.setProperty('--iris',mix*110+'%');
    story.style.setProperty('--words',rm?1:smooth((p-.7)/.29));
    story.classList.toggle('arrived',mix>=.999);
    story.classList.toggle('near-film',mix>0);
    story.inert=mix<.87;
  }
  function start(){running=true;measure();sync()}
  addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(paint)},{passive:true});
  addEventListener('resize',measure,{passive:true});
  addEventListener('pageshow',measure);
  reduced.addEventListener('change',()=>{wanted=!reduced.matches;measure();sync()});
  window.ScrollTrigger?.addEventListener('refresh',measure);
  YAC.entrance={loaded,start};
  measure();
})();
