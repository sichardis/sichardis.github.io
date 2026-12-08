import test from 'node:test';
import assert from 'node:assert/strict';
import {initMoments,momentsData,momentGalleryImages,layoutMomentGallery,expandMomentImage} from '../moments.js';

const flush=async()=>{for(let i=0;i<15;i++)await Promise.resolve();};
function surface(t) {
  const keys=['window','matchMedia','requestAnimationFrame','cancelAnimationFrame','Image','location'];
  const original=Object.fromEntries(keys.map(key=>[key,globalThis[key]]));
  t.after(()=>{for(const [key,value] of Object.entries(original))if(value===undefined)delete globalThis[key];else globalThis[key]=value;});
  const frames=new Map(),calls=[],listeners={};let frameId=0;
  const media={matches:false,addEventListener(_,callback){this.change=callback;}};
  globalThis.matchMedia=()=>media;
  globalThis.location={hash:'#/moments'};
  globalThis.window={innerHeight:900,addEventListener(name,fn){listeners[name]=fn;}};
  globalThis.requestAnimationFrame=callback=>{frames.set(++frameId,callback);return frameId;};
  globalThis.cancelAnimationFrame=id=>frames.delete(id);
  class Photo {constructor(){this.src='gallery.webp';this.currentSrc='gallery.webp';this.complete=true;this.naturalWidth=960;}decode(){return Promise.resolve();}}
  globalThis.Image=Photo;
  function node(name) {
    const classes=new Set(),attrs=new Map();
    return {name,hidden:false,dataset:{},style:{},handlers:{},attrs,
      classList:{add(...names){names.forEach(n=>classes.add(n));},remove(...names){names.forEach(n=>classes.delete(n));},toggle(n,on){if(on)classes.add(n);else classes.delete(n);},contains:n=>classes.has(n)},
      addEventListener(type,fn){this.handlers[type]=fn;},setAttribute:(k,v)=>attrs.set(k,v),getAttribute:k=>attrs.get(k),
      focus(){this.focused=true;},
      animate(keyframes,options){let resolve;const a={target:name,keyframes,options,finished:new Promise(done=>{resolve=done;}),finish(){resolve();},cancel(){this.cancelled=true;resolve();}};calls.push(a);return a;},
    };
  }
  const root=node('root');root.hidden=true;
  const buttons=momentGalleryImages.map(({id})=>{
    const button=node(id),image=new Photo();button.dataset.moment=id;
    button.getBoundingClientRect=()=>{const left=parseFloat(button.style.left)||0,top=(parseFloat(button.style.top)||0)+340,width=parseFloat(button.style.width)||100,height=parseFloat(button.style.height)||80;return {left,top,width,height,right:left+width,bottom:top+height};};
    image.getBoundingClientRect=button.getBoundingClientRect;button.querySelector=()=>image;return button;
  });
  const photos=node('photos');photos.clientWidth=1338;photos.querySelectorAll=()=>buttons;
  const reader=node('reader');reader.open=false;reader.showModal=()=>{reader.open=true;};reader.close=()=>{reader.open=false;};
  const hero=Object.assign(new Photo(),node('hero'));
  hero.getBoundingClientRect=()=>({left:100,top:200,width:650,height:433,right:750,bottom:633});
  const figure=node('figure');figure.querySelector=()=>hero;
  const story=node('story'),stage=node('stage'),body=node('body');
  const nodes=new Map([['.moments-photos',photos],['.moments-stage',stage],['.moments-reader',reader],['.moments-reader-body',body],['.moments-selected',figure],['.moments-story',story]]);
  for(const selector of ['[data-moments-status]','[data-moments-loading-text]','[data-moments-retry]','[data-moments-project]','[data-moments-photo-title]','[data-moments-context]'])nodes.set(selector,node(selector));
  root.querySelector=selector=>nodes.get(selector);
  const controller=initMoments(root);
  const runFrames=()=>{const pending=[...frames.values()];frames.clear();pending.forEach(callback=>callback());};
  return {root,controller,reader,hero,story,buttons,photos,stage,calls,media,nodes,listeners,runFrames};
}
async function overview(t) {
  const s=surface(t);await flush();s.root.hidden=false;s.controller.setRoute();s.runFrames();s.calls.forEach(a=>a.finish());await flush();s.calls.length=0;return s;
}

