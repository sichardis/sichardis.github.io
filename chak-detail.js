import { processCardsMarkup, pdfDownloadMarkup, projectExperienceMarkup, teamPhotosMarkup } from './case-study.js';

// Sources: published Chak plan pp. 3–17 and the current 57-page screen specification.
// Screen assets are extracted from the original plan, not recreated illustrations.
// Keep exploratory findings, observed operations and untested final designs distinct.
export function chakDetailMarkup(project, hero, escape) {
  const nav = [['summary','요약'],['background','실마리 찾기'],['design','실을 엮기'],['result','매듭 짓기'],['contribution','기여'],['process','전체 과정'],['experience','체험하기'],['team-photos','팀 활동 사진']];
  const paths = {
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
    route: '<circle cx="5" cy="5" r="2"/><circle cx="19" cy="19" r="2"/><path d="M7 5h8a4 4 0 0 1 0 8H9a4 4 0 0 0 0 8h8"/>',
    knot: '<path d="m8 4 12 12a3 3 0 0 1-4 4L4 8a3 3 0 0 1 4-4Zm8 0L4 16a3 3 0 0 0 4 4L20 8a3 3 0 0 0-4-4Z"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
    pen: '<path d="m15 4 5 5M4 20l5-1L20 8a3.5 3.5 0 0 0-5-5L4 14l-1 7Z"/>',
    people: '<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6m2 4a5 5 0 0 1 3 5"/>',
    arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
  };
  const icon = name => `<svg class="chak-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
  const source = text => `<p class="chak-source">${text}</p>`;
  const details = (title, body) => `<details class="chak-details"><summary>${title}${icon('plus')}</summary><div class="chak-details-body">${body}</div></details>`;
  const decisions = [
    ['시작의 망설임', '무엇을 할지 막막하고, 상대에게 부담이 될까 걱정했습니다.', '지금 할 수 있는 작은 미션을 제안하고 사용자가 직접 선택하게 했습니다.'],
    ['기록의 번거로움', '잠깐의 배려를 따로 기록하는 일이 부담이 될 수 있었습니다.', '감정과 글, 선택적 사진 첨부로 입력을 구분하고 완료 후 경험을 돌아보게 했습니다.'],
    ['보이지 않는 실천', '서로의 배려를 발견하고 응원하거나, 쌓인 실천을 확인할 기회가 필요했습니다.', '다른 사람의 기록에 공감하고, 그룹과 개인의 기록을 돌아보는 구조를 설계했습니다.'],
  ];
  const screens = [
    ['mission','heart','작은 미션으로 시작','지금 할 수 있는 미션을 보고, 참여 여부를 직접 선택합니다.','공동 착 · 미션 선택',533,1099],
    ['emotion','pen','실천한 감정을 기록','감정과 글을 남기고, 사진은 원하는 경우에만 더합니다.','공동 착 · 감정 기록',740,1526],
    ['group','people','함께 쌓이는 실천','친구와 스티커판을 채우며 기록과 반응을 이어가도록 설계했습니다.','그룹 착 · 공동 스티커판',740,1526],
  ];
  const improvements = [
    ['쌓인 기록을 돌아볼 곳', '반복 기록과 내 기록 모아보기가 부족했습니다.', '나의 착 · 캘린더와 월간 리포트', '운영 분석에서 반복 기록과 내 기록 모아보기의 부족을 과제로 정리했습니다. 나의 착에서 캘린더와 월간 리포트로 기록과 감정을 돌아보도록 설계했습니다.'],
    ['가까운 사람과 주고받는 반응', '공감 참여가 일부에게 집중됐습니다.', '그룹 착 · 공동 스티커판과 채팅', '공감 참여가 일부에게 집중되는 양상을 확인하고, 서로 반응할 접점을 보완하고자 했습니다. 친구와 함께 기록을 쌓는 그룹 착, 공동 스티커판과 그룹 채팅을 최종안에 담았습니다.'],
    ['기록 뒤에 남는 경험', '기록 뒤 얻는 점이 불분명하다는 의견이 있었습니다.', '쌓이는 스티커 · 리포트 공유 카드', '후속 설문에서 기록한 뒤 얻는 점이 불분명하다는 의견과 스티커·배지 수집에 대한 선호를 확인했습니다. 스티커가 쌓이는 모습과 월간 리포트 공유 카드로 실천의 흔적을 보여주도록 설계했습니다.'],
  ];
  const awards = project.award ? [project.award.title, ...(project.award.additionalTitles || [])] : [];
  return `<div class="bridge-layout chak-case-story">
    <nav class="section-index" aria-label="착! 상세 목차">${nav.map(([id,label]) => `<button type="button" data-section="chak-${id}">${label}</button>`).join('')}</nav>
    <article class="bridge-article">
      <div class="bridge-hero">${hero}</div>
      <section id="chak-summary" class="bridge-section" tabindex="-1">
        <h2>프로젝트 요약</h2>
        <dl class="chak-facts">${[['기간','2026.09–12'],['팀 구성',project.team],['역할',project.role]].map(([key,value])=>`<div><dt>${key}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>
        <ul class="chak-awards">${awards.map(title=>`<li><span class="project-award-trophy" aria-hidden="true">🏆</span><span>${escape(title)}</span></li>`).join('')}</ul>
        <div class="chak-story-map" aria-label="실마리에서 매듭까지">
          ${[['search','실마리 찾기','작은 배려를 망설이는 이유'],['route','실을 엮기','실천·기록·공감의 참여 흐름'],['knot','매듭 짓기','시험 운영에서 최종 설계로']].map(([symbol,title,copy])=>`<div>${icon(symbol)}<span>${title}</span><p>${copy}</p></div>`).join('')}
        </div>
      </section>

      <section id="chak-background" class="bridge-section" tabindex="-1">
        <p class="chak-stage-label">실마리 찾기</p><h2>작은 배려를 가로막는 세 가지 장벽</h2>
        <div class="chak-research">
          <div class="chak-research-count"><span>자체 온라인 설문</span><strong>44<small>명</small></strong><p>2030세대 응답자</p></div>
          <div class="chak-barriers">${[['시작의 망설임','강요 없이 직접 선택하는 참여'],['기록의 부담','짧게 남기는 실천 기록'],['경험의 비가시화','쌓인 실천을 확인하는 경험']].map(([title,copy])=>`<div><h3>${title}</h3><p>${copy}</p></div>`).join('')}</div>
        </div>
        ${details('조사 해석과 사용자 정의 보기', `<p>작은 배려를 시작할 때의 망설임과, 실천한 경험이 기록 없이 잊히는 순간에 주목했습니다. 자체 온라인 설문에서는 강요 없는 참여, 짧은 기록, 쌓인 실천을 확인하려는 요구가 나타났습니다.</p><div class="chak-user-grid"><article><span>주 사용자 · 의미 지속형</span><h3>이미 한 배려를 이어가고 싶은 사람</h3><p>작은 배려를 실천하지만 바쁜 일상에서 그 의미를 돌아볼 계기가 필요한 사용자입니다. 짧은 기록과 감정 회고, 가까운 사람의 공감과 응원에 주목했습니다.</p></article><article><span>부 사용자 · 실천 계기형</span><h3>마음은 있지만 시작이 막막한 사람</h3><p>무엇을 할지 떠오르지 않거나 상대의 반응이 걱정되는 사용자입니다. 지금 해볼 수 있는 작은 행동을 제안하고, 참여 여부를 스스로 선택하게 했습니다.</p></article></div>`)}
      </section>

      <section id="chak-design" class="bridge-section" tabindex="-1">
        <p class="chak-stage-label">실을 엮기</p><h2>선택하고, 기록하고, 함께 이어가도록</h2>
        <p class="chak-section-lead">발견한 장벽을 미션 선택·감정 기록·함께 쌓는 경험으로 연결했습니다.</p>
        <p class="chak-status">최종 프로토타입 설계안</p>
        <div class="chak-screen-grid">${screens.map(([file,symbol,title,copy,label,w,h])=>`<figure><button type="button" class="chak-screen-button" data-process="4" aria-label="${label} 원본 화면과 설계 설명 보기"><img src="./assets/case-studies/chak-screens/${file}.webp" alt="${label} 최종 프로토타입 화면" width="${w}" height="${h}" loading="lazy" decoding="async"><span>${label} ${icon('arrow')}</span></button><figcaption><h3>${icon(symbol)}${title}</h3><p>${copy}</p></figcaption></figure>`).join('')}</div>
        <ol class="chak-user-flow" aria-label="최종 설계안의 공동 착 대표 이용 흐름">${['미션 고르기','실천하기','감정·글 남기기','사진 선택 첨부','완료·기록 확인'].map(step=>`<li><span>${step}</span>${icon('arrow')}</li>`).join('')}</ol>
        ${details('문제와 설계의 연결 · 접점별 역할 보기', `<p>기획서 17쪽의 최종 설계 화면입니다. 현재 체험 가능한 웹앱의 화면·범위와는 차이가 있습니다.</p><div class="chak-decisions">${decisions.map(([title,finding,decision])=>`<article><h3>${title}</h3><dl><div><dt>발견한 문제</dt><dd>${finding}</dd></div><div><dt>설계한 대응</dt><dd>${decision}</dd></div></dl></article>`).join('')}</div><h3>현장·앱·SNS가 각각 맡은 역할</h3><p>하나의 시작 경로를 강제하기보다 어느 접점에서든 참여를 시작할 수 있도록 설계했습니다.</p><div class="chak-touchpoints"><div><strong>현장 캠페인</strong><p>실천할 계기 · 미션 쪽지 선택 · 실천 · 하이파이브와 꽃</p></div><div><strong>앱 서비스</strong><p>미션 선택 · 경험과 감정 기록 · 다른 기록에 공감 · 회고</p></div><div><strong>SNS</strong><p>선행 사례 · 캠페인 소식 · 현장 참여 기록</p></div></div>`)}
        ${source('근거 · 기획서 7–13, 17쪽: 참여 설계와 최종 프로토타입. 원본 GUI를 추출해 사용했습니다.')}
      </section>

      <section id="chak-result" class="bridge-section" tabindex="-1">
        <p class="chak-stage-label">매듭 짓기</p><h2>시험 운영에서 남은 과제를, 다음 화면으로</h2>
        <p class="chak-section-lead">두 차례 MVP를 운영해 기본 참여 흐름과 기록 경험을 살폈습니다.</p>
        <div class="chak-metrics" aria-label="두 차례 시험 운영에서 저장된 선행 기록"><div><span>1차 MVP · 저장된 선행 기록</span><strong>32<small>건</small></strong><p>2026.09.29–10.04</p></div><div><span>2차 MVP · 저장된 선행 기록</span><strong>54<small>건</small></strong><p>2026.10.05–10.11</p></div></div>
        <p class="chak-note">운영 기간과 화면·입력 조건이 다릅니다. 기록 건수는 이용자 수가 아니며, 특정 기능의 개선 효과로 단정하지 않았습니다.</p>
        ${details('운영 조건과 집계 기준 보기', `<div class="chak-comparison" role="region" aria-label="두 차례 MVP 운영 조건 비교" tabindex="0"><table><caption>MVP에서 바꾼 것과 확인한 기록</caption><thead><tr><th scope="col">구분</th><th scope="col">1차 MVP</th><th scope="col">2차 MVP</th></tr></thead><tbody><tr><th scope="row">분석 기간</th><td>2026.09.29–10.04</td><td>2026.10.05–10.11</td></tr><tr><th scope="row">시험 목적</th><td>미션·인증·공감의 기본 흐름 확인</td><td>기록 과정과 완료 후 경험 변경</td></tr><tr><th scope="row">기록 입력</th><td>감정과 선택적 메모 · 사진 없이 완료 가능</td><td>감정 · 필수 글 · 선택적 사진의 단계 구분</td></tr><tr><th scope="row">기록 이후</th><td>미션·사진·감정·날짜·메모 요약</td><td>캐릭터와 하이파이브 · 기록 카드 저장</td></tr><tr><th scope="row">저장된 선행 기록</th><td>32건</td><td>54건</td></tr></tbody></table></div><p>2차 기록 참여 ID는 쿠키 ID를 중복 제거해 45개로 집계했습니다. 이는 브라우저 식별 기준이며 실제 개인 수와는 다를 수 있습니다. 현장 캠페인의 참여 경험은 웹앱 지표와 구분했습니다.</p>`)}
        ${source('근거 · 기획서 14–15쪽: 운영 조건과 저장된 기록')}
        <div class="chak-result-heading"><h3>운영에서 살핀 점 → 최종 설계에 반영</h3><span class="chak-status">효과 검증 전 설계안</span></div>
        <div class="chak-improvements">${improvements.map(([title,observation,design])=>`<article><h4>${title}</h4><p>${observation}</p>${icon('arrow')}<strong>${design}</strong></article>`).join('')}</div>
        <figure class="chak-spec-visual"><a href="#/project/chak-storyboard" aria-label="날짜별 기록과 캘린더 화면이 포함된 착 화면설계서 상세 보기"><img src="./assets/case-studies/storyboards/chak-storyboard-20261205-06.webp" alt="나의 착 캘린더에서 날짜 선택과 빈 기록·기록이 있는 상태를 정의한 실제 화면설계서" width="2400" height="1350" loading="lazy" decoding="async"><span>날짜별 기록 상태를 정의한 화면설계서 ${icon('arrow')}</span></a><figcaption>화면설계서 24쪽 · 앱 화면 작성: 정서영. 캘린더와 월간 리포트의 진입점을 정의한 설계 자료입니다.</figcaption></figure>
        <p class="chak-note">후속 설문은 1차 3명·2차 5명의 응답을 참고했습니다. 기능 선호와 실제 재참여 행동을 구분했으며, 최종 설계의 효과는 아직 검증하지 않았습니다.</p>
        ${details('최종안에 반영한 내용과 다음 검증 과제 보기', `${improvements.map(([title,,,description])=>`<h3>${title}</h3><p>${description}</p>`).join('')}<p>받은 공감을 확인하는 알림은 개선 제안으로 정리했습니다.</p><h3>완성한 결과</h3><p>캠페인·앱·SNS를 연결하는 기획서와 주요 화면·이용 흐름, 공동 작성한 화면설계서, 최종 프로토타입으로 구체화했습니다. 수상 내역은 상단 프로젝트 요약에서 확인할 수 있습니다.</p><h3>남은 매듭 · 다음에 확인할 것</h3><ul><li>운영 조건을 맞춰 기록 경험과 다른 날의 재참여를 함께 살펴보기</li><li>그룹 스티커판과 리포트가 실제로 다시 참여할 계기가 되는지 확인하기</li><li>받은 공감을 알아차리는 경험이 이후 활동으로 이어지는지 확인하기</li></ul><p>이번 운영으로 확인한 범위를 바탕으로 정리한 후속 검증 과제입니다.</p>`)}
        ${source('근거 · 기획서 16–17쪽: 운영 분석의 과제와 최종 프로토타입의 대응')}
      </section>

      <section id="chak-contribution" class="bridge-section" tabindex="-1"><h2>프로젝트에서 맡은 역할</h2><div class="chak-role-grid"><div>${icon('pen')}<h3>직접 담당</h3><ul><li>서비스 기획 총괄</li><li>화면설계서 작성</li><li>발표 PPT 제작</li></ul></div><div>${icon('people')}<h3>팀원과 공동 진행</h3><ul><li>아이디어 제안</li><li>사용성 검증</li></ul></div></div><p class="chak-note">화면설계서는 2인 공동 작성 문서입니다. 앱은 정서영, 소개 웹은 양윤지 작성 범위로 구분합니다.</p>${details('담당 업무의 구체적인 범위 보기', `<ul>${project.contributions.map(text=>`<li>${escape(text)}</li>`).join('')}</ul>`)}</section>
      <section id="chak-process" class="bridge-section" tabindex="-1"><h2>전체 과정</h2><p>조사부터 운영·개선·전시 기획까지의 원본 화면과 설명입니다.</p><div class="process-grid">${processCardsMarkup(project,escape)}</div>${pdfDownloadMarkup(project,escape)}</section>
      ${projectExperienceMarkup(project,escape)}
      ${teamPhotosMarkup(project.id,project.teamPhotos,escape)}
    </article>
  </div>`;
}


// Animate the native disclosure height; its summary keeps keyboard activation.
// Measure each panel so long evidence and a quick reversal both remain smooth.
export function initChakDetails(root) {
  root.querySelectorAll('.chak-details').forEach(panel => {
    const summary = panel.querySelector('summary');
    let animation = null;
    let expanded = panel.open;
    const settle = () => {
      const finished = animation;
      animation = null;
      panel.open = expanded;
      panel.classList.remove('is-closing');
      panel.style.overflow = '';
      finished?.cancel();
    };
    summary.addEventListener('click', event => {
      event.preventDefault();
      const startHeight = panel.getBoundingClientRect().height;
      expanded = !expanded;
      animation?.cancel();
      animation = null;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches || !panel.animate) {
        settle();
        return;
      }
      panel.open = true;
      panel.classList.toggle('is-closing', !expanded);
      const endHeight = expanded ? panel.getBoundingClientRect().height : summary.getBoundingClientRect().height;
      panel.style.overflow = 'hidden';
      animation = panel.animate(
        [{ height: `${startHeight}px` }, { height: `${endHeight}px` }],
        { duration: 360, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'both' },
      );
      const current = animation;
      animation.onfinish = () => { if (animation === current) settle(); };
    });
  });
}
