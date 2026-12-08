import {createRopeMaterial} from './rope-material.js';
const clamp=n=>Math.max(0,Math.min(1,n));
const ease=n=>n*n*(3-2*n);
const mix=(a,b,t)=>a.map((p,i)=>p.map((v,j)=>v+(b[i][j]-v)*t));

// Material anchors of one continuous strand. The same anchors move through every pose.
const tied=[[40,625],[450,465],[700,255],[1000,315],[1195,350],[1320,300],[1465,190],[1515,187],[1562,345],[1480,430],[1397,448],[1265,395],[1242,330],[1250,245],[1272,228],[1390,270],[1594,305],[1860,161],[2130,95]];
const open=[[40,625],[450,465],[700,315],[970,340],[1135,365],[1180,205],[1390,90],[1600,120],[1740,300],[1700,500],[1510,570],[1290,500],[1135,365],[1150,620],[1430,645],[1690,580],[1900,480],[2060,390],[2130,300]];
const through=[[40,625],[450,465],[700,255],[1000,315],[1195,350],[1250,240],[1420,130],[1610,160],[1700,330],[1590,520],[1380,540],[1190,430],[1180,310],[1260,180],[1430,195],[1540,300],[1490,390],[1330,335],[1440,270]];
const lengths=[0];
for(let i=1;i<tied.length;i++)lengths.push(lengths[i-1]+Math.hypot(tied[i][0]-tied[i-1][0],tied[i][1]-tied[i-1][1]));
const loose=tied.map((_,i)=>{const u=lengths[i]/lengths.at(-1);return [40+2090*u,625-265*u-42*Math.sin(u*Math.PI*2)];});
const pulled=tied.map(([x,y],i)=>i<4||i>16?[x,y]:[1400+(x-1400)*1.22,320+(y-320)*1.22]);
const poses=[{at:.25,points:loose},{at:.48,points:open},{at:.72,points:through},{at:.87,points:pulled},{at:1,points:tied}];

export function strokePath(points,start=0,end=points.length-1){
  if(!points.length)return '';
  const n=v=>Number(v.toFixed(2));
  let d=`M ${n(points[start][0])} ${n(points[start][1])}`;
  for(let i=start;i<end;i++){
    const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],e=points[Math.min(points.length-1,i+2)];
    d+=` C ${n(b[0]+(c[0]-a[0])/6)} ${n(b[1]+(c[1]-a[1])/6)}, ${n(c[0]-(e[0]-b[0])/6)} ${n(c[1]-(e[1]-b[1])/6)}, ${n(c[0])} ${n(c[1])}`;
  }
  return d;
}

export function knotStrokePose(value){
  const p=clamp(value);let points;
  if(p<=.25){
    // Unfurl the free end from left to right; the faint complete guide stays underneath.
    const extent=.045+.955*ease(p/.25);
    points=loose.map(([x,y],i)=>{
      const u=lengths[i]/lengths.at(-1)*extent;
      return [40+2090*u,625-265*u-42*Math.sin(u*Math.PI*2)];
    });
  } else {
    const next=poses.findIndex(pose=>pose.at>=p),right=poses[next],left=poses[next-1];
    points=mix(left.points,right.points,ease((p-left.at)/(right.at-left.at)));
  }
  return {
    points,path:strokePath(points),guide:strokePath(tied),
    // The moving end first passes under the loop, then emerges over its standing part.
    loopFront:strokePath(points,4,6),tailFront:strokePath(points,14,17),
    loopOver:ease(clamp((p-.32)/.1)),
    tailOver:ease(clamp((p-.73)/.13)),tip:points.at(-1),
  };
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
