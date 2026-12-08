import test from 'node:test';
import assert from 'node:assert/strict';
import {knotStrokePose} from '../knot-stroke.js';

test('the complete faint guide remains unchanged while the live strand changes shape',()=>{
  const guide=knotStrokePose(0).guide;
  for(const p of [0,.25,.48,.72,.87,1])assert.equal(knotStrokePose(p).guide,guide);
  assert.notEqual(knotStrokePose(.25).path,knotStrokePose(.48).path);
  assert.equal(knotStrokePose(.25).points.length,knotStrokePose(.72).points.length);
  assert(knotStrokePose(.48).points.some((p,i)=>Math.hypot(p[0]-knotStrokePose(.25).points[i][0],p[1]-knotStrokePose(.25).points[i][1])>200));
});

test('the free end travels into the loop and then emerges to the right as the loop tightens',()=>{
  const extended=knotStrokePose(.22),loop=knotStrokePose(.50),through=knotStrokePose(.73),tied=knotStrokePose(1);
  assert(through.tip[0]<loop.tip[0]-400);
  assert(through.tip[0]>1180&&through.tip[0]<1700&&through.tip[1]>130&&through.tip[1]<540);
  assert(tied.tip[0]>through.tip[0]+500);
  const span=p=>{const ys=p.points.slice(32,81).map(p=>p[1]);return Math.max(...ys)-Math.min(...ys);};
  assert(span(tied)<span(loop)*.65);
  assert(through.tailOver<.01);assert.equal(tied.tailOver,1);
  assert(extended.tip[0]>2000);
});

test('material anchors move continuously through all keyframes and reverse to exactly the same pose',()=>{
  for(const p of [.22,.50,.73,.94]){
    const before=knotStrokePose(p-.00001),after=knotStrokePose(p+.00001);
    assert(before.points.every((a,i)=>Math.hypot(a[0]-after.points[i][0],a[1]-after.points[i][1])<.1));
  }
  const saved=knotStrokePose(.6);
  for(let i=100;i>=0;i--)assert(!knotStrokePose(i/100).path.includes('NaN'));
  assert.deepEqual(knotStrokePose(.6),saved);
  assert.deepEqual(knotStrokePose(-1),knotStrokePose(0));assert.deepEqual(knotStrokePose(2),knotStrokePose(1));
});

// The photographed fibers follow finite, continuous geometry at every scroll pose.
import {sampleRopeCurve,ropeRibbon} from '../rope-material.js';
test('textured ribbon stays finite, continuous and within the hero throughout tying and untying',()=>{
  for(let step=0;step<=100;step++){
    const pose=knotStrokePose(step/100),samples=sampleRopeCurve(pose.points);
    assert(samples.every(p=>Number.isFinite(p.x+p.y+p.nx+p.ny+p.s)));
    assert(samples.every((p,i)=>!i||p.s>=samples[i-1].s));
    assert(samples.every(p=>p.y>-64&&p.y<788));
    const mesh=ropeRibbon(samples);assert(mesh.length>0&&mesh.length%24===0);
    assert(mesh.every(Number.isFinite));
    assert.deepEqual([samples[0].x,samples[0].y],pose.points[0]);
    assert(Math.hypot(samples.at(-1).x-pose.tip[0],samples.at(-1).y-pose.tip[1])<.0001);
    for(const range of [[32,48],[80,104]]){
      const front=ropeRibbon(samples,...range);
      assert(front.length>0&&front.every(Number.isFinite));
    }
  }
});

test('round source geometry stays fixed during the transition to the exact original photograph',()=>{
  assert.equal(knotStrokePose(.94).photoBlend,0);
  assert.equal(knotStrokePose(1).photoBlend,1);
  for(const p of [.94,.95,.97,.99,1])assert.deepEqual(knotStrokePose(p).points,knotStrokePose(1).points);
  assert(knotStrokePose(1).guide.includes('C1530 400 1465 458 1397 448'));
});
test('movement has continuous velocity across the loop and threading poses',()=>{
  const h=.00001;
  for(const p of [.5,.73]){
    const a=knotStrokePose(p-h).points,b=knotStrokePose(p).points,c=knotStrokePose(p+h).points;
    b.forEach((q,i)=>q.forEach((v,k)=>{
      const before=(v-a[i][k])/h,after=(c[i][k]-v)/h;
      assert(Math.abs(before-after)<1+.01*Math.max(Math.abs(before),Math.abs(after)));
    }));
  }
});
