/* A short easing tail for precision input, with a longer tail for mouse notches.
   One frame loop, cached page bounds, and native control inside scrollable UI. */
export function initSmoothScrolling({window: win = window, document: doc = document, getSectionStops = () => [],getScrollRange=()=>null} = {}) {
  const nativeMotion = win.matchMedia('(prefers-reduced-motion: reduce), (hover: none), (pointer: coarse)');
  let frame = 0;
  let target = win.scrollY;
  let lastWritten = win.scrollY;
  let previousTime = 0;
  let wheelKind = 'unknown', lastWheelAt = -Infinity;
  let pageMaximum = 0, regionTarget = null, regionBlocked = false;
  let sectionStops = [], boundary = null;
  const maximum = () => Math.max(0, doc.documentElement.scrollHeight - win.innerHeight);
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const measure = () => {
    pageMaximum = maximum();
    sectionStops = getSectionStops().filter(top => Number.isFinite(top) && top >= 0 && top < pageMaximum).sort((a,b) => a-b);
  };
  measure();

  function cancel() {
    if (frame) win.cancelAnimationFrame(frame);
    frame = 0;
    boundary = null;
    target = lastWritten = win.scrollY;
  }

  function nestedRegion(node) {
    if (node?.closest?.('textarea, input, select, [contenteditable]:not([contenteditable="false"])')) return true;
    for (let element = node; element && element !== doc.body && element !== doc.documentElement; element = element.parentElement) {
      if (element.scrollHeight > element.clientHeight + 1 && /auto|scroll|overlay/.test(win.getComputedStyle(element).overflowY)) return true;
    }
    return false;
  }

  function tick(time) {
    target = clamp(target, 0, Math.min(pageMaximum,getScrollRange()?.max??pageMaximum));
    const elapsed = clamp(time - previousTime, 1, 32);
    previousTime = time;
    const distance = target - win.scrollY;
    const current = win.scrollY;
    // Browsers may quantize scroll offsets at zoomed/device pixel boundaries.
    const settled = Math.abs(distance) < 2;
    lastWritten = settled ? target : win.scrollY + distance * (1 - Math.exp(-elapsed / (wheelKind === 'precision' ? 80 : 150)));
    win.scrollTo({top: lastWritten, behavior: 'instant'});
    if (!settled && win.scrollY === current) {
      lastWritten = target;
      win.scrollTo({top:target,behavior:'instant'});
      frame = 0;
      return;
    }
    frame = settled ? 0 : win.requestAnimationFrame(tick);
  }

  function wheel(event) {
    if (event.defaultPrevented || !event.cancelable || nativeMotion.matches || event.ctrlKey || event.metaKey || event.shiftKey) {
      cancel();
      return;
    }
    if (!event.deltaY || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) { cancel(); return; }
    const now = win.performance.now();
    const newGesture = now - lastWheelAt > 200;
    if (newGesture) wheelKind = 'unknown';
    lastWheelAt = now;
    const pixels = event.deltaMode === 0;
    const notched = !pixels || (!event.deltaX && Number.isInteger(event.deltaY) &&
      (Math.abs(event.deltaY) >= 60 || (Math.abs(event.wheelDeltaY || 0) >= 120 && event.wheelDeltaY % 120 === 0)));
    if (!notched) wheelKind = 'precision';
    else if (wheelKind === 'unknown') wheelKind = 'mouse';
    // Keep one input profile through its momentum phase. Cache ancestor checks
    // and page bounds rather than forcing layout on every animation frame.
    if (doc.querySelector('dialog[open]')) { cancel(); return; }
    if (newGesture || regionTarget !== event.target) {
      regionTarget = event.target;
      regionBlocked = nestedRegion(event.target);
    }
    if (regionBlocked) { cancel(); return; }
    if (newGesture || !frame) measure();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? win.innerHeight : 1;
    const delta = event.deltaY * unit * (wheelKind === 'precision' ? 1 : 0.76);
    const current = win.scrollY;
    // A boundary consumes only this gesture's remaining momentum. A fresh
    // gesture, a reverse gesture, or a settled mouse notch can continue freely.
    if (boundary) {
      if (newGesture || Math.sign(delta) !== boundary.direction || (wheelKind === 'mouse' && !frame)) boundary = null;
      else { event.preventDefault(); return; }
    }
    // Change direction immediately; do not spend time finishing the old target.
    if (!frame || Math.sign(delta) !== Math.sign(target - current)) target = current;
    const lead = wheelKind === 'precision' ? Math.min(180, Math.max(96, win.innerHeight * 0.18)) : Math.min(600, Math.max(240, win.innerHeight * 0.6));
    const range=getScrollRange();
    const ceiling=Math.min(pageMaximum,range?.max??pageMaximum);
    let next = clamp(clamp(target + delta, current - lead, current + lead), 0, ceiling);
    let stop;
    if (delta > 0) stop = sectionStops.find(top => top > current + 2 && top <= next);
    else {
      const atStart = sectionStops.findIndex(top => Math.abs(top-current) <= 2);
      stop = atStart > 0 ? sectionStops[atStart-1] : sectionStops.findLast(top => top < current-2 && top >= next);
    }
    if (stop !== undefined) {
      next = stop;
      boundary = {direction:Math.sign(delta)};
    }
    if (next === current && !frame) {
      if(range&&delta>0&&current>=ceiling-2)event.preventDefault();
      return;
    }
    event.preventDefault();
    target = next;
    if (!frame) {
      previousTime = win.performance.now();
      frame = win.requestAnimationFrame(tick);
    }
  }

  function externalScroll() {
    if (frame && Math.abs(win.scrollY - lastWritten) > 2) cancel();
  }
  function key(event) {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Escape'].includes(event.key)) cancel();
  }
  function resize() { measure(); regionTarget = null; cancel(); }
  const boundsObserver = win.ResizeObserver ? new win.ResizeObserver(measure) : null;
  boundsObserver?.observe(doc.body);
  const listeners = [
    [win, 'wheel', wheel, {passive: false}],
    [win, 'scroll', externalScroll, {passive: true}],
    [win, 'pointerdown', cancel, {passive: true}],
    [win, 'touchstart', cancel, {passive: true}],
    [win, 'keydown', key],
    [win, 'hashchange', cancel],
    [win, 'resize', resize],
    [win, 'blur', cancel],
    [doc, 'visibilitychange', cancel],
    [nativeMotion, 'change', cancel],
  ];
  listeners.forEach(([host, type, callback, options]) => host.addEventListener(type, callback, options));
  return () => {
    cancel();
    boundsObserver?.disconnect();
    listeners.forEach(([host, type, callback, options]) => host.removeEventListener(type, callback, options));
  };
}
