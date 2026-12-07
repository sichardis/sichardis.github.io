import test from 'node:test';
import assert from 'node:assert/strict';
import {projects} from '../data.js';
import {caseStudies} from '../case-studies.js';
import {pdfDocuments} from '../pdf-documents.js';
import {caseStudyMarkup, pdfDownloadMarkup, nextProjectId, pdfPreviewMarkup, nextProjectPreviewMarkup} from '../case-study.js';
import {bridgeMarkup} from '../bridge.js';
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
    assert.equal((html.match(id === 'chak' ? /class="chak-facts"/g : /class="summary-facts"/g) || []).length, 1);
    assert.equal((html.match(/class="detail-download-row"/g) || []).length, 1);
    assert.equal((html.match(/>PDF 다운로드</g) || []).length, 1);
    assert.doesNotMatch(html, /data-pdf-file-view|data-pdf-view/);
    assert(html.includes(p.pdfFilename));
    assert(html.includes(id === 'chak' ? '직접 담당' : '담당 역할'));
    assert(html.includes('팀 구성'));
    assert(html.includes(id === 'chak' ? 'class="chak-role-grid"' : 'class="task-list"'));
  });
}

test('Bridge uses the shared layout with all six original process images', () => {
  const html = bridgeMarkup('hero', project('bridge'), escape);
  for (let i = 1; i <= 6; i++) assert(html.includes(`./assets/bridge-process-${i}.jpg`));
  assert.doesNotMatch(html, /bridge-team-photos|팀 활동 사진/);
  assert.equal((html.match(/data-process=/g) || []).length, 6);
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
      assert.deepEqual(indices, [0, 2, 3, 4, 5, 6]);
      assert(html.includes('소개 웹의 탐색과 기능 안내'));
      assert.equal(p.steps.length, 8, 'Full source material remains available in the process reader');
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

test('Chak explains operations and planning intent before the untested final design', () => {
  const html = chakDetailMarkup(project('chak'), 'hero', escape);
  const sections = ['summary','background','approach','mvp','design','result','experience','process','team-photos'];
  let previous = -1;
  for (const section of sections) {
    const position = html.indexOf(`id="chak-${section}"`);
    assert(position > previous, section);
    previous = position;
  }
  const mvp = html.slice(html.indexOf('id="chak-mvp"'), html.indexOf('id="chak-design"'));
  const visible = mvp.split('<details')[0];
  for (const text of ['32','54','필수 글','선택적 글·사진','기록의 의미','감정을 돌아보며','아직 검증하지']) assert(visible.includes(text), text);
  assert(html.includes('현재 웹앱'));
  assert(html.includes('이 체험에 포함된 기능은 아닙니다'));
  assert(html.includes('날짜 선택'));
  assert(html.includes('기록이 없는 날'));
  assert(html.includes('기록이 있는 날'));
});

test('Chak screen controls identify their own source images rather than a shared process popup', () => {
  const html = chakDetailMarkup(project('chak'), 'hero', escape);
  const screens = [...html.matchAll(/<button\b[^>]*data-chak-screen="([^"]+)"[^>]*>([\s\S]*?)<\/button>/g)];
  assert.equal(screens.length, 4);
  const sources = screens.map(([, , body]) => body.match(/src="([^"]+)"/)[1]);
  assert.equal(new Set(sources).size, 4);
  for (const [markup, title] of screens) {
    assert(title);
    assert.doesNotMatch(markup, /data-process=/);
  }
});

test('Chak web summaries never display the uncertain metric chart or label IDs as people', async () => {
  const p = project('chak');
  const html = chakDetailMarkup(p, 'hero', escape) + caseProcessMarkup(p, p.steps, 3, escape);
  assert.doesNotMatch(html, /chak-plan-process-04\.webp|15\.1%|45명/);
  assert(html.includes('쿠키 ID를 중복 제거해 45개'));
  assert(html.includes('chak-mvp-summary-20261207.svg'));
  const svg = await readFile(new URL('../assets/case-studies/chak-mvp-summary-20261207.svg', import.meta.url), 'utf8');
  assert.doesNotMatch(svg, /15\.1|45명|재방문/);
  assert(svg.includes('32') && svg.includes('54'));
  assert(svg.includes('웹용 요약'));
});


test('next project navigation follows the catalog and skips unavailable detail routes', () => {
  const items = [{id:'chak'}, {id:'hidden',hidden:true}, {id:'bridge'}, {id:'pending',pending:true}, {id:'placeholder',cardOnly:true}];
  assert.equal(nextProjectId(items,'chak'),'bridge');
  assert.equal(nextProjectId(items,'bridge'),'chak');
  assert.equal(nextProjectId(items,'missing'),null);
  assert.equal(nextProjectId([{id:'only'}],'only'),null);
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
