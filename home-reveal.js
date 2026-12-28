// Animate each reading group once per home visit without changing layout or scrolling.
export function initHomeReveals(home, contact, {window: win = window} = {}) {
  if (!home || !win.IntersectionObserver || !home.animate) return {setActive() {}};
  const motion = win.matchMedia('(prefers-reduced-motion: reduce)');
  const targets = new Map();
  const collect = (scope, selector, delay = 0, stagger = 0) => {
    scope?.querySelectorAll(selector).forEach((element, index) => targets.set(element, delay + index * stagger));
  };
  collect(home, '.featured-heading, .home-section-heading, .profile-portrait > h2');
  collect(home, '.featured-index, .profile-portrait > .section-description', 70);
  collect(home, '#featured-grid', 100);
  collect(home, '.featured-section .section-end');
  collect(home, '.home-capability', 0, 140);
  collect(home, '.profile-photo-link', 60);
  collect(home, '.profile-content', 140);
  collect(home, '.home-catalogue-heading');
  collect(home, '.home-profile-main', 80);
  collect(home, '.home-profile-facts', 120);
  collect(contact, '.contact-heading');
  collect(contact, '.contact-form', 100);
  const catalogueCards = new Set();
  const refreshCatalogue = () => {
    catalogueCards.forEach(element => targets.delete(element));
    catalogueCards.clear();
    if (home.querySelector?.('#home-project-viewport')?.dataset.view === 'row') return;
    home.querySelectorAll('#home-all-projects-grid > .home-project-entry').forEach((element, index) => {
      catalogueCards.add(element);
      targets.set(element, (index % 2) * 40);
    });
  };
  let active = false;
  const animations = new Set();
  const show = element => element.removeAttribute('data-home-reveal');
  const clear = () => {
    observer.disconnect();
    animations.forEach(animation => animation.cancel());
    animations.clear();
    targets.forEach((_, element) => show(element));
  };
  const observer = new win.IntersectionObserver(entries => {
    if (!active || motion.matches) return;
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const element = entry.target;
      if (element.getAttribute('data-home-reveal') !== 'pending') return;
      observer.unobserve(element);
      show(element);
      try {
        const card = catalogueCards.has(element);
        // Fade individual cards rather than translating the entire long image grid.
        const frames = card ? [{opacity:0}, {opacity:1}] : [
          {opacity: 0, transform: 'translateY(24px)'},
          {opacity: 1, transform: 'translateY(0)'},
        ];
        const animation = element.animate(frames, {duration: card ? 600 : 1100, delay: win.innerWidth > 800 ? targets.get(element) : 0,
          easing: 'cubic-bezier(.22, .61, .36, 1)', fill: 'backwards'});
        animations.add(animation);
        animation.finished.then(() => animations.delete(animation), () => animations.delete(animation));
      } catch { /* Content stays visible if animation is unavailable. */ }
    });
  }, {threshold: 0, rootMargin: '0px 0px -48px 0px'});
  const setActive = next => {
    if (active === next) return;
    active = next;
    clear();
    if (!active || motion.matches) return;
    refreshCatalogue();
    targets.forEach((_, element) => {
      // Deep links and restored positions should show the content already in view.
      const top = element.getBoundingClientRect().top;
      const nextHeading = element.matches?.('.home-cinematic .home-all-projects > .home-catalogue-heading');
      if (top < win.innerHeight - 48 || (nextHeading && top < win.innerHeight)) return;
      element.setAttribute('data-home-reveal', 'pending');
      observer.observe(element);
    });
  };
  const revealFocused = event => {
    if (!active) return;
    targets.forEach((_, element) => {
      if (!element.contains(event.target)) return;
      observer.unobserve(element);
      show(element);
      // Keyboard navigation must never wait for an entrance animation.
      element.getAnimations().forEach(animation => animation.cancel());
    });
  };
  home.addEventListener('focusin', revealFocused);
  contact?.addEventListener('focusin', revealFocused);
  motion.addEventListener('change', () => { if (motion.matches) clear(); });
  return {setActive};
}
