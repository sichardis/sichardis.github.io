import { projects as sourceProjects, featuredIds } from './data.js?v=project-awards';
import { bridgeMarkup, steps as bridgeSteps } from './bridge.js?v=unified-trophy-20261124';
import { caseStudies } from './case-studies.js?v=storyboard-authors-20261118';
import { caseStudyMarkup, caseProcessMarkup, nextProjectId, previousProjectId, pdfPreviewMarkup, nextProjectPreviewMarkup } from './case-study.js?v=unified-trophy-20261124';
import { chakDetailMarkup, initChakDetails } from './chak-detail.js';
import { contactConfig } from './contact-config.js';
import { initContactForm } from './contact.js';
import { pdfDocuments } from './pdf-documents.js';
import { loadNamedPdf } from './pdf-reader.js';
import { initFooterContacts } from './footer-contact.js';
import { initSmoothScrolling } from './smooth-scroll.js';
import { initHomeReveals } from './home-reveal.js';
import { initPageReveals } from './page-reveal.js';
import { initDocumentMenus } from './document-menus.js';
import { initProfileRecords } from './profile-records.js';
import { initHomeCatalogue, homeProjectEntry, initSharpPreviews } from './home-catalogue.js';
import { initHeroHeader } from './project-hero.js';
import { initReadingProgress } from './reading-progress.js';
import { initDetailInteractions } from './detail-interactions.js';
import { initProjectFilters } from './project-filters.js';
import { initProjectRow, projectRowMarkup } from './home-project-view.js';
import { initProcessShowcase } from './process-showcase.js';
import { createKnotStroke } from './knot-stroke.js';
import { initIdentityScroll } from './identity-scroll.js';

initSmoothScrolling({getSectionStops:detailSectionStops});

const pdfProjectNames = {
  chak: '착!(Chak!)',
  bluedog: '블루독(Blue Dog)',
  rocketfresh: '쿠팡 로켓프레시',
  kaywon: '계원예술대학교',
};
const allProjects = sourceProjects.map(p => ({
  ...p,
  pdfProjectName: pdfProjectNames[p.id] ?? p.title,
  documentType: ['chak','bridge','bluedog','lotte'].includes(p.id) ? 'plan' : p.id === 'korail' ? 'report' : 'proposal',
}));
for (const id of ['chak','lotte','bluedog','rocketfresh','kaywon']) {
  const original = allProjects.find(p => p.id === id);
  const storyboardId = id + '-storyboard';
  const storyboard = caseStudies[storyboardId];
  allProjects.push({...original, coverHover:undefined, coverHoverSharp:undefined, pdf:null, detail:null, question:'', approach:'', outcome:'', ...storyboard, id:storyboardId, title:storyboard?.title || `[${original.title}] 화면설계서`, documentType:'storyboard', award:null, pending:!storyboard?.pdf && !storyboard?.pdfParts});
}
allProjects.push({
  id: 'portfolio-storyboard',
  word: 'Portfolio',
  pdfProjectName: '포트폴리오',
  ...caseStudies['portfolio-storyboard'],
  documentType: 'storyboard',
});
const projects = allProjects.filter(project => !project.hidden);
const documentOrder = ['chak','bridge','lotte','korail','bluedog','rocketfresh','kaywon','chak-storyboard','lotte-storyboard','bluedog-storyboard','rocketfresh-storyboard','kaywon-storyboard','portfolio-storyboard'];
projects.sort((a,b)=>documentOrder.indexOf(a.id)-documentOrder.indexOf(b.id));
const filters = [['all','전체'],['plan','기획서'],['report','보고서'],['storyboard','화면설계서']]
  .filter(([id]) => id === 'all' || projects.some(project => project.documentType === id));
