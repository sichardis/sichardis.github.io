import test from 'node:test';
import assert from 'node:assert/strict';
import {projectRowMarkup,initProjectRow} from '../home-project-view.js';

test('row copies keep the original links and hide only duplicate keyboard/SR stops',()=>{
  const entries=['<article class="home-project-entry"><a href="#/project/a">A</a></article>','<article class="home-project-entry"><a href="#/project/b">B</a></article>'];
  const html=projectRowMarkup(entries);
  assert.equal((html.match(/data-home-clone/g)||[]).length,6);
  assert.equal((html.match(/tabindex="-1"/g)||[]).length,6);
  assert.equal((html.match(/href="#\/project\/a"/g)||[]).length,4);
  assert.equal(projectRowMarkup(entries.slice(0,1)),entries[0]);
});

function surface({reduced=false,quantize=value=>value}={}){
  const host=()=>({listeners:new Map(),addEventListener(name,fn){this.listeners.set(name,fn);},emit(name,event={}){this.listeners.get(name)?.(event);}});
  const viewport={...host(),contains:()=>false};let left=0;
  Object.defineProperty(viewport,'scrollLeft',{get:()=>left,set:value=>{left=quantize(value);}});
  const frames=new Map();let serial=0,time=0,visibility;
  const motion={...host(),matches:reduced},doc={...host(),hidden:false},home={hidden:false};
  const win={...host(),matchMedia:()=>motion,requestAnimationFrame(fn){frames.set(++serial,fn);return serial;},cancelAnimationFrame:id=>frames.delete(id),
    IntersectionObserver:class{constructor(fn){visibility=fn;}observe(){}},ResizeObserver:class{observe(){}}};
  const track={children:[{offsetLeft:0},{offsetLeft:500},{offsetLeft:1000}]};
  const controller=initProjectRow(viewport,track,{home,win,doc});
  const advance=(count=1)=>{for(let i=0;i<count;i++){time+=16;const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn(time));}};
  return {controller,viewport,frames,home,doc,motion,advance,visible:value=>visibility([{isIntersecting:value}])};
}

test('the row moves at 42 pixels per second only while visible, including quantized offsets',()=>{
  const s=surface({quantize:value=>Math.round(value/2)*2});s.controller.refresh({row:true,count:2});
  assert.equal(s.frames.size,0);s.visible(true);s.advance();s.advance(60);
  assert(Math.abs(s.viewport.scrollLeft-40.32)<1);assert.equal(s.frames.size,1);
  s.visible(false);assert.equal(s.frames.size,0);
});

test('hover, keyboard focus, hidden pages and reduced motion pause the row',()=>{
  const s=surface();s.controller.refresh({row:true,count:2});s.visible(true);
  s.viewport.emit('pointerenter');assert.equal(s.frames.size,0);
  s.viewport.emit('focusin');s.viewport.emit('pointerleave');assert.equal(s.frames.size,0);
  s.viewport.emit('focusout',{relatedTarget:null});assert.equal(s.frames.size,1);
  s.doc.hidden=true;s.doc.emit('visibilitychange');assert.equal(s.frames.size,0);
  s.doc.hidden=false;s.doc.emit('visibilitychange');assert.equal(s.frames.size,1);
  s.motion.matches=true;s.motion.emit('change');assert.equal(s.frames.size,0);
});

test('the row loops without a gap and stops in list mode or a single-result category',()=>{
  const s=surface();s.controller.refresh({row:true,count:2});s.visible(true);
  s.viewport.emit('pointerenter');s.viewport.scrollLeft=990;s.viewport.emit('pointerleave');s.advance();s.advance(30);
  assert(s.viewport.scrollLeft>0&&s.viewport.scrollLeft<20);
  s.controller.refresh({row:false,count:2});assert.equal(s.frames.size,0);assert.equal(s.viewport.scrollLeft,0);
  s.controller.refresh({row:true,count:1});assert.equal(s.frames.size,0);
});
