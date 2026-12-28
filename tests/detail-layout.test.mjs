import test from 'node:test';
import assert from 'node:assert/strict';
import {projects} from '../data.js';
import {caseStudies} from '../case-studies.js';
import {pdfDocuments} from '../pdf-documents.js';
import {caseStudyMarkup, pdfDownloadMarkup, nextProjectId, previousProjectId, pdfPreviewMarkup, nextProjectPreviewMarkup, caseEvidenceMarkup} from '../case-study.js';
import {bridgeMarkup, steps as bridgeSteps} from '../bridge.js';
import {chakDetailMarkup} from '../chak-detail.js';
import {readFile} from 'node:fs/promises';
import {caseProcessMarkup} from '../case-study.js';

const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const project = id => ({
  ...projects.find(item => item.id === id.replace('-storyboard', '')),
  ...caseStudies[id],
  id,
  documentType:id.endsWith('-storyboard') ? 'storyboard' : 'plan',
  pdfFilename:pdfDocuments[id].filename,
});

for (const id of Object.keys(pdfDocuments)) {
  test(`${id}: one overview and one lower download action`, () => {
    const p = project(id);
    const html = id === 'bridge' ? bridgeMarkup('hero', p, escape) : id === 'chak' ? chakDetailMarkup(p, 'hero', escape) : caseStudyMarkup(p, 'hero', escape);
    assert.equal((html.match(/class="chak-facts"/g) || []).length, 1);
    assert.equal((html.match(/class="detail-download-row"/g) || []).length, 1);
    assert.equal((html.match(/class="process-card"/g) || []).length, 6);
    assert.equal((html.match(/>PDF 다운로드</g) || []).length, 1);
    assert.doesNotMatch(html, /data-pdf-file-view|data-pdf-view/);
    assert(html.includes(p.pdfFilename));
    assert(html.includes('역할'));
    assert(html.includes('팀 구성'));
    assert(html.includes('class="task-list"'));
  });
}

test('Bridge keeps six source destinations without repeating images in the appendix', () => {
  const html = bridgeMarkup('hero', project('bridge'), escape);
  for (let i=0;i<bridgeSteps.length;i++) assert(caseProcessMarkup(project('bridge'),bridgeSteps,i,escape).includes(bridgeSteps[i].imageSrc));
  assert.doesNotMatch(html, /bridge-team-photos|팀 활동 사진/);
  assert.equal(new Set([...html.matchAll(/data-process="(\d+)"/g)].map(match=>match[1])).size, 6);
});

test('screen design document authors and PDF page guidance remain visible', () => {
  const authors = {'chak-storyboard':'2인 공동 작성', 'bluedog-storyboard':'1인 작성', 'rocketfresh-storyboard':'5인 작성', 'kaywon-storyboard':'4인 작성'};
  for (const [id, author] of Object.entries(authors)) {
    const html = caseStudyMarkup(project(id), 'hero', escape);
    assert(html.includes(author));
  }
  assert(pdfDownloadMarkup(project('bluedog-storyboard'), escape).includes('화면설계 98–141쪽'));
});

test('projects without an available PDF do not show a download action', () => {
  assert.equal(pdfDownloadMarkup({}, escape), '');
});

test('storyboard pages show six representative cards linked to their original screens', () => {
  for (const id of Object.keys(pdfDocuments).filter(id => id.endsWith('-storyboard'))) {
    const p = project(id);
    const html = caseStudyMarkup(p, 'hero', escape);
    const indices = [...html.matchAll(/data-process="(\d+)"/g)].map(([, value]) => Number(value));
    assert.equal(indices.length, 6, id);
    assert.equal(new Set(indices).size, 6, id);
    for (const index of indices) assert(p.steps[index], `${id}: ${index}`);
    if (id === 'chak-storyboard') {
      assert.deepEqual(indices, [0, 1, 2, 3, 4, 5]);
      assert(html.includes('소개 웹의 탐색과 기능 안내'));
      assert.equal(p.steps.length, 6, 'Six representative source pages are used in the reader');
    }
  }
});

