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
  const vertex=(p,side)=>[2*(p.x+p.nx*radius*side)/2172-1,1-2*(p.y+p.ny*radius*side)/724,p.anchor/samples.at(-1).anchor,(side+1)/2];
  for(let i=0;i<samples.length-1;i++){
    const a=samples[i],b=samples[i+1];if(a.anchor<start||b.anchor>end+.00001)continue;
    vertices.push(...vertex(a,-1),...vertex(a,1),...vertex(b,-1),...vertex(b,-1),...vertex(a,1),...vertex(b,1));
  }
  return new Float32Array(vertices);
}

// Every visible patch keeps its original photograph UVs. Only its position and
// local frame move, so width, color and fiber detail never switch at completion.
function projectToCurve(x,y,samples,group=-1){
  let best=null;
  for(let i=0;i<samples.length-1;i++){
    const a=samples[i],b=samples[i+1],g=a.anchor<32?0:a.anchor<48?1:a.anchor<80?2:3;
    if(group>=0&&g!==group)continue;
    const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));
    const px=a.x+t*dx,py=a.y+t*dy,d=(x-px)**2+(y-py)**2;
    if(!best||d<best.d)best={i,t,x:px,y:py,d,group:g};
  }return best;
}
function photoOwner(x,y,samples){
  const nearest=projectToCurve(x,y,samples);
  // The outgoing tail lies over the loop; the round outer loop lies over its entry.
  if(nearest.d<36*36)for(const g of [3,2,1,0]){
    const candidate=projectToCurve(x,y,samples,g);
    if(candidate&&candidate.d<36*36)return candidate;
  }
  return nearest;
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
  const pixels=ctx.getImageData(0,0,2172,724).data,cell=6,cols=Math.ceil(2172/cell),rows=Math.ceil(724/cell),owners=new Uint8Array(cols*rows).fill(255);
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    const sx=Math.min(2171,x*cell+3),sy=Math.min(723,y*cell+3);
    if(pixels[(sy*2172+sx)*4+3]>1)owners[y*cols+x]=photoOwner(sx,sy,reference).group;
  }
  function weight(x,y,g){
    const fx=x/cell-.5,fy=y/cell-.5,ix=Math.floor(fx),iy=Math.floor(fy),tx=fx-ix,ty=fy-iy;
    const own=(dx,dy)=>owners[Math.max(0,Math.min(rows-1,iy+dy))*cols+Math.max(0,Math.min(cols-1,ix+dx))]===g?1:0;
    return (own(0,0)*(1-tx)+own(1,0)*tx)*(1-ty)+(own(0,1)*(1-tx)+own(1,1)*tx)*ty;
  }
  function pixel(x,y){
    x=Math.max(0,Math.min(2171,x));y=Math.max(0,Math.min(723,y));
    const ix=Math.floor(x),iy=Math.floor(y),tx=x-ix,ty=y-iy;
    return [0,1,2,3].map(k=>{
      const get=(dx,dy)=>pixels[(Math.min(723,iy+dy)*2172+Math.min(2171,ix+dx))*4+k];
      return (get(0,0)*(1-tx)+get(1,0)*tx)*(1-ty)+(get(0,1)*(1-tx)+get(1,1)*tx)*ty;
    });
  }
  const group=p=>p.anchor<32?0:p.anchor<48?1:p.anchor<80?2:3;
  const scores=reference.map(p=>{
    const g=group(p);let distance=Infinity;
    for(let other=0;other<4;other++)if(other!==g)distance=Math.min(distance,projectToCurve(p.x,p.y,reference,other).d);
    return photoOwner(p.x,p.y,reference).group===g?distance:0;
  });
  const clean=reference.map((p,i)=>{
    let best=i,bestCost=Infinity;
    reference.forEach((q,j)=>{if(group(q)!==group(p)||scores[j]<35*35)return;const cost=Math.abs(q.s-p.s)+Math.max(0,90-Math.sqrt(scores[j]))*12;if(cost<bestCost){best=j;bestCost=cost;}});
    return reference[best];
  });
  const atlas=document.createElement('canvas');atlas.width=4096;atlas.height=128;
  const out=atlas.getContext('2d').createImageData(4096,128),total=reference.at(-1).s;
  // Measure the native cross-section on exposed source fibers, away from crossings.
  // This removes baked overlap silhouettes while retaining the original rope width.
  const nativeProfile=Array.from({length:128},(_,y)=>{
    const offset=y-63.5;let alpha=0;
    for(const index of [56,64,72,80,88,96,104]){const q=reference[index];alpha+=pixel(q.x+q.nx*offset,q.y+q.ny*offset)[3];}
    return alpha/7;
  });
  const profile=nativeProfile.map((a,y)=>(a+nativeProfile[127-y])/2);
  for(let x=0;x<4096;x++){
    const index=x/4095*(reference.length-1),i=Math.min(reference.length-2,Math.floor(index)),t=index-i,f=curveFrame(reference,i,t),g=group(reference[Math.round(index)]),c=clean[Math.round(index)];
    const arc=reference[i].s+(reference[i+1].s-reference[i].s)*t,cap=smooth(0,300,arc)*smooth(0,250,total-arc);
    for(let y=0;y<128;y++){
      const offset=y-63.5,sx=f.x+f.nx*offset,sy=f.y+f.ny*offset,cx=c.x+c.nx*offset,cy=c.y+c.ny*offset;
      const raw=pixel(sx,sy),local=pixel(cx,cy),w=weight(sx,sy,g),backOwner=weight(cx,cy,g);
      const basis=reference[56+Math.floor((arc%520)/520*48)],basisPixel=pixel(basis.x+basis.nx*offset,basis.y+basis.ny*offset);
      const back=local[3]*backOwner>160?local:basisPixel;
      const a=raw[3]*w,b=back[3]*(1-w),alpha=a+b,k=(y*4096+x)*4;
      for(let channel=0;channel<3;channel++)out.data[k+channel]=alpha?(raw[channel]*a+back[channel]*b)/alpha:0;
      out.data[k+3]=profile[y]*cap;
    }
  }
  atlas.getContext('2d').putImageData(out,0,0);return atlas;
}

