import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, access} from 'node:fs/promises';
import {profileRecords, createProfileRecordController} from '../profile-records.js';

function fixture(onOpen = () => {}) {
  const doc = {activeElement:null};
  const element = () => ({
    dataset:{}, attrs:{}, handlers:{},
    setAttribute(key,value) { this.attrs[key]=value; },
    getAttribute(key) { return this.attrs[key]; },
    addEventListener(type,fn) { this.handlers[type]=fn; },
  });
  const root=element(), toggle=element(), panel=element(), link=element();
  root.contains=el => [root,toggle,panel,link].includes(el);
  toggle.focus=() => { doc.activeElement=toggle; toggle.handlers.focus(); };
  const controller=createProfileRecordController(root,toggle,panel,doc,onOpen);
  return {root,toggle,panel,link,doc,controller};
}

test('each award and activity has its own evidence, and every photo actually exists', async () => {
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
  const ids=[...html.matchAll(/data-profile-record="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids.length,11);
  assert.deepEqual(ids.sort(),Object.keys(profileRecords).sort());
  for (const id of ids) {
    const record=profileRecords[id];
    assert(record.description && record.skills.length);
    if (record.image) {
      assert(record.alt);
      await access(new URL('../'+record.image,import.meta.url));
    }
  }
  for (const id of ['activity-admissions','activity-esg','activity-club','activity-mentoring','activity-festival']) {
    assert.equal(profileRecords[id].image,undefined,'Do not invent photos for undocumented activities');
  }
});

test('hover reveals a row, allows movement into its content and closes when leaving', () => {
  const f=fixture();
  assert.equal(f.panel.inert,true);
  f.toggle.handlers.pointerenter({pointerType:'mouse'});
  assert.equal(f.toggle.attrs['aria-expanded'],'true');
  assert.equal(f.panel.attrs['aria-hidden'],'false');
  assert.equal(f.panel.inert,false);
  f.root.handlers.pointerleave();
  assert.equal(f.toggle.attrs['aria-expanded'],'false');
  assert.equal(f.panel.inert,true);
});

test('touch and clicks keep an opened card available until closed explicitly or outside', () => {
  const f=fixture();
  f.toggle.handlers.pointerenter({pointerType:'touch'});
  assert.equal(f.toggle.attrs['aria-expanded'],'false');
  f.toggle.handlers.click();
  f.root.handlers.pointerleave();
  assert.equal(f.toggle.attrs['aria-expanded'],'true');
  f.toggle.handlers.click();
  assert.equal(f.toggle.attrs['aria-expanded'],'false');
  f.toggle.handlers.click();
  f.controller.close();
  assert.equal(f.panel.inert,true);
});

test('keyboard focus exposes evidence, preserves link traversal, and Escape closes without reopening', () => {
  const f=fixture();
  f.toggle.focus();
  assert.equal(f.toggle.attrs['aria-expanded'],'true');
  f.root.handlers.focusout({relatedTarget:f.link});
  assert.equal(f.toggle.attrs['aria-expanded'],'true');
  let prevented=false;
  f.root.handlers.keydown({key:'Escape',preventDefault(){prevented=true;}});
  assert(prevented);
  assert.equal(f.doc.activeElement,f.toggle);
  assert.equal(f.toggle.attrs['aria-expanded'],'false');
  f.toggle.handlers.pointerenter({pointerType:'mouse'});
  assert.equal(f.toggle.attrs['aria-expanded'],'false');
  f.root.handlers.focusout({relatedTarget:null});
  f.toggle.focus();
  assert.equal(f.toggle.attrs['aria-expanded'],'true');
});

test('opening another card can close the previous card and revoke access to hidden links', () => {
  const first=fixture();
  const second=fixture(()=>first.controller.close());
  first.toggle.handlers.click();
  second.toggle.handlers.pointerenter({pointerType:'mouse'});
  assert.equal(first.panel.inert,true);
  assert.equal(first.toggle.attrs['aria-expanded'],'false');
  assert.equal(second.panel.inert,false);
});
