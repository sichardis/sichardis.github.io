import test from 'node:test';
import assert from 'node:assert/strict';
import {initSmoothScrolling} from '../smooth-scroll.js';

function surface({platform = 'Win32', stops = [], quantize = value => value,getScrollRange=()=>null} = {}) {
  const events = () => ({
    handlers: new Map(),
    addEventListener(type, fn) { this.handlers.set(type, fn); },
    removeEventListener(type) { this.handlers.delete(type); },
    emit(type, event = {}) { this.handlers.get(type)?.(event); },
  });
  let time = 0, serial = 0;
  const frames = new Map();
  const media = {...events(), matches: false};
  const doc = {...events(), body: {}, documentElement: {scrollHeight: 5000}, dialog: false,
    querySelector() { return this.dialog; }};
  const win = {...events(), navigator:{platform}, scrollY: 400, innerHeight: 1000,
    performance: {now: () => time}, matchMedia: () => media,
    requestAnimationFrame(fn) { frames.set(++serial, fn); return serial; },
    cancelAnimationFrame(id) { frames.delete(id); },
    scrollTo({top, behavior}) { assert.equal(behavior, 'instant'); this.scrollY = quantize(top); this.emit('scroll'); },
    getComputedStyle: node => ({overflowY: node.overflowY || 'visible'}),
  };
  const dispose = initSmoothScrolling({window: win, document: doc, getSectionStops:()=>stops,getScrollRange});
  const wheel = (overrides = {}) => {
    const event = {deltaX: 0, deltaY: 100, deltaMode: 0, cancelable: true, target: doc.body,
      prevented: false, preventDefault() { this.prevented = true; }, ...overrides};
    win.emit('wheel', event); return event;
  };
  const advance = (count = 1, elapsed = 16) => {
    for (let i = 0; i < count; i++) {
      time += elapsed;
      const next = [...frames.values()]; frames.clear(); next.forEach(fn => fn(time));
    }
  };
  return {win, doc, media, frames, wheel, advance, dispose};
}

test('wheel input eases into a slightly shorter distance and settles without drift', () => {
  const s = surface();
  assert(s.wheel().prevented);
  assert.equal(s.win.scrollY, 400);
  s.advance();
  assert(s.win.scrollY > 400 && s.win.scrollY < 476);
  s.advance(80);
  assert.equal(s.win.scrollY, 476);
  assert.equal(s.frames.size, 0);
});

test('an animation gate stops wheel momentum and unlocks without moving the reader automatically',()=>{
  let range={max:500};
  const s=surface({getScrollRange:()=>range});
  s.wheel({deltaY:500});s.advance(80);
  assert.equal(s.win.scrollY,500);
  assert.equal(s.wheel({deltaY:300}).prevented,true);
  s.advance(20);assert.equal(s.win.scrollY,500);
  range=null;s.advance(20);assert.equal(s.win.scrollY,500);
  s.wheel({deltaY:100});s.advance(80);assert(s.win.scrollY>500);
});

test('a gate introduced during an easing tail caps that tail and still permits reverse scrolling',()=>{
  let range=null;
  const s=surface({getScrollRange:()=>range});
  s.wheel({deltaY:500});s.advance();
  range={max:460};s.advance(80);assert.equal(s.win.scrollY,460);
  s.wheel({deltaY:-100});s.advance(80);assert(s.win.scrollY<460);
});

test('detail boundaries stop at the next heading without swallowing a fresh gesture', () => {
  const s=surface({stops:[500,1800,3000]});
  s.wheel({deltaY:10.5});s.wheel({deltaY:120});
  s.advance(40);assert.equal(s.win.scrollY,500);
  s.wheel({deltaY:8.5});s.advance(40);
  assert(s.win.scrollY>500&&s.win.scrollY<520);
});

test('one precision gesture cannot coast beyond a section heading', () => {
  const s=surface({stops:[500,1800]});
  s.wheel({deltaY:10.5});
  for(let i=0;i<20;i++){s.wheel({deltaY:80.5});s.advance();}
  s.advance(40);assert.equal(s.win.scrollY,500);
  assert.equal(s.frames.size,0);
});

