import test from 'node:test';
import assert from 'node:assert/strict';
import {homeProjectDetails, homeProjectEntry, initHomeCatalogue} from '../home-catalogue.js';

const escape = value => String(value || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const context = {escape, projectUrl:id => '#/project/' + encodeURIComponent(id),
  caseStudies:{'chak-storyboard':{cardSummary:'앱 기록과 소개 웹의 동작 정의'}},
  summaries:{chak:'일상 속 선행을 발견하는 선행 캠페인 서비스'}};

test('home keeps the confirmed project names and dedicated storyboard definition', () => {
  assert.equal(homeProjectDetails({id:'korail', title:'코레일톡'},context).title, '[코레일톡] 예약 승차권 조회 UX 개선 보고서');
  assert.equal(homeProjectDetails({id:'chak',title:'착!'},context).description, context.summaries.chak);
  const storyboard = {id:'chak-storyboard',title:'착! 화면설계서',documentType:'storyboard',subtitle:'기본 정의'};
  assert.equal(homeProjectDetails(storyboard,context).description,'앱 기록과 소개 웹의 동작 정의');
});

test('home entries retain project links, 16:9 image dimensions and safe text', () => {
  const project={id:'sample',title:'<script>unsafe</script>',subtitle:'A & B',cover:'./assets/sample.webp',documentType:'plan'};
  const html=homeProjectEntry(project,context);
  assert.match(html,/href="#\/project\/sample"/);
  assert.match(html,/width="1920" height="1080"/);
  assert.match(html,/loading="lazy"/);
  assert.match(html,/&lt;script&gt;unsafe&lt;\/script&gt;/);
  assert.doesNotMatch(html,/<script>/);
  const featured=homeProjectEntry({...project,id:'chak'},context,{featured:true});
  assert.match(featured,/id="case-chak"/);
  assert.match(featured,/fetchpriority="high"/);
  assert.match(featured,/loading="eager"/);
});

test('home filtering changes only its all-project list and excludes hidden work', () => {
  const featured={innerHTML:''}, all={innerHTML:''}, count={textContent:''};
  const buttons=['all','plan','report','storyboard'].map(type=>({dataset:{homeFilter:type},setAttribute(name,value){this[name]=value;}}));
  const bar={innerHTML:'',querySelectorAll:()=>buttons,addEventListener(type,fn){this.click=fn;}};
  const elements={'#home-featured-grid':featured,'#home-all-projects-grid':all,'#home-project-filters':bar,'#home-project-count':count};
  const home={querySelector:selector=>elements[selector]};
  const projects=[
    {id:'chak',title:'착!',documentType:'plan',cover:'chak.jpg'},
    {id:'bridge',title:'브릿지',documentType:'plan',cover:'bridge.jpg'},
    {id:'korail',title:'코레일톡',documentType:'report',cover:'korail.jpg'},
    {id:'chak-storyboard',title:'착! 화면설계서',documentType:'storyboard',cover:'storyboard.jpg'},
    {id:'hidden',title:'제외한 프로젝트',documentType:'plan',hidden:true,cover:'hidden.jpg'},
  ];
  initHomeCatalogue(home,{...context,projects,featuredIds:['chak','bridge','korail','hidden']});
  const originalFeatured=featured.innerHTML;
  assert.equal(count.textContent,'전체 4개');
  assert.equal((featured.innerHTML.match(/class="home-project-entry"/g)||[]).length,3);
  assert.doesNotMatch(all.innerHTML,/제외한 프로젝트/);
  bar.click({target:{closest:()=>buttons[3]}});
  assert.equal(count.textContent,'화면설계서 1개');
  assert.match(all.innerHTML,/#\/project\/chak-storyboard/);
  assert.doesNotMatch(all.innerHTML,/#\/project\/bridge/);
  assert.equal(featured.innerHTML,originalFeatured);
  assert.equal(buttons[3]['aria-pressed'],'true');
  bar.click({target:{closest:()=>buttons[0]}});
  assert.equal(count.textContent,'전체 4개');
  assert.match(all.innerHTML,/#\/project\/bridge/);
});