let listScroll = 0;
let previousPage = '';
let processIndex = 0;
let detailProject;
let filterUpdateTimer;
const $ = (selector) => document.querySelector(selector);
const escape = (value = '') => String(value).replace(/[&<>"']/g, (character) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
const projectUrl = (id) => `#/project/${encodeURIComponent(id)}`;
let activeFilter = 'all';
let projectFilterBar;
let projectView = 'list', projectRowMotion, projectViewAnimation;
let processIdentityMotion;

const summaries = {
  chak: '일상 속 선행을 발견하는 선행 캠페인 서비스',
  bridge: '시니어의 직무 맞춤 커리어 브랜딩 서비스',
  bluedog: '은퇴견과 시민을 잇는 산책·입양·돌봄',
  korail: '코레일톡 예약 승차권 조회 개선',
  rocketfresh: '목적별 상품 탐색을 돕는 장보기 UX',
  kaywon: '학사·입시 정보를 찾기 쉬운 대학 홈페이지',
  lotte: '특별관 비교를 돕는 영화 예매 UX',
  'chak-storyboard': '개인·그룹 챌린지 참여와 인증 설계',
  'lotte-storyboard': '영화 검색·특별관 비교·예매 화면 설계',
  'bluedog-storyboard': '은퇴견 산책·입양·돌봄 흐름 설계',
  'rocketfresh-storyboard': '상품 탐색과 레시피 장보기 화면 설계',
  'kaywon-storyboard': '학사·입시 정보와 퀵서비스 화면 설계',
  'portfolio-storyboard': '프로젝트 탐색·문서 열람·사진 경험의 화면 설계',
};


function renderProjects({animate = false, focusFilter = false} = {}) {
  clearTimeout(filterUpdateTimer);
  const visible = projects.filter(p => activeFilter === 'all' || (activeFilter === 'featured' ? featuredIds.includes(p.id) : p.documentType === activeFilter));
  projectFilterBar ??= initProjectFilters($('[data-page="projects"] .filters'),{
    filters,escape,counts:Object.fromEntries(filters.map(([id])=>[id,projects.filter(p=>id==='all'||p.documentType===id).length])),
  });
  projectFilterBar.select(activeFilter);
  const workGrid = $('#work-grid');
  projectViewAnimation?.cancel();
  workGrid.classList.remove('is-filtering', 'is-filter-prepared', 'is-filter-entering');
  const viewport = $('#project-viewport');
  projectRowMotion ??= initProjectRow(viewport,workGrid,{home:$('[data-page="projects"]')});
  viewport.dataset.view = projectView;
  $('[data-page="projects"] .home-project-toolbar>.work-toolbar').hidden = projectView === 'row';
  const entries = visible.map((project,index)=>homeProjectEntry(project,{caseStudies,summaries,escape,projectUrl},{catalogue:true,priority:index===0?'high':'auto',filterOrder:index}));
  workGrid.innerHTML = projectView === 'row' ? projectRowMarkup(entries) : entries.join('');
  document.querySelectorAll('[data-project-view]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.projectView===projectView)));
  projectRowMotion.refresh({row:projectView==='row',count:visible.length});
  pageReveals.refreshProjects();
  if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches && projectView === 'row') {
    projectViewAnimation = workGrid.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:420,easing:'cubic-bezier(.22,.61,.36,1)'});
  } else if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    workGrid.classList.add('is-filter-prepared');
    void workGrid.offsetWidth;
    workGrid.classList.remove('is-filter-prepared');
    workGrid.classList.add('is-filter-entering');
  }
  $('#project-count').textContent = `${activeFilter === 'all' ? '전체' : '해당'} ${visible.length}개`;
  if (focusFilter) requestAnimationFrame(() => $(`[data-filter="${activeFilter}"]`)?.focus({preventScroll:true}));
}

function setProjectFilter(filter) {
  if (filter === activeFilter) return;
  activeFilter = filter;
  projectFilterBar.select(activeFilter);
  const workGrid = $('#work-grid');
  clearTimeout(filterUpdateTimer);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    renderProjects({focusFilter:true});
    return;
  }
  workGrid.classList.remove('is-filter-prepared', 'is-filter-entering');
  pageReveals.pauseProjects();
  workGrid.classList.add('is-filtering');
  filterUpdateTimer = setTimeout(() => renderProjects({animate:true, focusFilter:true}), 280);
}

