// A curved ribbon carries the actual fibers sampled from the supplied rope photo.
// Geometry moves with the strand; its texture never acts as a reveal mask.
export function sampleRopeCurve(points, subdivisions=4) {
  const samples=[];let arc=0,previous;
  for(let i=0;i<points.length-1;i++){
    const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];
    for(let j=0;j<subdivisions+(i===points.length-2?1:0);j++){
      const t=j/subdivisions,t2=t*t,t3=t2*t;
      const pos=[0,1].map(k=>.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t2+(-a[k]+3*b[k]-3*c[k]+d[k])*t3));
      const tangent=[0,1].map(k=>.5*((-a[k]+c[k])+2*(2*a[k]-5*b[k]+4*c[k]-d[k])*t+3*(-a[k]+3*b[k]-3*c[k]+d[k])*t2));
      const length=Math.hypot(...tangent)||1;
      if(previous)arc+=Math.hypot(pos[0]-previous[0],pos[1]-previous[1]);
      samples.push({x:pos[0],y:pos[1],nx:-tangent[1]/length,ny:tangent[0]/length,s:arc,anchor:i+t});previous=pos;
    }
  }
  return samples;
}

export function ropeRibbon(samples, start=0, end=Infinity, radius=64) {
  const vertices=[];
  const vertex=(p,side)=>[2*(p.x+p.nx*radius*side)/2172-1,1-2*(p.y+p.ny*radius*side)/724,p.s/640,(side+1)/2];
  for(let i=0;i<samples.length-1;i++){
    const a=samples[i],b=samples[i+1];if(a.anchor<start||b.anchor>end+.00001)continue;
    vertices.push(...vertex(a,-1),...vertex(a,1),...vertex(b,-1),...vertex(b,-1),...vertex(a,1),...vertex(b,1));
  }
  return new Float32Array(vertices);
}

function originalMaterial(photo) {
  const surface=document.createElement('canvas');surface.width=2172;surface.height=724;
  const ctx=surface.getContext('2d',{willReadFrequently:true});ctx.drawImage(photo,0,0);
  const image=ctx.getImageData(0,0,2172,724).data;
  const controls=[[[40,625],[290,615],[373,545],[450,465]],[[450,465],[530,374],[550,323],[635,291]],[[635,291],[735,234],[830,240],[900,272]],[[900,272],[1000,309],[1100,360],[1195,350]]];
  const centers=[];
  for(const [a,b,c,d] of controls)for(let i=0;i<400;i++){
    const t=i/400,u=1-t;
    const p=[0,1].map(k=>u*u*u*a[k]+3*u*u*t*b[k]+3*u*t*t*c[k]+t*t*t*d[k]);
    const v=[0,1].map(k=>3*u*u*(b[k]-a[k])+6*u*t*(c[k]-b[k])+3*t*t*(d[k]-c[k]));
    const l=Math.hypot(...v);centers.push({x:p[0],y:p[1],nx:-v[1]/l,ny:v[0]/l});
  }
  const out=ctx.createImageData(512,128);
  for(let x=0;x<512;x++){
    const p=centers[Math.round(570+x/511*760)];
    for(let y=0;y<128;y++){
      const sx=Math.max(0,Math.min(2171,p.x+p.nx*(y-63.5))),sy=Math.max(0,Math.min(723,p.y+p.ny*(y-63.5)));
      const ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy;
      for(let k=0;k<4;k++){
        const get=(dx,dy)=>image[(Math.min(723,iy+dy)*2172+Math.min(2171,ix+dx))*4+k];
        out.data[(y*512+x)*4+k]=(get(0,0)*(1-fx)+get(1,0)*fx)*(1-fy)+(get(0,1)*(1-fx)+get(1,1)*fx)*fy;
      }
    }
  }
  // Crossfade the periodic seam without flattening the photographed fibers.
  const raw=new Uint8ClampedArray(out.data);
  for(let x=0;x<24;x++)for(let y=0;y<128;y++)for(let k=0;k<4;k++){
    const t=(x+24)/48,base=(y*512+x)*4+k,other=(y*512+488+x)*4+k;
    const blend=raw[other]*(1-t)+raw[base]*t;out.data[base]=blend;out.data[other]=blend;
  }
  surface.width=512;surface.height=128;surface.getContext('2d').putImageData(out,0,0);return surface;
}

