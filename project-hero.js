// The first draft contains Chak; further project IDs can use the same carousel.
export function initHeroHeader(hero, home, header) {
  let observer;
  const refresh = () => {
    if (!hero || !home || !header) return;
    document.body.classList.toggle('is-over-project-hero', !home.hidden && hero.getBoundingClientRect().bottom > header.getBoundingClientRect().height);
  };
  const observe = () => {
    observer?.disconnect();
    if (!hero || !window.IntersectionObserver) return;
    observer = new IntersectionObserver(entries => {
      document.body.classList.toggle('is-over-project-hero', !home.hidden && entries[0].isIntersecting);
    }, {rootMargin:`-${header.getBoundingClientRect().height}px 0px 0px 0px`});
    observer.observe(hero);
    refresh();
  };
  window.addEventListener('resize', observe, {passive:true});
  observe();
  return {refresh};
}

export function initProjectHero(track, projects, context, ids) {
  const {escape, projectUrl} = context;
  const items = ids.map(id => projects.find(project => project.id === id)).filter(Boolean);
  track.innerHTML = items.map((project, index) => `<article class="project-hero-slide" role="group" aria-roledescription="슬라이드" aria-label="${index + 1} / ${items.length}" data-hero-slide>
    <a class="project-hero-image" href="${projectUrl(project.id)}" aria-label="${escape(project.title)} 프로젝트 상세 보기"><img src="${escape(project.cover)}" alt="${escape(project.title)} 대표 이미지" width="1920" height="1080" fetchpriority="${index === 0 ? 'high' : 'auto'}" decoding="async">${project.coverHover ? `<img class="project-hero-hover" src="${escape(project.coverHover)}" alt="" aria-hidden="true" width="1920" height="1080" decoding="async">` : ''}</a>
    <div class="project-hero-copy">
      <p class="project-hero-category">서비스 기획 · MVP 검증</p>
      <h2>${project.id === 'chak' ? '착! (Chak!)' : escape(project.title)}</h2>
      <p class="project-hero-definition">${escape(context.summaries[project.id] || project.subtitle)}</p>
      <p class="project-hero-description">착!(Chak!)은 현장 캠페인과 SNS, 앱을 통해 배려를 실천하고 경험과 감정을 기록하는 캠페인 서비스입니다. 한 번의 배려가 다음의 배려로 이어지는 일상을 만듭니다.</p>
      <a class="project-hero-link" href="${projectUrl(project.id)}">프로젝트 풀어보기 <span aria-hidden="true">↗</span></a>
    </div>
  </article>`).join('');
  const controls = track.parentElement.querySelector('.project-hero-controls');
  controls.hidden = items.length < 2;
  if (items.length < 2) return;
  let current = 0;
  const previous = controls.querySelector('[data-hero-previous]');
  const next = controls.querySelector('[data-hero-next]');
  const status = controls.querySelector('[data-hero-status]');
  const update = () => {
    current = Math.round(track.scrollLeft / track.clientWidth);
    previous.disabled = current === 0;
    next.disabled = current >= items.length - 1;
    status.textContent = `${current + 1} / ${items.length}`;
  };
  const move = delta => track.scrollTo({left: Math.max(0, Math.min(items.length - 1, current + delta)) * track.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  track.addEventListener('scroll', update, {passive:true});
  track.addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    move(event.key === 'ArrowRight' ? 1 : -1);
  });
  update();
}
