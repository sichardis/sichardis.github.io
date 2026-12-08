import {createRopeMaterial} from './rope-material.js';
const clamp=n=>Math.max(0,Math.min(1,n));
const ease=n=>n*n*n*(10+n*(-15+6*n));

// Cubic centerline traced from the supplied photograph, including its round loop.
const standing='M40 625 C290 615 373 545 450 465 C530 374 550 323 635 291 C735 234 830 240 900 272 C1000 309 1100 360 1195 350';
const tiedLoop='M1195 350 C1240 354 1260 352 1290 331 C1340 298 1380 248 1425 217 C1440 205 1453 196 1465 190 C1480 179 1500 178 1515 187 C1570 195 1595 277 1562 345 C1530 400 1465 458 1397 448 C1297 441 1238 400 1242 330 C1240 270 1230 238 1272 228';
const tiedTail='M1272 228 C1290 220 1315 228 1335 241 C1410 279 1500 311 1594 305 C1710 289 1770 217 1860 161 C1955 101 2020 88 2130 95';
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
const tied=assemble(tiedLoop,tiedTail);
const loose=assemble('M1195 350 C1300 355 1440 335 1550 280','M1550 280 C1750 180 1955 101 2130 95');
const open=assemble('M1195 350 C1280 350 1260 100 1430 100 C1575 100 1690 220 1690 350 C1690 480 1575 590 1430 590 C1290 590 1195 490 1195 350','M1195 350 C1195 265 1280 210 1350 240 C1460 285 1590 500 1770 470 C1950 440 2050 370 2130 300');
const through=assemble('M1195 350 C1240 350 1320 145 1460 145 C1600 145 1670 260 1670 365 C1670 490 1540 540 1420 520 C1260 495 1200 410 1220 310','M1220 310 C1230 245 1280 200 1340 235 C1400 270 1500 280 1530 335 C1550 385 1500 425 1450 400 C1400 375 1440 320 1480 300');
const poses=[{at:.22,points:loose},{at:.50,points:open},{at:.73,points:through},{at:.94,points:tied}];
// Monotone Hermite tangents keep velocity continuous between poses, with no overshoot.
function tangent(i,anchor,k){
  if(i===0||i===poses.length-1)return 0;
  const a=poses[i-1],b=poses[i],c=poses[i+1],h0=b.at-a.at,h1=c.at-b.at;
  const d0=(b.points[anchor][k]-a.points[anchor][k])/h0,d1=(c.points[anchor][k]-b.points[anchor][k])/h1;
  if(d0*d1<=0)return 0;
  const w0=2*h1+h0,w1=h1+2*h0;return (w0+w1)/(w0/d0+w1/d1);
}
function blendPose(p){
  if(p>=.94)return tied.map(q=>q.slice());
  const right=poses.findIndex(q=>q.at>=p),left=right-1,a=poses[left],b=poses[right],h=b.at-a.at,t=(p-a.at)/h,t2=t*t,t3=t2*t;
  return a.points.map((point,i)=>point.map((v,k)=>(2*t3-3*t2+1)*v+(t3-2*t2+t)*h*tangent(left,i,k)+(-2*t3+3*t2)*b.points[i][k]+(t3-t2)*h*tangent(right,i,k)));
}
export function strokePath(points,start=0,end=points.length-1){
  if(!points.length)return '';const n=v=>Number(v.toFixed(3));let d=`M ${n(points[start][0])} ${n(points[start][1])}`;
  for(let i=start;i<end;i++){
    const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],e=points[Math.min(points.length-1,i+2)];
    d+=` C ${n(b[0]+(c[0]-a[0])/6)} ${n(b[1]+(c[1]-a[1])/6)}, ${n(c[0]-(e[0]-b[0])/6)} ${n(c[1]-(e[1]-b[1])/6)}, ${n(c[0])} ${n(c[1])}`;
  }return d;
}
export function knotStrokePose(value){
  const p=clamp(value);let points;
  const revealExtent=p<=.22?.035+.965*ease(p/.22):1;
  points=p<=.22?loose.map(q=>q.slice()):blendPose(p);
  const lastIndex=(points.length-1)*revealExtent,index=Math.floor(lastIndex),f=lastIndex-index;
  const visible=points.slice(0,index+1);
  if(index<points.length-1)visible.push([0,1].map(k=>points[index][k]+(points[index+1][k]-points[index][k])*f));
  return {points,path:strokePath(visible),guide:originalKnotPath,loopFront:strokePath(points,32,48),tailFront:strokePath(points,80,104),loopOver:ease(clamp((p-.27)/.18)),tailOver:ease(clamp((p-.72)/.2)),tip:points.at(-1),revealExtent};
}

export function createKnotStroke(artwork){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 2172 724');svg.setAttribute('role','img');
  svg.setAttribute('aria-label','스크롤하면 실이 고리를 만들고, 끝이 고리를 통과한 뒤 조여져 매듭이 되는 모습');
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
  const photo=new Image();photo.src=fallback.src;
  const ready=photo.decode().then(()=>{
    material=createRopeMaterial(canvas,photo,knotStrokePose);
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
