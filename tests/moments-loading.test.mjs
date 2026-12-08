import test from 'node:test';
import assert from 'node:assert/strict';
import {access, stat} from 'node:fs/promises';
import {momentsData, prepareMomentImages, revealMomentPhotos} from '../moments.js';

const deferred = () => {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return {promise, resolve, reject, image:{decode:() => promise}};
};

test('photos stay gated until the slowest image finishes decoding', async () => {
  const images = [deferred(), deferred(), deferred()];
  let ready = false;
  const preparation = prepareMomentImages(images.map(image => image.image)).then(() => { ready = true; });
  images[2].resolve(); images[0].resolve();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(ready, false);
  images[1].resolve();
  await preparation;
  assert.equal(ready, true);
});

test('one failed image prevents partial reveal and preparation can be retried', async () => {
  const failed = deferred(), slow = deferred();
  let settled = false;
  const preparation = prepareMomentImages([failed.image, slow.image]);
  const failure = assert.rejects(preparation, /Photo preparation failed/).then(() => { settled = true; });
  failed.reject(new Error('network error'));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(settled, false);
  slow.resolve();
  await failure;
  failed.image.decode = () => Promise.resolve();
  await prepareMomentImages([failed.image, slow.image]);
});

test('every story has a proportional gallery preview and original, with a lighter initial gallery', async () => {
  let thumbnailBytes = 0, originalBytes = 0;
  for (const item of momentsData) {
    const thumbnail = new URL(`../assets/optimized/moments/gallery/${item.id}.webp`, import.meta.url);
    const original = new URL(`../assets/optimized/${item.image}.webp`, import.meta.url);
    await access(thumbnail); await access(original);
    thumbnailBytes += (await stat(thumbnail)).size;
    originalBytes += (await stat(original)).size;
  }
  assert.equal(new Set(momentsData.map(item => item.id)).size, momentsData.length);
  assert(thumbnailBytes < originalBytes * .5);
});


test('photos reveal in visual left-to-right order within a short total duration', () => {
  const calls=[];
  const make=(id,left)=>({getBoundingClientRect:()=>({left,top:0}),animate(frames,options){calls.push({id,frames,options});return {finished:Promise.resolve()};}});
  const buttons=[make('right',800),make('left',20),make('crossing',400)];
  assert.equal(revealMomentPhotos(buttons).length,3);
  assert.deepEqual(calls.map(call=>call.id),['left','crossing','right']);
  assert.deepEqual(calls.map(call=>call.options.delay),[0,22,44]);
  assert(calls.every(call=>call.options.fill==='backwards'));
  assert(calls.every(call=>call.options.duration===420));
  assert(420+5*22<600, 'The visible first row and following images enter promptly');
  calls.length=0;assert.deepEqual(revealMomentPhotos(buttons,{reduced:true}),[]);assert.equal(calls.length,0);
});