test('Chak story navigation and evidence controls resolve to available sections and process steps', () => {
  const p = project('chak');
  const html = chakDetailMarkup(p, 'hero', escape);
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [,target] of html.matchAll(/data-section="([^"]+)"/g)) assert(ids.includes(target), target);
  for (const [,index] of html.matchAll(/data-process="(\d+)"/g)) assert(p.steps[Number(index)], index);
  assert(html.includes('2026 계원예술대학교 달란트 창업경진대회 장려상'));
  assert.doesNotMatch(html, /15\.1%/);
});

test('Chak explains service planning and observed MVP operations', () => {
  const html = chakDetailMarkup(project('chak'), 'hero', escape);
  const sections = ['summary','background','approach','mvp','result','experience','process','team-photos'];
  let previous = -1;
  for (const section of sections) {
    const position = html.indexOf(`id="chak-${section}"`);
    assert(position > previous, section);
    previous = position;
  }
  const mvp = html.slice(html.indexOf('id="chak-mvp"'), html.indexOf('id="chak-result"'));
  const visible = mvp.split('<details')[0];
  for (const text of ['32','54','글은 필수','글·사진은 선택','기록의 의미','감정을 돌아보며']) assert(visible.includes(text), text);
  assert(html.includes('아직 검증하지'));
  assert(html.includes('착! 체험하기'));
  assert.doesNotMatch(html, /id="chak-design"|data-section="chak-design"|data-chak-screen|화면설계서|최종 프로토타입 설계/);
});

test('Chak overview shares the award-first and task-list structure used by Bridge',()=>{
  const html=chakDetailMarkup(project('chak'),'hero',escape);
  const summary=html.slice(html.indexOf('id="chak-summary"'),html.indexOf('id="chak-background"'));
  assert.equal((summary.match(/class="summary-award"/g)||[]).length,2);
  assert(summary.indexOf('class="detail-overview"')<summary.indexOf('class="detail-task-block"'));
  assert.match(summary,/주요 수행 과업/);
  for(const task of ['서비스 기획 총괄','발표 PPT 제작','아이디어 제안 (공동)','사용성 검증 (공동)']) assert(summary.includes(task),task);
  assert.doesNotMatch(summary,/chak-role-grid|직접 담당|팀원과 공동 진행/);
});

test('Chak planning excludes duplicate screen designs while the standalone storyboard stays complete', () => {
  const p = project('chak');
  assert.equal(p.steps.length, 6);
  assert(p.steps.some(step => step.title === '전시 참여 시나리오'));
  assert(!p.steps.some(step => step.title === '최종 프로토타입 설계'));
  const storyboard = project('chak-storyboard');
  assert.equal(storyboard.steps.length, 6);
  const html = caseStudyMarkup(storyboard, 'hero', escape);
  assert(html.includes('화면 정의'));
  assert(html.includes('캘린더'));
});

test('Chak processes use six original PDF pages without synthetic diagrams or uncertain metric charts', async () => {
  const p = project('chak');
  assert.deepEqual(p.steps.map(step => step.sourcePage), [7,9,12,13,14,20]);
  const html = chakDetailMarkup(p, 'hero', escape) + p.steps.map((_,i) => caseProcessMarkup(p,p.steps,i,escape)).join('');
  assert.doesNotMatch(html, /chak-plan-process-04\.webp|chak-mvp-summary|chak-mvp-inputs|15\.1%|45명/);
  assert(html.includes('쿠키 ID를 중복 제거해 45개'));
  assert(html.includes('SNS 콘텐츠 운영'));
  for (const step of p.steps) {
    assert(!step.imageSrc && step.image.endsWith('.webp'));
    const bytes = await readFile(new URL('../assets/case-studies/' + step.image, import.meta.url));
    assert.equal(bytes.toString('ascii',8,12),'WEBP');
  }
});


