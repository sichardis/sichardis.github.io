export function heroSwipeStep(dx,dy,threshold=44){
  if(Math.abs(dx)<threshold||Math.abs(dx)<=Math.abs(dy)*1.25)return 0;
  return dx>0?1:-1;
}

export function initHeroSwipe(track,{advance,setDragging=()=>{},now=()=>performance.now()}){
  let gesture=null,suppressClickUntil=0,wheelDistance=0,lastWheel=0,wheelLocked=false;
  function finish(event,cancelled=false){
    if(!gesture||event.pointerId!==gesture.id)return;
    const drag=gesture.dragging;
    const step=cancelled?0:heroSwipeStep(event.clientX-gesture.x,event.clientY-gesture.y);
    gesture=null;
    track.classList.remove('is-hero-dragging');
    if(track.hasPointerCapture?.(event.pointerId))track.releasePointerCapture(event.pointerId);
    setDragging(false);
    if(drag||step)suppressClickUntil=now()+450;
    if(step)advance(step);
  }
  track.addEventListener('pointerdown',event=>{
    if(event.button!==0||event.isPrimary===false)return;
    suppressClickUntil=0;
    if(!event.target.closest('.project-hero-image'))return;
    gesture={id:event.pointerId,x:event.clientX,y:event.clientY,dragging:false};
    setDragging(true);
  });
  track.addEventListener('pointermove',event=>{
    if(!gesture||event.pointerId!==gesture.id)return;
    const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
    if(!gesture.dragging&&Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.25){
      gesture.dragging=true;
      track.classList.add('is-hero-dragging');
      track.setPointerCapture?.(event.pointerId);
    }
    if(gesture.dragging&&event.cancelable)event.preventDefault();
  });
  track.addEventListener('pointerup',event=>finish(event));
  track.addEventListener('pointercancel',event=>finish(event,true));
  track.addEventListener('lostpointercapture',event=>finish(event,true));
  track.addEventListener('click',event=>{
    if(now()>=suppressClickUntil)return;
    suppressClickUntil=0;
    event.preventDefault();event.stopImmediatePropagation();
  },true);
  track.addEventListener('dragstart',event=>{
    if(event.target.closest('.project-hero-image'))event.preventDefault();
  });
  track.addEventListener('wheel',event=>{
    if(event.ctrlKey||event.metaKey||Math.abs(event.deltaX)<=Math.abs(event.deltaY)*1.25)return;
    if(event.cancelable)event.preventDefault();
    const time=now();
    const delta=event.deltaX*(event.deltaMode===1?16:event.deltaMode===2?track.clientWidth:1);
    if(time-lastWheel>220||Math.sign(delta)!==Math.sign(wheelDistance)){wheelDistance=0;wheelLocked=false;}
    lastWheel=time;
    if(wheelLocked)return;
    wheelDistance+=delta;
    if(Math.abs(wheelDistance)<60)return;
    advance(wheelDistance>0?1:-1);
    wheelLocked=true;
  },{passive:false});
}
