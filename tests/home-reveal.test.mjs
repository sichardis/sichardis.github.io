import test from 'node:test';
import assert from 'node:assert/strict';
import {initHomeReveals} from '../home-reveal.js';

function surface({reduced = false, supported = true} = {}) {
  const element = top => ({
    attrs: new Map(), animations: [], events: new Map(),
    animate(frames, options) {
      const animation = {frames, options, cancelled: false, finished: new Promise(() => {}),
        cancel() { this.cancelled = true; }};
      this.animations.push(animation); return animation;
    },
    getBoundingClientRect: () => ({top}),
    setAttribute(name, value) { this.attrs.set(name, value); },
    getAttribute(name) { return this.attrs.get(name); },
    removeAttribute(name) { this.attrs.delete(name); },
    contains(target) { return target === this; },
    getAnimations() { return this.animations; },
    addEventListener(type, fn) { this.events.set(type, fn); },
  });
  const visible = element(100), below = element(1200), form = element(3000), grid = element(1400);
  let cards = [element(1500), element(1500)];
  const home = element(0), contact = element(0);
  home.querySelectorAll = selector => selector === '.home-catalogue-heading' ? [visible, below] : selector === '#home-all-projects-grid > .home-project-entry' ? cards : selector === '#home-all-projects-grid' ? [grid] : [];
  contact.querySelectorAll = selector => selector === '.contact-form' ? [form] : [];
  const media = {matches: reduced, addEventListener(type, fn) { this.change = fn; }};
  let observer;
  const win = {innerHeight: 1000, innerWidth: 1400, matchMedia: () => media,
    IntersectionObserver: supported ? class {
      constructor(callback) { observer = this; this.callback = callback; this.targets = new Set(); }
      observe(el) { this.targets.add(el); }
      unobserve(el) { this.targets.delete(el); }
      disconnect() { this.targets.clear(); }
    } : undefined};
  const controller = initHomeReveals(home, contact, {window: win});
  return {controller, visible, below, form, home, media, observer, grid, cards, replaceCards() { cards = [element(1800)]; return cards; },
    enter(target) { observer.callback([{isIntersecting: true, target}]); }};
}

test('home reveals offscreen groups once while leaving in-view and deep-link content readable', () => {
  const s = surface(); s.controller.setActive(true);
  assert.equal(s.visible.getAttribute('data-home-reveal'), undefined);
  assert.equal(s.below.getAttribute('data-home-reveal'), 'pending');
  s.enter(s.below); s.enter(s.below);
  assert.equal(s.below.animations.length, 1);
  assert.equal(s.below.getAttribute('data-home-reveal'), undefined);
});

test('leaving home cancels motion and makes the shared contact form visible on the profile page', () => {
  const s = surface(); s.controller.setActive(true); s.enter(s.below);
  s.controller.setActive(false);
  assert(s.below.animations[0].cancelled);
  assert.equal(s.form.getAttribute('data-home-reveal'), undefined);
  assert.equal(s.observer.targets.size, 0);
  s.enter(s.form); assert.equal(s.form.animations.length, 0);
});

test('reduced motion, changing the preference, keyboard focus and unsupported browsers keep content visible', () => {
  const reduced = surface({reduced: true}); reduced.controller.setActive(true);
  assert.equal(reduced.form.getAttribute('data-home-reveal'), undefined);
  const s = surface(); s.controller.setActive(true);
  s.home.events.get('focusin')({target:s.below});
  assert.equal(s.below.getAttribute('data-home-reveal'), undefined);
  s.media.matches = true; s.media.change();
  assert.equal(s.form.getAttribute('data-home-reveal'), undefined);
  const fallback = surface({supported:false}); fallback.controller.setActive(true);
  assert.equal(fallback.below.getAttribute('data-home-reveal'), undefined);
});

test('long home grids stay visible and only individual cards fade without moving', () => {
  const s = surface(); s.controller.setActive(true);
  assert.equal(s.grid.getAttribute('data-home-reveal'), undefined);
  assert(!s.observer.targets.has(s.grid));
  for (const card of s.cards) {
    assert.equal(card.getAttribute('data-home-reveal'), 'pending');
    s.enter(card);
    assert.equal(card.animations[0].options.duration, 600);
    assert(card.animations[0].frames.every(frame => !('transform' in frame)));
  }
  s.controller.setActive(false);
  const replacement = s.replaceCards();
  s.controller.setActive(true);
  assert(s.observer.targets.has(replacement[0]));
  assert(!s.observer.targets.has(s.cards[0]));
});
