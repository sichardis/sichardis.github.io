"""Generate reveal timing data for the unchanged original rope photo.

Requires NumPy and Pillow. This writes a single continuous reveal timing
map only. The original identity-rope.png is never modified; its pixels
remain at their original positions throughout the animation.
"""
from pathlib import Path
import math,re,numpy as np
from PIL import Image
root=Path(__file__).resolve().parent
paths=[
'M40 625 C290 615 373 545 450 465 C530 374 550 323 635 291 C735 234 830 240 900 272 C1000 309 1100 360 1195 350',
'M1195 350 C1240 354 1260 352 1290 331 C1340 298 1380 248 1425 217 C1440 205 1453 196 1465 190',
'M1465 190 C1480 179 1500 178 1515 187 C1570 195 1595 277 1562 345 C1530 400 1465 458 1397 448 C1297 441 1238 400 1242 330 C1240 270 1230 238 1272 228',
'M1272 228 C1290 220 1315 228 1335 241 C1410 279 1500 311 1594 305 C1710 289 1770 217 1860 161 C1955 101 2020 88 2130 95']
w,h=2172,724
# One sampled curve, one arc length, one growing head. No strand ownership,
# crossing layers, per-section delays, borrowed texture, or completion swap.
points=[]
for d in paths:
 n=list(map(float,re.findall(r'-?\d+(?:\.\d+)?',d)));p=n[:2]
 if not points:points.append(p)
 for k in range(2,len(n),6):
  a,b,c=n[k:k+2],n[k+2:k+4],n[k+4:k+6]
  for j in range(1,301):
   t=j/300;u=1-t;points.append([u**3*p[q]+3*u*u*t*a[q]+3*u*t*t*b[q]+t**3*c[q] for q in (0,1)])
  p=c
arc=np.concatenate(([0],np.cumsum(np.linalg.norm(np.diff(points,axis=0),axis=1))))
arrival=np.full((h,w),np.inf,dtype=np.float32)
nearest=np.full((h,w),np.inf,dtype=np.float32)
nearest_arc=np.zeros((h,w),np.float32)
head_radius=47
for (x,y),distance in zip(points,arc):
 xa,xb=max(0,int(x)-150),min(w,int(x)+151);ya,yb=max(0,int(y)-150),min(h,int(y)+151)
 xx=np.arange(xa,xb,dtype=np.float32)[None,:];yy=np.arange(ya,yb,dtype=np.float32)[:,None]
 squared=(xx-x)**2+(yy-y)**2
 local_nearest=nearest[ya:yb,xa:xb];closer=squared<local_nearest
 nearest_arc[ya:yb,xa:xb][closer]=distance;local_nearest[closer]=squared[closer]
 reached=squared<=head_radius**2
 reached_at=distance-np.sqrt(np.maximum(0,head_radius**2-squared))
 local=arrival[ya:yb,xa:xb]
 np.minimum(local,np.where(reached,reached_at,np.inf),out=local)
arrival=np.where(np.isfinite(arrival),arrival,nearest_arc)
alpha=np.asarray(Image.open(root/'assets/identity-rope.png'))[:,:,3]/255
# Smooth only timing, preserving the original photograph and its silhouette.
def gaussian(values,sigma):
 radius=math.ceil(sigma*3);offsets=np.arange(-radius,radius+1);kernel=np.exp(-offsets**2/(2*sigma*sigma));kernel/=kernel.sum();result=values
 for axis in [1,0]:
  pads=[(0,0),(0,0)];pads[axis]=(radius,radius);padded=np.pad(result,pads,mode='edge');blur=np.zeros_like(result)
  for index,weight in enumerate(kernel):blur+=weight*(padded[:,index:index+w] if axis==1 else padded[index:index+h,:])
  result=blur
 return result
schedule=np.clip(arrival/arc[-1],0,.945)
weight=alpha.astype(np.float32)
schedule=gaussian(schedule*weight,22)/np.maximum(gaussian(weight,22),.00001)
schedule=np.clip(schedule,.001,.945)
primary=np.round(schedule*65535).astype(np.uint16)
encoded=np.zeros((h,w,3),np.uint8);encoded[:,:,0]=primary>>8;encoded[:,:,1]=primary&255
Image.fromarray(encoded).save(root/'assets/identity-rope-flow.png',optimize=True)
print({'map_bytes':(root/'assets/identity-rope-flow.png').stat().st_size,'route_length':round(arc[-1],2),'crossing_layers':0,'latest_pixel':float(schedule[alpha>.01].max())})
