import test from 'node:test';
import assert from 'node:assert/strict';
import {createPageReveal} from '../page-reveal.js';

function surface({reduced = false} = {}) {
  const node = top => ({attrs:new Map(), animations:[], events:new Map(),
    setAttribute(k,v) { this.attrs.set(k,v); }, getAttribute(k) { return this.attrs.get(k); },
    removeAttribute(k) { this.attrs.delete(k); }, getBoundingClientRect:() => ({top}),
    contains(target) { return target === this; }, addEventListener(k,fn) { this.events.set(k,fn); },
    animate() { const a = {cancelled:false, finished:new Promise(() => {}), cancel() { this.cancelled = true; }};
      this.animations.push(a); return a; }});
  const root = node(0), visible = node(500), below = node(1400);
  let targets = new Map([[visible,0],[below,80]]), observer;
  const media = {matches:reduced, addEventListener(_,fn) { this.change = fn; }};
  const win = {innerHeight:1000,innerWidth:1400,matchMedia:() => media,
    IntersectionObserver:class {
      constructor(fn) { observer = this; this.callback = fn; this.targets = new Set(); }
      observe(el) { this.targets.add(el); } unobserve(el) { this.targets.delete(el); }
      disconnect() { this.targets.clear(); }
    }};
  const controller = createPageReveal([root], () => targets, {window:win});
  return {node,root,visible,below,media,controller,get observer() { return observer; },
    replace(next) { targets = new Map(next.map(el => [el,0])); controller.refresh(); },
    enter(target) { observer.callback([{target,isIntersecting:true}]); }};
}

test('in-view cards retain their filter transition; below-fold cards get one scroll entrance', () => {
  const s = surface(); s.controller.setActive(true);
  assert.equal(s.visible.getAttribute('data-scroll-reveal'), undefined);
  assert.equal(s.below.getAttribute('data-scroll-reveal'), 'pending');
  s.enter(s.below); s.enter(s.below);
  assert.equal(s.below.animations.length, 1);
  assert.equal(s.below.getAttribute('data-scroll-reveal'), 'visible');
});

test('category replacement discards old targets and stale observer callbacks cannot animate them', () => {
  const s = surface(); s.controller.setActive(true); s.enter(s.below);
  const replacement = s.node(1600); s.replace([replacement]);
  assert(s.below.animations[0].cancelled);
  assert.equal(s.below.getAttribute('data-scroll-reveal'), undefined);
  assert(!s.observer.targets.has(s.below));
  assert(s.observer.targets.has(replacement));
  s.enter(s.below); assert.equal(s.below.animations.length, 1);
  s.enter(replacement); assert.equal(replacement.animations.length, 1);
});

test('route changes, category exits and keyboard focus immediately expose readable content', () => {
  const s = surface(); s.controller.setActive(true);
  s.root.events.get('focusin')({target:s.below});
  assert.equal(s.below.getAttribute('data-scroll-reveal'), 'visible');
  s.controller.pause(); assert.equal(s.below.getAttribute('data-scroll-reveal'), undefined);
  s.controller.refresh(); s.enter(s.below); s.controller.setActive(false);
  assert(s.below.animations[0].cancelled);
  assert.equal(s.observer.targets.size,0);
  assert.equal(s.below.getAttribute('data-scroll-reveal'), undefined);
});

test('reduced motion is respected on entry and when the setting changes mid-animation', () => {
  const reduced = surface({reduced:true}); reduced.controller.setActive(true);
  assert.equal(reduced.below.getAttribute('data-scroll-reveal'), undefined);
  const s = surface(); s.controller.setActive(true); s.enter(s.below);
  s.media.matches = true; s.media.change();
  assert(s.below.animations[0].cancelled);
  assert.equal(s.below.getAttribute('data-scroll-reveal'), undefined);
});
