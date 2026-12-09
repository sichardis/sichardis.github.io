import {createRopeMaterial} from './rope-material.js';
const clamp=n=>Math.max(0,Math.min(1,n));
const ease=n=>n*n*n*(10+n*(-15+6*n));

// Cubic centerline traced from the supplied photograph, including its round loop.
const standing='M40 625 C290 615 373 545 450 465 C530 374 550 323 635 291 C735 234 830 240 900 272 C1000 309 1100 360 1195 350';
const tiedLoop='M1195 350 C1290 350 1370 240 1455 204 C1524 175 1600 227 1592 306 C1584 386 1500 453 1405 449 C1315 445 1228 401 1228 322 C1228 255 1299 212 1359 242';
const tiedTail='M1359 242 C1434 280 1500 311 1594 305 C1710 289 1770 217 1860 161 C1955 101 2020 88 2130 95';
export const originalKnotPath=standing+' '+tiedLoop+' '+tiedTail;
function resample(d,count){
  const n=d.match(/-?\d+(?:\.\d+)?/g).map(Number),samples=[n.slice(0,2)],lengths=[0];let a=samples[0];
  for(let i=2;i<n.length;i+=6){
    const b=n.slice(i,i+2),c=n.slice(i+2,i+4),e=n.slice(i+4,i+6);
    for(let j=1;j<=120;j++){
      const t=j/120,u=1-t,q=[0,1].map(k=>u*u*u*a[k]+3*u*u*t*b[k]+3*u*t*t*c[k]+t*t*t*e[k]);
      lengths.push(lengths.at(-1)+Math.hypot(q[0]-samples.at(-1)[0],q[1]-samples.at(-1)[1]));samples.push(q);
    }a=e;
  }
  let cursor=1;return Array.from({length:count},(_,i)=>{
    const s=lengths.at(-1)*i/(count-1);while(cursor<lengths.length-1&&lengths[cursor]<s)cursor++;
    const f=(s-lengths[cursor-1])/(lengths[cursor]-lengths[cursor-1]||1);
    return [0,1].map(k=>samples[cursor-1][k]+(samples[cursor][k]-samples[cursor-1][k])*f);
  });
}
const assemble=(loop,tail)=>[...resample(standing,33),...resample(loop,49).slice(1),...resample(tail,33).slice(1)];
// Two local smoothing passes remove tiny tangent changes at the traced joins.
// Endpoints remain fixed, and the overall photographed silhouette is preserved.
function roundCenterline(points){
  for(let pass=0;pass<2;pass++)points=points.map((point,i)=>!i||i===points.length-1?point:[0,1].map(k=>(points[i-1][k]+4*point[k]+points[i+1][k])/6));
  return points;
}
const tied=roundCenterline(assemble(tiedLoop,tiedTail));
// Keep the moving strand on the photographed route. A small, local bend at the
// travelling end lets it feed into the loop without opening a second, oversized loop.
const lengths=tied.map((point,i)=>i?Math.hypot(point[0]-tied[i-1][0],point[1]-tied[i-1][1]):0);
for(let i=1;i<lengths.length;i++)lengths[i]+=lengths[i-1];
const totalLength=lengths.at(-1);
function fedPose(p){
  const travel=ease(clamp(p/.94)),headDistance=totalLength*(.02+.98*travel);
  let i=1;while(i<lengths.length-1&&lengths[i]<headDistance)i++;
  const f=(headDistance-lengths[i-1])/(lengths[i]-lengths[i-1]||1);
  const revealExtent=(i-1+f)/(tied.length-1);
  const slack=8*Math.sin(Math.PI*travel);
  const points=tied.map((point,j)=>{
    const before=tied[Math.max(0,j-1)],after=tied[Math.min(tied.length-1,j+1)];
    const dx=after[0]-before[0],dy=after[1]-before[1],size=Math.hypot(dx,dy)||1;
    // The broad bend follows the free end, then settles back onto the same centerline.
    const behind=(lengths[j]-headDistance)/230;
    const offset=slack*Math.exp(-behind*behind)*Math.cos(behind*.8);
    return [point[0]-dy/size*offset,point[1]+dx/size*offset];
  });
  return {points,revealExtent,textureFeed:(totalLength-headDistance)*.12};
}
export function strokePath(points,start=0,end=points.length-1){
  if(!points.length)return '';const n=v=>Number(v.toFixed(3));let d=`M ${n(points[start][0])} ${n(points[start][1])}`;
  for(let i=start;i<end;i++){
    const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],e=points[Math.min(points.length-1,i+2)];
    d+=` C ${n(b[0]+(c[0]-a[0])/6)} ${n(b[1]+(c[1]-a[1])/6)}, ${n(c[0]-(e[0]-b[0])/6)} ${n(c[1]-(e[1]-b[1])/6)}, ${n(c[0])} ${n(c[1])}`;
  }return d;
}
export function knotStrokePose(value){
  const p=clamp(value),pose=fedPose(p),{points,revealExtent,textureFeed}=pose;
  const lastIndex=(points.length-1)*revealExtent,index=Math.floor(lastIndex),f=lastIndex-index;
  const visible=points.slice(0,index+1);
  if(index<points.length-1)visible.push([0,1].map(k=>points[index][k]+(points[index+1][k]-points[index][k])*f));
  const front=(start,end)=>visible.length>start+1?strokePath(visible,start,Math.min(end,visible.length-1)):'';
  return {points,path:strokePath(visible),guide:originalKnotPath,loopFront:front(32,48),tailFront:front(80,104),loopOver:1,tailOver:ease(clamp((lastIndex-80)/8)),tip:visible.at(-1),revealExtent,textureFeed};
}

