const clamp = value => Math.max(0, Math.min(1, value));

export function processScrollStep({scrollY, start, distance, count=3}) {
  if (count < 1) return 0;
  return Math.min(count - 1, Math.floor(clamp((scrollY - start) / Math.max(1, distance)) * count));
}

export function processRevealReady({top,bottom,viewportHeight,pinTop=0,workspaceTop=0,pinned=false}) {
  if(pinned&&workspaceTop>pinTop+1)return false;
  const height=bottom-top;
  const visible=Math.min(bottom,viewportHeight-24)-Math.max(top,pinTop);
  return height>0&&visible>=Math.min(180,height*.35);
}

export function processCompletionState(completed,{type,index}) {
  if(type==='reset'||(type==='enter'&&index===0))return new Set();
  if(type==='complete')return new Set([...completed,index]);
  return completed;
}

export function processAllowedStep(current,requested,ready){
  if(current<0)return 0;
  if(requested<=current)return requested;
  return ready.has(current)?Math.min(requested,current+1):current;
}

export function initProcessShowcase(page, {window:win=window, document:doc=document}={}) {
  const track=page.querySelector('[data-process-showcase]');
  const buttons=[...track.querySelectorAll('[data-process-step]')];
  const panels=[...track.querySelectorAll('[data-process-stage]')];
  const nav=track.querySelector('.process-step-nav');
  const media=win.matchMedia('(prefers-reduced-motion: reduce)');
  const previousScrollRestoration=win.history?.scrollRestoration;
  const workspace=track.querySelector('[data-process-workspace]');
  const chats=panels.map(panel=>panel.querySelector('.process-chat-thread'));
  const completionNotes=buttons.map(button=>button.querySelector('[data-process-completion]'));
  // Captions persist across stages; each visit unlocks after its current playback.
  let completed=new Set(),ready=new Set();
  let active=false, pinned=false, frame=0, current=-1, start=0, distance=1, pinTop=0;
  let rangesReady=false,panelStarts=[],panelEnds=[];
  function updateNavigation(){
    buttons.forEach((button,index)=>button.setAttribute('aria-disabled',String(!media.matches&&processAllowedStep(current,index,ready)!==index)));
  }
  function unlock(index){
    if(!active||page.hidden||!chats[index]?.classList.contains('is-chat-playing')||(pinned&&index!==current))return;
    ready.add(index);updateNavigation();
  }
  function finishChat(index){
    const noteWasVisible=completed.has(index);
    updateCompletion({type:'complete',index});
    if(noteWasVisible||media.matches||!completionNotes[index])unlock(index);
  }
  function updateCompletion(action){
    completed=processCompletionState(completed,action);
    buttons.forEach((button,index)=>{
      button.classList.toggle('is-chat-complete',completed.has(index));
      completionNotes[index]?.setAttribute('aria-hidden',String(!completed.has(index)));
    });
  }
  chats.forEach((chat,index)=>{
    const messages=[...chat.querySelectorAll('.process-chat-message')];
    chat.addEventListener('animationend',event=>{
      if(event.animationName!=='process-chat-arrive'||event.target!==messages.at(-1))return;
      if(!active||page.hidden||!chat.classList.contains('is-chat-playing')||(pinned&&index!==current))return;
      finishChat(index);
    });
  });
  completionNotes.forEach((note,index)=>note?.addEventListener('animationend',event=>{
    if(event.target===note&&event.animationName==='process-note-arrive'&&completed.has(index))unlock(index);
  }));
  chats.forEach(chat=>chat?.querySelectorAll('.process-chat-message').forEach((message,index)=>message.style.setProperty('--chat-delay',`${index*1000}ms`)));
  function resetChats(){
    ready.clear();updateNavigation();
    panels.forEach(panel=>panel.classList.remove('is-stage-ready'));
    chats.forEach(chat=>{
      chat?.classList.remove('is-chat-playing');
      chat?.classList.toggle('has-chat-motion',active&&!media.matches);
    });
  }
  function revealChats(workspaceTop){
    panels.forEach((panel,index)=>{
      const chat=chats[index];
      if(panel.hidden||index!==current||!chat||chat.classList.contains('is-chat-playing'))return;
      const rect=chat.getBoundingClientRect();
      if(!processRevealReady({top:rect.top,bottom:rect.bottom,viewportHeight:win.innerHeight,pinTop,workspaceTop,pinned}))return;
      panel.classList.add('is-stage-ready');
      chat.classList.add('is-chat-playing');
      if(media.matches)finishChat(index);
    });
  }
  function show(index,force=false) {
    if(index===current&&!force)return;
    if(index===0&&current>0)resetChats();
    if(index!==current){
      ready.delete(index);
      panels[index].classList.remove('is-stage-ready');
      chats[index]?.classList.remove('is-chat-playing');
    }
    if(index!==current)updateCompletion({type:'enter',index});
    if(pinned&&current!==index&&current>=0){
      panels[current].classList.remove('is-stage-ready');
      chats[current]?.classList.remove('is-chat-playing');
    }
    const focused=panels.some((panel,i)=>i!==index&&panel.contains(doc.activeElement));
    current=index;track.dataset.currentStep=String(index+1);
    updateNavigation();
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
  function read(force=false) {
    if(!active||page.hidden||doc.hidden)return;
    let workspaceTop=workspace.getBoundingClientRect().top;
    const requested=pinned?(workspaceTop>pinTop+1?0:processScrollStep({scrollY:win.scrollY,start,distance,count:panels.length})):
      panels.reduce((result,panel,i)=>panel.getBoundingClientRect().top<=pinTop+win.innerHeight*.35?i:result,0);
    const index=media.matches?requested:processAllowedStep(current,requested,ready);
    show(index,force);
    const range=getScrollRange();
    if(range&&win.scrollY>range.max+1){
      win.scrollTo({top:range.max,behavior:'instant'});
      workspaceTop=workspace.getBoundingClientRect().top;
    }
    revealChats(workspaceTop);
  }
  function getScrollRange(){
    if(!active||page.hidden||current<0||media.matches||ready.has(current)||!rangesReady)return null;
    const max=pinned?start+distance*(current+1)/panels.length-2:
      (panelStarts[current+1]??panelEnds[current])-win.innerHeight+24;
    return {max:Math.max(0,max)};
  }
  function queue(){if(active&&!page.hidden&&!doc.hidden&&!frame)frame=win.requestAnimationFrame(()=>{frame=0;read();});}
  function cancel(){if(frame)win.cancelAnimationFrame(frame);frame=0;}
  function measure() {
    if(!active||page.hidden)return;
    rangesReady=false;
    const header=doc.querySelector('.site-header')?.getBoundingClientRect().height||80;
    pinTop=header+20;
    const available=win.innerHeight-pinTop-24;
    pinned=win.innerWidth>=900&&available>=660&&!media.matches;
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
    start=Math.max(0,track.getBoundingClientRect().top+win.scrollY-pinTop);
    read(true);
    panelStarts=panels.map(panel=>panel.getBoundingClientRect().top+win.scrollY);
    panelEnds=panels.map(panel=>panel.getBoundingClientRect().bottom+win.scrollY);
    rangesReady=true;read();
  }
  function go(index, focus=false) {
    if(!active)return;
    if(!media.matches&&processAllowedStep(current,index,ready)!==index)return;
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
  win.addEventListener('keydown',event=>{
    if(event.defaultPrevented||event.ctrlKey||event.metaKey||event.altKey||event.target?.closest?.('input,textarea,select,[contenteditable="true"],dialog'))return;
    if(!['ArrowDown','PageDown','End',' '].includes(event.key))return;
    if(event.key===' '&&event.target?.closest?.('button,a'))return;
    const range=getScrollRange();if(!range)return;
    const next=event.key==='End'?Infinity:win.scrollY+(event.key==='ArrowDown'?48:win.innerHeight*.9);
    if(next<=range.max)return;
    event.preventDefault();win.scrollTo({top:range.max,behavior:'smooth'});
  });
  media.addEventListener('change',()=>{updateCompletion({type:'reset'});resetChats();measure();});
  doc.addEventListener('visibilitychange',()=>{cancel();if(!doc.hidden&&active)measure();});
  doc.fonts?.ready.then(()=>{if(active)measure();});
  return {setActive(value){
    if(active===value)return;
    active=value;
    if(previousScrollRestoration!==undefined)win.history.scrollRestoration=value?'manual':previousScrollRestoration;
    cancel();current=-1;updateCompletion({type:'reset'});resetChats();if(value)measure();
  },refresh:measure,getScrollRange};
}
