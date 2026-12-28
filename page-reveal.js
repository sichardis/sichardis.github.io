// Off-screen groups reveal once; refreshed catalogs discard observers for old cards.
export function createPageReveal(roots, getTargets, {window: win = window} = {}) {
  if (!roots[0]?.animate || !win.IntersectionObserver) return {setActive() {}, refresh() {}, pause() {}};
  const motion = win.matchMedia('(prefers-reduced-motion: reduce)');
  let active = false, targets = new Map();
  const animations = new Map();
  const reveal = element => {
    observer.unobserve(element);
    element.setAttribute('data-scroll-reveal', 'visible');
  };
  const clear = () => {
    observer.disconnect();
    animations.forEach(animation => animation.cancel());
    animations.clear();
    targets.forEach((_, element) => element.removeAttribute('data-scroll-reveal'));
  };
  const observer = new win.IntersectionObserver(entries => {
    if (!active || motion.matches) return;
    entries.forEach(({target: element, isIntersecting}) => {
      if (!isIntersecting || !targets.has(element) || element.getAttribute('data-scroll-reveal') !== 'pending') return;
      reveal(element);
      try {
        const animation = element.animate([
          {opacity: 0, transform: 'translateY(24px)'},
          {opacity: 1, transform: 'translateY(0)'},
        ], {duration:1100, delay:win.innerWidth > 800 ? targets.get(element) : 0,
          easing:'cubic-bezier(.22, .61, .36, 1)', fill:'backwards'});
        animations.set(element, animation);
        const finished = () => { if (animations.get(element) === animation) animations.delete(element); };
        animation.finished.then(finished, finished);
      } catch { /* A failed animation must not hide the content. */ }
    });
  }, {threshold:0, rootMargin:'0px 0px -48px 0px'});
  const refresh = () => {
    clear();
    targets = getTargets();
    if (!active || motion.matches) return;
    targets.forEach((_, element) => {
      if (element.getBoundingClientRect().top < win.innerHeight - 48) return;
      element.setAttribute('data-scroll-reveal', 'pending');
      observer.observe(element);
    });
  };
  const setActive = next => {
    if (active === next) return;
    active = next;
    refresh();
  };
  roots.filter(Boolean).forEach(root => root.addEventListener('focusin', event => {
    if (!active) return;
    targets.forEach((_, element) => {
      if (!element.contains(event.target)) return;
      reveal(element);
      animations.get(element)?.cancel();
      animations.delete(element);
    });
  }));
  motion.addEventListener('change', () => { if (motion.matches) clear(); });
  return {setActive, refresh, pause:clear};
}

export function initPageReveals(about, projects, contact, options) {
  const profile = createPageReveal([about, contact], () => {
    const targets = new Map();
    const collect = (scope, selector, stagger = 0, columns = 1) => {
      scope?.querySelectorAll(selector).forEach((element, i) => targets.set(element, (i % columns) * stagger));
    };
    collect(about, '.about-section-heading, .record-columns > div > section, .record-columns > section > .record-heading');
    collect(about, '.record-columns > section .record-row');
    collect(about, '.tool-columns > section > h3');
    collect(about, '.tools-grid > .tool-card', 110, 2);
    collect(about, '.attitude-rows > article');
    collect(contact, '.contact-heading');
    contact?.querySelectorAll('.contact-form').forEach(element => targets.set(element, 100));
    return targets;
  }, options);
  const catalog = createPageReveal([projects], () => {
    if (projects?.querySelector?.('#project-viewport')?.dataset.view === 'row') return new Map();
    return new Map([...(projects?.querySelectorAll('#work-grid > .project-card') || [])].map((element,i)=>[element,(i % 2) * 120]));
  }, options);
  return {
    setRoute(page) { profile.setActive(page === 'about'); catalog.setActive(page === 'projects'); },
    refreshProjects() { catalog.refresh(); },
    pauseProjects() { catalog.pause(); },
  };
}
