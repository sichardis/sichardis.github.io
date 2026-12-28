// Only the header tint follows the hero. Backdrop blur remains active on every page.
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
  const copy = {
    chak: {category:'서비스 기획 · MVP 검증',title:'착! (Chak!)',description:["착!(Chak!)은 일상 속 선행을 발견하고 실천한 경험과 감정을 기록하는 캠페인 서비스입니다.", "서비스 기획을 총괄하며 두 차례 MVP 운영을 바탕으로 실천부터 기록과 회고까지 이어지는 참여 흐름을 설계했습니다."]},
    bridge: {category:'사용자 조사 · 정보 구조',title:'브릿지 (Bridge)',description:['시니어의 경험을 지원 직무에 맞는 커리어 프로필로 연결하는 서비스입니다.','대화로 경험을 정리하고 키워드를 확인·수정해 프로필을 완성하는 흐름을 기획했습니다.']},
    lotte: {category:'UX/UI 기획 · 사용성 검증',title:'롯데시네마 UX/UI 리뉴얼 기획서',description:['특별관의 차이를 이해하고 원하는 관람 조건으로 예매하도록 앱의 탐색·비교 흐름을 재설계했습니다.','사용자 테스트와 프로토타입 검증을 바탕으로 개선 방향을 다듬었습니다.']},
  };
  track.innerHTML = items.map((project, index) => `<article class="project-hero-slide${index === 0 ? ' is-active' : ''}" role="group" aria-roledescription="슬라이드" aria-label="${index + 1} / ${items.length}" aria-hidden="${index !== 0}" ${index ? 'inert' : ''} data-hero-slide data-hero-project="${escape(project.id)}">
    <a class="project-hero-image" href="${projectUrl(project.id)}" aria-label="${escape(project.title)} 프로젝트 상세 보기"><img src="${escape(project.cover)}" alt="${escape(project.title)} 대표 이미지" width="1920" height="1080" fetchpriority="${index === 0 ? 'high' : 'auto'}" decoding="async">${project.coverHover ? `<img class="project-hero-hover" src="${escape(project.coverHover)}"${project.coverHoverSharp ? ` data-sharp-src="${escape(project.coverHoverSharp)}"` : ''} alt="" aria-hidden="true" width="1920" height="1080" decoding="async">` : ''}</a>
    <div class="project-hero-copy">
      <p class="project-hero-category">${escape(copy[project.id]?.category || project.type)}</p>
      <h3>${escape(copy[project.id]?.title || project.title)}</h3>
      <p class="project-hero-definition">${escape(context.summaries[project.id] || project.subtitle)}</p>
      <p class="project-hero-description">${(copy[project.id]?.description || [project.lead]).map(text => `<span>${escape(text)}</span>`).join('')}</p>
      <a class="project-hero-link" href="${projectUrl(project.id)}">프로젝트 풀어보기 <span aria-hidden="true">↗</span></a>
    </div>
  </article>`).join('');
  const controls = track.parentElement.querySelector('.project-hero-controls');
  controls.hidden = items.length < 2;
  if (items.length < 2) return;
  const hero = track.closest('.project-hero');
  const home = hero.closest('[data-page]');
  const firstBackground = hero.querySelector('.project-hero-background');
  firstBackground.classList.add('is-active');
  firstBackground.setAttribute('data-hero-background', '');
  firstBackground.insertAdjacentHTML('afterend', items.slice(1).map(project => `<img class="project-hero-background" data-hero-background src="${escape(project.cover)}" alt="" aria-hidden="true" width="1920" height="1080" decoding="async">`).join(''));
  const backgrounds = [...hero.querySelectorAll('[data-hero-background]')];
  const slides = [...track.querySelectorAll('[data-hero-slide]')];
  const pagination = controls.querySelector('[data-hero-pagination]');
  pagination.style.setProperty('--hero-count', items.length);
  pagination.innerHTML = `<span class="project-hero-indicator" aria-hidden="true"></span>` + items.map((project, index) => `<button type="button" data-hero-go="${index}" aria-label="${escape(project.title)} 대표 프로젝트 보기" aria-current="${index === 0}"></button>`).join('');
  const pages = [...pagination.querySelectorAll('[data-hero-go]')];
  let current = 0, timer = 0, paused = false, visible = true, focused = false, initialized = false, transitionVersion = 0;
  let slideAnimations = [];
  const delay = 6000;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const previous = controls.querySelector('[data-hero-previous]');
  const next = controls.querySelector('[data-hero-next]');
  const pause = controls.querySelector('[data-hero-pause]');
  const status = controls.querySelector('[data-hero-status]');
  const schedule = () => {
    clearTimeout(timer);
    if (!paused && !focused && visible && !home.hidden && !document.hidden && !motion.matches) timer = setTimeout(() => show(current + 1), delay);
  };
  const show = index => {
    const nextIndex = (index + items.length) % items.length;
    if (initialized && nextIndex === current) {schedule(); return;}
    const outgoing = slides[current];
    const direction = index < current ? -1 : 1;
    const animateChange = initialized && !motion.matches && typeof track.animate === 'function';
    const version = ++transitionVersion;
    slideAnimations.forEach(animation => animation.cancel());
    slideAnimations = [];
    slides.forEach(slide => slide.classList.remove('is-leaving'));
    current = nextIndex;
    pagination.style.setProperty('--hero-index', current);
    slides.forEach((slide, i) => {
      slide.classList.toggle('is-active', i === current);
      slide.setAttribute('aria-hidden', String(i !== current));
      slide.inert = i !== current;
      backgrounds[i]?.classList.toggle('is-active', i === current);
      pages[i].setAttribute('aria-current', String(i === current));
    });
    if (animateChange) {
      outgoing.classList.add('is-leaving');
      const fade = outgoing.animate([{opacity:1},{opacity:0}], {duration:160,easing:'ease-out',fill:'forwards'});
      slideAnimations.push(fade);
      const cleanup = () => {if (version === transitionVersion) outgoing.classList.remove('is-leaving');};
      fade.finished.then(cleanup, cleanup);
      const incoming = slides[current];
      // The frame moves independently of the image's existing hover zoom.
      slideAnimations.push(incoming.querySelector('.project-hero-image').animate([
        {opacity:0,transform:`translate3d(${direction * 28}px,0,0) scale(.985)`,offset:0},
        {opacity:1,transform:`translate3d(${-direction * 1.5}px,0,0) scale(1.001)`,offset:.76},
        {opacity:1,transform:'translate3d(0,0,0) scale(1)',offset:1},
      ], {duration:820,delay:100,easing:'cubic-bezier(.22,.61,.36,1)',fill:'backwards'}));
      [...incoming.querySelector('.project-hero-copy').children].forEach((element, i) => {
        slideAnimations.push(element.animate([
          {opacity:0,transform:'translate3d(0,12px,0)'},
          {opacity:1,transform:'translate3d(0,0,0)'},
        ], {duration:560,delay:160 + i * 32,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'}));
      });
    }
    initialized = true;
    status.textContent = `${String(current + 1).padStart(2,'0')} / ${String(items.length).padStart(2,'0')}`;
    schedule();
  };
  previous.addEventListener('click', () => show(current - 1));
  next.addEventListener('click', () => show(current + 1));
  pagination.addEventListener('click', event => {
    const button = event.target.closest('[data-hero-go]');
    if (button) show(Number(button.dataset.heroGo));
  });
  pause.addEventListener('click', () => {
    paused = !paused;
    pause.setAttribute('aria-pressed', String(paused));
    pause.setAttribute('aria-label', paused ? '대표 프로젝트 자동 재생 시작하기' : '대표 프로젝트 자동 재생 멈추기');
    pause.textContent = paused ? '▷' : 'Ⅱ';
    schedule();
  });
  track.addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    show(current + (event.key === 'ArrowRight' ? 1 : -1));
    pages[current].focus();
  });
  track.addEventListener('focusin', () => {focused = true; schedule();});
  track.addEventListener('focusout', event => {if (!track.contains(event.relatedTarget)) {focused = false; schedule();}});
  hero.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch') return;
    const start = event.clientX, startY = event.clientY;
    hero.addEventListener('pointerup', end => {if (Math.abs(end.clientX - start) > Math.max(60, Math.abs(end.clientY - startY))) show(current + (end.clientX < start ? 1 : -1));}, {once:true});
  });
  if (window.IntersectionObserver) new IntersectionObserver(entries => {visible = entries[0].isIntersecting; schedule();}, {threshold:.15}).observe(hero);
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', () => {
    if (motion.matches) {
      ++transitionVersion;
      slideAnimations.forEach(animation => animation.cancel());
      slides.forEach(slide => slide.classList.remove('is-leaving'));
    }
    schedule();
  });
  show(0);
}
