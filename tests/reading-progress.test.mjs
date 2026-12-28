import test from 'node:test';
import assert from 'node:assert/strict';
import {initReadingProgress} from '../reading-progress.js';

function surface({native=false}={}) {
  const handlers = new Map(), frames = new Map();
  let serial = 0, resize;
  const fill = {style:{}}, bar = {hidden:true, querySelector:()=>fill};
  const doc = {body:{}, documentElement:{scrollHeight:5000}};
  const win = {
    scrollY:0, innerHeight:1000, CSS:{supports:()=>native},
    addEventListener(type, fn, options) {handlers.set(type,{fn,options});},
    requestAnimationFrame(fn) {frames.set(++serial,fn); return serial;},
    cancelAnimationFrame(id) {frames.delete(id);},
    ResizeObserver:class {constructor(fn) {resize=fn;} observe() {} disconnect() {}},
  };
  const progress = initReadingProgress(bar,{window:win,document:doc});
  const flush = () => {const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn());};
  return {win,doc,fill,bar,progress,handlers,frames,flush,resize:()=>resize?.()};
}

test('native timelines only toggle detail visibility without scroll listeners',()=>{
  const s=surface({native:true});
  s.progress.setActive(true); assert.equal(s.bar.hidden,false);
  assert.equal(s.handlers.size,0);
  s.progress.setActive(false); assert.equal(s.bar.hidden,true);
});

test('fallback maps reading position from empty through halfway to full',()=>{
  const s=surface();s.progress.setActive(true);s.flush();
  assert.equal(s.fill.style.transform,'scaleX(0)');
  s.win.scrollY=2000;s.handlers.get('scroll').fn();s.flush();
  assert.equal(s.fill.style.transform,'scaleX(0.5)');
  s.win.scrollY=4500;s.handlers.get('scroll').fn();s.flush();
  assert.equal(s.fill.style.transform,'scaleX(1)');
  s.win.scrollY=-20;s.handlers.get('scroll').fn();s.flush();
  assert.equal(s.fill.style.transform,'scaleX(0)');
});

test('fallback coalesces scroll input and remains passive',()=>{
  const s=surface();s.progress.setActive(true);s.flush();
  for(let i=0;i<20;i++) s.handlers.get('scroll').fn();
  assert.equal(s.frames.size,1);
  assert.equal(s.handlers.get('scroll').options.passive,true);
  s.flush();assert.equal(s.frames.size,0);
});

test('changed content height and viewport update the reading range',()=>{
  const s=surface();s.progress.setActive(true);s.win.scrollY=2000;s.flush();
  assert.equal(s.fill.style.transform,'scaleX(0.5)');
  s.doc.documentElement.scrollHeight=9000;s.resize();s.flush();
  assert.equal(s.fill.style.transform,'scaleX(0.25)');
  s.win.innerHeight=5000;s.handlers.get('resize').fn();s.flush();
  assert.equal(s.fill.style.transform,'scaleX(0.5)');
});

test('leaving details cancels pending work and the next project starts empty',()=>{
  const s=surface();s.progress.setActive(true);s.win.scrollY=4000;s.flush();
  assert.equal(s.fill.style.transform,'scaleX(1)');
  s.handlers.get('scroll').fn();s.progress.setActive(false);
  assert.equal(s.bar.hidden,true);assert.equal(s.frames.size,0);
  s.handlers.get('scroll').fn();assert.equal(s.frames.size,0);
  s.win.scrollY=0;s.progress.setActive(true);s.flush();
  assert.equal(s.bar.hidden,false);assert.equal(s.fill.style.transform,'scaleX(0)');
});

test('pages without scrolling keep an empty indicator',()=>{
  const s=surface();s.doc.documentElement.scrollHeight=800;
  s.progress.setActive(true);s.flush();
  assert.equal(s.fill.style.transform,'scaleX(0)');
});