test('gallery photos remain inside their columns without overlaps at mobile, tablet and desktop widths',()=>{
  for(const width of [280,342,560,768,999,1000,1338,1720]) {
    const {positions,height}=layoutMomentGallery(width);
    assert.equal(positions.length,momentsData.length);
    assert(height>0);
    assert(positions.every(p=>p.width===positions[0].width&&p.height===positions[0].height),'Every photo has the same size');
    positions.forEach((p,i)=>{
      assert(p.left>=0&&p.left+p.width<=width+.01,p.id);
      assert(p.top>=0&&p.top+p.height<=height+.01,p.id);
      assert(Math.abs(p.width/p.height-3/2)<1e-8,'Landscape 3:2 crop');
      for(const other of positions.slice(i+1)) {
        const overlaps=p.left<other.left+other.width-.01&&other.left<p.left+p.width-.01&&p.top<other.top+other.height-.01&&other.top<p.top+p.height-.01;
        assert.equal(overlaps,false,p.id+' and '+other.id);
      }
    });
  }
  assert.deepEqual(new Set(momentGalleryImages.map(p=>p.id)),new Set(momentsData.map(p=>p.id)));
});

test('opening a story expands only the selected photo and retains the complete gallery layout',async t=>{
  const s=await overview(t),before=s.buttons.map(b=>b.getBoundingClientRect());
  s.controller.setRoute(momentGalleryImages[0].id);s.runFrames();
  assert(s.reader.open);
  assert.equal(s.calls.filter(a=>a.target==='hero').length,1);
  assert(s.calls.every(a=>['hero','story','figure'].includes(a.target)));
  assert.deepEqual(s.buttons.map(b=>b.getBoundingClientRect()),before);
  assert(s.nodes.get('[data-moments-photo-title]').focused);
  assert.equal(s.nodes.get('[data-moments-context]').textContent,'1 / 18');
});

test('closing returns to the same photo and restores focus after the image finishes returning',async t=>{
  const s=await overview(t),id=momentGalleryImages[0].id;
  s.controller.setRoute(id);s.runFrames();s.calls.forEach(a=>a.finish());await flush();s.calls.length=0;
  s.controller.setRoute();
  const returning=s.calls.find(a=>a.target==='hero');assert(returning);assert(s.reader.open);
  returning.finish();await flush();
  assert.equal(s.reader.open,false);assert.equal(s.root.classList.contains('is-reading'),false);assert(s.buttons[0].focused);
});

test('a new selection during closing cancels the old return without closing the new reader',async t=>{
  const s=await overview(t);
  s.controller.setRoute(momentGalleryImages[0].id);s.runFrames();s.calls.forEach(a=>a.finish());await flush();s.calls.length=0;
  s.controller.setRoute();const closing=[...s.calls];
  s.controller.setRoute(momentGalleryImages[1].id);s.runFrames();await flush();
  assert(closing.every(a=>a.cancelled));assert(s.reader.open);
  assert.equal(s.nodes.get('[data-moments-photo-title]').textContent,momentsData.find(p=>p.id===momentGalleryImages[1].id).title);
});

test('reduced motion settles an interrupted return immediately, and leaving never leaks a modal',async t=>{
  const s=await overview(t);
  s.controller.setRoute(momentGalleryImages[0].id);s.runFrames();s.controller.setRoute();
  s.media.matches=true;s.media.change();await flush();assert.equal(s.reader.open,false);
  s.controller.setRoute(momentGalleryImages[1].id);s.runFrames();assert(s.reader.open);
  s.controller.leave();assert.equal(s.reader.open,false);assert.equal(s.root.classList.contains('is-reading'),false);
});

test('direct story routes and a return before initial photo decoding leave the gallery usable',async t=>{
  const s=surface(t);s.root.hidden=false;
  s.controller.setRoute(momentGalleryImages[0].id);assert(s.reader.open);
  s.media.matches=true;s.controller.setRoute();
  await flush();s.runFrames();
  assert.equal(s.root.dataset.photosState,'ready');assert.equal(s.reader.open,false);assert.equal(s.photos.inert,false);
});

test('native dialog Escape and arrow keys use shareable routes in the displayed photo order',async t=>{
  const s=await overview(t);s.controller.setRoute(momentGalleryImages[0].id);s.runFrames();
  let prevented=0;
  s.reader.handlers.keydown({key:'ArrowRight',preventDefault(){prevented++;}});
  assert.equal(location.hash,'#/moments/'+momentGalleryImages[1].id);
  s.reader.handlers.cancel({preventDefault(){prevented++;}});
  assert.equal(location.hash,'#/moments');assert.equal(prevented,2);
});

 test('opening an uncropped portrait never stretches it to match a landscape preview',()=>{
  let actual;
  const image={getBoundingClientRect:()=>({left:0,top:0,width:450,height:600}),animate:(frames,options)=>actual={frames,options}};
  expandMomentImage(image,{left:10,top:10,width:300,height:200});
  assert.equal(actual.frames[0].transform,'scale(.97)');
  assert.equal(actual.frames[1].transform,'scale(1)');
  assert.equal(actual.frames[0].opacity,0);
 });
