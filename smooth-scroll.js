/* A short, bounded easing tail for desktop wheel/trackpad input.
   Native touch, horizontal gestures and nested scroll regions keep control. */
export function initSmoothScrolling({window: win = window, document: doc = document} = {}) {
  // macOS already supplies momentum for trackpads and Magic Mouse. Intercepting
  // wheel input here moves scrolling onto the main thread and eases it twice.
  if (/Mac|iPad|iPhone|iPod/i.test(win.navigator?.platform || '')) return () => {};
  const nativeMotion = win.matchMedia('(prefers-reduced-motion: reduce), (hover: none), (pointer: coarse)');
  let frame = 0;
  let target = win.scrollY;
  let lastWritten = win.scrollY;
  let previousTime = 0;
  const maximum = () => Math.max(0, doc.documentElement.scrollHeight - win.innerHeight);
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

  function cancel() {
    if (frame) win.cancelAnimationFrame(frame);
    frame = 0;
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
    target = clamp(target, 0, maximum());
    const elapsed = clamp(time - previousTime, 1, 32);
    previousTime = time;
    const distance = target - win.scrollY;
    const settled = Math.abs(distance) < 0.6;
    lastWritten = settled ? target : win.scrollY + distance * (1 - Math.exp(-elapsed / 120));
    win.scrollTo({top: lastWritten, behavior: 'instant'});
    frame = settled ? 0 : win.requestAnimationFrame(tick);
  }

  function wheel(event) {
    if (event.defaultPrevented || !event.cancelable || nativeMotion.matches || event.ctrlKey || event.metaKey || event.shiftKey || doc.querySelector('dialog[open]') || nestedRegion(event.target)) {
      cancel();
      return;
    }
    if (!event.deltaY || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? win.innerHeight : 1;
    const delta = event.deltaY * unit * 0.76;
    const current = win.scrollY;
    // Change direction immediately; do not spend time finishing the old target.
    if (!frame || Math.sign(delta) !== Math.sign(target - current)) target = current;
    const lead = Math.min(600, Math.max(240, win.innerHeight * 0.6));
    const next = clamp(clamp(target + delta, current - lead, current + lead), 0, maximum());
    if (next === current && !frame) return;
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
  const listeners = [
    [win, 'wheel', wheel, {passive: false}],
    [win, 'scroll', externalScroll, {passive: true}],
    [win, 'pointerdown', cancel, {passive: true}],
    [win, 'touchstart', cancel, {passive: true}],
    [win, 'keydown', key],
    [win, 'hashchange', cancel],
    [win, 'resize', cancel],
    [win, 'blur', cancel],
    [doc, 'visibilitychange', cancel],
    [nativeMotion, 'change', cancel],
  ];
  listeners.forEach(([host, type, callback, options]) => host.addEventListener(type, callback, options));
  return () => {
    cancel();
    listeners.forEach(([host, type, callback, options]) => host.removeEventListener(type, callback, options));
  };
}