function detailHero(project, {beforeCover = ''} = {}) {
  const cover = project.detailCover || project.cover;
  const coverClass = project.documentType === 'storyboard' ? 'detail-cover storyboard-cover' : 'detail-cover';
  const isStoryboard = project.documentType === 'storyboard';
  const detailType = project.course || (isStoryboard ? '화면설계' : project.id === 'chak' ? project.type.replace(' · 진행 중', '') : project.type);
  return `
    <div class="detail-meta-row"><p class="eyebrow">${[project.year,detailType].filter(Boolean).map(escape).join(' <span class="detail-meta-divider">|</span> ')}</p>${pdfPreviewMarkup(project, escape)}</div>
    <div class="detail-intro"><div class="detail-heading"><h1 id="detail-title">${escape(project.title)}</h1><p class="detail-subtitle">${escape(project.subtitle)}</p></div><p class="detail-lead">${escape(project.lead)}</p></div>
    ${beforeCover}
    ${cover ? `<img class="${coverClass}" src="${escape(cover)}" alt="${escape(project.title)} 프로젝트 표지" width="1920" height="1080" fetchpriority="high" decoding="async">` : ''}`;
}

function renderDetail(id) {
  const baseProject = projects.find((project) => project.id === id);
  const project = baseProject && {
    ...baseProject,
    ...caseStudies[id],
    pdfFilename: pdfDocuments[id]?.filename || `${baseProject.pdfProjectName}${baseProject.documentType === 'storyboard' ? '화면설계서' : ''}_정서영.pdf`,
  };
  detailProject = project;
  for (const [direction,target] of [['previous',previousProjectId(projects,id)],['next',nextProjectId(projects,id)]]) {
    const destination = projects.find(item=>item.id===target);
    const wrap = $(`[data-${direction}-project-wrap]`);
    const link = $(`[data-${direction}-project]`);
    const preview = $(`#${direction}-project-preview`);
    wrap.hidden = !target;
    wrap.removeAttribute('data-preview-dismissed');
    preview.innerHTML = nextProjectPreviewMarkup(destination,summaries[target],escape);
    if (target) {
      link.href = preview.href = projectUrl(target);
      preview.setAttribute('aria-label',`${destination.title} 프로젝트 상세 보기`);
    } else {
      link.removeAttribute('href');
      preview.removeAttribute('href');
      preview.removeAttribute('aria-label');
    }
  }
  if (!project) {
    $('#detail-content').innerHTML = '<div class="not-found"><h1 id="detail-title">프로젝트를 찾을 수 없습니다.</h1><p>프로젝트 목록에서 작업을 다시 선택해 주세요.</p></div>';
    return '프로젝트를 찾을 수 없습니다';
  }
  if (id === 'bridge') {
    $('#detail-content').innerHTML = bridgeMarkup(facts => detailHero(project, {beforeCover:facts}), project, escape);
    initChakDetails($('#detail-content'));
    detailInteractions.refresh();
    return project.title;
  }
  if (id === 'chak') {
    $('#detail-content').innerHTML = chakDetailMarkup(project, facts => detailHero(project, {beforeCover:facts}), escape);
    initChakDetails($('#detail-content'));
    detailInteractions.refresh();
    return project.title;
  }
  $('#detail-content').innerHTML = caseStudyMarkup(project, facts => detailHero(project, {beforeCover:facts}), escape);
  initChakDetails($('#detail-content'));
  detailInteractions.refresh();
  return project.title;
}

