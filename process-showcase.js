const clamp = value => Math.max(0, Math.min(1, value));

export function processScrollStep({scrollY, start, distance, count=3}) {
  if (count < 1) return 0;
  return Math.min(count - 1, Math.floor(clamp((scrollY - start) / Math.max(1, distance)) * count));
}

export function initProcessShowcase(page, {window:win=window, document:doc=document}={}) {
  const track=page.querySelector('[data-process-showcase]');
  const buttons=[...track.querySelectorAll('[data-process-step]')];
  const panels=[...track.querySelectorAll('[data-process-stage]')];
  const nav=track.querySelector('.process-step-nav');
  const media=win.matchMedia('(prefers-reduced-motion: reduce)');
  const chat=track.querySelector('.process-chat-thread');
  const chatObserver=chat&&win.IntersectionObserver?new win.IntersectionObserver(entries=>{
    if(!active||media.matches)return;
    entries.forEach(entry=>{
      if(!entry.isIntersecting)return;
      chat.classList.add('is-chat-playing');
      chatObserver.unobserve(chat);
    });
  },{threshold:.35,rootMargin:'0px 0px -48px 0px'}):null;
  if(chatObserver){
    chat.querySelectorAll('.process-chat-message').forEach((message,index)=>message.style.setProperty('--chat-delay',`${index*560}ms`));
  }
  function resetChat(){
    chatObserver?.disconnect();
    chat?.classList.remove('has-chat-motion','is-chat-playing');
    if(active&&chatObserver&&!media.matches){chat.classList.add('has-chat-motion');chatObserver.observe(chat);}
  }
  let active=false, pinned=false, frame=0, current=-1, start=0, distance=1, pinTop=0;
  function show(index) {
    if(index===current)return;
    const focused=panels.some((panel,i)=>i!==index&&panel.contains(doc.activeElement));
    current=index;track.dataset.currentStep=String(index+1);
    buttons.forEach((button,i)=>{
      button.setAttribute('aria-current',i===index?'step':'false');
      if(pinned){button.setAttribute('aria-selected',String(i===index));button.tabIndex=i===index?0:-1;}
    });
    panels.forEach((panel,i)=>{
      panel.classList.toggle('is-current',i===index);
      panel.hidden=pinned&&i!==index;
      if(panel.hidden)panel.setAttribute('inert','');else panel.removeAttribute('inert');
    });
    if(pinned&&focused)buttons[index].focus({preventScroll:true});
  }
  function read() {
    if(!active||page.hidden||doc.hidden)return;
    const index=pinned?processScrollStep({scrollY:win.scrollY,start,distance,count:panels.length}):
      panels.reduce((result,panel,i)=>panel.getBoundingClientRect().top<=pinTop+win.innerHeight*.35?i:result,0);
    show(index);
  }
  function queue(){if(active&&!page.hidden&&!doc.hidden&&!frame)frame=win.requestAnimationFrame(()=>{frame=0;read();});}
  function cancel(){if(frame)win.cancelAnimationFrame(frame);frame=0;}
  function measure() {
    if(!active||page.hidden)return;
    const header=doc.querySelector('.site-header')?.getBoundingClientRect().height||80;
    pinTop=header+20;
    const available=win.innerHeight-pinTop-24;
    pinned=win.innerWidth>=900&&available>=600&&!media.matches;
    distance=Math.round(available*2.7);
    track.classList.toggle('is-scroll-driven',pinned);
    track.style.setProperty('--process-pin-top',`${pinTop}px`);
    track.style.setProperty('--process-pin-height',`${available}px`);
    track.style.setProperty('--process-runway',`${distance}px`);
    nav.setAttribute('role',pinned?'tablist':'navigation');
    buttons.forEach(button=>{
      button.setAttribute('role',pinned?'tab':'button');
      if(!pinned){button.removeAttribute('aria-selected');button.tabIndex=0;}
    });
    panels.forEach(panel=>panel.setAttribute('role',pinned?'tabpanel':'region'));
    start=track.getBoundingClientRect().top+win.scrollY-pinTop;
    current=-1;read();
  }
  function go(index, focus=false) {
    if(!active)return;
    const top=pinned?start+distance*(index+.1)/panels.length:
      panels[index].getBoundingClientRect().top+win.scrollY-pinTop;
    win.scrollTo({top:Math.max(0,top),behavior:media.matches?'instant':'smooth'});
    if(focus)buttons[index].focus({preventScroll:true});
  }
  buttons.forEach((button,i)=>{
    button.addEventListener('click',()=>go(i));
    button.addEventListener('keydown',event=>{
      if(!pinned)return;
      let next=i;
      if(event.key==='ArrowRight')next=(i+1)%buttons.length;
      else if(event.key==='ArrowLeft')next=(i+buttons.length-1)%buttons.length;
      else if(event.key==='Home')next=0;
      else if(event.key==='End')next=buttons.length-1;
      else return;
      event.preventDefault();go(next,true);
    });
  });
  win.addEventListener('scroll',queue,{passive:true});
  win.addEventListener('resize',measure,{passive:true});
  media.addEventListener('change',()=>{measure();resetChat();});
  doc.addEventListener('visibilitychange',()=>{cancel();if(!doc.hidden&&active)measure();});
  doc.fonts?.ready.then(()=>{if(active)measure();});
  return {setActive(value){active=value;cancel();resetChat();if(value)measure();},refresh:measure};
}
