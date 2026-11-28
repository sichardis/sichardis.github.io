// Original photographic pixels, revealed in path order. No final-image replacement.
const clamp01 = value => Math.max(0, Math.min(1, value));

export function revealPhotoPixels(photo, times, progress, output, width = times.length, work = null) {
  const count = times.length;
  const height = count / width;
  const mask = work?.mask || new Float32Array(count);
  const horizontal = work?.horizontal || new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const t = clamp01((progress - times[i]) / .045);
    const main = t*t*(3-2*t);
    mask[i] = main;
  }
  // Smooth the single reveal boundary at a consistent visual width. Only
  // opacity is filtered; the original photographic color is never blurred.
  const radius=Math.max(1,Math.round(width/180));
  const divisor=radius*2+1;
  for(let pass=0;pass<3;pass++) {
    for(let y=0;y<height;y++) {
      const row=y*width;let sum=0;
      for(let k=-radius;k<=radius;k++) sum+=mask[row+Math.max(0,Math.min(width-1,k))];
      for(let x=0;x<width;x++) {
        horizontal[row+x]=sum/divisor;
        sum+=mask[row+Math.min(width-1,x+radius+1)]-mask[row+Math.max(0,x-radius)];
      }
    }
    for(let x=0;x<width;x++) {
      let sum=0;
      for(let k=-radius;k<=radius;k++) sum+=horizontal[Math.max(0,Math.min(height-1,k))*width+x];
      for(let y=0;y<height;y++) {
        mask[y*width+x]=sum/divisor;
        sum+=horizontal[Math.min(height-1,y+radius+1)*width+x]-horizontal[Math.max(0,y-radius)*width+x];
      }
    }
  }
  output.set(photo);
  for(let i=0;i<count;i++) output[i*4+3]=photo[i*4+3]*clamp01(mask[i]);

}

export function createPhotoRope(canvas, photoUrl, timelineUrl) {
  const photo = new Image();
  const timeline = new Image();
  photo.src = photoUrl;
  timeline.src = timelineUrl;
  let prepared;
  let progress = 1;
  let frame = 0;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Photographic rope canvas unavailable');
  function surface(width, height) {
    const element = document.createElement('canvas');
    element.width = width;
    element.height = height;
    return element;
  }
  function prepare() {
    const width = Math.min(2172, Math.max(600, Math.round((canvas.clientWidth || 1080) * Math.min(devicePixelRatio || 1, 2))));
    const height = Math.round(width / 3);
    canvas.width = width;
    canvas.height = height;
    const source = surface(width, height);
    const ctx = source.getContext('2d', {willReadFrequently:true});
    ctx.drawImage(photo, 0, 0, width, height);
    const pixels = ctx.getImageData(0, 0, width, height).data;
    ctx.clearRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(timeline, 0, 0, width, height);
    const map = ctx.getImageData(0, 0, width, height).data;
    const times = new Float32Array(width * height);
    for (let i = 0, p = 0; i < times.length; i++, p += 4) {
      times[i] = ((map[p] << 8) | map[p + 1]) / 65535;
    }
    prepared = {pixels, times, width, work:{mask:new Float32Array(times.length),horizontal:new Float32Array(times.length)}, output:context.createImageData(width, height)};
  }
  function render(value) {
    progress = clamp01(value);
    if (!prepared) return;
    const {pixels,times,width,work,output} = prepared;
    revealPhotoPixels(pixels,times,progress,output.data,width,work);
    context.putImageData(output, 0, 0);
    canvas.dataset.progress = progress.toFixed(4);
  }
  function cancel() { cancelAnimationFrame(frame); frame = 0; }
  function play(duration = 4200) {
    cancel();
    render(0);
    const start = performance.now();
    const tick = now => {
      render((now - start) / duration);
      if (progress < 1) frame = requestAnimationFrame(tick);
      else frame = 0;
    };
    frame = requestAnimationFrame(tick);
  }
  const ready = Promise.all([photo.decode(), timeline.decode()]).then(() => {
    prepare();
    render(1);
    canvas.hidden = false;
    canvas.parentElement.querySelector('[data-rope-fallback]')?.setAttribute('hidden','');
    new ResizeObserver(() => {
      if (!canvas.clientWidth) return;
      const width = Math.min(2172, Math.max(600, Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1,2))));
      if (width !== canvas.width) { prepare(); render(progress); }
    }).observe(canvas);
  });
  return {ready, render, play, cancel};
}
