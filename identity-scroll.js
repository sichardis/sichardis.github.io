const clamp=value=>Math.max(0,Math.min(1,value));

export function identityGradientVisibility({heroBottom,headerBottom,viewport,active=true}){
  if(!active)return 0;
  // Hold the color while the identity is pinned; fade only as that section exits.
  return clamp((heroBottom-headerBottom)/Math.max(1,viewport-headerBottom));
}

export function identityScrollTrack(viewport){
  const motion=Math.min(1200,Math.max(600,viewport*1.18));
  const hold=Math.min(720,Math.max(360,viewport*.65));
  return {motion,hold,total:motion+hold};
}

export function identityScrollProgress({top,height,viewport,pinned=false,distance=0,pinTop=0,reduced=false,pageScroll}){
  if(reduced)return 1;
  if(Number.isFinite(pageScroll))return clamp(pageScroll/Math.max(1,distance));
  const raw=pinned?clamp((pinTop-top)/Math.max(1,distance)):clamp((viewport*.88-top)/Math.max(140,height+viewport*.24));
  // Scroll changes the physical pose of the strand, including its free end.
  return raw;
}

export function initIdentityScroll(home,hero,pin,scene,renderer,{window:win=window,document:doc=document,fromPageTop=false}={}){
  const media=win.matchMedia('(prefers-reduced-motion: reduce)');
  const steps=[...scene.querySelectorAll('.identity-step')],artwork=scene.querySelector('.thread-artwork');
  let active=!home.hidden,ready=false,failed=false,frame=0,lastStep=-1,pinned=false,distance=0,pinTop=0,current=0,target=0,previousTime=0;
  scene.dataset.motionState='preparing';
  steps.forEach(step=>{step.classList.add('is-visible');step.removeAttribute('aria-hidden');});
  function cancel(){win.cancelAnimationFrame(frame);frame=0;previousTime=0;}
  function measure(){
    if(!active||home.hidden)return;
    const header=doc.querySelector('.site-header')?.getBoundingClientRect().height||80;
    const available=win.innerHeight-header-(fromPageTop?0:48);
    const headingHeight=fromPageTop?(home.querySelector('.process-page-heading')?.getBoundingClientRect().height||0):0;
    const content=scene.getBoundingClientRect().height+48+headingHeight;
    pinned=!media.matches&&win.innerWidth>=900&&available>=content&&available>=400;
    const track=identityScrollTrack(win.innerHeight);
    distance=pinned?track.motion:0;
    pinTop=header+(fromPageTop?0:16);
    hero.classList.toggle('has-scroll-knot',pinned);
    hero.style.setProperty('--identity-pin-height',`${available}px`);
    hero.style.setProperty('--identity-scroll-distance',`${pinned?track.total:0}px`);
    hero.style.setProperty('--identity-pin-top',`${pinTop}px`);
  }
  function read(){
    const rect=(pinned?hero:artwork).getBoundingClientRect();
    return identityScrollProgress({top:rect.top,height:rect.height,viewport:win.innerHeight,pinned,distance:fromPageTop?identityScrollTrack(win.innerHeight).motion:distance,pinTop,reduced:media.matches||failed,pageScroll:fromPageTop?win.scrollY:undefined});
  }
  function draw(value){
    renderer.render(value);scene.dataset.scrollProgress=value.toFixed(4);
    const step=value<.28?0:value<.82?1:2;
    if(step!==lastStep){lastStep=step;steps.forEach((item,i)=>item.classList.toggle('is-current',i===step));}
  }
  function tick(time){
    frame=0;
    if(!active||home.hidden||doc.hidden||!ready)return;
    target=read();
    const delta=previousTime?Math.min(48,time-previousTime):16;previousTime=time;
    current=media.matches?1:current+(target-current)*(1-Math.exp(-delta/190));
    if(Math.abs(target-current)<.0006)current=target;
    draw(current);
    if(current!==target)frame=win.requestAnimationFrame(tick);else previousTime=0;
  }
  function queue(){if(active&&!home.hidden&&!doc.hidden&&ready&&!frame)frame=win.requestAnimationFrame(tick);}
  function refresh(){
    cancel();measure();if(!ready||!active||home.hidden)return;
    current=target=read();draw(current);queue();
  }
  renderer.ready.then(()=>{
    ready=true;scene.dataset.motionState=media.matches?'static':'scroll';refresh();
  }).catch(()=>{
    failed=true;hero.classList.remove('has-scroll-knot');scene.dataset.motionState='fallback';
    const canvas=artwork.querySelector('[data-rope-canvas]'),fallback=artwork.querySelector('[data-rope-fallback]');
    if(canvas)canvas.hidden=true;if(fallback)fallback.hidden=false;
  });
  win.addEventListener('scroll',queue,{passive:true});
  win.addEventListener('resize',refresh);
  doc.addEventListener('visibilitychange',()=>{cancel();if(!doc.hidden)refresh();});
  media.addEventListener('change',()=>{scene.dataset.motionState=media.matches?'static':'scroll';refresh();});
  // Keyboard focus always exposes the matching stage without hiding its content.
  scene.addEventListener('focusin',queue);
  if(win.ResizeObserver)new win.ResizeObserver(refresh).observe(scene);
  doc.fonts?.ready.then(refresh);
  measure();
  return {setActive(value){active=value;cancel();if(value)refresh();},refresh};
}