export function createRopeMaterial(canvas, photo, poseAt) {
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'});
  if(!gl)throw new Error('Textured rope canvas unavailable');
  const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error('Rope shader unavailable');return s;};
  const vertex='attribute vec2 position;attribute vec2 uv;varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position,0.,1.);}';
  const program=fragment=>{const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,fragment));gl.bindAttribLocation(p,0,'position');gl.bindAttribLocation(p,1,'uv');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('Rope material unavailable');return p;};
  const ribbon=program('precision mediump float;varying vec2 vUv;uniform sampler2D fibers;uniform float opacity;uniform float ropeEnd;void main(){vec4 c=texture2D(fibers,vUv);float caps=smoothstep(0.,.11,vUv.x)*smoothstep(0.,.11,ropeEnd-vUv.x);float a=c.a*opacity*caps;gl_FragColor=vec4(c.rgb*a,a);}');
  // At completion this samples the supplied photograph itself, with no geometric approximation.
  const composite=program('precision highp float;varying vec2 vUv;uniform sampler2D moving;uniform sampler2D original;uniform float settle;void main(){vec4 rope=texture2D(moving,vec2(vUv.x,1.-vUv.y));vec4 photo=texture2D(original,vUv);photo.rgb*=photo.a;vec4 main=mix(rope,photo,settle);vec4 guide=photo*.13*(1.-settle);gl_FragColor=main+guide*(1.-main.a);}');
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  for(const [loc,offset] of [[0,0],[1,8]]){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,16,offset);}
  const texture=(image,repeat=false)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);if(image)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);return t;};
  const full=texture(photo),fibers=texture(originalMaterial(photo),true),moving=texture(null),framebuffer=gl.createFramebuffer();
  const opacity=gl.getUniformLocation(ribbon,'opacity'),ropeEnd=gl.getUniformLocation(ribbon,'ropeEnd'),settle=gl.getUniformLocation(composite,'settle');
  gl.useProgram(ribbon);gl.uniform1i(gl.getUniformLocation(ribbon,'fibers'),0);
  gl.useProgram(composite);gl.uniform1i(gl.getUniformLocation(composite,'moving'),0);gl.uniform1i(gl.getUniformLocation(composite,'original'),1);
  gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const quad=new Float32Array([-1,1,0,0,-1,-1,0,1,1,1,1,0,1,1,1,0,-1,-1,0,1,1,-1,1,1]);
  const draw=(data,alpha)=>{if(!data.length||alpha<=0)return;gl.uniform1f(opacity,alpha);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,data.length/4);};
  let last=-1,bufferWidth=0;
  function render(value){
    if(Math.abs(value-last)<.00001||gl.isContextLost())return;last=value;
    const width=Math.min(2172,Math.max(600,Math.round((canvas.clientWidth||1080)*Math.min(window.devicePixelRatio||1,2))));
    if(canvas.width!==width){canvas.width=width;canvas.height=Math.round(width/3);}
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,moving);
    if(bufferWidth!==width){
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,canvas.width,canvas.height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,moving,0);bufferWidth=width;
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('Rope surface unavailable');
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(ribbon);gl.enable(gl.BLEND);gl.bindTexture(gl.TEXTURE_2D,fibers);
    const pose=poseAt(value),samples=sampleRopeCurve(pose.points);gl.uniform1f(ropeEnd,samples.at(-1).s/640);
    draw(ropeRibbon(samples),1);
    draw(ropeRibbon(samples,32,48),pose.loopOver*(1-pose.tailOver));
    draw(ropeRibbon(samples,80,104),pose.tailOver);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.BLEND);gl.useProgram(composite);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,moving);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,full);
    gl.uniform1f(settle,pose.photoBlend);gl.bufferData(gl.ARRAY_BUFFER,quad,gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,6);
    canvas.dataset.progress=String(value);
  }
  return {render,resize(){last=-1;},cancel(){}};
}
