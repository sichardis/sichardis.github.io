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

// The same photograph and path map, scrubbed on the GPU for responsive scrolling.
// A 2D canvas remains available on devices without WebGL.
export function createScrollPhotoRope(canvas, photoUrl, timelineUrl, initialProgress=.32) {
  const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false,powerPreference:'low-power'});
  if(!gl){
    const fallback=createPhotoRope(canvas,photoUrl,timelineUrl);
    const ready=fallback.ready.then(()=>fallback.render(initialProgress));
    return {...fallback,ready};
  }
  let progress=clamp01(initialProgress),prepared=false,last=-1;
  const photo=new Image(),timeline=new Image();photo.src=photoUrl;timeline.src=timelineUrl;
  function shader(type,source){
    const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error('Rope shader unavailable');
    return shader;
  }
  const vertex=shader(gl.VERTEX_SHADER,'attribute vec2 position; attribute vec2 uv; varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position,0.0,1.0);}');
  const fragment=shader(gl.FRAGMENT_SHADER,`precision highp float;
    varying vec2 vUv; uniform sampler2D photo; uniform sampler2D timeline; uniform float progress;
    void main(){
      vec4 color=texture2D(photo,vUv);vec2 encoded=texture2D(timeline,vUv).rg;
      float arrival=(encoded.r*65280.0+encoded.g*255.0)/65535.0;
      float visible=smoothstep(arrival,arrival+0.045,progress);
      gl_FragColor=vec4(color.rgb,color.a*visible);
    }`);
  const program=gl.createProgram();gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Rope program unavailable');
  gl.useProgram(program);
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,0,1,1,-1,1,1,-1,1,0,0,-1,1,0,0,1,-1,1,1,1,1,1,0]),gl.STATIC_DRAW);
  for(const [name,offset] of [['position',0],['uv',8]]){
    const location=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,2,gl.FLOAT,false,16,offset);
  }
  const progressUniform=gl.getUniformLocation(program,'progress');
  const textures=[gl.createTexture(),gl.createTexture()];
  function upload(){
    [photo,timeline].forEach((image,index)=>{
      gl.activeTexture(gl.TEXTURE0+index);gl.bindTexture(gl.TEXTURE_2D,textures[index]);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      const filter=index?gl.NEAREST:gl.LINEAR;
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      gl.uniform1i(gl.getUniformLocation(program,index?'timeline':'photo'),index);
    });
  }
  function render(value){
    progress=clamp01(value);
    if(!prepared||Math.abs(progress-last)<.00005||gl.isContextLost())return;
    gl.uniform1f(progressUniform,progress);gl.drawArrays(gl.TRIANGLES,0,6);
    last=progress;canvas.dataset.progress=progress.toFixed(4);
  }
  function resize(){
    if(!canvas.clientWidth)return;
    const width=Math.min(2172,Math.max(600,Math.round(canvas.clientWidth*Math.min(devicePixelRatio||1,2))));
    if(canvas.width!==width){canvas.width=width;canvas.height=Math.round(width/3);}
    gl.viewport(0,0,canvas.width,canvas.height);last=-1;render(progress);
  }
  const ready=Promise.all([photo.decode(),timeline.decode()]).then(()=>{
    upload();prepared=true;resize();render(progress);canvas.hidden=false;
    canvas.parentElement.querySelector('[data-rope-fallback]')?.setAttribute('hidden','');
    new ResizeObserver(resize).observe(canvas);
  });
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();canvas.hidden=true;
    canvas.parentElement.querySelector('[data-rope-fallback]')?.removeAttribute('hidden');
  });
  return {ready,render,cancel(){}};
}