// Keep the section index in sync with both click navigation and manual scrolling.
let detailIndexFrame = 0;
function detailSectionTargets() {
  return [...document.querySelectorAll('.section-index [data-section]')]
    .map(button => document.getElementById(button.dataset.section)).filter(Boolean);
}
function detailSectionOffset(section) {
  const header = document.querySelector('.site-header')?.getBoundingClientRect().bottom || 0;
  const index = document.querySelector('.section-index');
  const mobileIndex = matchMedia('(max-width:800px)').matches ? index?.getBoundingClientRect().height || 0 : 0;
  const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const margin = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
  return Math.max(header + mobileIndex + 12, padding + margin);
}
function detailSectionStops() {
  if (!document.getElementById('content')?.classList.contains('case-study-page')) return [];
  return detailSectionTargets().map(section => Math.max(0, window.scrollY + section.getBoundingClientRect().top - detailSectionOffset(section)));
}
function setDetailSection(id) {
  // Do not rewrite the same navigation attributes on every scroll frame.
  const existing = $('.section-index [aria-current="location"]');
  if (existing?.dataset.section === id) return;
  document.querySelectorAll('.section-index [data-section]').forEach(button => {
    if (button.dataset.section === id) button.setAttribute('aria-current','location');
    else button.removeAttribute('aria-current');
  });
  const navigation = $('.section-index');
  const current = navigation?.querySelector('[aria-current="location"]');
  if (!current || !matchMedia('(max-width:800px)').matches) return;
  const item = current.getBoundingClientRect(), bounds = navigation.getBoundingClientRect();
  if (item.left < bounds.left) navigation.scrollLeft += item.left - bounds.left;
  else if (item.right > bounds.right) navigation.scrollLeft += item.right - bounds.right;
}
function queueDetailIndexUpdate() {
  if (detailIndexFrame || !$('#content').classList.contains('case-study-page')) return;
  detailIndexFrame = requestAnimationFrame(() => {
    detailIndexFrame = 0;
    if (!$('#content').classList.contains('case-study-page')) return;
    const sections = detailSectionTargets();
    if (!sections.length) return;
    const header = $('.site-header').getBoundingClientRect().bottom;
    const threshold = detailSectionOffset(sections[0]) + 4;
    let current = sections[0];
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= threshold) current = section;
    }
    // Near the footer, scrolling can stop before the requested heading reaches the top.
    if (window.scrollY > 0 && Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight) {
      const focused = document.activeElement;
      const focusedTop = focused.getBoundingClientRect().top;
      current = sections.includes(focused) && focusedTop >= header && focusedTop < window.innerHeight
        ? focused : sections.at(-1);
    }
    setDetailSection(current.id);
  });
}
window.addEventListener('scroll',queueDetailIndexUpdate,{passive:true});
window.addEventListener('resize',queueDetailIndexUpdate,{passive:true});

const skillMeters = document.querySelectorAll('.tool-level .skill-meter');
let skillMeterObserver;
function observeSkillMeters({ reset = false } = {}) {
  skillMeterObserver?.disconnect();
  if (reset) skillMeters.forEach(meter => { meter.dataset.fill = 'waiting'; });
  if (!('IntersectionObserver' in window)) {
    skillMeters.forEach(meter => { meter.dataset.fill = 'visible'; });
    return;
  }
  // The reference SVG's black line sits roughly two-thirds down the browser viewport.
  const triggerY = Math.round(window.innerHeight * (2 / 3));
  skillMeterObserver = new IntersectionObserver((entries, observer) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.dataset.fill = 'visible';
      observer.unobserve(target);
    }
  }, { rootMargin: `0px 0px -${window.innerHeight - triggerY}px 0px`, threshold: 0 });
  skillMeters.forEach(meter => {
    if (meter.dataset.fill === 'waiting') skillMeterObserver.observe(meter);
  });
}
window.addEventListener('resize', () => {
  if (previousPage === 'about') observeSkillMeters();
});