test('next project navigation follows the catalog and skips unavailable detail routes', () => {
  const items = [{id:'chak'}, {id:'hidden',hidden:true}, {id:'bridge'}, {id:'pending',pending:true}, {id:'placeholder',cardOnly:true}];
  assert.equal(nextProjectId(items,'chak'),'bridge');
  assert.equal(nextProjectId(items,'bridge'),'chak');
  assert.equal(nextProjectId(items,'missing'),null);
  assert.equal(nextProjectId([{id:'only'}],'only'),null);
  assert.equal(previousProjectId(items,'chak'),'bridge');
  assert.equal(previousProjectId(items,'bridge'),'chak');
  assert.equal(previousProjectId(items,'missing'),null);
  assert.equal(previousProjectId([{id:'only'}],'only'),null);
  const ordered=[{id:'a'},{id:'b'},{id:'c'}];
  assert.equal(previousProjectId(ordered,'b'),'a');
  assert.equal(previousProjectId(ordered,'a'),'c');
  assert.equal(nextProjectId(ordered,'b'),'c');
});

test('PDF preview keeps multipart loading and document start pages working after relocation', () => {
  assert.match(pdfPreviewMarkup({pdfParts:['one','two']},escape), /data-pdf-view/);
  const preview = pdfPreviewMarkup({pdf:'original.pdf',pdfStartPage:9},escape);
  assert.match(preview, /href="original.pdf#page=9"/);
  assert.match(preview, /data-pdf-file-view/);
  assert.equal(pdfPreviewMarkup({},escape),'');
});


test('next project preview uses the actual destination thumbnail and confirmed definition safely', () => {
  const html = nextProjectPreviewMarkup({title:'Next & project',coverThumb:'thumb.webp',cover:'cover.webp',subtitle:'fallback'},'Actual <definition>',escape);
  assert.match(html,/src="thumb.webp"/);
  assert.match(html,/Next &amp; project/);
  assert.match(html,/Actual &lt;definition&gt;/);
  assert.doesNotMatch(html,/cover.webp|fallback/);
  assert.equal(nextProjectPreviewMarkup(undefined,'',escape),'');
});

test('Chak keeps context notes folded while process cards and team photos remain visible', () => {
  const p = project('chak');
  const html = chakDetailMarkup(p, 'hero', escape);
  const nav = html.slice(0, html.indexOf('</nav>'));
  assert.equal((nav.match(/data-section=/g) || []).length, 5);
  for (const label of ['실마리 찾기','실 엮기','매듭 짓기']) assert(nav.includes(`>${label}</button>`));
  const headings = [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/g)].map(match => match[1].replace(/<svg\b[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ''));
  assert(headings.includes('두 차례 시험 운영으로 참여 과정을 확인했습니다'));
  for (const label of ['실마리 찾기','실 엮기','매듭 짓기']) assert(!headings.includes(label));
  assert.doesNotMatch(html, /chak-story-map|chak-outcomes|experience-device|chak-research-caption|chak-stage-label|class="chak-note"/);
  const disclosures = [...html.matchAll(/<details class="chak-details">([\s\S]*?)<\/details>/g)].map(m => m[1]);
  assert(disclosures.some(body => body.includes('운영 조건과 집계 기준 보기') && body.includes('특정 기능의 개선 효과를 뜻하지 않습니다')));
  assert(disclosures.some(body => body.includes('다음 검증 과제 보기') && body.includes('후속 설문은 1차 3명·2차 5명') && body.includes('아직 검증하지 않았습니다')));
  assert(disclosures.every(body => !body.includes('class="process-grid"') && !body.includes('class="team-photo-grid"')));
  assert(html.includes('class="process-grid"') && html.includes('class="team-photo-grid"'));
  assert.match(html, /id="chak-team-photos"/);
  assert(!/<details[^>]*\bopen\b/.test(html));
  for (const index of [...html.matchAll(/data-process="(\d+)"/g)].map(m => Number(m[1]))) assert(p.steps[index]);
  assert(html.includes('32') && html.includes('54') && html.includes('쿠키 ID를 중복 제거해 45개'));
});