test('fractional heading positions settle and the following gesture can leave the boundary', () => {
  const s=surface({stops:[500.25,1800],quantize:value=>Math.round(value*2)/2});
  s.wheel({deltaY:10.5});s.wheel({deltaY:120});s.advance(40);
  assert(Math.abs(s.win.scrollY-500.25)<=.5);assert.equal(s.frames.size,0);
  s.wheel({deltaY:30.5});s.advance(40);
  assert(s.win.scrollY>520);assert.equal(s.frames.size,0);
});

test('quantized mouse scrolling does not leave a stalled frame at a heading', () => {
  const s=surface({stops:[500.125,1800],quantize:value=>Math.round(value/2)*2});
  s.win.scrollY=560;s.wheel({deltaY:-100});s.advance(80);
  assert(Math.abs(s.win.scrollY-500.125)<2);assert.equal(s.frames.size,0);
  s.wheel({deltaY:100});s.advance(80);
  assert(s.win.scrollY>550);assert.equal(s.frames.size,0);
});

test('scrolling inside a long detail section stays free in both directions', () => {
  const s=surface({stops:[100,1800,3000]});
  s.wheel({deltaY:80.5});s.advance(40);assert.equal(s.win.scrollY,480.5);
  s.wheel({deltaY:-40.5});s.advance(40);assert.equal(s.win.scrollY,440);
});

test('upward scrolling first reaches the current start, then the previous section start', () => {
  const s=surface({stops:[100,500,1800]});s.win.scrollY=560;
  s.wheel({deltaY:-80.5});s.advance(40);assert.equal(s.win.scrollY,500);
  s.wheel({deltaY:-10.5});s.advance(60);assert.equal(s.win.scrollY,100);
});

test('dialogs and scrollable controls never participate in detail boundary snapping', () => {
  const s=surface({stops:[450,1800]});
  s.doc.dialog=true;assert.equal(s.wheel({deltaY:100}).prevented,false);
  s.doc.dialog=false;
  const nested={scrollHeight:800,clientHeight:200,overflowY:'auto',parentElement:s.doc.body};
  assert.equal(s.wheel({target:nested}).prevented,false);assert.equal(s.win.scrollY,400);
});

test('rapid input has a bounded tail and reversing direction responds immediately', () => {
  const s = surface();
  for (let i = 0; i < 100; i++) s.wheel();
  s.advance(1); const before = s.win.scrollY;
  s.wheel({deltaY: -100}); s.advance();
  assert(s.win.scrollY < before);
  s.advance(80);
  assert(s.win.scrollY >= 0 && s.win.scrollY <= 1000);
});

test('touch/reduced motion, zoom, horizontal gestures and nested regions keep native control', () => {
  const s = surface();
  for (const overrides of [{ctrlKey: true}, {metaKey: true}, {shiftKey: true}, {cancelable: false}, {deltaX: 120}]) {
    assert.equal(s.wheel(overrides).prevented, false);
  }
  const nested = {scrollHeight: 800, clientHeight: 200, overflowY: 'auto', parentElement: s.doc.body};
  assert.equal(s.wheel({target: nested}).prevented, false);
  assert.equal(s.wheel({target: {closest: () => ({})}}).prevented, false);
  s.doc.dialog = true; assert.equal(s.wheel().prevented, false);
  s.doc.dialog = false; s.media.matches = true;
  assert.equal(s.wheel().prevented, false);
  assert.equal(s.frames.size, 0);
});

test('keyboard, touch, route changes and an external scroll cancel the pending tail', () => {
  const s = surface();
  for (const [event, value] of [['keydown', {key: 'PageDown'}], ['pointerdown', {}], ['touchstart', {}], ['hashchange', {}]]) {
    s.wheel(); s.win.emit(event, value); s.advance(80);
    assert.equal(s.frames.size, 0);
    assert.equal(s.win.scrollY, 400);
  }
  s.wheel(); s.win.scrollY = 1300; s.win.emit('scroll'); s.advance(80);
  assert.equal(s.win.scrollY, 1300);
});

