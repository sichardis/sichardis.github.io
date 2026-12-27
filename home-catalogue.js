import { initProjectHero } from './project-hero.js';

const listingKinds = [['all', '전체'], ['plan', '기획서'], ['report', '보고서'], ['storyboard', '화면설계서']];
const listingMethods = {
  chak: '서비스 기획 · MVP 검증',
  bridge: '사용자 조사 · 정보 구조',
  korail: '사용성 테스트 · 아이트래킹',
  bluedog: '현장 조사 · 서비스 기획',
  lotte: 'UX/UI 기획 · 사용성 검증',
};

export function homeProjectDetails(project, {caseStudies = {}, summaries = {}} = {}) {
  const title = project.documentType === 'storyboard' ? project.title : ({
    chak: '착! (Chak!)',
    korail: '[코레일톡] 예약 승차권 조회 UX 개선 보고서',
    bluedog: '블루독 (Blue Dog)',
  })[project.id] || project.title;
  return {
    title,
    description: caseStudies[project.id]?.cardSummary || summaries[project.id] || project.subtitle,
    kicker: listingMethods[project.id] || listingKinds.find(([id]) => id === project.documentType)?.[1] || '',
  };
}

export function homeProjectEntry(project, context, {featured = false, index = 0, catalogue = false, priority = 'auto', filterOrder} = {}) {
  const {escape, projectUrl} = context;
  const {title, description, kicker} = homeProjectDetails(project, context);
  const loading = featured ? 'eager' : 'lazy';
  const image = project.coverThumb || project.cover;
  const hover = project.coverHover ? `<img class="home-entry-hover" src="${escape(project.coverHover)}" alt="" aria-hidden="true" width="1920" height="1080" loading="${loading}" decoding="async">` : '';
  const animationStyle = Number.isInteger(filterOrder) ? ` style="--filter-delay:${24 + filterOrder * 28}ms"` : '';
  return `<article class="home-project-entry${catalogue ? ' project-card' : ''}" data-project-id="${escape(project.id)}"${animationStyle}${featured ? ` id="case-${escape(project.id)}"` : ''}>
    <a href="${projectUrl(project.id)}">
      <div class="home-entry-image"><img src="${escape(image)}" alt="${escape(project.title)} 프로젝트 표지" width="1920" height="1080" loading="${loading}" decoding="async" fetchpriority="${featured && index === 0 ? 'high' : priority}">${hover}</div>
      <div class="home-entry-text"><p class="home-entry-kicker">${escape(kicker)}</p><h3${featured ? ` id="case-title-${escape(project.id)}" tabindex="-1"` : ''}>${escape(title)}</h3><p class="home-entry-description">${escape(description)}</p></div>
    </a>
  </article>`;
}

export function initHomeCatalogue(home, context) {
  if (!home) return;
  const {escape, featuredIds} = context;
  const projects = context.projects.filter(project => !project.hidden);
  const featuredGrid = home.querySelector('#home-featured-grid');
  const allGrid = home.querySelector('#home-all-projects-grid');
  const filterBar = home.querySelector('#home-project-filters');
  const count = home.querySelector('#home-project-count');
  const kinds = listingKinds.filter(([id]) => id === 'all' || projects.some(project => project.documentType === id));
  const heroIds = featuredGrid.getAttribute?.('data-hero-projects');
  if (heroIds) initProjectHero(featuredGrid, projects, context, heroIds.split(','));
  else featuredGrid.innerHTML = featuredIds.map(id => projects.find(project => project.id === id)).filter(Boolean)
    .map((project, index) => homeProjectEntry(project, context, {featured:true, index})).join('');
  filterBar.innerHTML = kinds.map(([id, label]) => `<button type="button" data-home-filter="${id}" aria-pressed="${id === 'all'}">${escape(label)} ${projects.filter(project => id === 'all' || project.documentType === id).length}</button>`).join('');
  let active = 'all';
  const render = () => {
    const visible = projects.filter(project => active === 'all' || project.documentType === active);
    allGrid.innerHTML = visible.map(project => homeProjectEntry(project, context)).join('');
    count.textContent = `${kinds.find(([id]) => id === active)[1]} ${visible.length}개`;
    filterBar.querySelectorAll('[data-home-filter]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.homeFilter === active)));
  };
  render();
  filterBar.addEventListener('click', event => {
    const button = event.target.closest('[data-home-filter]');
    if (!button || button.dataset.homeFilter === active || !kinds.some(([id]) => id === button.dataset.homeFilter)) return;
    active = button.dataset.homeFilter;
    render();
  });
}