export function createRopeMaterial(canvas, photo, poseAt) {
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'});
  if(!gl)throw new Error('Textured rope canvas unavailable');
  const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error('Rope shader unavailable');return s;};
  const vertex='attribute vec2 position;attribute vec2 uv;varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position,0.,1.);}';
  const program=fragment=>{const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,fragment));gl.bindAttribLocation(p,0,'position');gl.bindAttribLocation(p,1,'uv');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('Rope material unavailable');return p;};
  const ribbon=program('precision highp float;varying vec2 vUv;uniform sampler2D fibers;uniform float opacity;uniform float extent;void main(){vec4 c=texture2D(fibers,vUv);float head=1.-smoothstep(extent-.012,extent,vUv.x);float a=c.a*opacity*head;gl_FragColor=vec4(c.rgb*a,a);}');
  // The same photographed fibers stay on the same material points at every frame.
  const composite=program('precision highp float;varying vec2 vUv;uniform sampler2D moving;uniform sampler2D original;void main(){vec4 main=texture2D(moving,vec2(vUv.x,1.-vUv.y));vec4 guide=texture2D(original,vUv);guide.rgb*=guide.a;guide*=.13;gl_FragColor=main+guide*(1.-main.a);}');
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  for(const [loc,offset] of [[0,0],[1,8]]){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,16,offset);}
  const texture=image=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);if(image)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);return t;};
  const full=texture(photo),fibers=texture(createPhotographicAtlas(photo,sampleRopeCurve(poseAt(1).points))),moving=texture(null),framebuffer=gl.createFramebuffer();
  const opacity=gl.getUniformLocation(ribbon,'opacity'),extent=gl.getUniformLocation(ribbon,'extent');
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
    const pose=poseAt(value),samples=sampleRopeCurve(pose.points);gl.uniform1f(extent,pose.revealExtent);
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
