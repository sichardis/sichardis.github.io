import test from 'node:test';
import assert from 'node:assert/strict';
import {heroSwipeStep,initHeroSwipe} from '../project-hero-swipe.js';

function surface(){
  const handlers=new Map(),moves=[],dragging=[];let clock=1000;
  const track={clientWidth:1000,classList:{add(){},remove(){}},addEventListener:(name,handler)=>handlers.set(name,handler),setPointerCapture(){},hasPointerCapture:()=>false};
  initHeroSwipe(track,{advance:step=>moves.push(step),setDragging:value=>dragging.push(value),now:()=>clock});
  const emit=(name,values={})=>{
    const event={button:0,pointerId:1,clientX:100,clientY:100,cancelable:true,target:{closest:()=>true},preventDefault(){this.prevented=true;},stopImmediatePropagation(){this.stopped=true;},...values};
    handlers.get(name)(event);return event;
  };
  return {emit,moves,dragging,tick:ms=>clock+=ms};
}

test('right drags advance, left drags go back, and vertical or short movements do not change projects',()=>{
  assert.equal(heroSwipeStep(80,8),1);
  assert.equal(heroSwipeStep(-80,8),-1);
  assert.equal(heroSwipeStep(20,3),0);
  assert.equal(heroSwipeStep(80,100),0);
});

test('dragging advances once and suppresses its following link click, while an ordinary click works',()=>{
  const s=surface();
  s.emit('pointerdown');s.emit('pointermove',{clientX:180});s.emit('pointerup',{clientX:180});
  assert.deepEqual(s.moves,[1]);assert.deepEqual(s.dragging,[true,false]);
  assert.equal(s.emit('click').prevented,true);
  s.emit('pointerdown');s.emit('pointerup');
  assert.equal(s.emit('click').prevented,undefined);assert.deepEqual(s.moves,[1]);
});

test('vertical gestures, secondary pointers and cancellations never advance the hero',()=>{
  const s=surface();
  s.emit('pointerdown');s.emit('pointermove',{clientY:240});s.emit('pointerup',{clientY:240});
  assert.equal(s.emit('click').prevented,undefined);
  s.emit('pointerdown',{button:2});s.emit('pointerup',{clientX:200});
  s.emit('pointerdown');s.emit('pointermove',{clientX:180});s.emit('pointercancel',{clientX:180});
  assert.deepEqual(s.moves,[]);assert.equal(s.dragging.at(-1),false);
});

test('horizontal trackpad gestures advance once per gesture and leave vertical scroll and zoom alone',()=>{
  const s=surface();
  assert.equal(s.emit('wheel',{deltaX:2,deltaY:100}).prevented,undefined);
  assert.equal(s.emit('wheel',{deltaX:90,deltaY:0,ctrlKey:true}).prevented,undefined);
  s.emit('wheel',{deltaX:35,deltaY:0});s.emit('wheel',{deltaX:35,deltaY:0});
  for(let i=0;i<10;i++){s.tick(100);s.emit('wheel',{deltaX:100,deltaY:0});}
  assert.deepEqual(s.moves,[1]);
  s.tick(800);s.emit('wheel',{deltaX:-80,deltaY:0});assert.deepEqual(s.moves,[1,-1]);
});
