import { summaryMarkup, processCardsMarkup, pdfDownloadMarkup, projectExperienceMarkup, teamPhotosMarkup } from './case-study.js';

// Sources: the published Chak plan (pp. 3–17, 20) and screen specification.
// Keep exploratory findings, observed operations and untested final designs distinct.
export function chakDetailMarkup(project, hero, escape) {
  const nav = [['summary','요약'],['background','실마리 찾기'],['design','실을 엮기'],['result','매듭 짓기'],['contribution','기여'],['process','과정 자료'],['experience','체험하기'],['team-photos','팀 활동 사진']];
  const source = text => `<p class="chak-source">${text}</p>`;
  const decisions = [
    ['시작의 망설임', '무엇을 할지 막막하고, 상대에게 부담이 될까 걱정했습니다.', '지금 할 수 있는 작은 미션을 제안하고 사용자가 직접 선택하게 했습니다.', '미션 선택 · 자발적 참여'],
    ['기록의 번거로움', '잠깐의 배려를 따로 기록하는 일이 부담이 될 수 있었습니다.', '감정과 글, 선택적 사진 첨부로 입력을 구분하고 완료 후 경험을 돌아보게 했습니다.', '감정 · 글 · 사진 선택'],
    ['보이지 않는 실천', '서로의 배려를 발견하고 응원하거나, 쌓인 실천을 확인할 기회가 필요했습니다.', '다른 사람의 기록에 공감하고, 그룹과 개인의 기록을 돌아보는 구조를 설계했습니다.', '함께 보기 · 기록 회고'],
  ];
  const improvements = [
    ['쌓인 기록을 돌아볼 곳', '운영 분석에서 반복 기록과 내 기록 모아보기의 부족을 과제로 정리했습니다.', '나의 착에서 캘린더와 월간 리포트로 기록과 감정을 돌아보도록 설계했습니다.'],
    ['가까운 사람과 주고받는 반응', '공감 참여가 일부에게 집중되는 양상을 확인하고, 서로 반응할 접점을 보완하고자 했습니다.', '친구와 함께 기록을 쌓는 그룹 착, 공동 스티커판과 그룹 채팅을 최종안에 담았습니다.'],
    ['기록 뒤에 남는 경험', '후속 설문에서 기록한 뒤 얻는 점이 불분명하다는 의견과 스티커·배지 수집에 대한 선호를 확인했습니다.', '스티커가 쌓이는 모습과 월간 리포트 공유 카드로 실천의 흔적을 보여주도록 설계했습니다.'],
  ];
  return `<div class="bridge-layout chak-case-story">
    <nav class="section-index" aria-label="착! 상세 목차">${nav.map(([id,label]) => `<button type="button" data-section="chak-${id}">${label}</button>`).join('')}</nav>
    <article class="bridge-article">
      <div class="bridge-hero">${hero}</div>
      <section id="chak-summary" class="bridge-section" tabindex="-1">
        <h2>프로젝트 요약</h2>${summaryMarkup(project, escape)}
        <div class="chak-story-map" aria-label="실마리에서 매듭까지">
          <div><span>실마리 찾기</span><p>작은 배려를 망설이는 이유를 살폈습니다.</p></div>
          <div><span>실을 엮기</span><p>실천·기록·공감이 이어지는 참여 경험을 설계했습니다.</p></div>
          <div><span>매듭 짓기</span><p>시험 운영의 남은 과제를 최종 프로토타입에 반영했습니다.</p></div>
        </div>
      </section>

      <section id="chak-background" class="bridge-section" tabindex="-1">
        <p class="chak-stage-label">실마리 찾기</p><h2>배려하고 싶은 마음이 행동으로 이어지려면</h2>
        <p class="chak-section-lead">작은 배려를 시작할 때의 망설임과, 실천한 경험이 기록 없이 잊히는 순간에 주목했습니다. 착!은 현장 캠페인·앱·SNS를 통해 실천의 계기를 만들고, 그 경험을 나누며 다음 행동으로 이어가도록 기획한 프로젝트입니다.</p>
        <div class="chak-finding"><strong>2030세대 44명의 응답에서 찾은 실마리</strong><p>자체 온라인 설문에서는 강요 없는 참여, 짧은 기록, 쌓인 실천을 확인하려는 요구가 나타났습니다. 이 응답을 바탕으로 ‘시작의 망설임’, ‘기록의 부담’, ‘경험의 비가시화’를 풀어야 할 문제로 정리했습니다.</p><small>해당 응답자의 요구를 살핀 탐색 조사이며, 전체 2030세대의 행동을 대표하는 결과로 해석하지 않았습니다.</small></div>
        <div class="chak-user-grid">
          <article><span>주 사용자 · 의미 지속형</span><h3>이미 한 배려를 이어가고 싶은 사람</h3><p>작은 배려를 실천하지만 바쁜 일상에서 그 의미를 돌아볼 계기가 필요한 사용자입니다. 짧은 기록과 감정 회고, 가까운 사람의 공감과 응원에 주목했습니다.</p></article>
          <article><span>부 사용자 · 실천 계기형</span><h3>마음은 있지만 시작이 막막한 사람</h3><p>무엇을 할지 떠오르지 않거나 상대의 반응이 걱정되는 사용자입니다. 지금 해볼 수 있는 작은 행동을 제안하고, 참여 여부를 스스로 선택하게 했습니다.</p></article>
        </div>${source('근거 · 기획서 3–8쪽: 프로젝트 범위, 자체 설문, 문제·사용자 정의')}
      </section>

      <section id="chak-design" class="bridge-section" tabindex="-1">
        <p class="chak-stage-label">실을 엮기</p><h2>발견한 장벽을 참여 규칙과 화면으로 연결했습니다</h2>
        <div class="chak-decisions">${decisions.map(([title,finding,decision,feature]) => `<article><h3>${title}</h3><dl><div><dt>발견한 문제</dt><dd>${finding}</dd></div><div><dt>설계한 대응</dt><dd>${decision}</dd></div></dl><p class="chak-feature">${feature}</p></article>`).join('')}</div>
        <h3>현장·앱·SNS가 각각 맡은 역할</h3>
        <p>현장 캠페인은 직접 실천할 계기, 앱은 기록·공감·회고, SNS는 새로운 선행 사례와 캠페인 소식을 만나는 접점으로 구성했습니다. 하나의 시작 경로를 강제하기보다 어느 접점에서든 참여를 시작할 수 있도록 설계했습니다.</p>
        <div class="chak-touchpoints"><div><strong>현장 캠페인</strong><p>미션 쪽지 선택 · 실천 · 하이파이브와 꽃</p></div><div><strong>앱 서비스</strong><p>미션 선택 · 경험과 감정 기록 · 다른 기록에 공감</p></div><div><strong>SNS</strong><p>선행 사례 · 캠페인 소식 · 현장 참여 기록</p></div></div>
        ${source('근거 · 기획서 7–13쪽: 실천 장벽, 참여 경험의 순환, 현장·SNS 운영')}
        <h3>대표 이용 흐름 · 미션을 고르고 경험을 남기기</h3>
        <p>최종 설계안의 공동 착에서는 미션을 고른 뒤 감정과 글을 남기고, 원하는 경우 사진을 더합니다. 완료 화면에서는 방금 실천한 경험을 확인합니다.</p>
        <ol class="chak-user-flow"><li>미션 고르기</li><li>실천하기</li><li>감정·글 남기기</li><li>사진 선택 첨부</li><li>완료·기록 확인</li></ol>
        <figure class="chak-evidence"><button type="button" data-process="4" aria-label="최종 프로토타입의 화면과 설계 설명 보기"><img src="./assets/case-studies/chak-plan-process-05.webp" alt="공동 착의 미션·감정 기록, 그룹 착의 스티커판, 나의 착의 회고 흐름을 정리한 최종 프로토타입" width="1600" height="900" loading="lazy" decoding="async"><span>화면과 설계 설명 보기</span></button><figcaption>기획서 17쪽 · 최종 설계안. 현재 체험 가능한 웹앱의 범위는 아래 ‘프로젝트 체험하기’에서 안내합니다.</figcaption></figure>
      </section>

      <section id="chak-result" class="bridge-section" tabindex="-1">
        <p class="chak-stage-label">매듭 짓기</p><h2>기록 이후에도 다시 찾아올 계기를 설계했습니다</h2>
        <p class="chak-section-lead">두 차례 MVP를 운영하며 기본 참여 흐름과 기록 경험을 살폈습니다. 기록 수만으로 결과를 마무리하지 않고, 기록을 돌아보거나 서로 반응하며 다시 참여할 계기가 있는지 검토했습니다.</p>
        <div class="chak-comparison" role="region" aria-label="두 차례 MVP 운영 조건 비교" tabindex="0"><table><caption>MVP에서 바꾼 것과 확인한 기록</caption><thead><tr><th scope="col">구분</th><th scope="col">1차 MVP</th><th scope="col">2차 MVP</th></tr></thead><tbody>
          <tr><th scope="row">분석 기간</th><td>2026.09.29–10.04</td><td>2026.10.05–10.11</td></tr>
          <tr><th scope="row">시험 목적</th><td>미션·인증·공감의 기본 흐름 확인</td><td>기록 과정과 완료 후 경험 변경</td></tr>
          <tr><th scope="row">기록 입력</th><td>감정과 선택적 메모 · 사진 없이 완료 가능</td><td>감정 · 필수 글 · 선택적 사진의 단계 구분</td></tr>
          <tr><th scope="row">기록 이후</th><td>미션·사진·감정·날짜·메모 요약</td><td>캐릭터와 하이파이브 · 기록 카드 저장</td></tr>
          <tr class="chak-record-row"><th scope="row">저장된 선행 기록</th><td><strong>32건</strong></td><td><strong>54건</strong></td></tr>
        </tbody></table></div>
        <p class="chak-interpretation">운영 기간과 화면·입력 조건이 서로 다릅니다. 저장된 기록 건수를 이용자 수로 해석하거나, 변화의 원인을 특정 기능 하나의 효과로 단정하지 않았습니다.</p>
        <p>2차 기록 참여 ID는 쿠키 ID를 중복 제거해 45개로 집계했습니다. 이는 브라우저 식별 기준이며 실제 개인 수와는 다를 수 있습니다.</p>
        ${source('근거 · 기획서 14–15쪽: 운영 조건과 저장된 기록. 현장 캠페인의 참여 경험은 웹앱 지표와 구분했습니다.')}
        <h3>운영에서 남은 과제를 최종안으로 옮겼습니다</h3>
        <div class="chak-improvements">${improvements.map(([title,observation,design]) => `<article><h4>${title}</h4><dl><div><dt>운영에서 살핀 점</dt><dd>${observation}</dd></div><div><dt>최종 설계에 반영</dt><dd>${design}</dd></div></dl></article>`).join('')}</div>
        <p class="chak-interpretation">후속 설문은 1차 3명·2차 5명의 응답으로 경향을 참고했습니다. 기능 선호와 실제 재참여 행동을 구분했으며, 최종 설계의 효과를 검증한 결과로 제시하지 않았습니다. 받은 공감을 확인하는 알림은 개선 제안으로 정리했습니다.</p>
        ${source('근거 · 기획서 16–17쪽: 운영 분석에서 정리한 과제와 최종 프로토타입의 대응')}
        <div class="chak-outcome"><h3>완성한 결과</h3><p>캠페인·앱·SNS를 연결하는 기획서와 주요 화면·이용 흐름, 공동 작성한 화면설계서, 최종 프로토타입으로 구체화했습니다. 제33회 계원예술대학교 조형예술제 학과 우수작으로 선정됐고, 2026 계원예술대학교 달란트 창업경진대회 장려상을 수상했습니다.</p></div>
        <div class="chak-next"><h3>남은 매듭 · 다음에 확인할 것</h3><ul><li>운영 조건을 맞춰 기록 경험과 다른 날의 재참여를 함께 살펴보기</li><li>그룹 스티커판과 리포트가 실제로 다시 참여할 계기가 되는지 확인하기</li><li>받은 공감을 알아차리는 경험이 이후 활동으로 이어지는지 확인하기</li></ul><p>이번 운영으로 확인한 범위를 바탕으로 정리한 후속 검증 과제입니다.</p></div>
      </section>

      <section id="chak-contribution" class="bridge-section" tabindex="-1"><h2>프로젝트에서 맡은 역할</h2><p>6인 팀에서 서비스 기획을 총괄하고 화면설계서와 발표 자료를 작성했습니다. 아이디어 제안과 사용성 검증은 팀원들과 함께 진행했습니다.</p><div class="chak-role-grid"><div><h3>담당한 업무</h3><ul>${project.contributions.slice(0,3).map(text=>`<li>${escape(text)}</li>`).join('')}</ul></div><div><h3>팀원과 공동으로 진행</h3><ul>${project.contributions.slice(3).map(text=>`<li>${escape(text)}</li>`).join('')}</ul></div></div></section>
      <section id="chak-process" class="bridge-section" tabindex="-1"><h2>과정 자료 자세히 보기</h2><p>조사부터 운영·개선·전시 기획까지의 원본 화면과 설명을 확인할 수 있습니다.</p><div class="process-grid">${processCardsMarkup(project,escape)}</div>${pdfDownloadMarkup(project,escape)}</section>
      ${projectExperienceMarkup(project,escape)}
      ${teamPhotosMarkup(project.id,project.teamPhotos,escape)}
    </article>
  </div>`;
}
