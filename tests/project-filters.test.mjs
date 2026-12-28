import test from 'node:test';
import assert from 'node:assert/strict';
import {projectFilterMarkup,initProjectFilters} from '../project-filters.js';

const filters=[['all','전체'],['plan','기획서'],['report','보고서'],['storyboard','화면설계서']];
const counts={all:8,plan:4,report:1,storyboard:3};
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

test('segmented filters keep all four labels, accurate counts and accessible pressed states',()=>{
  const html=projectFilterMarkup(filters,counts,escape);
  assert.equal((html.match(/data-filter=/g)||[]).length,4);
  assert.equal((html.match(/aria-pressed="true"/g)||[]).length,1);
  assert.match(html,/aria-label="전체 8개"/);
  assert.match(html,/aria-label="기획서 4개"/);
  assert.match(html,/class="project-filter-count" aria-hidden="true">3</);
  assert.doesNotMatch(html,/대표/);
});

test('selection moves one indicator without rebuilding the focused category buttons',()=>{
  const frames=[];let writes=0,resize;
  const buttons=filters.map(([id],index)=>({dataset:{filter:id},pressed:id==='all'?'true':'false',offsetWidth:index===3?176:120,offsetLeft:index*120,
    getAttribute(){return this.pressed;},setAttribute(name,value){this.pressed=value;}}));
  const indicator={style:{}};
  const bar={classList:{add(){}},dataset:{},set innerHTML(value){writes++;},
    querySelectorAll:()=>buttons,querySelector:()=>indicator};
  const win={requestAnimationFrame(fn){frames.push(fn);return frames.length;},addEventListener(){},
    ResizeObserver:class{constructor(fn){resize=fn;}observe(){}}};
  const controller=initProjectFilters(bar,{filters,counts,escape,win});
  controller.select('plan');assert.equal(writes,1);
  assert.equal(indicator.style.transform,'translate3d(120px,0,0)');
  controller.select('storyboard');assert.equal(writes,1);
  assert.equal(buttons.filter(b=>b.pressed==='true').length,1);
  assert.equal(indicator.style.width,'176px');
  assert.equal(indicator.style.transform,'translate3d(360px,0,0)');
  buttons[3].offsetLeft=300;resize();frames.splice(0).forEach(fn=>fn());
  assert.equal(indicator.style.transform,'translate3d(300px,0,0)');
});