test('every process reader shows original PDF exports, with no authored explanation blocks', async () => {
  const sources=JSON.parse(await readFile(new URL('../process-sources.json',import.meta.url),'utf8'));
  const {createHash}=await import('node:crypto');
  for(const id of Object.keys(pdfDocuments)){
    const p=project(id), steps=id==='bridge'?bridgeSteps:p.steps;
    assert.equal(steps.length,6,id);
    assert.equal(sources[id].sourceSha256,pdfDocuments[id].sourceSha256,id);
    for(const [index,step] of steps.entries()){
      const source=sources[id].pages.find(page=>page.page===step.sourcePage);
      assert(source,`${id} page ${step.sourcePage}`);
      assert.equal(step.imageSrc || './assets/case-studies/'+step.image,'./'+source.image);
      const bytes=await readFile(new URL('../'+source.image,import.meta.url));
      assert.equal(createHash('sha256').update(bytes).digest('hex'),source.sha256);
      const html=caseProcessMarkup(p,steps,index,escape);
      assert.doesNotMatch(html,/process-explanation|process-summary|<svg/);
      assert(html.includes(source.image));
    }
  }
});

test('planning projects share the Chak narrative order and all section targets resolve', () => {
  for(const id of ['bridge','bluedog','korail','rocketfresh','kaywon']){
    const p=project(id), html=id==='bridge'?bridgeMarkup('hero',p,escape):caseStudyMarkup(p,'hero',escape);
    const nav=[...html.matchAll(/data-section="([^"]+)"/g)].map(match=>match[1]);
    assert.deepEqual(nav,['summary','background','approach','result','process'].map(key=>`${id}-${key}`));
    let previous=-1;
    for(const target of nav){const position=html.indexOf(`id="${target}"`);assert(position>previous);previous=position;}
    assert(html.includes('실마리 찾기'));assert(html.includes('실 엮기'));assert(html.includes('매듭 짓기'));
  }
});


test('all detail pages share a full-width hero above the index and body without duplicate facts', () => {
  for (const id of Object.keys(pdfDocuments)) {
    const p = project(id);
    const hero = facts => `<div class="detail-heading">${escape(p.title)}</div>${facts}<img class="detail-cover" src="cover.webp">`;
    const html = id === 'chak' ? chakDetailMarkup(p, hero, escape) : id === 'bridge' ? bridgeMarkup(hero, p, escape) : caseStudyMarkup(p, hero, escape);
    const headerEnd = html.indexOf('</header>');
    const bodyStart = html.indexOf('class="bridge-layout chak-editorial-body"');
    assert(headerEnd > 0 && headerEnd < bodyStart, id);
    assert(html.indexOf('class="chak-facts"') < html.indexOf('class="detail-cover"'), id);
    assert(html.indexOf('<nav ') < html.indexOf('<article class="bridge-article">'), id);
    assert.equal((html.match(/<h2>한눈에 보기<\/h2>/g) || []).length, 1, id);
    assert.doesNotMatch(html, /프로젝트 요약|class="summary-facts"/, id);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
    assert.equal(new Set(ids).size, ids.length, id);
    for (const [,target] of html.matchAll(/data-section="([^"]+)"/g)) assert(ids.includes(target), `${id}: ${target}`);
    for (const [,index] of html.matchAll(/data-process="(\d+)"/g)) assert((id === 'bridge' ? bridgeSteps : p.steps)[Number(index)], `${id}: ${index}`);
  }
});