function renderRoute({ focus = false } = {}) {
  if (previousPage === 'projects') listScroll = window.scrollY;
  if (imageDialog.open) imageDialog.close();
  if (processDialog.open) processDialog.close();
  const hash = location.hash || '#/';
  if (hash === '#content') {
    $('#content').focus({preventScroll:true});
    return;
  }
  const sectionLink = hash === '#selected';
  const featuredLink = /^#case-(chak|bridge|korail)$/.exec(hash);
  const route = hash.replace(/^#\/?/,'').split('/');
  const detail = route[0] === 'project';
  const page = detail ? 'detail' : ['projects','about','moments'].includes(route[0]) ? route[0] : 'home';
  document.querySelectorAll('[data-page]').forEach((element) => { element.hidden = element.dataset.page !== page; });
  $('#contact-section').hidden = !['home', 'about'].includes(page);
  if (page !== 'detail') detailInteractions.reset();
  document.querySelectorAll('[data-nav]').forEach((link) => {
    if (link.dataset.nav === page || (detail && link.dataset.nav === 'projects')) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  let name = page === 'moments' ? '매듭의 과정' : page === 'projects' ? '프로젝트' : page === 'about' ? '자기소개' : '정서영';
  let id;
  if (detail) {
    try { id = decodeURIComponent(route[1] || ''); } catch { id = ''; }
    name = renderDetail(id);
  }
  $('#content').classList.toggle('case-study-page', detail && Boolean(detailProject));
  if (page === 'about' && previousPage !== 'about') observeSkillMeters({reset: true});
  else if (page !== 'about') skillMeterObserver?.disconnect();
  const restoreList = page === 'projects' && previousPage === 'detail';
  const keepMomentPosition = page === 'moments' && previousPage === 'moments';
  previousPage = page;
  queueDetailIndexUpdate();
  document.title = `${name} | 정서영 포트폴리오`;
  if (sectionLink) requestAnimationFrame(scrollToFeatured);
  else if (featuredLink) requestAnimationFrame(() => scrollToFeaturedCase(featuredLink[1]));
  else if (!keepMomentPosition) { window.scrollTo({top:restoreList ? listScroll : 0,behavior:'instant'}); if (focus && !(page === 'moments' && route[1])) $('#content').focus({preventScroll:true}); }
  homeReveals.setActive(page === 'home');
  pageReveals.setRoute(page);
  heroHeader.refresh();
  readingProgress.setActive(page === 'detail' && Boolean(detailProject));
  activateProcessIdentity(page === 'moments');
}

$('[data-page="projects"] .filters').addEventListener('click', event => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;
  setProjectFilter(button.dataset.filter);
});
document.querySelectorAll('[data-project-view]').forEach(button=>button.addEventListener('click',()=>{
  if(button.dataset.projectView===projectView)return;
  projectView=button.dataset.projectView;
  if (projectView === 'row') activeFilter='all';
  pageReveals.pauseProjects();
  renderProjects({animate:true});
}));
// Initialize the scroll workspace only when its route is opened.
function activateProcessIdentity(active) {
  if (!active) { processIdentityMotion?.setActive(false); return; }
  if (!processIdentityMotion) {
    const page = $('[data-page="moments"]');
    const scene = page.querySelector('.identity-stage');
    const artwork = scene.querySelector('.thread-artwork');
    let knot;
    try {
      const renderer = createKnotStroke(artwork);
      knot = initIdentityScroll(page,page.querySelector('[data-process-hero]'),page.querySelector('[data-process-hero-pin]'),scene,renderer,{fromPageTop:true});
    } catch {
      artwork.querySelector('[data-rope-canvas]').hidden=true;
      artwork.querySelector('[data-rope-fallback]').hidden=false;
    }
    const stages = initProcessShowcase(page);
    processIdentityMotion = {setActive(value){knot?.setActive(value);stages.setActive(value);}};
  }
  processIdentityMotion?.setActive(true);
}

document.querySelectorAll('.detail-toolbar .detail-next-wrap').forEach(wrap=>{
  wrap.addEventListener('keydown',event=>{
    if(event.key!=='Escape')return;
    event.preventDefault();
    wrap.setAttribute('data-preview-dismissed','');
  });
  wrap.addEventListener('pointerleave',()=>wrap.removeAttribute('data-preview-dismissed'));
  wrap.addEventListener('focusout',event=>{
    if(!wrap.contains(event.relatedTarget))wrap.removeAttribute('data-preview-dismissed');
  });
});
const motion = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
function scrollToFeatured() {
  const title = $('#selected-title') || $('#hero-title');
  title.focus({preventScroll:true});
  title.scrollIntoView({behavior:motion(), block:'start'});
}
// Preserve existing home project anchors without a carousel.
function scrollToFeaturedCase(id) {
  const target = document.getElementById('case-' + id);
  if (!target) return;
  target.querySelector('h3')?.focus({preventScroll:true});
  target.scrollIntoView({behavior:motion(), block:'start'});
}

document.querySelectorAll('a[href="#/projects"]').forEach((link) => {
  link.addEventListener('click', () => {
    if (link.classList.contains('back-link')) return;
    activeFilter = 'all';
    document.querySelectorAll('[data-filter]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.filter === 'all')));
    renderProjects();
    if (location.hash === '#/projects') window.scrollTo({top:0,behavior:motion()});
  });
});
document.querySelectorAll('a[href="#/"], a[href="#/about"]').forEach((link) => {
  link.addEventListener('click', () => {
    if (location.hash === link.getAttribute('href') || (!location.hash && link.getAttribute('href') === '#/')) window.scrollTo({top:0,behavior:motion()});
  });
});
const processDialog = $('#process-dialog');
const imageDialog = $('#image-dialog');
let imageOpener;

function openEvidenceImage(source, title, opener) {
  imageOpener = opener;
  $('#image-dialog-image').src = source.src;
  $('#image-dialog-image').alt = source.alt;
  $('#image-dialog-title').textContent = title;
  imageDialog.classList.remove('is-original-size');
  $('[data-image-size]').setAttribute('aria-pressed', 'false');
  $('[data-image-size]').textContent = '원본 크기';
  imageDialog.showModal();
}

let pdfPending = false;
const pdfCache = new Map();

async function openProjectPdf(project, {preview = false} = {}) {
  if (pdfPending) return;
  const documentInfo = pdfDocuments[project.id];
  const reader = preview ? window.open('about:blank', '_blank') : null;
  if (preview && !reader) {
    window.alert('PDF 새 창을 열지 못했어요. 브라우저의 팝업 허용을 확인해 주세요.');
    return;
  }
  if (reader) {
    reader.opener = null;
    reader.document.title = project.pdfFilename;
    reader.document.body.textContent = `${project.pdfFilename} 문서를 불러오고 있습니다. 잠시만 기다려 주세요.`;
    reader.document.body.style.cssText = 'font:16px/1.8 sans-serif;padding:32px;color:#555';
  }
  pdfPending = true;
  const controls = [...document.querySelectorAll('[data-pdf-file-view], [data-pdf-view], [data-pdf-parts], [data-pdf-download]')];
  controls.forEach(control => {
    control.setAttribute('aria-disabled', 'true');
    if (control.tagName === 'BUTTON') control.disabled = true;
  });
  try {
    const key = `${documentInfo.sourceSha256}:${documentInfo.filename}`;
    let cached = pdfCache.get(key);
    if (!cached) {
      const file = await loadNamedPdf(project, documentInfo);
      cached = {file, url:URL.createObjectURL(file)};
      pdfCache.set(key, cached);
    }
    if (preview) {
      if (!reader.closed) reader.location.replace(cached.url + (Number.isInteger(project.pdfStartPage) ? `#page=${project.pdfStartPage}` : ''));
    } else {
      const link = document.createElement('a');
      link.href = cached.url;
      link.download = cached.file.name;
      document.body.append(link);
      link.click();
      link.remove();
    }
  } catch {
    if (reader && !reader.closed) reader.document.body.textContent = 'PDF를 열지 못했습니다. 포트폴리오에서 다시 시도해 주세요.';
    window.alert('PDF를 불러오지 못했어요. 다시 시도해 주세요.');
  } finally {
    pdfPending = false;
    controls.forEach(control => {
      control.removeAttribute('aria-disabled');
      if (control.tagName === 'BUTTON') control.disabled = false;
    });
  }
}

$('#content').addEventListener('click', event => {
  const view = event.target.closest('[data-pdf-file-view], [data-pdf-view]');
  const download = event.target.closest('[data-pdf-parts], [data-pdf-download]');
  if ((!view && !download) || !detailProject || !pdfDocuments[detailProject.id]) return;
  // Ordinary local file links still work when the browser blocks file:// fetch.
  if (location.protocol === 'file:' && !detailProject.pdfParts) return;
  event.preventDefault();
  openProjectPdf(detailProject, {preview:Boolean(view)});
});

let processOpener;
function openProcess(index) {
  const steps = detailProject.steps ?? bridgeSteps;
  const count = steps.length;
  processIndex = Math.max(0, Math.min(count - 1, index));
  const name = `${detailProject.title} 과정`;
  $('.process-dialog-meta').textContent = name;
  $('#process-content').innerHTML = caseProcessMarkup(detailProject, steps, processIndex, escape);
  $('#process-navigation').innerHTML = `<p class="process-navigation-label">${detailProject.documentType === 'storyboard' ? '문서의 흐름' : '기획의 흐름'}</p>${steps.map((step, i) => `<button type="button" data-process-select="${i}"${i === processIndex ? ' aria-current="step"' : ''}><span class="process-step-node" aria-hidden="true"></span><span>${escape(step.title)}</span></button>`).join('')}`;
  if (processDialog.open && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const content = $('#process-content');
    content.getAnimations().forEach(animation => animation.cancel());
    content.animate([
      {opacity: 0, transform: 'translateY(10px) scale(.99)'},
      {opacity: 1, transform: 'translateY(0) scale(1)'},
    ], {duration: 380, easing: 'cubic-bezier(.22, 1, .36, 1)'});
  }
  if (!processDialog.open) { processOpener = document.activeElement; processDialog.showModal(); }
  $('#process-content').scrollTop = 0;
  const navigation = $('#process-navigation');
  const current = navigation.querySelector('[aria-current]');
  if (current) {
    const item = current.getBoundingClientRect(), bounds = navigation.getBoundingClientRect();
    if (matchMedia('(max-width:800px)').matches) {
      if (item.left < bounds.left || item.right > bounds.right) navigation.scrollLeft += item.left - bounds.left - 16;
    } else {
      if (item.top < bounds.top) navigation.scrollTop -= bounds.top - item.top + 12;
      else if (item.bottom > bounds.bottom) navigation.scrollTop += item.bottom - bounds.bottom + 12;
    }
  }
  $('#process-title').setAttribute('tabindex','-1');
  $('#process-title').focus({preventScroll:true});
}
$('#detail-content').addEventListener('click', event => {
  const screen = event.target.closest('[data-chak-screen]');
  if (screen) {
    openEvidenceImage(screen.querySelector('img'), screen.dataset.chakScreen, screen);
    return;
  }
  const process = event.target.closest('[data-process]');
  if (process) openProcess(Number(process.dataset.process));
  const jump = event.target.closest('[data-section]');
  if (jump) {
    const target = document.getElementById(jump.dataset.section);
    target.focus({preventScroll:true});
    window.scrollTo({top:window.scrollY + target.getBoundingClientRect().top - detailSectionOffset(target),behavior:motion()});
    queueDetailIndexUpdate();
  }
});
processDialog.querySelector('.process-close').addEventListener('click',()=>processDialog.close());
processDialog.addEventListener('close', () => processOpener?.isConnected && processOpener.focus({preventScroll:true}));
processDialog.addEventListener('click',event=>{
  const selected = event.target.closest('[data-process-select]');
  if (selected) openProcess(Number(selected.dataset.processSelect));
  if (event.target === processDialog) {
    const b=processDialog.getBoundingClientRect();
    if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom) processDialog.close();
  }
});
processDialog.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  const steps = detailProject.steps ?? bridgeSteps;
  openProcess(Math.max(0, Math.min(steps.length - 1, processIndex + (event.key === 'ArrowRight' ? 1 : -1))));
});
$('[data-image-close]').addEventListener('click', () => imageDialog.close());
imageDialog.addEventListener('close', () => imageOpener?.isConnected && imageOpener.focus({preventScroll:true}));
$('[data-image-size]').addEventListener('click', event => {
  const original = imageDialog.classList.toggle('is-original-size');
  event.currentTarget.setAttribute('aria-pressed', String(original));
  event.currentTarget.textContent = original ? '화면에 맞추기' : '원본 크기';
});
initHomeCatalogue($('[data-page="home"]'), {projects, featuredIds, caseStudies, summaries, escape, projectUrl});
const heroHeader = initHeroHeader($('.project-hero'), $('[data-page="home"]'), $('.site-header'));
const readingProgress = initReadingProgress($('[data-reading-progress]'));
const detailInteractions = initDetailInteractions($('#detail-content'));
initSharpPreviews($('#content'));
const homeReveals = initHomeReveals($('[data-page="home"]'), $('#contact-section'));
const pageReveals = initPageReveals($('[data-page="about"]'), $('[data-page="projects"]'), $('#contact-section'));
let routeTransition;
let lastRoutePath = location.hash || '#/';
window.addEventListener('hashchange', () => {
  const nextPath = location.hash || '#/';
  const oldPath = lastRoutePath;
  lastRoutePath = nextPath;
  const isPageNavigation = nextPath.startsWith('#/') && nextPath !== oldPath
    && !(nextPath.startsWith('#/moments') && oldPath.startsWith('#/moments'));
  routeTransition?.skipTransition();
  if (!isPageNavigation || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    renderRoute({focus:true});
  } else if (document.startViewTransition) {
    routeTransition = document.startViewTransition(() => renderRoute({focus:true}));
    routeTransition.ready.catch(() => {});
  } else {
    renderRoute({focus:true});
    $('#content').getAnimations().forEach(animation => animation.cancel());
    $('#content').animate([{opacity:0},{opacity:1}], {duration:280,easing:'ease-out'});
  }
});
renderProjects();
renderRoute();

initContactForm($('#contact-form'), contactConfig);
initFooterContacts($('.site-footer'));
initDocumentMenus();
initProfileRecords();
