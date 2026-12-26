import test from 'node:test';
import assert from 'node:assert/strict';
import {initSmoothScrolling} from '../smooth-scroll.js';

function surface({platform = 'Win32'} = {}) {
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
    scrollTo({top, behavior}) { assert.equal(behavior, 'instant'); this.scrollY = top; this.emit('scroll'); },
    getComputedStyle: node => ({overflowY: node.overflowY || 'visible'}),
  };
  const dispose = initSmoothScrolling({window: win, document: doc});
  const wheel = (overrides = {}) => {
    const event = {deltaX: 0, deltaY: 100, deltaMode: 0, cancelable: true, target: doc.body,
      prevented: false, preventDefault() { this.prevented = true; }, ...overrides};
    win.emit('wheel', event); return event;
  };
  const advance = (count = 1) => {
    for (let i = 0; i < count; i++) {
      time += 16;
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

test('Mac momentum stays native without blocking wheel input or scheduling a second animation', () => {
  for (const platform of ['MacIntel', 'MacPPC', 'iPad']) {
    const s = surface({platform});
    for (const deltaY of [1.25, 18.5, 80, 120, -34]) assert.equal(s.wheel({deltaY}).prevented, false);
    assert.equal(s.frames.size, 0);
    assert.equal(s.win.handlers.has('wheel'), false);
    s.dispose();
  }
});
