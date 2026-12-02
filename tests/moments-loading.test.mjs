import test from 'node:test';
import assert from 'node:assert/strict';
import {access, stat} from 'node:fs/promises';
import {momentsData, prepareMomentImages} from '../moments.js';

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

test('every story has a thumbnail and an original, with a lighter initial gallery', async () => {
  let thumbnailBytes = 0, originalBytes = 0;
  for (const item of momentsData) {
    const thumbnail = new URL(`../assets/optimized/moments/thumbs/${item.id}.webp`, import.meta.url);
    const original = new URL(`../assets/optimized/${item.image}.webp`, import.meta.url);
    await access(thumbnail); await access(original);
    thumbnailBytes += (await stat(thumbnail)).size;
    originalBytes += (await stat(original)).size;
  }
  assert.equal(new Set(momentsData.map(item => item.id)).size, momentsData.length);
  assert(thumbnailBytes < originalBytes * .15);
});
