import test from 'node:test';
import assert from 'node:assert/strict';
import {knotStrokePose,createKnotStroke} from '../knot-stroke.js';

test('the original rope photograph stays visible while preparing and when WebGL cannot start',async t=>{
  const previous={document:globalThis.document,Image:globalThis.Image};
  t.after(()=>{for(const [key,value] of Object.entries(previous))if(value===undefined)delete globalThis[key];else globalThis[key]=value;});
  let resolve;
  const decoded=new Promise(done=>{resolve=done;});
  globalThis.Image=class {decode(){return decoded;}};
  const node=()=>({style:{},dataset:{},setAttribute(){},querySelectorAll(){return [node()];}});
  const attrs=new Map(),svg={...node(),classList:{add(){}},setAttribute(k,v){attrs.set(k,v);},querySelector(){return node();}};
  globalThis.document={createElementNS(){return svg;}};
  const canvas={hidden:false,getContext(){return null;},addEventListener(){}},photo={src:'./assets/identity-rope.png',hidden:true};
  const artwork={append(){},querySelector(selector){return selector==='[data-rope-canvas]'?canvas:photo;}};
  const renderer=createKnotStroke(artwork);
  assert.equal(photo.hidden,false);
  assert.equal(canvas.hidden,true);
  assert(attrs.has('hidden'),'The temporary vector must never replace the photograph');
  const failed=assert.rejects(renderer.ready,/Textured rope canvas unavailable/);
  resolve();await failed;
  assert.equal(photo.hidden,false);
  assert.equal(canvas.hidden,true);
  assert(attrs.has('hidden'));
});

test('the guide stays fixed and the fed strand stays close to the photographed route',()=>{
  const original=knotStrokePose(1),guide=original.guide;
  for(let step=0;step<=100;step++){
    const pose=knotStrokePose(step/100);assert.equal(pose.guide,guide);
    assert.equal(pose.points.length,original.points.length);
    pose.points.forEach((point,i)=>assert(Math.hypot(point[0]-original.points[i][0],point[1]-original.points[i][1])<=32.0001));
  }
  assert.notDeepEqual(knotStrokePose(.5).points,original.points);
});

test('the visible end follows the original loop in order before continuing into the outgoing strand',()=>{
  let previous=0,previousFeed=Infinity;
  for(let step=0;step<=94;step++){
    const pose=knotStrokePose(step/100);
    assert(pose.revealExtent>=previous);assert(pose.textureFeed<=previousFeed);
    const index=pose.revealExtent*(pose.points.length-1),i=Math.floor(index),f=index-i;
    const expected=i===pose.points.length-1?pose.points[i]:[0,1].map(k=>pose.points[i][k]+(pose.points[i+1][k]-pose.points[i][k])*f);
    assert.deepEqual(pose.tip,expected);
    previous=pose.revealExtent;previousFeed=pose.textureFeed;
  }
  const final=knotStrokePose(1);assert.equal(final.revealExtent,1);assert.equal(final.textureFeed,0);
  assert.deepEqual(final.tip,final.points.at(-1));
  assert.equal(knotStrokePose(0).loopFront,'');assert.equal(knotStrokePose(0).tailFront,'');
});

test('rope geometry moves continuously through the scroll range and reverses to the same pose',()=>{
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
import {sampleRopeCurve,ropeRibbon,ROPE_TEXTURE_LENGTH} from '../rope-material.js';
test('textured ribbon stays finite, continuous and within the hero throughout tying and untying',()=>{
  for(let step=0;step<=100;step++){
    const pose=knotStrokePose(step/100),samples=sampleRopeCurve(pose.points);
    assert(samples.every(p=>Number.isFinite(p.x+p.y+p.nx+p.ny+p.s)));
    assert(samples.every((p,i)=>!i||p.s>=samples[i-1].s));
    assert(samples.every(p=>p.y>-64&&p.y<788));
    const mesh=ropeRibbon(samples);assert(mesh.length>0&&mesh.length%24===0);
    assert(mesh.every(Number.isFinite));
    assert.deepEqual([samples[0].x,samples[0].y],pose.points[0]);
    assert(Math.hypot(samples.at(-1).x-pose.points.at(-1)[0],samples.at(-1).y-pose.points.at(-1)[1])<.0001);
    for(const range of [[32,48],[80,104]]){
      const front=ropeRibbon(samples,...range);
      assert(front.length>0&&front.every(Number.isFinite));
    }
  }
});

test('completion retains the same rope geometry and material with no final-photo blend',()=>{
  assert(!('photoBlend' in knotStrokePose(.94)));
  assert(!('photoBlend' in knotStrokePose(1)));
  for(const p of [.94,.95,.97,.99,1])assert.deepEqual(knotStrokePose(p).points,knotStrokePose(1).points);
  assert(knotStrokePose(1).guide.includes('C1584 386 1500 453 1405 449'));
});
test('movement has continuous velocity along the original rope route',()=>{
  const h=.00001;
  for(const p of [.5,.73]){
    const a=knotStrokePose(p-h).points,b=knotStrokePose(p).points,c=knotStrokePose(p+h).points;
    b.forEach((q,i)=>q.forEach((v,k)=>{
      const before=(v-a[i][k])/h,after=(c[i][k]-v)/h;
      assert(Math.abs(before-after)<1+.01*Math.max(Math.abs(before),Math.abs(after)));
    }));
  }
});

test('fiber spacing follows physical rope length without stretching while the strand feeds',()=>{
  for(const p of [0,.1,.22,.35,.5,.66,.73,.86,.94,1]){
    const samples=sampleRopeCurve(knotStrokePose(p).points),mesh=ropeRibbon(samples);
    for(let i=0;i<samples.length-1;i++)for(let band=0;band<4;band++){
      const offset=(i*4+band)*24;
      assert(Math.abs(mesh[offset+2]-samples[i].s/ROPE_TEXTURE_LENGTH)<.000002);
      const uvLength=(mesh[offset+10]-mesh[offset+2])*ROPE_TEXTURE_LENGTH;
      assert(Math.abs(uvLength-(samples[i+1].s-samples[i].s))<.002);
    }
  }
});
test('the native transverse rope width stays constant along the fed strand and at completion',()=>{
  for(const p of [0,.22,.35,.5,.73,.9,.94,1]){
    const samples=sampleRopeCurve(knotStrokePose(p).points),mesh=ropeRibbon(samples);
    for(let i=0;i<mesh.length;i+=96){
      const width=Math.hypot((mesh[i+76]-mesh[i])*2172/2,(mesh[i+77]-mesh[i+1])*724/2);
      assert(Math.abs(width-128)<.001,`Width changed at progress ${p}`);
    }
  }
});

test('rounded bends keep the inside of the full-width rope from folding into a sharp cusp',()=>{
  for(let step=0;step<=100;step++){
    const samples=sampleRopeCurve(knotStrokePose(step/100).points);
    for(let i=2;i<samples.length-2;i++){
      const a=samples[i-1],b=samples[i+1];
      const angle=Math.acos(Math.min(1,Math.max(-1,a.nx*b.nx+a.ny*b.ny)));
      if(angle<.000001)continue;
      const radius=(b.s-a.s)/angle;
      assert(radius>70,`Inside edge would pinch at progress ${step/100}, anchor ${samples[i].anchor}: ${radius}`);
    }
  }
});