export function createKnotStroke(artwork){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 2172 724');svg.setAttribute('role','img');
  svg.setAttribute('aria-label','스크롤하면 밧줄이 원본의 곡선을 따라 고리 안으로 이어져 매듭을 완성하는 모습');
  svg.classList.add('hero-rope','identity-knot-stroke');
  svg.innerHTML=`<path class="knot-stroke-guide"/><path class="knot-stroke-live"/><g class="knot-loop-front"><path class="knot-stroke-gap"/><path class="knot-stroke-live"/></g><g class="knot-tail-front"><path class="knot-stroke-gap"/><path class="knot-stroke-live"/></g>`;
  const guide=svg.querySelector('.knot-stroke-guide'),live=svg.querySelector('.knot-stroke-live');
  const loop=svg.querySelector('.knot-loop-front'),tail=svg.querySelector('.knot-tail-front');
  let last=-1,material=null;
  function render(value){
    if(Math.abs(last-value)<.00001)return;
    const pose=knotStrokePose(value);last=value;
    if(material){material.render(value);return;}
    guide.setAttribute('d',pose.guide);live.setAttribute('d',pose.path);
    for(const path of loop.querySelectorAll('path'))path.setAttribute('d',pose.loopFront);
    for(const path of tail.querySelectorAll('path'))path.setAttribute('d',pose.tailFront);
    loop.style.opacity=pose.loopOver*(1-pose.tailOver);tail.style.opacity=pose.tailOver;
    svg.dataset.progress=clamp(value).toFixed(4);
  }
  render(0);artwork.append(svg);
  const canvas=artwork.querySelector('[data-rope-canvas]'),fallback=artwork.querySelector('[data-rope-fallback]');
  canvas.hidden=true;fallback.hidden=true;
  const photo=new Image(),atlas=new Image();photo.src=fallback.src;
  atlas.src='./assets/optimized/identity-rope-atlas-20261209.png';
  const ready=Promise.all([photo.decode(),atlas.decode().catch(()=>null)]).then(([,prepared])=>{
    material=createRopeMaterial(canvas,photo,knotStrokePose,prepared===null?null:atlas);
    canvas.hidden=false;svg.setAttribute('hidden','');material.render(last);
    new ResizeObserver(()=>{if(material){material.resize();material.render(last);}}).observe(artwork);
  }).catch(()=>{
    // Keep the moving vector strand if photography or WebGL is unavailable.
    material=null;canvas.hidden=true;svg.removeAttribute('hidden');
    const progress=last;last=-1;render(progress);
  });
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();material=null;canvas.hidden=true;svg.removeAttribute('hidden');
    const progress=last;last=-1;render(progress);
  });
  return {ready,render,cancel(){}};
}
