import test from 'node:test';
import assert from 'node:assert/strict';
import {initProjectVideos, videoTimeLabel} from '../project-video.js';

function surface({reject=false}={}) {
  const element = () => {
    const handlers = new Map(), attrs = new Map();
    return {
      dataset:{},style:{setProperty(name,value){this[name]=value;}},
      addEventListener(name,fn){if(!handlers.has(name))handlers.set(name,new Set());handlers.get(name).add(fn);},
      removeEventListener(name,fn){handlers.get(name)?.delete(fn);},
      emit(name){handlers.get(name)?.forEach(fn=>fn());},
      getAttribute(name){return attrs.get(name)||null;},setAttribute(name,value){attrs.set(name,value);},removeAttribute(name){attrs.delete(name);},
    };
  };
  const video=Object.assign(element(),{paused:true,ended:false,muted:false,duration:43.5,currentTime:0,dataset:{videoSrc:'./assets/videos/bridge-intro.mp4'},loads:0,plays:0});
  Object.defineProperty(video,'src',{get(){return this.getAttribute('src');},set(value){this.setAttribute('src',value);}});
  video.load=()=>video.loads++;
  video.play=()=>{video.plays++;if(reject)return Promise.reject(new Error('NotAllowedError'));video.paused=false;video.emit('play');return Promise.resolve();};
  video.pause=()=>{video.paused=true;video.emit('pause');};
  const toggle=element(),sound=element(),soundLabel=element(),seek=element(),time=element(),error=element();
  const elements={'video':video,'[data-video-toggle]':toggle,'[data-video-sound]':sound,'[data-video-sound-label]':soundLabel,'[data-video-seek]':seek,'[data-video-time]':time,'[data-video-error]':error};
  const panel=Object.assign(element(),{querySelector:selector=>elements[selector]});
  const root={querySelectorAll:()=>[panel]};const doc=Object.assign(element(),{hidden:false});let observer;
  const win={IntersectionObserver:class{constructor(callback){this.callback=callback;observer=this;}observe(){}disconnect(){this.disconnected=true;}}};
  const controller=initProjectVideos(root,{window:win,document:doc});controller.refresh();
  return{controller,video,toggle,sound,soundLabel,seek,time,error,panel,doc,observer:()=>observer,
    visible(value){observer.callback([{target:panel,isIntersecting:value,intersectionRatio:value?.8:0}]);},
    async settle(){await Promise.resolve();await Promise.resolve();await Promise.resolve();},
  };
}

test('a film starts muted only on reaching its result section and pauses outside it',async()=>{
  const s=surface();assert.equal(s.video.muted,true);assert.equal(s.video.src,null);assert.equal(s.video.plays,0);
  s.visible(true);await s.settle();assert.equal(s.video.src,'./assets/videos/bridge-intro.mp4');assert.equal(s.video.paused,false);assert.equal(s.video.loads,1);
  s.visible(false);assert.equal(s.video.paused,true);
  s.visible(true);await s.settle();assert.equal(s.video.paused,false);assert.equal(s.video.loads,1);
});

test('a deliberate pause stays paused across scrolling and tab switches',async()=>{
  const s=surface();s.visible(true);await s.settle();s.toggle.emit('click');assert.equal(s.video.paused,true);
  s.visible(false);s.visible(true);s.doc.hidden=true;s.doc.emit('visibilitychange');s.doc.hidden=false;s.doc.emit('visibilitychange');
  assert.equal(s.video.plays,1);s.toggle.emit('click');await s.settle();assert.equal(s.video.paused,false);
  s.doc.hidden=true;s.doc.emit('visibilitychange');assert.equal(s.video.paused,true);
});

test('sound and seek controls reflect the original media timeline',async()=>{
  const s=surface();s.visible(true);await s.settle();s.sound.emit('click');assert.equal(s.video.muted,false);assert.equal(s.sound.getAttribute('aria-pressed'),'true');assert.equal(s.soundLabel.textContent,'소리 끄기');
  s.sound.emit('click');assert.equal(s.video.muted,true);
  s.seek.value='500';s.seek.emit('input');assert.equal(s.video.currentTime,21.75);assert.equal(s.time.textContent,'0:21 / 0:43');assert.equal(s.seek.getAttribute('aria-valuetext'),'0:21 / 0:43');
  s.video.duration=NaN;s.video.emit('durationchange');assert.equal(s.seek.disabled,true);
});

test('routing away stops playback, unloads the film and removes its controls',async()=>{
  const s=surface();s.visible(true);await s.settle();s.controller.reset();assert.equal(s.video.paused,true);assert.equal(s.video.src,null);assert.equal(s.observer().disconnected,true);
  const plays=s.video.plays;s.toggle.emit('click');s.doc.emit('visibilitychange');assert.equal(s.video.plays,plays);
});

test('blocked autoplay leaves an available play button and late promises cannot restart a departed film',async()=>{
  const s=surface({reject:true});s.visible(true);await s.settle();assert.equal(s.video.paused,true);assert.equal(s.toggle.getAttribute('aria-label'),'소개 영상 재생');
  const r=surface();r.visible(true);r.controller.reset();await r.settle();assert.equal(r.video.paused,true);
});

test('completed films replay from the beginning on request and time labels remain stable',async()=>{
  const s=surface();s.visible(true);await s.settle();s.video.currentTime=43.5;s.video.ended=true;s.video.paused=true;s.toggle.emit('click');await s.settle();assert.equal(s.video.currentTime,0);
  assert.equal(videoTimeLabel(Infinity),'0:00');assert.equal(videoTimeLabel(-3),'0:00');assert.equal(videoTimeLabel(75.9),'1:15');
});
