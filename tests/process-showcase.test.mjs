import test from 'node:test';
import assert from 'node:assert/strict';
import {processScrollStep,processRevealReady,processCompletionState,processAllowedStep} from '../process-showcase.js';

test('scroll stages follow document position in both directions and hold the final stage',()=>{
  const step=scrollY=>processScrollStep({scrollY,start:900,distance:2400});
  assert.deepEqual([0,900,1699,1700,2499,2500,3300,9000].map(step),[0,0,0,1,1,2,2,2]);
  assert.deepEqual([3300,2500,2400,1700,1600,900].map(step),[2,2,1,1,0,0]);
});

test('forward navigation waits for the active stage and never skips an unseen stage',()=>{
  const ready=new Set();
  assert.equal(processAllowedStep(-1,2,ready),0);
  assert.equal(processAllowedStep(0,1,ready),0);
  assert.equal(processAllowedStep(0,2,ready),0);
  ready.add(0);
  assert.equal(processAllowedStep(0,1,ready),1);
  assert.equal(processAllowedStep(0,2,ready),1);
  assert.equal(processAllowedStep(1,2,ready),1);
  assert.equal(processAllowedStep(1,0,ready),0);
  ready.add(1);
  assert.equal(processAllowedStep(1,2,ready),2);
  assert.equal(processAllowedStep(2,1,new Set()),1);
});

test('completed stage captions persist through later stages until returning to stage one',()=>{
  let completed=new Set();
  const apply=action=>completed=processCompletionState(completed,action);
  apply({type:'enter',index:0});
  assert.deepEqual([...completed],[]);
  apply({type:'complete',index:0});
  apply({type:'enter',index:1});
  assert.deepEqual([...completed],[0]);
  apply({type:'complete',index:1});
  apply({type:'enter',index:2});
  apply({type:'complete',index:2});
  apply({type:'enter',index:1});
  assert.deepEqual([...completed],[0,1,2]);
  apply({type:'enter',index:0});
  assert.deepEqual([...completed],[]);
  apply({type:'complete',index:0});
  apply({type:'reset'});
  assert.deepEqual([...completed],[]);
});

test('a pinned conversation waits until its workspace reaches the reading position',()=>{
  const area={top:420,bottom:800,viewportHeight:1080,pinTop:120,pinned:true};
  assert.equal(processRevealReady({...area,workspaceTop:180}),false);
  assert.equal(processRevealReady({...area,workspaceTop:120}),true);
});

test('offscreen conversations stay pending and smaller screens reveal after enough content enters',()=>{
  const area={viewportHeight:800,pinTop:100};
  assert.equal(processRevealReady({...area,top:820,bottom:1250}),false);
  assert.equal(processRevealReady({...area,top:740,bottom:1170}),false);
  assert.equal(processRevealReady({...area,top:560,bottom:990}),true);
  assert.equal(processRevealReady({...area,top:-500,bottom:50}),false);
  assert.equal(processRevealReady({...area,top:200,bottom:200}),false);
});

test('a resized scroll distance preserves all three reachable stages',()=>{
  for(const distance of [1620,2106,2484]){
    const steps=[.1,.45,.8].map(progress=>processScrollStep({scrollY:1000+distance*progress,start:1000,distance}));
    assert.deepEqual(steps,[0,1,2]);
  }
  assert.equal(processScrollStep({scrollY:0,start:0,distance:0}),0);
  assert.equal(processScrollStep({scrollY:100,start:0,distance:0}),2);
});
