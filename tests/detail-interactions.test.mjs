import test from 'node:test';
import assert from 'node:assert/strict';
import {initDetailInteractions} from '../detail-interactions.js';

function surface({reduced=false, supported=true}={}) {
  const frames=new Map(), handlers=new Map();let serial=0, observer, change;
  const counters=[32,54].map(value=>({dataset:{countTo:String(value)},textContent:String(value),isConnected:true}));
  const root={querySelectorAll:()=>counters,addEventListener:(name,fn)=>handlers.set(name,fn),contains:control=>control.inside!==false};
  const motion={matches:reduced,addEventListener:(name,fn)=>{change=fn;}};
  const win={matchMedia:()=>motion,requestAnimationFrame:fn=>{frames.set(++serial,fn);return serial;},cancelAnimationFrame:id=>frames.delete(id)};
  if(supported)win.IntersectionObserver=class {
    constructor(fn,options){this.fn=fn;this.options=options;this.observed=new Set();observer=this;}
    observe(target){this.observed.add(target);}
    unobserve(target){this.observed.delete(target);}
    disconnect(){this.observed.clear();}
  };
  const controller=initDetailInteractions(root,win);
  const flush=time=>{const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn(time));};
  return {controller,counters,frames,handlers,motion,flush,observer:()=>observer,intersect:(element,visible=true)=>observer.fn([{target:element,isIntersecting:visible}]),reduce:()=>{motion.matches=true;change();}};
}

test('counts start only when visible, reach their exact targets in 1.5 seconds and run once',()=>{
  const s=surface();s.controller.refresh();
  assert.equal(s.frames.size,0);assert.deepEqual(s.counters.map(c=>c.textContent),['32','54']);
  s.intersect(s.counters[0],false);assert.equal(s.frames.size,0);
  for(const counter of s.counters)s.intersect(counter);
  assert.deepEqual(s.counters.map(c=>c.textContent),['0','0']);
  s.flush(0);s.flush(750);
  assert.deepEqual(s.counters.map(c=>c.textContent),['16','27']);
  s.flush(1500);assert.deepEqual(s.counters.map(c=>c.textContent),['32','54']);assert.equal(s.frames.size,0);
  s.intersect(s.counters[0]);assert.equal(s.frames.size,0);
});

test('leaving the detail cancels all frames and restores the original values',()=>{
  const s=surface();s.controller.refresh();s.intersect(s.counters[0]);s.flush(0);s.flush(180);
  s.controller.reset();assert.equal(s.frames.size,0);assert.equal(s.counters[0].textContent,'32');assert.equal(s.observer().observed.size,0);
});

test('reduced motion and missing observers keep the exact static values',()=>{
  for(const options of [{reduced:true},{supported:false}]){
    const s=surface(options);s.controller.refresh();assert.equal(s.observer(),undefined);assert.equal(s.frames.size,0);assert.deepEqual(s.counters.map(c=>c.textContent),['32','54']);
  }
  const s=surface();s.controller.refresh();s.intersect(s.counters[1]);s.reduce();assert.equal(s.frames.size,0);assert.equal(s.counters[1].textContent,'54');
});

test('clicked detail actions retain their selected state, while unavailable controls do not',()=>{
  const s=surface();const attributes={};
  const control={getAttribute:name=>attributes[name],setAttribute:(name,value)=>attributes[name]=value};
  s.handlers.get('click')({target:{closest:()=>control}});assert.equal(attributes['data-control-selected'],'true');
  delete attributes['data-control-selected'];control.disabled=true;
  s.handlers.get('click')({target:{closest:()=>control}});assert.equal(attributes['data-control-selected'],undefined);
});

test('process cards do not retain a selected color after opening the reader',()=>{
  const s=surface();const attributes={};
  const control={setAttribute:(name,value)=>attributes[name]=value};
  s.handlers.get('click')({target:{closest:selector=>selector.includes('.process-card')?control:null}});
  assert.equal(attributes['data-control-selected'],undefined);
});


test('statistics change only their value without any position, scale or opacity animation',()=>{
  const s=surface();
  s.counters[0].animate=()=>assert.fail('The counter must not start a visual transform animation');
  s.controller.refresh();
  s.intersect(s.counters[0]);
  s.flush(0);let previous=0;
  for(let time=150;time<1500;time+=150){s.flush(time);const current=Number(s.counters[0].textContent);assert(current>=previous&&current<=32);previous=current;}
  s.controller.reset();assert.equal(s.counters[0].textContent,'32');assert.equal(s.frames.size,0);
});


test('counting starts slowly, accelerates sharply in the middle and settles at the end',()=>{
  const s=surface();s.controller.refresh();s.intersect(s.counters[1]);
  s.flush(0);s.flush(375);const early=Number(s.counters[1].textContent);
  s.flush(750);const middle=Number(s.counters[1].textContent);
  s.flush(1125);const late=Number(s.counters[1].textContent);
  assert(early<middle&&middle<late);
  assert(middle-early>early*5);
  assert(late-middle>(54-late)*5);
  assert.equal(s.frames.size,1);
  s.flush(1500);assert.equal(s.counters[1].textContent,'54');assert.equal(s.frames.size,0);
});
