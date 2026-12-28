// One visibility-triggered count-up per statistic; no work runs during ordinary scrolling.
export function initDetailInteractions(root, win = window) {
  const motion = win.matchMedia('(prefers-reduced-motion: reduce)');
  const selectedActions = '.detail-pdf,.bridge-download,.chak-evidence-link,.experience-link,.project-video-link,[data-process-layout="list"] .process-card';
  const animations = new Map(), settles = new Map();
  let observer, seen = new WeakSet();
  const finish = element => {
    const frame = animations.get(element);
    if (frame !== undefined) win.cancelAnimationFrame(frame);
    animations.delete(element);
    settles.get(element)?.cancel();
    settles.delete(element);
    element.textContent = element.dataset.countTo;
  };
  const reset = () => {
    observer?.disconnect();
    observer = undefined;
    [...animations.keys()].forEach(finish);
    seen = new WeakSet();
  };
  const animate = element => {
    if (seen.has(element)) return;
    seen.add(element);
    observer?.unobserve(element);
    const target = Number(element.dataset.countTo);
    if (!Number.isFinite(target) || motion.matches) return;
    let started;
    element.textContent = '0';
    const duration = 1500;
    // A quiet start leads into a fast middle, then settles at the exact value.
    // Transform and opacity animate independently of layout and scrolling.
    if (element.animate) {
      const settle = element.animate([
        {transform:'translateY(4px) scale(.985)',opacity:.8},
        {transform:'translateY(-1px) scale(1.01)',opacity:1,offset:.65},
        {transform:'translateY(0) scale(1)',opacity:1},
      ], {duration,easing:'cubic-bezier(.76,0,.24,1)'});
      settles.set(element,settle);
      settle.onfinish = () => settles.delete(element);
    }
    const tick = timestamp => {
      if (motion.matches || !element.isConnected) {finish(element); return;}
      started ??= timestamp;
      const progress = Math.min(1, (timestamp - started) / duration);
      const eased = progress < .5 ? 8 * progress ** 4 : 1 - 8 * (1 - progress) ** 4;
      element.textContent = String(Math.round(target * eased));
      if (progress < 1) animations.set(element, win.requestAnimationFrame(tick));
      else finish(element);
    };
    animations.set(element, win.requestAnimationFrame(tick));
  };
  const refresh = () => {
    reset();
    if (motion.matches || !win.IntersectionObserver) return;
    const elements = [...root.querySelectorAll('[data-count-to]')];
    if (!elements.length) return;
    observer = new win.IntersectionObserver(entries => {
      entries.forEach(entry => {if (entry.isIntersecting) animate(entry.target);});
    }, {threshold:.5, rootMargin:'0px 0px -20px 0px'});
    elements.forEach(element => observer.observe(element));
  };
  root.addEventListener('click', event => {
    const control = event.target.closest(selectedActions);
    if (!control || !root.contains(control) || control.disabled || control.getAttribute('aria-disabled') === 'true') return;
    control.setAttribute('data-control-selected', 'true');
  });
  motion.addEventListener('change', () => {if (motion.matches) reset();});
  return {refresh, reset};
}
