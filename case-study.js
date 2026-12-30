import { projectVideoPlayerMarkup } from './project-video.js';

const teamPhotosLabel = '팀 활동 사진';

export function detailControlIcon(name) {
  const paths = {plus:'<path d="M12 5v14M5 12h14"/>',arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',external:'<path d="M6 18 18 6M6 6h12v12"/>'};
  return `<svg class="chak-icon detail-control-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
}

function adjacentProjectId(items, id, direction) {
  const readable = items.filter(item => !item.hidden && !item.cardOnly && !item.pending);
  const current = readable.findIndex(item => item.id === id);
  return current < 0 || readable.length < 2 ? null : readable[(current + direction + readable.length) % readable.length].id;
}

export function nextProjectId(items, id) { return adjacentProjectId(items,id,1); }
export function previousProjectId(items, id) { return adjacentProjectId(items,id,-1); }

export function pdfPreviewMarkup(project, escape) {
  if (project.pdfParts) return '<button class="detail-pdf" type="button" data-pdf-view>PDF 풀어보기</button>';
  if (!project.pdf) return '';
  const page = Number.isInteger(project.pdfStartPage) ? `#page=${project.pdfStartPage}` : '';
  return `<a class="detail-pdf" data-pdf-file-view href="${escape(project.pdf + page)}" target="_blank" rel="noopener noreferrer">PDF 풀어보기</a>`;
}

export function nextProjectPreviewMarkup(project, definition, escape) {
  if (!project) return '';
  const image = project.coverThumb || project.cover;
  return `${image ? `<img src="${escape(image)}" alt="" width="768" height="432" decoding="async">` : ''}<div class="next-project-preview-copy"><strong>${escape(project.title)}</strong><p>${escape(definition || project.subtitle)}</p></div>`;
}

const sectionLabels = [
  ['summary', '한눈에 보기'],
  ['background', '배경·목표'],
  ['process', '과정'],
  ['contribution', '기여'],
  ['result', '결과'],
  ['team-photos', teamPhotosLabel],
];

const storyboardLabels = {summary:'한눈에 보기', background:'설계 기준', process:'화면 정의', contribution:'작성 내용', result:'문서 결과'};

export function detailIndexButtons(projectId, hasTeamPhotos = true, hasExperience = false, hasVideo = false) {
  const labels = (hasTeamPhotos ? sectionLabels : sectionLabels.slice(0, -1))
    .flatMap(item => item[0] === 'result' ? [item, ...(hasVideo ? [['video', '소개 영상']] : []), ...(hasExperience ? [['experience', '프로젝트 체험하기']] : [])] : [item]);
  return labels.map(([key, label]) =>
    `<button type="button" data-section="${projectId}-${key}">${projectId.endsWith('-storyboard') ? storyboardLabels[key] || label : label}</button>`).join('');
}

export function awardMarkup(award, escape, className = 'summary-award') {
  if (!award) return '';
  return [award.title, ...(award.additionalTitles || [])].map(title => `<p class="${className}" aria-label="수상 내역"><span class="project-award-trophy" aria-hidden="true">🏆</span><span>${escape(title)}</span></p>`).join('');
}

export function summaryMarkup(project, escape, {includeFacts = true} = {}) {
  const role = project.documentType === 'storyboard' ? '화면설계' : project.role;
  const period = project.id === 'chak' ? '2026.09–12' : project.period || project.year;
  const facts = (project.documentType === 'storyboard' ? [['기간', period], ['담당 역할', role], ['팀 구성', project.team], ['문서 유형', project.documentLabel]] : [['기간', period], ['팀 구성',project.team], ['담당 역할',role]]).filter(([, value]) => value);
  const tasks = (project.tasks || '').split(/[,\n]+/).map(item => item.trim()).filter(Boolean);
  return `${includeFacts || project.award ? `<div class="detail-overview">
    ${awardMarkup(project.award, escape)}
    ${includeFacts ? `<dl class="summary-facts">${facts.map(([label, value]) => `<div><dt>${label}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>` : ''}
  </div>` : ''}${tasks.length ? `<div class="detail-task-block"><h3>주요 수행 과업</h3><ul class="task-list">${tasks.map(task => `<li>${escape(task)}</li>`).join('')}</ul></div>` : ''}`;
}


// Every detail uses the same full-width introduction and sticky reading rail.
export function detailFactsMarkup(project, escape) {
  const facts = [['기간', project.id === 'chak' ? '2026.09–12' : project.period || project.year],
    ['프로젝트', project.title], ['역할', project.documentType === 'storyboard' ? '화면설계' : project.role],
    ['팀 구성', project.team]];
  return `<dl class="chak-facts">${facts.map(([label,value]) => `<div><dt>${label}</dt><dd>${escape(value || '—')}</dd></div>`).join('')}</dl>`;
}

export function detailEditorialMarkup(project, hero, navigation, article, escape, extraClass = '') {
  const facts = detailFactsMarkup(project, escape);
  const overview = typeof hero === 'function' ? hero(facts) : `${hero}${facts}`;
  return `<div class="chak-case-story chak-editorial ${extraClass}">
    <header class="bridge-hero chak-editorial-hero">${overview}</header>
    <div class="bridge-layout chak-editorial-body">
      <nav class="section-index" aria-label="${escape(project.title)} 상세 목차">${navigation}</nav>
      <article class="bridge-article">${article}</article>
    </div>
  </div>`;
}

export function pdfDownloadMarkup(project, escape) {
  if (!project.pdf && !project.pdfParts) return '';
  const pageHint = (project.pdfLabel || '').match(/화면설계\s*\d+\s*[–-]\s*\d+쪽/)?.[0];
  const control = project.pdfParts
    ? '<button class="bridge-download" type="button" data-pdf-parts>PDF 다운로드</button>'
    : `<a class="bridge-download" data-pdf-download href="${escape(project.pdf)}" download="${escape(project.pdfFilename)}">PDF 다운로드</a>`;
  return `<div class="detail-download-row"><p>원본 문서 담아가기<span>${escape(project.pdfFilename)}</span>${pageHint ? `<small>${escape(pageHint)}</small>` : ''}</p>${control}</div>`;
}

export function teamPhotosMarkup(projectId, photos, escape) {
  const availablePhotos = (photos || []).filter(photo => photo.src?.trim()).slice(0, 2);
  if (!availablePhotos.length) return '';
  return `<section id="${projectId}-team-photos" class="bridge-section" tabindex="-1">
    <h2>${teamPhotosLabel}</h2>
    <div class="team-photo-grid">
      ${availablePhotos.map(({src, alt}) => `<img src="${escape(src)}" alt="${escape(alt)}" width="1050" height="700" loading="lazy" decoding="async">`).join('')}
    </div>
  </section>`;
}

function processMedia(step, escape, {loading = 'eager', placeholder = ''} = {}) {
  if (placeholder || (!step.image && !step.imageSrc)) {
    return `<div class="case-process-media case-process-placeholder" role="img" aria-label="${escape(placeholder || '이미지 자료 준비 중')}">${escape(placeholder)}</div>`;
  }
  const src = step.imageSrc || `./assets/case-studies/${step.image}`;
  return `<img class="case-process-media" src="${escape(src)}" alt="${escape(step.title)} 자료" width="1600" height="900" loading="${loading}" decoding="async">`;
}

export function projectExperienceMarkup(project, escape) {
  const experience = project.experience;
  if (!experience) return '';
  return `<section id="${escape(project.id)}-experience" class="bridge-section project-experience" tabindex="-1">
    <h2>프로젝트 체험하기</h2>
    <div class="experience-card">
      <div class="experience-visual" role="group" aria-label="착! 웹앱 실제 화면 미리보기">
        ${experience.screens.map((screen, index) => `<div class="experience-device experience-device-${index + 1}"><img src="${escape(screen.src)}" alt="${escape(screen.alt)}" width="390" height="844" loading="lazy" decoding="async"></div>`).join('')}
      </div>
      <div class="experience-copy">
        <h3>${escape(experience.title)}</h3>
        <p>${escape(experience.description)}</p>
        ${experience.scope ? `<p class="experience-scope"><strong>현재 체험 범위</strong>${escape(experience.scope)}</p>` : ''}
        <a class="experience-link" href="${escape(experience.url)}" target="_blank" rel="noopener noreferrer" aria-label="착! 체험하기 (새 탭)">착! 체험하기</a>
      </div>
    </div>
  </section>`;
}

export function projectVideoMarkup(project, escape) {
  if (!project.video) return '';
  if (project.video.src) return `<div id="${escape(project.id)}-video" class="project-video"><h3>${escape(project.video.title)}</h3>${projectVideoPlayerMarkup(project,escape)}</div>`;
  return `<section id="${escape(project.id)}-video" class="bridge-section project-video" tabindex="-1"><h2>서비스 소개 영상</h2><div class="project-video-card"><h3>${escape(project.video.title)}</h3><p>${escape(project.video.description)}</p><a class="project-video-link" href="${escape(project.video.url)}" target="_blank" rel="noopener noreferrer">소개 영상 보기<span class="sr-only"> (YouTube, 새 탭)</span></a><small>YouTube에서 새 탭으로 열립니다.</small></div></section>`;
}

export function processCardsMarkup(project, escape, {showImages = true} = {}) {
  const indices = project.processCardIndices || project.steps.map((_, index) => index);
  return indices.map((i, cardIndex) => {
    const step = project.steps[i];
    const label = `${String(cardIndex + 1).padStart(2, '0')} ${escape(step.title)}`;
    return `<button type="button" class="process-card" data-process="${i}" aria-label="${label} 상세 보기">
      ${showImages ? processMedia(step, escape, {loading:'lazy', placeholder:project.processImagePlaceholder}) : ''}<span>${label}</span>${showImages ? '' : detailControlIcon('external')}
    </button>`;
  }).join('');
}

// Match the three process icons already used in the profile.
export function detailStageHeading(stage, title) {
  const paths = {
    research:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    iteration:'<path d="M20 4v5h-5M4 20v-5h5M5.7 9a7 7 0 0 1 11.6-3L20 9M4 15l2.7 3a7 7 0 0 0 11.6-3"/>',
    outcome:'<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12 2.3 2.3 4.7-4.6"/>',
  };
  return `<h2 class="detail-stage-heading"><svg class="detail-stage-icon" data-stage="${stage}" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[stage]}</svg><span>${title}</span></h2>`;
}

// In-page evidence and the process reader use the same, unaltered PDF export.
export function caseEvidenceMarkup(project, index, escape) {
  const step = project.steps[index];
  if (!step || (!step.imageSrc && !step.image)) return '';
  const source = step.imageSrc || `./assets/case-studies/${step.image}`;
  return `<figure class="case-evidence"><button class="planning-evidence" type="button" data-process="${index}" aria-label="${escape(step.title)} 원본 PDF 자료 보기"><img src="${escape(source)}" alt="${escape(step.title)} 원본 PDF 페이지" width="1600" height="900" loading="lazy" decoding="async"></button><figcaption>${escape(step.title)}</figcaption></figure>`;
}

// The planning projects share Chak's narrative and spacing. Document pages keep their own reading order.
function planningStoryMarkup(project, hero, escape) {
  const id = project.id;
  const labels = [['summary','한눈에 보기'],['background','실마리 찾기'],['approach','실 엮기'],['result','매듭 짓기'],['process','전체 과정']];
  const headings = {
    lotte:['특별관을 고르기 전에 차이를 알기 어려웠습니다','예매 흐름 안에서 특별관을 비교하도록 바꿨습니다','선택의 성공과 남은 검증 과제를 함께 확인했습니다'],
    bridge:['경험은 충분하지만, 경력을 표현하기 어렵습니다','대화에서 커리어 프로필까지 연결했습니다','경력을 전달하는 서비스 기획을 완성했습니다'],
    bluedog:['관심이 안전한 돌봄 참여로 이어지려면','참여 전 준비부터 활동 기록까지 설계했습니다','은퇴견과 시민을 연결하는 기획을 완성했습니다'],
    korail:['예약한 승차권을 찾는 과정에 주목했습니다','예약 정보를 모으고 탐색 경로를 정리했습니다','프로토타입을 다시 평가했습니다'],
    rocketfresh:['장보기에 필요한 정보가 잘 보이지 않았습니다','목적에 맞게 상품을 찾도록 재구성했습니다','메인 페이지 리뉴얼안을 정리했습니다'],
    kaywon:['사용자마다 찾는 정보가 달랐습니다','자주 찾는 정보부터 보이도록 바꿨습니다','사용자별 탐색을 돕는 개선안을 완성했습니다'],
  }[id];
  const decisions = {
    lotte:[['찾고 비교하는 정보를 한곳에','통합 검색과 지역 기반 영화관 탐색, 최대 3곳의 회차 비교로 관람 조건에 맞는 선택을 돕도록 구성했습니다.'],['특별관 차이를 예매 화면에서','특별관 칩과 관 카드, 사진·체감 설명·특징 영상으로 차이를 설명하고 좌석 시야 확인·비교를 연결했습니다.'],['고른 조건을 유지하며 대안 탐색','같은 영화·날짜·인원을 유지하고 처음 회차 앞뒤 1시간의 가까운 영화관 회차를 제안하도록 설계했습니다.']],
    bridge:[['대화로 경험 정리','음성 인터뷰로 경험을 입력하고, 도출된 키워드를 직접 확인·수정하도록 구성했습니다.'],['기업 맞춤 언어로 변환','경력에서 직무와 연결되는 키워드를 정리해 커리어 브랜딩으로 이어지도록 설계했습니다.'],['프로필 완성','증빙자료와 프로필 유형 선택을 연결해 결과물을 완성하는 흐름을 정리했습니다.']],
    bluedog:[['참여 전 준비','산책과 입양, 돌봄을 시작하기 전에 필요한 안내와 교육을 구성했습니다.'],['목적에 맞는 연결','이용 목적과 참여 조건을 고려해 신청과 매칭의 흐름을 나눴습니다.'],['활동 기록과 관리','참여 이후에도 기록과 활동 내역을 확인할 수 있도록 기능을 연결했습니다.']],
    korail:[['나의 티켓으로 통합','분산돼 있던 예약 내역 확인 기능을 나의 티켓 메뉴로 모았습니다.'],['메뉴와 이동 경로 정리','승차권·장바구니·이용권·정기권 패스의 탭을 구분하고 중복 경로를 정리했습니다.'],['개선안 재평가','프로토타입으로 예약 내역 확인과 결제 화면 진입 과업을 다시 평가했습니다.']],
    rocketfresh:[['상품 카테고리 재구성','서로 연관된 상품을 묶어 장보기 목적에 맞게 탐색하도록 구성했습니다.'],['할인 상품을 탭으로','흩어진 할인 정보를 상품과 함께 볼 수 있도록 특가·할인 탭으로 정리했습니다.'],['레시피에서 장바구니로','원하는 메뉴의 재료와 가격을 확인하고 한 번에 담을 수 있도록 제안했습니다.']],
    kaywon:[['사용자별 퀵서비스','퀵서비스를 상단으로 옮기고 사용자별 메뉴와 즐겨찾기를 구성했습니다.'],['일정과 소식 구분','계원캘린더와 계원뉴스를 나누어 학사 일정과 학교 소식을 확인하도록 구성했습니다.'],['활동과 작품 소개','SNS로 연결되는 커뮤니티와 졸업작품을 소개하는 영역을 제안했습니다.']],
  }[id];
  const backgroundLabels = {
    lotte:['발견하기 어려운 특별관 정보','반복되는 영화관·회차 탐색','검증할 수 있는 목표로 구체화'],
    bridge:['경력을 정리하는 어려움','대화로 시작하는 프로필'],
    bluedog:['지역 환경과 참여 수요','안전한 참여의 조건','교육·매칭·기록의 연결'],
    korail:['1차 평가에서 본 어려움','개선 대상 다시 정하기','프로토타입으로 재검증'],
    rocketfresh:['기존 탐색 구조','사용자 조사와 개선 방향','장보기 흐름 재구성'],
    kaywon:['정보를 찾는 서로 다른 목적','설문에서 확인한 요구','정보 구조와 콘텐츠 재배치'],
  }[id];
  const evidenceIndex = project.id === 'lotte' ? 2 : Math.min(3, project.steps.length-1);
  const resultEvidenceIndex = id === 'lotte' ? 3 : 5;
  const resultText = project.results.map(text=>`<p>${escape(text)}</p>`).join('');
  const navigation = labels.map(([key,label])=>`<button type="button" data-section="${id}-${key}">${label}</button>`).join('');
  const article = `
      <section id="${id}-summary" class="bridge-section" tabindex="-1"><h2>한눈에 보기</h2>${summaryMarkup(project,escape,{includeFacts:false})}</section>
      <section id="${id}-background" class="bridge-section" tabindex="-1">${detailStageHeading('research', escape(headings[0]))}<p class="chak-section-lead">${escape(project.goal)}</p><div class="chak-problems" style="--story-columns:${Math.min(project.background.length,3)}">${project.background.map((text,i)=>`<article><h3>${escape(backgroundLabels[i] || '기획 방향')}</h3><p>${escape(text)}</p></article>`).join('')}</div></section>
      <section id="${id}-approach" class="bridge-section" tabindex="-1">${detailStageHeading('iteration', escape(headings[1]))}<div class="chak-touchpoints">${decisions.map(([title,text])=>`<article><h3>${escape(title)}</h3><p>${escape(text)}</p></article>`).join('')}</div>${caseEvidenceMarkup(project,evidenceIndex,escape)}<details class="chak-details"><summary>담당한 일 자세히 보기${detailControlIcon('plus')}</summary><div class="chak-details-body"><ul>${project.contributions.map(text=>`<li>${escape(text)}</li>`).join('')}</ul></div></details></section>
      <section id="${id}-result" class="bridge-section planning-result" tabindex="-1">${detailStageHeading('outcome', escape(headings[2]))}<div class="case-result-copy">${resultText}</div>${caseEvidenceMarkup(project,resultEvidenceIndex,escape)}${project.resultNote ? `<details class="chak-details"><summary>평가 결과의 해석 기준${detailControlIcon('plus')}</summary><div class="chak-details-body"><p>${escape(project.resultNote)}</p></div></details>` : ''}${project.prototype ? `<a class="chak-evidence-link" href="${escape(project.prototype)}" target="_blank" rel="noopener noreferrer">프로토타입 풀어보기 ${detailControlIcon('external')}</a>` : ''}${projectExperienceMarkup(project,escape)}${projectVideoMarkup(project,escape)}</section>
      <section id="${id}-process" class="bridge-section chak-resources" tabindex="-1"><h2>전체 과정</h2><div class="process-grid" data-process-layout="list">${processCardsMarkup(project,escape,{showImages:false})}</div>${pdfDownloadMarkup(project,escape)}</section>
      ${!['bridge','korail'].includes(id) ? teamPhotosMarkup(id,project.teamPhotos,escape) : ''}
  `;
  return detailEditorialMarkup(project,hero,navigation,article,escape,'planning-story');
}

export function caseStudyMarkup(project, hero, escape) {
  if (project.documentType !== 'storyboard' && ['bridge','bluedog','korail','rocketfresh','kaywon','lotte'].includes(project.id)) return planningStoryMarkup(project,hero,escape);
  const hasTeamPhotos = project.documentType !== 'storyboard'
    && !['bridge', 'korail'].includes(project.id)
    && Boolean(project.teamPhotos?.some(photo => photo.src?.trim()));
  const label = key => project.documentType === 'storyboard' ? storyboardLabels[key] : sectionLabels.find(([id]) => id === key)[1];
  const sectionId = key => `${project.id}-${key}`;
  const cards = processCardsMarkup(project, escape);
  const paragraphs = items => items.map(item => `<p>${escape(item)}</p>`).join('');

  const result = `<section id="${sectionId('result')}" class="bridge-section case-copy" tabindex="-1">
    <h2>${label('result')}</h2>${paragraphs(project.results)}${project.resultNote ? `<p class="result-context">${escape(project.resultNote)}</p>` : ''}
  </section>`;

  const navigation = detailIndexButtons(project.id, hasTeamPhotos, Boolean(project.experience), Boolean(project.video));
  const article = `
      <section id="${sectionId('summary')}" class="bridge-section" tabindex="-1">
        <h2>${label('summary')}</h2>
        ${summaryMarkup(project, escape, {includeFacts:false})}
      </section>
      <section id="${sectionId('background')}" class="bridge-section case-copy" tabindex="-1">
        <h2>${label('background')}</h2><h3 class="bridge-goal">${escape(project.goal)}</h3>
        ${paragraphs(project.background)}
      </section>
      <section id="${sectionId('process')}" class="bridge-section" tabindex="-1">
        <h2>${label('process')}</h2><p>${project.documentType === 'storyboard' ? '카드를 선택해 원본 화면과 설계 내용을 확인해 보세요.' : `카드를 선택해 ${escape(project.processLabel)} 과정을 확인해 보세요.`}</p>
        <div class="process-grid">${cards}</div>${pdfDownloadMarkup(project, escape)}
      </section>
      <section id="${sectionId('contribution')}" class="bridge-section" tabindex="-1">
        <h2>${label('contribution')}</h2><ul>${project.contributions.map(item => `<li>${escape(item)}</li>`).join('')}</ul>
      </section>
      ${result}
      ${projectVideoMarkup(project, escape)}
      ${projectExperienceMarkup(project, escape)}
      ${hasTeamPhotos ? teamPhotosMarkup(project.id, project.teamPhotos, escape) : ''}
  `;
  return detailEditorialMarkup(project,hero,navigation,article,escape);
}

export function caseProcessMarkup(project, steps, index, escape) {
  const step = steps[index];
  const media = processMedia(step, escape, {placeholder:project.processImagePlaceholder});
  return `<h2 id="process-title">${escape(step.title)}</h2>
    ${media}`;
}
