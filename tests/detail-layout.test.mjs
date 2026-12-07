import test from 'node:test';
import assert from 'node:assert/strict';
import {projects} from '../data.js';
import {caseStudies} from '../case-studies.js';
import {pdfDocuments} from '../pdf-documents.js';
import {caseStudyMarkup, pdfDownloadMarkup} from '../case-study.js';
import {bridgeMarkup} from '../bridge.js';
import {chakDetailMarkup} from '../chak-detail.js';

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
