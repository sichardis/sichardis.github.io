import test from 'node:test';
import assert from 'node:assert/strict';
import {initDocumentMenus} from '../document-menus.js';

function surface(){
  const element=()=>({handlers:new Map(),attributes:{},addEventListener(type,fn){this.handlers.set(type,fn);},setAttribute(name,value){this.attributes[name]=value;},emit(type,event={}){this.handlers.get(type)?.(event);}});
  const root=element(),toggle=element(),popup=element(),link=element(),doc=element();
  root.dataset={};root.contains=target=>[root,toggle,popup,link].includes(target);
  root.querySelector=selector=>selector==='.document-menu-toggle'?toggle:popup;
  doc.querySelectorAll=()=>[root];doc.activeElement=null;
  toggle.focus=()=>{doc.activeElement=toggle;};
  let time=0,serial=0;const timers=new Map();
  initDocumentMenus(doc,{setTimer:(fn,delay)=>{timers.set(++serial,{fn,due:time+delay});return serial;},clearTimer:id=>timers.delete(id)});
  const advance=ms=>{time+=ms;[...timers].forEach(([id,task])=>{if(task.due<=time){timers.delete(id);task.fn();}});};
  return {root,toggle,popup,link,doc,timers,advance};
}

test('pointer exit has a short grace period and returning cancels the pending close',()=>{
  const s=surface();s.root.emit('pointerenter',{pointerType:'mouse'});
  s.root.emit('pointerleave');s.advance(100);assert.equal(s.root.dataset.open,'true');
  s.root.emit('pointerenter',{pointerType:'mouse'});s.advance(200);
  assert.equal(s.root.dataset.open,'true');assert.equal(s.timers.size,0);
  s.root.emit('pointerleave');s.advance(120);
  assert.equal(s.root.dataset.open,'false');assert.equal(s.popup.inert,true);
});

test('outside clicks and Escape close immediately and cancel delayed work',()=>{
  const s=surface();s.root.emit('pointerenter',{pointerType:'mouse'});s.root.emit('pointerleave');
  s.doc.emit('pointerdown',{target:{}});assert.equal(s.root.dataset.open,'false');assert.equal(s.timers.size,0);
  s.toggle.emit('click');let prevented=false;
  s.root.emit('keydown',{key:'Escape',preventDefault(){prevented=true;}});
  assert.equal(prevented,true);assert.equal(s.root.dataset.open,'false');assert.equal(s.doc.activeElement,s.toggle);
});

test('keyboard focus keeps the menu open and closes it when moving outside',()=>{
  const s=surface();s.root.emit('pointerenter',{pointerType:'mouse'});s.root.emit('pointerleave');
  s.doc.activeElement=s.link;s.root.emit('focusin',{target:s.link});s.advance(200);
  assert.equal(s.root.dataset.open,'true');assert.equal(s.timers.size,0);
  s.root.emit('pointerleave');s.advance(200);assert.equal(s.root.dataset.open,'true');
  s.root.emit('focusout',{relatedTarget:{}});assert.equal(s.root.dataset.open,'false');
});

test('touch hover does not open a menu, while its toggle remains available',()=>{
  const s=surface();s.root.emit('pointerenter',{pointerType:'touch'});
  assert.equal(s.root.dataset.open,'false');s.toggle.emit('click');
  assert.equal(s.root.dataset.open,'true');assert.equal(s.toggle.attributes['aria-expanded'],'true');assert.equal(s.popup.inert,false);
});
