import { processCardsMarkup, pdfDownloadMarkup, projectExperienceMarkup, teamPhotosMarkup } from './case-study.js';

// Preserve the distinction between observed operations, planning decisions and untested final designs.
export function chakDetailMarkup(project, hero, escape) {
  const nav = [['summary','요약'],['background','실마리 찾기'],['approach','참여 구조'],['mvp','MVP 운영'],['design','최종 설계'],['result','매듭 짓기'],['experience','체험하기'],['process','전체 과정'],['team-photos','팀 활동 사진']];
  const paths = {
    search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
    route:'<circle cx="5" cy="5" r="2"/><circle cx="19" cy="19" r="2"/><path d="M7 5h8a4 4 0 0 1 0 8H9a4 4 0 0 0 0 8h8"/>',
    knot:'<path d="m8 4 12 12a3 3 0 0 1-4 4L4 8a3 3 0 0 1 4-4Zm8 0L4 16a3 3 0 0 0 4 4L20 8a3 3 0 0 0-4-4Z"/>',
    heart:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
    pen:'<path d="m15 4 5 5M4 20l5-1L20 8a3.5 3.5 0 0 0-5-5L4 14l-1 7Z"/>',
    people:'<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6m2 4a5 5 0 0 1 3 5"/>',
    arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
  };
  const icon = name => `<svg class="chak-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
  const details = (title, body) => `<details class="chak-details"><summary>${title}${icon('plus')}</summary><div class="chak-details-body">${body}</div></details>`;
  const awards = project.award ? [project.award.title, ...(project.award.additionalTitles || [])] : [];
  const phone = (file, label, w, h) => `<button type="button" class="chak-screen-button" data-chak-screen="${escape(label)}"><img src="./assets/case-studies/chak-screens/${file}.webp" alt="${escape(label)} 최종 설계 화면" width="${w}" height="${h}" loading="lazy" decoding="async"><span>${escape(label)} · 크게 보기 ${icon('plus')}</span></button>`;
  const sheet = './assets/case-studies/storyboards/chak-storyboard-20261205-06.webp';
  const observations = [
    ['내 기록을 돌아볼 곳','반복 기록과 내 기록 모아보기가 부족했습니다.','캘린더 · 월간 리포트'],
    ['가까운 사람과의 반응','공감 참여가 일부에게 집중됐습니다.','그룹 스티커판 · 채팅'],
    ['기록 뒤에 남는 경험','기록한 뒤 얻는 점이 불분명하다는 의견이 있었습니다.','쌓이는 스티커 · 리포트 공유 카드'],
  ];
  return `<div class="bridge-layout chak-case-story">
    <nav class="section-index" aria-label="착! 상세 목차">${nav.map(([id,label])=>`<button type="button" data-section="chak-${id}">${label}</button>`).join('')}</nav>
    <article class="bridge-article">
      <div class="bridge-hero">${hero}</div>
      <section id="chak-summary" class="bridge-section" tabindex="-1">
        <h2>프로젝트 요약</h2>
        <dl class="chak-facts">${[['기간','2026.09–12'],['팀 구성',project.team],['역할',project.role]].map(([key,value])=>`<div><dt>${key}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>
        <div class="chak-role-grid"><div><h3>${icon('pen')}직접 담당</h3><p>서비스 기획 총괄 · 앱 화면설계 · 발표 PPT 제작</p></div><div><h3>${icon('people')}팀원과 공동 진행</h3><p>아이디어 제안 · 사용성 검증</p></div></div>
        <p class="chak-note">화면설계서는 2인 공동 작성했습니다. 앱은 정서영, 소개 웹은 양윤지 작성 범위입니다.</p>
        <ul class="chak-awards">${awards.map(title=>`<li><span class="project-award-trophy" aria-hidden="true">🏆</span><span>${escape(title)}</span></li>`).join('')}</ul>
        <div class="chak-story-map" aria-label="실마리에서 매듭까지">${[['search','실마리 찾기','작은 배려를 망설이는 이유'],['route','실을 엮기','참여 구조와 두 차례 MVP 운영'],['knot','매듭 짓기','운영에서 발견한 과제를 최종 화면으로']].map(([symbol,title,copy])=>`<div>${icon(symbol)}<span>${title}</span><p>${copy}</p></div>`).join('')}</div>
      </section>

      <section id="chak-background" class="bridge-section" tabindex="-1">
        <p class="chak-stage-label">실마리 찾기</p><h2>작은 배려를 가로막는 세 가지 장벽</h2>
        <p class="chak-section-lead">선행에 관심이 있어도 시작을 망설이고, 실천한 경험을 남기거나 함께 나누기 어려운 순간에 주목했습니다.</p>
        <div class="chak-problems">${[['search','시작의 망설임','무엇을 할지 막막하고, 상대에게 부담이 될까 걱정합니다.'],['pen','기록의 부담','잠깐의 배려를 따로 기록하는 일이 번거롭게 느껴집니다.'],['people','보이지 않는 실천','서로의 배려를 발견하고 응원하거나, 쌓인 실천을 확인할 기회가 부족합니다.']].map(([symbol,title,copy])=>`<article>${icon(symbol)}<h3>${title}</h3><p>${copy}</p></article>`).join('')}</div>
        <p class="chak-research-caption">2030세대 44명 대상 자체 온라인 설문을 바탕으로 정리했습니다.</p>
        ${details('사용자 정의와 조사 자료 보기', `<div class="chak-user-grid"><article><span>주 사용자 · 의미 지속형</span><h3>이미 한 배려를 이어가고 싶은 사람</h3><p>짧은 기록과 감정 회고, 가까운 사람의 공감과 응원에 주목했습니다.</p></article><article><span>부 사용자 · 실천 계기형</span><h3>마음은 있지만 시작이 막막한 사람</h3><p>지금 해볼 수 있는 작은 행동을 제안하고, 참여 여부를 스스로 선택하게 했습니다.</p></article></div><button type="button" class="chak-evidence-link" data-process="0">사용자 조사와 문제 정의 자료 보기 ${icon('arrow')}</button>`)}
      </section>

      <section id="chak-approach" class="bridge-section" tabindex="-1">
        <p class="chak-stage-label">실을 엮기 · 참여 구조</p><h2>현장에서 시작한 배려가, 기록과 이야기로 이어지도록</h2>
        <p class="chak-section-lead">캠페인·앱·SNS가 서로 다른 역할을 맡고, 어느 접점에서든 참여를 시작할 수 있게 설계했습니다.</p>
        <div class="chak-touchpoints"><article>${icon('heart')}<h3>현장 캠페인</h3><p>미션 쪽지를 고르고 작은 선행을 실천합니다.</p><span>실천할 계기</span></article><article>${icon('pen')}<h3>앱 서비스</h3><p>경험과 감정을 기록하고, 다른 기록에 공감합니다.</p><span>기록과 회고</span></article><article>${icon('people')}<h3>SNS</h3><p>선행 사례와 캠페인 소식, 현장 참여 기록을 나눕니다.</p><span>이야기의 확산</span></article></div>
        <figure class="chak-campaign"><img src="./assets/optimized/moments/chak-hangang-flowers.webp" alt="한강 현장 캠페인에서 사용할 나눔 캠페인에 사용할 꽃을 준비한 모습" width="1600" height="900" loading="lazy" decoding="async"><figcaption><strong>한강 현장 캠페인</strong><p>뚝섬 한강공원에서 미션 쪽지를 고르고 실천한 참여자와 하이파이브하고, 감사의 뜻으로 꽃을 건넸습니다.</p><button type="button" class="chak-evidence-link" data-process="2">현장 참여 과정 보기 ${icon('arrow')}</button></figcaption></figure>
      </section>

      <section id="chak-mvp" class="bridge-section" tabindex="-1">
        <p class="chak-stage-label">실을 엮기 · 시험 운영</p><h2>두 차례 MVP로 기록 경험을 살폈습니다</h2>
        <div class="chak-mvp-grid"><article><span class="chak-status">1차 MVP</span><h3>기본 참여 흐름 확인</h3><dl><div><dt>기록 입력</dt><dd>감정 · 선택적 글·사진</dd></div><div><dt>기록 이후</dt><dd>미션·감정·날짜·메모 요약</dd></div></dl><p class="chak-record-count"><strong>32<small>건</small></strong><span>저장된 선행 기록<br>2026.09.29–10.04</span></p></article><article><span class="chak-status">2차 MVP</span><h3>기록 단계와 완료 경험 변경</h3><dl><div><dt>기록 입력</dt><dd>감정 · 필수 글 · 선택적 사진</dd></div><div><dt>기록 이후</dt><dd>캐릭터와 하이파이브 · 기록 카드 저장</dd></div></dl><p class="chak-record-count"><strong>54<small>건</small></strong><span>저장된 선행 기록<br>2026.10.05–10.11</span></p></article></div>
        <div class="chak-planning-decision"><h3>${icon('pen')}글은 필수로, 사진은 선택으로</h3><p>글과 사진을 모두 선택으로 두면 기록의 의미가 옅어질 수 있다고 판단했습니다. 선행 당시의 감정을 돌아보며 기록하도록, 2차 MVP에서는 글 작성을 필수로 바꿨습니다.</p></div>
        <p class="chak-note">운영 기간과 입력 조건이 다른 기록 건수입니다. 특정 기능의 개선 효과를 뜻하지 않습니다.</p>
        <div class="chak-subheading"><h3>운영에서 살핀 점을, 다음 설계의 과제로</h3></div>
        <div class="chak-improvements">${observations.map(([title,observation,design])=>`<article><h4>${title}</h4><p>${observation}</p>${icon('arrow')}<strong>${design}</strong></article>`).join('')}</div>
        <p class="chak-note">후속 설문은 1차 3명·2차 5명의 응답을 참고했습니다. 아래 최종 설계안의 효과는 아직 검증하지 않았습니다.</p>
        ${details('운영 조건과 집계 기준 보기', `<p>1차는 미션·인증·공감의 기본 흐름, 2차는 기록 입력 단계와 완료 후 경험을 살폈습니다. 현장 캠페인의 참여 경험은 웹앱 지표와 구분했습니다.</p><p>2차 기록 참여 ID는 쿠키 ID를 중복 제거해 45개로 집계했습니다. 브라우저 식별 기준이며 실제 개인 수와는 다를 수 있습니다.</p><button type="button" class="chak-evidence-link" data-process="3">확인된 운영 기록 요약 보기 ${icon('arrow')}</button>`)}
      </section>

      <section id="chak-design" class="bridge-section" tabindex="-1">
        <p class="chak-stage-label">실을 엮기 · 최종 설계</p><h2>발견한 과제를, 다음 화면으로 구체화했습니다</h2>
        <p class="chak-status">최종 프로토타입 설계안 · 효과 검증 전</p>
        <h3 class="chak-design-heading">미션을 고르고, 실천한 감정을 남기는 흐름</h3>
        <ol class="chak-user-flow" aria-label="최종 설계안의 공동 착 대표 이용 흐름">${['미션 고르기','실천하기','감정·글 남기기','사진 선택 첨부','완료·기록 확인'].map(step=>`<li><span>${step}</span>${icon('arrow')}</li>`).join('')}</ol>
        <div class="chak-screen-grid"><figure><figcaption><h3>${icon('heart')}지금 할 수 있는 미션을 선택</h3><p>시작이 막막한 사용자가 작은 행동을 직접 고를 수 있게 했습니다.</p></figcaption>${phone('mission','공동 착 · 미션 선택',533,1099)}</figure><figure><figcaption><h3>${icon('pen')}실천 당시의 감정을 기록</h3><p>감정과 글을 남기고, 사진은 원하는 경우에만 첨부합니다.</p></figcaption>${phone('emotion','공동 착 · 감정 기록',740,1526)}</figure></div>
        <div class="chak-group-feature"><div><span class="chak-feature-label">공감의 접점을 가까운 사람으로</span><h3>함께 쌓이는 실천을 보여주는 그룹 착</h3><p>공감 참여가 일부에게 집중된 운영 양상을 바탕으로, 친구와 스티커판을 채우고 채팅으로 반응하는 구조를 최종안에 담았습니다.</p><p class="chak-note">개인 기록 흐름과 구분되는 그룹 참여 설계입니다.</p></div>${phone('group','그룹 착 · 공동 스티커판',740,1526)}</div>
        <div class="chak-subheading"><h3>기록이 없는 날과, 쌓인 기록을 다르게 보여주기</h3><p>캘린더에서 날짜를 선택하면 그날의 기록으로 갱신됩니다. 기록 유무에 따라 빈 상태와 기록 카드를 구분했습니다.</p></div>
        <div class="chak-record-states">${[['날짜 선택',54,'기록이 있는 날짜와 선택한 날짜를 구분합니다.'],['기록이 없는 날',582,'빈 상태를 안내하고 오늘의 기록으로 연결합니다.'],['기록이 있는 날',1108,'선택한 날짜의 기록 수와 카드를 보여줍니다.']].map(([title,x,copy])=>`<figure><div class="chak-state-crop" style="--sheet-left:-${x/5}%"><img src="${sheet}" alt="${title} 화면설계서의 실제 화면" width="2400" height="1350" loading="lazy" decoding="async"></div><figcaption><h4>${title}</h4><p>${copy}</p></figcaption></figure>`).join('')}</div>
        <p class="chak-note">화면설계서 24쪽 · 앱 화면 작성: 정서영</p>
        <div class="chak-spec-actions"><a class="chak-evidence-link" href="#/project/chak-storyboard">화면설계서에서 정책과 동작 보기 ${icon('arrow')}</a><button type="button" class="chak-evidence-link" data-chak-screen="캘린더·날짜별 기록 화면설계서 전체"><img src="${sheet}" alt="캘린더와 날짜별 기록의 상태를 정의한 화면설계서 전체" hidden>원본 페이지 확대 ${icon('plus')}</button></div>
      </section>

      <section id="chak-result" class="bridge-section" tabindex="-1">
        <p class="chak-stage-label">매듭 짓기</p><h2>운영에서 배운 점을, 다음 검증의 기준으로</h2>
        <div class="chak-outcomes"><article><h3>완성한 산출물</h3><p>캠페인·앱·SNS 참여 기획, 두 차례 MVP 운영, 앱·웹 공동 화면설계서와 최종 프로토타입을 정리했습니다.</p></article><article><h3>다음에 확인할 것</h3><p>운영 조건을 맞춰 재참여를 살피고, 그룹 스티커판과 리포트가 다시 참여할 계기가 되는지 확인해야 합니다.</p></article></div>
        ${details('담당 업무와 후속 과제 자세히 보기', `<h3>직접 맡은 일과 공동 진행</h3><ul>${project.contributions.map(text=>`<li>${escape(text)}</li>`).join('')}</ul><h3>남은 검증 과제</h3><ul><li>운영 조건을 맞춰 기록 경험과 다른 날의 재참여를 함께 살펴보기</li><li>그룹 스티커판과 리포트가 실제로 다시 참여할 계기가 되는지 확인하기</li><li>받은 공감을 알아차리는 경험이 이후 활동으로 이어지는지 확인하기</li></ul>`)}
      </section>
      ${projectExperienceMarkup(project,escape)}
      <section id="chak-process" class="bridge-section" tabindex="-1"><h2>전체 과정</h2><p>본문에서 살펴본 판단과 설계를 자료별로 더 자세히 볼 수 있습니다.</p><div class="process-grid">${processCardsMarkup(project,escape)}</div>${pdfDownloadMarkup(project,escape)}</section>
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