test('planning stories use the profile icons once per stage, without per-box decoration', async () => {
  const profile = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const profilePaths = [...profile.slice(profile.indexOf('<div data-page="about"')).matchAll(/class="attitude-marker"[\s\S]*?<svg[^>]*>([\s\S]*?)<\/svg>/g)].map(match => match[1]);
  assert.equal(profilePaths.length, 3);
  for (const id of ['chak','bridge','lotte','korail','bluedog']) {
    const p = project(id);
    const html = id === 'chak' ? chakDetailMarkup(p, 'hero', escape) : id === 'bridge' ? bridgeMarkup('hero', p, escape) : caseStudyMarkup(p, 'hero', escape);
    const headings = [...html.matchAll(/<h2 class="detail-stage-heading">([\s\S]*?)<\/h2>/g)].map(match => match[1]);
    assert.equal(headings.length, 3, id);
    headings.forEach((heading, i) => assert(heading.includes(profilePaths[i]), `${id}: profile icon ${i}`));
    assert.deepEqual([...html.matchAll(/data-stage="([^"]+)"/g)].map(match => match[1]), ['research','iteration','outcome'], id);
    const cards = [...html.matchAll(/<article>([\s\S]*?)<\/article>/g)].map(match => match[1]);
    for (const card of cards) assert.doesNotMatch(card, /<svg/, id);
    assert.match(html, /<summary>[\s\S]*?(?:>\+<|M12 5v14M5 12h14)/, `${id}: disclosure control`);
    if (id === 'chak') assert.match(html, /project-award-trophy[^>]*>🏆/);
  }
});


test('in-page evidence opens the same original source as its process card', () => {
  for (const id of ['chak','bridge','lotte','korail','bluedog']) {
    const p = id === 'bridge' ? {...project(id),steps:bridgeSteps} : project(id);
    for (const i of [2,3,4,5]) {
      const step = p.steps[i];
      const html = caseEvidenceMarkup(p,i,escape);
      assert(html.includes(`data-process="${i}"`), id);
      assert(html.includes(escape(step.imageSrc || `./assets/case-studies/${step.image}`)), id);
      assert(html.includes(`<figcaption>${escape(step.title)}</figcaption>`), id);
    }
  }
  assert.equal(caseEvidenceMarkup({steps:[]},0,escape),'');
});

test('process readers display the original PDF image without an enlargement control',()=>{
  for(const id of ['chak','bridge','lotte','korail','bluedog','chak-storyboard','lotte-storyboard']){
    const p=project(id), steps=id==='bridge'?bridgeSteps:p.steps;
    for(let i=0;i<steps.length;i++){
      const html=caseProcessMarkup(p,steps,i,escape);
      assert(html.includes(steps[i].imageSrc || `./assets/case-studies/${steps[i].image}`),id);
      assert.doesNotMatch(html,/data-process-zoom|process-zoom|자료 확대|<button/,id);
    }
  }
});


test('planning details show each image once and keep all six original process pages accessible', () => {
  for (const id of ['chak','bridge','lotte','korail','bluedog']) {
    const p = id === 'bridge' ? {...project(id),steps:bridgeSteps} : project(id);
    const html = id === 'chak' ? chakDetailMarkup(p,'hero',escape) : id === 'bridge' ? bridgeMarkup('hero',p,escape) : caseStudyMarkup(p,'hero',escape);
    const images = [...html.matchAll(/<img\b[^>]*src="([^"]+)"/g)].map(match => match[1]);
    assert.equal(images.length,new Set(images).size,id);
    const appendix = /<div class="process-grid" data-process-layout="list">([\s\S]*?)<\/div>/.exec(html)?.[1];
    assert(appendix,id);
    assert.doesNotMatch(appendix,/<img/);
    assert.deepEqual([...appendix.matchAll(/data-process="(\d+)"/g)].map(m=>Number(m[1])),[0,1,2,3,4,5],id);
    for (let i=0;i<p.steps.length;i++) {
      assert(caseProcessMarkup(p,p.steps,i,escape).includes(p.steps[i].imageSrc || `./assets/case-studies/${p.steps[i].image}`),id);
    }
    if (id === 'chak') {
      assert.doesNotMatch(html,/시험 운영 자료 보기/);
      assert.match(html,/운영 조건과 집계 기준 보기/);
      assert.match(html,/쿠키 ID를 중복 제거해 45개/);
      assert.match(html,/case-evidence[\s\S]*?chak-014.webp/);
    }
  }
});
