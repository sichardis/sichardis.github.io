import test from 'node:test';
import assert from 'node:assert/strict';
import {initMoments,momentsData} from '../moments.js';

const flush = async () => {for(let i=0;i<12;i++)await Promise.resolve();};
function surface(t) {
  const original = Object.fromEntries(['window','matchMedia','requestAnimationFrame','cancelAnimationFrame','Image'].map(key=>[key,globalThis[key]]));
  t.after(()=>{for(const [key,value] of Object.entries(original))if(value===undefined)delete globalThis[key];else globalThis[key]=value;});
  const frames=new Map(), calls=[];let frameId=0;
  const media={matches:false,addEventListener(_,callback){this.change=callback;}};
  globalThis.matchMedia=()=>media;
  globalThis.window={addEventListener(){}};
  globalThis.requestAnimationFrame=callback=>{frames.set(++frameId,callback);return frameId;};
  globalThis.cancelAnimationFrame=id=>frames.delete(id);
  class Photo {constructor(){this.src='thumbnail.webp';this.currentSrc='thumbnail.webp';this.complete=true;this.naturalWidth=420;}decode(){return Promise.resolve();}}
  globalThis.Image=Photo;
  const classes=new Set();
  const root={hidden:true,dataset:{},style:{setProperty(){}},addEventListener(){},classList:{
    add(...names){names.forEach(name=>classes.add(name));},remove(...names){names.forEach(name=>classes.delete(name));},
    toggle(name,on){if(on)classes.add(name);else classes.delete(name);},contains(name){return classes.has(name);},
  }};
  const buttons=momentsData.map((item,index)=>{
    const attrs=new Map(),image=new Photo();
    const button={classList:{toggle(){}},dataset:{moment:item.id},style:{getPropertyValue:()=>'-5'},setAttribute:(key,value)=>attrs.set(key,value),getAttribute:key=>attrs.get(key),matches:()=>false,
      get offsetWidth(){return classes.has('is-reading')?64:120;},get offsetHeight(){return classes.has('is-reading')?48:90;},
      get offsetLeft(){return 44+index*80;},querySelector:()=>image,
      getBoundingClientRect(){return {left:classes.has('is-reading')?44+index*80:80+index%6*200,top:classes.has('is-reading')?500:100+Math.floor(index/6)*150,width:this.offsetWidth,height:this.offsetHeight};},
      animate(frames,options){let resolve;const animation={frames,options,finished:new Promise(done=>{resolve=done;}),finish(){resolve();},cancel(){this.cancelled=true;resolve();}};calls.push(animation);return animation;},
    };
    image.getBoundingClientRect=()=>button.getBoundingClientRect();return button;
  });
  const photos={querySelectorAll:()=>buttons,scrollLeft:0,clientWidth:1200,inert:false,setAttribute(){},scrollTo({left}){this.scrollLeft=left;},getBoundingClientRect:()=>({left:0,top:0})};
  const animated=()=>({hidden:true,animate:()=>({finished:Promise.resolve(),cancel(){}})});
  const hero=new Photo(),figure={...animated(),querySelector:()=>hero},story=animated();
  const nodes=new Map([['.moments-photos',photos],['.moments-selected',figure],['.moments-story',story]]);
  for(const selector of ['[data-moments-loading-text]','[data-moments-retry]','[data-moments-status]','[data-moments-project]','[data-moments-photo-title]','[data-moments-context]','.moments-intro','.moments-toolbar','.moments-gallery-note','.moments-scroll-note'])nodes.set(selector,{hidden:false,addEventListener(){},textContent:''});
  root.querySelector=selector=>nodes.get(selector);
  const controller=initMoments(root);
  const runFrames=()=>{const pending=[...frames.values()];frames.clear();pending.forEach(callback=>callback());};
  return {root,controller,figure,story,calls,media,nodes,runFrames};
}
async function overview(t) {
  const s=surface(t);await flush();s.root.hidden=false;s.controller.setRoute();s.runFrames();s.calls.forEach(a=>a.finish());await flush();s.calls.length=0;return s;
}

test('the detail stays hidden until every photo has finished arranging', async t=>{
  const s=await overview(t);
  s.controller.setRoute(momentsData[0].id);s.runFrames();
  assert(s.figure.hidden);assert(s.story.hidden);assert.equal(s.calls.length,momentsData.length);
  assert(Math.max(...s.calls.map(a=>a.options.duration+a.options.delay))<600);
  s.calls.slice(0,-1).forEach(a=>a.finish());await flush();assert(s.figure.hidden);
  s.calls.at(-1).finish();await flush();assert.equal(s.figure.hidden,false);assert.equal(s.story.hidden,false);
  assert.equal(s.root.classList.contains('is-arranging'),false);
});

test('an interrupted return cannot reveal the previous story over a new selection', async t=>{
  const s=await overview(t);
  s.controller.setRoute(momentsData[0].id);s.runFrames();s.calls.forEach(a=>a.finish());await flush();
  s.calls.length=0;s.controller.setRoute();s.runFrames();const returning=[...s.calls];
  s.controller.setRoute(momentsData[1].id);s.runFrames();await flush();
  assert(returning.every(a=>a.cancelled));assert(s.figure.hidden);
  s.calls.forEach(a=>a.finish());await flush();
  assert.equal(s.figure.hidden,false);assert.equal(s.nodes.get('[data-moments-photo-title]').textContent,momentsData[1].title);
});

test('enabling reduced motion during alignment immediately exposes the selected story', async t=>{
  const s=await overview(t);s.controller.setRoute(momentsData[0].id);s.runFrames();assert(s.figure.hidden);
  s.media.matches=true;s.media.change();await flush();
  assert.equal(s.figure.hidden,false);assert.equal(s.story.hidden,false);assert(s.calls.every(a=>a.cancelled));
});


test('returning from a direct story before thumbnails decode cannot leave the field hidden', async t=>{
  const s=surface(t);s.root.hidden=false;
  s.controller.setRoute(momentsData[0].id);s.controller.setRoute();
  assert.equal(s.root.classList.contains('is-arranging'),false);
  await flush();s.runFrames();s.calls.forEach(a=>a.finish());await flush();
  assert.equal(s.root.dataset.photosState,'ready');assert.equal(s.root.classList.contains('is-arranging'),false);
  assert.equal(s.root.classList.contains('is-reading'),false);assert(s.figure.hidden);
});
