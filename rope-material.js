export const ROPE_TEXTURE_LENGTH=512;
// A curved ribbon carries the actual fibers sampled from the supplied rope photo.
// Geometry moves with the strand; its texture never acts as a reveal mask.
export function sampleRopeCurve(points, subdivisions=8) {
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
  const vertex=(p,side)=>[2*(p.x+p.nx*radius*side)/2172-1,1-2*(p.y+p.ny*radius*side)/724,p.s/ROPE_TEXTURE_LENGTH,(side+1)/2];
  // Narrow surface bands prevent a whole-width triangle from shearing the weave in bends.
  for(let i=0;i<samples.length-1;i++){
    const a=samples[i],b=samples[i+1];if(a.anchor<start||b.anchor>end+.00001)continue;
    for(let band=0;band<4;band++){
      const left=-1+band*.5,right=left+.5;
      vertices.push(...vertex(a,left),...vertex(a,right),...vertex(b,left),...vertex(b,left),...vertex(a,right),...vertex(b,right));
    }
  }return new Float32Array(vertices);
}

function curveFrame(samples,i,t){
  const a=samples[i],b=samples[i+1];let nx=a.nx+(b.nx-a.nx)*t,ny=a.ny+(b.ny-a.ny)*t;
  const l=Math.hypot(nx,ny)||1;nx/=l;ny/=l;
  return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,nx,ny};
}
function smooth(a,b,x){const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);}
export function createPhotographicAtlas(photo,reference){
  const source=document.createElement('canvas');source.width=2172;source.height=724;
  const ctx=source.getContext('2d',{willReadFrequently:true});ctx.drawImage(photo,0,0);
  const pixels=ctx.getImageData(0,0,2172,724).data;
  function pixel(x,y){
    x=Math.max(0,Math.min(2171,x));y=Math.max(0,Math.min(723,y));const ix=Math.floor(x),iy=Math.floor(y),tx=x-ix,ty=y-iy;
    return [0,1,2,3].map(k=>{const get=(dx,dy)=>pixels[(Math.min(723,iy+dy)*2172+Math.min(2171,ix+dx))*4+k];return (get(0,0)*(1-tx)+get(1,0)*tx)*(1-ty)+(get(0,1)*(1-tx)+get(1,1)*tx)*ty;});
  }
  function atArc(arc){
    let i=0;while(i<reference.length-2&&reference[i+1].s<arc)i++;
    const t=(arc-reference[i].s)/(reference[i+1].s-reference[i].s||1);return curveFrame(reference,i,t);
  }
  const profile=Array.from({length:128},(_,y)=>{
    const offset=y-63.5;let sum=0;
    for(const arc of [500,580,660,740,820,900,980]){const f=atArc(arc);sum+=pixel(f.x+f.nx*offset,f.y+f.ny*offset)[3];}
    return sum/7;
  });
  const atlas=document.createElement('canvas');atlas.width=1024;atlas.height=128;
  const out=atlas.getContext('2d').createImageData(1024,128);
  // A true 512-source-pixel period keeps the photographed weave at its native scale.
  // Overlap the exposed ends once when preparing the texture, never during motion.
  for(let x=0;x<1024;x++){
    const u=x/1023*ROPE_TEXTURE_LENGTH,first=atArc(430+u),wrap=atArc(430+u+ROPE_TEXTURE_LENGTH),seam=smooth(0,128,u);
    for(let y=0;y<128;y++){
      const offset=y-63.5;
      const sample=f=>{
        const color=pixel(f.x+f.nx*offset,f.y+f.ny*offset);
        if(color[3]<8){const inner=Math.max(-28,Math.min(28,offset));return pixel(f.x+f.nx*inner,f.y+f.ny*inner);}
        return color;
      };
      const a=sample(first),b=u<128?sample(wrap):a,k=(y*1024+x)*4;
      for(let c=0;c<3;c++)out.data[k+c]=u<128?b[c]*(1-seam)+a[c]*seam:a[c];
      out.data[k+3]=(profile[y]+profile[127-y])/2;
    }
  }
  atlas.getContext('2d').putImageData(out,0,0);return atlas;
}

export function createRopeMaterial(canvas, photo, poseAt, preparedAtlas = null) {
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'});
  if(!gl)throw new Error('Textured rope canvas unavailable');
  const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error('Rope shader unavailable');return s;};
  const vertex='attribute vec2 position;attribute vec2 uv;varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position,0.,1.);}';
  const program=fragment=>{const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,fragment));gl.bindAttribLocation(p,0,'position');gl.bindAttribLocation(p,1,'uv');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('Rope material unavailable');return p;};
  const ribbon=program('precision highp float;varying vec2 vUv;uniform sampler2D fibers;uniform float opacity;uniform float extent;uniform float ropeLength;uniform float textureFeed;void main(){vec4 c=texture2D(fibers,vec2(vUv.x+textureFeed/512.,vUv.y));float distance=vUv.x*512.;float head=1.-smoothstep(extent-40.,extent,distance);float caps=smoothstep(0.,300.,distance)*smoothstep(0.,250.,ropeLength-distance);float a=c.a*opacity*head*caps;gl_FragColor=vec4(c.rgb*a,a);}');
  // Fibers keep their photographed scale while rope is fed through the changing loop.
  const composite=program('precision highp float;varying vec2 vUv;uniform sampler2D moving;uniform sampler2D original;void main(){vec4 main=texture2D(moving,vec2(vUv.x,1.-vUv.y));vec4 guide=texture2D(original,vUv);guide.rgb*=guide.a;guide*=.13;gl_FragColor=main+guide*(1.-main.a);}');
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  for(const [loc,offset] of [[0,0],[1,8]]){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,16,offset);}
  const texture=(image,repeat=false)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);if(image)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);if(repeat){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);const ext=gl.getExtension('EXT_texture_filter_anisotropic');if(ext)gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));}return t;};
  const full=texture(photo),fibers=texture(preparedAtlas || createPhotographicAtlas(photo,sampleRopeCurve(poseAt(1).points)),true),moving=texture(null),framebuffer=gl.createFramebuffer();
  const opacity=gl.getUniformLocation(ribbon,'opacity'),extent=gl.getUniformLocation(ribbon,'extent'),ropeLength=gl.getUniformLocation(ribbon,'ropeLength'),textureFeed=gl.getUniformLocation(ribbon,'textureFeed');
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
    const pose=poseAt(value),samples=sampleRopeCurve(pose.points),head=pose.revealExtent*(samples.length-1),i=Math.min(samples.length-2,Math.floor(head)),fraction=head-i;gl.uniform1f(extent,samples[i].s+(samples[i+1].s-samples[i].s)*fraction);gl.uniform1f(ropeLength,samples.at(-1).s);gl.uniform1f(textureFeed,pose.textureFeed||0);
    draw(ropeRibbon(samples),1);
    draw(ropeRibbon(samples,32,48),pose.loopOver*(1-pose.tailOver));
    draw(ropeRibbon(samples,80,104),pose.tailOver);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.BLEND);gl.useProgram(composite);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,moving);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,full);
    gl.bufferData(gl.ARRAY_BUFFER,quad,gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,6);
    canvas.dataset.progress=String(value);
  }
  return {render,resize(){last=-1;},cancel(){}};
}
