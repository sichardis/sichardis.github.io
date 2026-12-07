const teamPhotosLabel = '팀 활동 사진';

export function nextProjectId(items, id) {
  const readable = items.filter(item => !item.hidden && !item.cardOnly && !item.pending);
  const current = readable.findIndex(item => item.id === id);
  return current < 0 || readable.length < 2 ? null : readable[(current + 1) % readable.length].id;
}

export function pdfPreviewMarkup(project, escape) {
  if (project.pdfParts) return '<button class="detail-pdf" type="button" data-pdf-view>PDF 보기</button>';
  if (!project.pdf) return '';
  const page = Number.isInteger(project.pdfStartPage) ? `#page=${project.pdfStartPage}` : '';
  return `<a class="detail-pdf" data-pdf-file-view href="${escape(project.pdf + page)}" target="_blank" rel="noopener noreferrer">PDF 보기</a>`;
}

export function nextProjectPreviewMarkup(project, definition, escape) {
  if (!project) return '';
  const image = project.coverThumb || project.cover;
  return `${image ? `<img src="${escape(image)}" alt="" width="768" height="432" decoding="async">` : ''}<div class="next-project-preview-copy"><strong>${escape(project.title)}</strong><p>${escape(definition || project.subtitle)}</p></div>`;
}

const sectionLabels = [
  ['summary', '요약'],
  ['background', '배경·목표'],
  ['process', '과정'],
  ['contribution', '기여'],
  ['result', '결과'],
  ['team-photos', teamPhotosLabel],
];

const storyboardLabels = {summary:'문서 범위', background:'설계 기준', process:'화면 정의', contribution:'작성 내용', result:'문서 결과'};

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

export function summaryMarkup(project, escape) {
  const role = project.documentType === 'storyboard' ? '화면설계' : project.role;
  const period = project.id === 'chak' ? '2026.09–12' : project.period || project.year;
  const facts = [['기간', period], ['담당 역할', role], ['팀 구성', project.team], ['문서 유형', project.documentLabel]].filter(([, value]) => value);
  const tasks = (project.tasks || '').split(/[,\n]+/).map(item => item.trim()).filter(Boolean);
  return `<div class="detail-overview">
    ${awardMarkup(project.award, escape)}
    <dl class="summary-facts">${facts.map(([label, value]) => `<div><dt>${label}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>
  </div>${tasks.length ? `<div class="detail-task-block"><h3>주요 수행 과업</h3><ul class="task-list">${tasks.map(task => `<li>${escape(task)}</li>`).join('')}</ul></div>` : ''}`;
}

export function pdfDownloadMarkup(project, escape) {
  if (!project.pdf && !project.pdfParts) return '';
  const pageHint = (project.pdfLabel || '').match(/화면설계\s*\d+\s*[–-]\s*\d+쪽/)?.[0];
  const control = project.pdfParts
    ? '<button class="bridge-download" type="button" data-pdf-parts>PDF 다운로드</button>'
    : `<a class="bridge-download" data-pdf-download href="${escape(project.pdf)}" download="${escape(project.pdfFilename)}">PDF 다운로드</a>`;
  return `<div class="detail-download-row"><p>원본 문서<span>${escape(project.pdfFilename)}</span>${pageHint ? `<small>${escape(pageHint)}</small>` : ''}</p>${control}</div>`;
}

export function teamPhotosMarkup(projectId, photos, escape) {
  const availablePhotos = (photos || []).filter(photo => photo.src?.trim());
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
  return `<section id="${escape(project.id)}-video" class="bridge-section project-video" tabindex="-1"><h2>서비스 소개 영상</h2><div class="project-video-card"><h3>${escape(project.video.title)}</h3><p>${escape(project.video.description)}</p><a class="project-video-link" href="${escape(project.video.url)}" target="_blank" rel="noopener noreferrer">소개 영상 보기<span class="sr-only"> (YouTube, 새 탭)</span></a><small>YouTube에서 새 탭으로 열립니다.</small></div></section>`;
}

export function processCardsMarkup(project, escape) {
  const indices = project.processCardIndices || project.steps.map((_, index) => index);
  return indices.map((i, cardIndex) => {
    const step = project.steps[i];
    const label = `${String(cardIndex + 1).padStart(2, '0')} ${escape(step.title)}`;
    return `<button type="button" class="process-card" data-process="${i}" aria-label="${label} 상세 보기">
      ${processMedia(step, escape, {loading:'lazy', placeholder:project.processImagePlaceholder})}<span>${label}</span>
    </button>`;
  }).join('');
}

export function caseStudyMarkup(project, hero, escape) {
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

  return `<div class="bridge-layout">
    <nav class="section-index" aria-label="${escape(project.title)} 상세 목차">${detailIndexButtons(project.id, hasTeamPhotos, Boolean(project.experience), Boolean(project.video))}</nav>
    <article class="bridge-article">
      <div class="bridge-hero">${hero}</div>
      <section id="${sectionId('summary')}" class="bridge-section" tabindex="-1">
        <h2>${label('summary')}</h2>
        ${summaryMarkup(project, escape)}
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
    </article>
  </div>`;
}

export function caseProcessMarkup(project, steps, index, escape) {
  const step = steps[index];
  const media = project.id === 'bridge'
    ? `<img class="case-process-media" src="./assets/bridge-process-${index + 1}.jpg" alt="브릿지 ${escape(step.title)} 원본 자료" width="1600" height="900" decoding="async">`
    : processMedia(step, escape, {placeholder:project.processImagePlaceholder});
  const canZoom = project.id === 'bridge' || (step.image && !project.processImagePlaceholder);
  return `<h2 id="process-title">${escape(step.title)}</h2>
    <p class="process-summary">${escape(step.summary)}${step.sourcePages ? `<span class="process-source">원본 PDF ${escape(step.sourcePages)}쪽</span>` : ''}</p>
    ${canZoom ? `<button class="process-zoom" type="button" data-process-zoom aria-label="${escape(step.title)} 자료 확대">${media}<span>자료 확대</span></button>` : media}
    ${step.sections.map(([title, text]) => `<section class="process-explanation"><h3>${escape(title)}</h3><p>${escape(text)}</p></section>`).join('')}`;
}
