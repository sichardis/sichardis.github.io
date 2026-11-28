import test from 'node:test';
import assert from 'node:assert/strict';
import {revealPhotoPixels,createPhotoRope} from '../rope-photo.js';

const source = new Uint8ClampedArray([241,123,27,255, 198,88,9,180, 255,171,71,70]);
const times = new Float32Array([.1,.6,.945]);

test('every animation stage retains the original RGB at every original position', () => {
  const output = new Uint8ClampedArray(source.length);
  for (const progress of [0,.1,.3,.5,.8,.995,1]) {
    revealPhotoPixels(source,times,progress,output);
    for(let i=0;i<times.length;i++) {
      assert.deepEqual(output.slice(i*4,i*4+3),source.slice(i*4,i*4+3));
      assert(output[i*4+3] <= source[i*4+3]);
    }
  }
});

test('the final drawn frames already equal the original including transparency before completion', () => {
  for(const progress of [.995,1]) {
    const output = new Uint8ClampedArray(source.length);
    revealPhotoPixels(source,times,progress,output);
    assert.deepEqual(output,source);
  }
});

test('softened boundaries never make a previously visible photographic pixel disappear', () => {
  const output = new Uint8ClampedArray(source.length);
  const previous = new Uint8ClampedArray(source.length);
  for(let step=0;step<=100;step++) {
    revealPhotoPixels(source,times,step/100,output);
    for(let i=3;i<output.length;i+=4) assert(output[i] >= previous[i]);
    previous.set(output);
  }
});

test('edge smoothing remains local to the advancing end rather than dissolving the whole photo', () => {
  const photo = new Uint8ClampedArray(40*4).fill(255);
  const schedule = Float32Array.from({length:40},(_,i)=>Math.min(.945,i/40));
  const output = new Uint8ClampedArray(photo.length);
  revealPhotoPixels(photo,schedule,.5,output,40);
  assert.equal(output[14*4+3],255);
  assert.equal(output[24*4+3],0);
  assert(output[20*4+3] > 0 && output[20*4+3] < 255);
});

test('browser initialization prepares the same photo canvas and retains its last frame', async t => {
  const makeCanvas = () => {
    const element={width:0,height:0,clientWidth:600,dataset:{},hidden:true,parentElement:{querySelector:()=>null}};
    const context={drawImage(){},clearRect(){},getImageData(){return {data:new Uint8ClampedArray(element.width*element.height*4).fill(255)};},createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};},putImageData(frame){element.lastFrame=frame.data;}};
    element.getContext=()=>context;
    return element;
  };
  const replacements = {
    Image:class{decode(){return Promise.resolve();}},
    document:{createElement:makeCanvas},devicePixelRatio:1,
    ResizeObserver:class{observe(){}},
  };
  const originals = Object.fromEntries(Object.keys(replacements).map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
  for(const [key,value] of Object.entries(replacements)) Object.defineProperty(globalThis,key,{value,configurable:true,writable:true});
  t.after(()=>{for(const key of Object.keys(replacements)){if(originals[key])Object.defineProperty(globalThis,key,originals[key]);else delete globalThis[key];}});
  const canvas=makeCanvas();const renderer=createPhotoRope(canvas,'photo.png','schedule.png');
  await renderer.ready;
  assert.equal(canvas.hidden,false);assert.equal(canvas.dataset.progress,'1.0000');
  renderer.render(.6);assert.equal(canvas.dataset.progress,'0.6000');
  renderer.render(1);assert.equal(canvas.dataset.progress,'1.0000');
});
