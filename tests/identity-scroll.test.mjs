import test from 'node:test';
import assert from 'node:assert/strict';
import {identityScrollProgress,identityGradientVisibility,identityScrollTrack,initIdentityScroll} from '../identity-scroll.js';

function setup({width=1512,height=900,stageHeight=420}={}){
  const frames=new Map(),listeners={},docListeners={},draws=[];let id=0,time=0,resolve,reject;
  const media={matches:false,addEventListener(_,fn){this.change=fn;}};
  const win={innerWidth:width,innerHeight:height,matchMedia:()=>media,addEventListener(type,fn){listeners[type]=fn;},requestAnimationFrame(fn){frames.set(++id,fn);return id;},cancelAnimationFrame(id){frames.delete(id);}};
  function node(){const classes=new Set();return {hidden:false,dataset:{},style:{setProperty(k,v){this[k]=v;}},classList:{add(n){classes.add(n);},remove(n){classes.delete(n);},toggle(n,on){on?classes.add(n):classes.delete(n);},contains:n=>classes.has(n)},removeAttribute(){},addEventListener(){}};}
  const home=node(),hero=node(),pin=node(),scene=node(),artwork=node(),canvas=node(),fallback=node(),steps=[node(),node(),node()];
  let top=96,artTop=600;
  hero.getBoundingClientRect=()=>({top,height:1537});artwork.getBoundingClientRect=()=>({top:artTop,height:200});
  scene.getBoundingClientRect=()=>({height:stageHeight});scene.querySelectorAll=()=>steps;scene.querySelector=()=>artwork;
  artwork.querySelector=selector=>selector==='[data-rope-canvas]'?canvas:fallback;
  const doc={hidden:false,querySelector:()=>({getBoundingClientRect:()=>({height:80})}),addEventListener(type,fn){docListeners[type]=fn;}};
  const ready=new Promise((yes,no)=>{resolve=yes;reject=no;});
  const renderer={ready,render:p=>draws.push(p)};
  const controller=initIdentityScroll(home,hero,pin,scene,renderer,{window:win,document:doc});
  const settle=()=>{let limit=160;while(frames.size&&limit--){time+=16;const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn(time));}assert(limit>0,'Easing must settle without an endless render loop');};
  return {win,doc,home,hero,scene,canvas,fallback,steps,media,listeners,docListeners,controller,draws,frames,resolve,reject,settle,setTop:n=>{top=n;},setArtTop:n=>{artTop=n;}};
}

test('scroll progress is bounded, reversible and completes the original knot',()=>{
  const values=[];
  for(let top=96;top>=-704;top-=40)values.push(identityScrollProgress({top,height:1500,viewport:900,pinned:true,distance:765,pinTop:96}));
  assert.equal(values[0],0);assert.equal(values.at(-1),1);
  assert(values.every((p,i)=>p>=0&&p<=1&&(!i||p>=values[i-1])));
  assert(identityScrollProgress({top:-200,height:1500,viewport:900,pinned:true,distance:765,pinTop:96})<1);
  assert.equal(identityScrollProgress({reduced:true}),1);
});

test('the process hero can move from the first scroll without waiting for its artwork to pin',()=>{
  const first=identityScrollProgress({top:300,pinTop:96,pinned:true,distance:1000,pageScroll:0});
  const moved=identityScrollProgress({top:268,pinTop:96,pinned:true,distance:1000,pageScroll:32});
  assert.equal(first,0);
  assert.equal(moved,.032);
  assert.equal(identityScrollProgress({distance:1000,pageScroll:1200}),1);
  assert.equal(identityScrollProgress({distance:1000,pageScroll:-10}),0);
});

test('desktop pins only a viewport-fitting identity, scrub follows scroll and reverses with no autoplay',async()=>{
  const s=setup();s.resolve();await Promise.resolve();s.settle();
  assert(s.hero.classList.contains('has-scroll-knot'));assert.equal(s.draws.at(-1),0);
  assert.equal(s.frames.size,0);
  s.setTop(-1600);s.listeners.scroll();s.settle();assert.equal(s.draws.at(-1),1);
  assert(s.steps[2].classList.contains('is-current'));
  s.setTop(-200);s.listeners.scroll();s.settle();assert(s.draws.at(-1)>0&&s.draws.at(-1)<1);
  assert.equal(s.frames.size,0);
});

test('mobile and short screens keep native page flow and finish while the rope is visible',async()=>{
  for(const config of [{width:390,height:740,stageHeight:850},{width:1512,height:600,stageHeight:550}]){
    const s=setup(config);s.resolve();await Promise.resolve();s.settle();
    assert(!s.hero.classList.contains('has-scroll-knot'));
    s.setArtTop(80);s.listeners.scroll();s.settle();assert.equal(s.draws.at(-1),1);
  }
});

test('leaving, hidden documents and reduced motion cancel pending animation and keep the final image available',async()=>{
  const s=setup();s.resolve();await Promise.resolve();s.settle();
  s.setTop(-350);s.listeners.scroll();s.controller.setActive(false);assert.equal(s.frames.size,0);
  s.listeners.scroll();assert.equal(s.frames.size,0);
  s.controller.setActive(true);s.settle();assert(s.draws.at(-1)>0);
  s.doc.hidden=true;s.docListeners.visibilitychange();assert.equal(s.frames.size,0);
  s.doc.hidden=false;s.docListeners.visibilitychange();s.settle();
  s.media.matches=true;s.media.change();s.settle();
  assert.equal(s.draws.at(-1),1);assert(!s.hero.classList.contains('has-scroll-knot'));
  assert.equal(s.scene.dataset.motionState,'static');
});

test('failed artwork preparation restores the original photograph and removes the scroll runway',async()=>{
  const s=setup();s.fallback.hidden=true;s.reject(new Error('image unavailable'));
  await Promise.resolve();await Promise.resolve();
  assert.equal(s.canvas.hidden,true);assert.equal(s.fallback.hidden,false);
  assert.equal(s.scene.dataset.motionState,'fallback');assert(!s.hero.classList.contains('has-scroll-knot'));
});

test('gradient holds through the entire pinned identity and fades only with its exit',()=>{
  const visibility=heroBottom=>identityGradientVisibility({heroBottom,headerBottom:80,viewport:900});
  for(const bottom of [2200,1800,1300,1000,900])assert.equal(visibility(bottom),1);
  assert(visibility(700)<1&&visibility(700)>visibility(300));
  assert.equal(visibility(80),0);assert.equal(visibility(-200),0);
  assert.equal(identityGradientVisibility({heroBottom:1600,headerBottom:80,viewport:900,active:false}),0);
});

test('a completed knot remains pinned for an additional viewing distance before the next section',async()=>{
  for(const viewport of [740,900,1080,1200]){
    const track=identityScrollTrack(viewport);
    assert(track.hold>=360&&track.total===track.motion+track.hold);
    for(const extra of [0,track.hold*.5,track.hold])assert.equal(identityScrollProgress({top:96-track.motion-extra,pinned:true,distance:track.motion,pinTop:96,viewport}),1);
  }
  const s=setup();s.resolve();await Promise.resolve();s.settle();
  const track=identityScrollTrack(s.win.innerHeight);
  assert.equal(s.hero.style['--identity-scroll-distance'],`${track.total}px`);
  s.setTop(96-track.motion);s.listeners.scroll();s.settle();assert.equal(s.draws.at(-1),1);
  s.setTop(96-track.motion-track.hold*.5);s.listeners.scroll();s.settle();assert.equal(s.draws.at(-1),1);
  assert(s.hero.classList.contains('has-scroll-knot'));
});