test('page bounds and line/page wheel units are respected', () => {
  const s = surface();
  s.win.scrollY = 3980; s.wheel({deltaMode: 2}); s.advance(80);
  assert.equal(s.win.scrollY, 4000);
  s.win.scrollY = 10; s.wheel({deltaY: -3, deltaMode: 1}); s.advance(80);
  assert.equal(s.win.scrollY, 0);
  s.dispose();
  assert.equal(s.frames.size, 0);
  assert.equal(s.win.handlers.size, 0);
  assert.equal(s.media.handlers.size, 0);
});

test('precision gestures get a short bounded easing tail through their momentum phase', () => {
  for (const platform of ['MacIntel', 'Win32']) {
    const s = surface({platform});
    for (const deltaY of [1.25, 18.5, 80, 120]) assert.equal(s.wheel({deltaY}).prevented, true);
    assert.equal(s.frames.size, 1);
    s.advance(30);
    assert.equal(s.frames.size, 0);
    assert(s.win.scrollY <= 580);
    s.dispose();
  }
});

test('Mac mouse notches still ease rather than jumping in discrete steps', () => {
  const s = surface({platform:'MacIntel'});
  assert.equal(s.wheel({deltaY:3,wheelDeltaY:-120}).prevented, true);
  s.advance(80);
  assert(Math.abs(s.win.scrollY-402.28)<.01);
  assert.equal(s.frames.size,0);
});

test('a new mouse gesture is detected after a precision gesture ends', () => {
  const s = surface();
  assert.equal(s.wheel({deltaY:2.5}).prevented,true);
  assert.equal(s.wheel({deltaY:120}).prevented,true);
  s.advance(20);
  assert.equal(s.wheel({deltaY:120}).prevented,true);
  s.advance(80);
  assert.equal(s.frames.size,0);
});

test('precision direction changes respond immediately without a backlog of animation frames', () => {
  const s = surface();
  s.wheel({deltaY:2.5});
  for (let i=0;i<30;i++) s.wheel({deltaY:40.5});
  assert.equal(s.frames.size,1);
  s.advance(); const before=s.win.scrollY;
  s.wheel({deltaY:-22.5}); s.advance();
  assert(s.win.scrollY<before);
  s.advance(30);
  assert.equal(s.frames.size,0);
});

test('the easing frame loop reuses page bounds instead of measuring layout every frame', () => {
  const s=surface(); let reads=0;
  Object.defineProperty(s.doc.documentElement,'scrollHeight',{get(){reads++;return 5000;}});
  s.wheel({deltaY:2.5}); s.wheel({deltaY:80});
  const initialReads=reads;
  s.advance(30);
  assert.equal(initialReads,1);
  assert.equal(reads,initialReads);
  assert.equal(s.frames.size,0);
});

test('small trackpad movements accumulate smoothly when high-refresh frames round to whole pixels', () => {
  const s=surface({quantize:Math.round});
  s.wheel({deltaY:8.5});
  s.advance(1,1);
  assert.equal(s.win.scrollY,400,'A rounded first frame must not jump to the full destination');
  let previous=s.win.scrollY;
  for(let i=0;i<240;i++){
    s.advance(1,4);
    assert(s.win.scrollY>=previous&&s.win.scrollY-previous<=1);
    previous=s.win.scrollY;
  }
  assert.equal(s.win.scrollY,409);
  assert.equal(s.frames.size,0);
});

test('scrolling resumes from the current reading position after an idle index jump', () => {
  const s=surface();s.wheel();s.advance(80);
  s.win.scrollY=1500;s.win.emit('scroll');
  s.wheel();s.advance();
  assert(s.win.scrollY>1500&&s.win.scrollY<1576);
  s.advance(80);assert.equal(s.win.scrollY,1576);
});
