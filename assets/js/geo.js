/* SPDX-License-Identifier: GPL-3.0-or-later */
/* Projections and the outlines of Natural Earth. */
import {RAD} from './core.js';
export const Land={rows:null,load(){return Land.job||=fetch('assets/land.json').then(r=>r.json()).then(rows=>Land.rows=rows.map(([name,rings])=>({name,rings:rings.map(c=>{
  const o=new Float32Array(c.length);let x=0,y=0;for(let i=0;i<c.length;i+=2){x+=c[i];y+=c[i+1];o[i]=x/100;o[i+1]=y/100;}return o;})})));}};
/* Equal Earth, in units of the radius. Equal areas on the globe have equal areas on the map. */
const A=[1.340264,-.081106,.000893,.003796],Q=Math.sqrt(3)/2;
export function equalEarth(lon,lat){
  const t=Math.asin(Q*Math.sin(lat*RAD)),t2=t*t,t6=t2*t2*t2;
  return [lon*RAD*Math.cos(t)/(Q*(A[0]+3*A[1]*t2+t6*(7*A[2]+9*A[3]*t2))),t*(A[0]+A[1]*t2+t6*(A[2]+A[3]*t2))];
}
export const WX=equalEarth(180,0)[0],WY=equalEarth(0,90)[1];
/* Lambert azimuthal equal-area projection of one hemisphere, radius 1. */
export function hemisphere(lon,lat,lon0){
  const l=(lon-lon0)*RAD,p=lat*RAD,cp=Math.cos(p),x=cp*Math.sin(l),y=Math.sin(p),z=cp*Math.cos(l);
  if(z<0){const n=Math.hypot(x,y)||1;return [x/n,y/n,false];}
  const k=Math.sqrt(1/(1+z));return [x*k,y*k,true];
}
/* The world as two paths in Equal Earth coordinates (y down): the globe and the land. */
let paths;
export async function world(){
  if(paths)return paths;await Land.load();
  const globe=new Path2D(),land=new Path2D(),P=(l,b)=>{const [x,y]=equalEarth(l,b);return [x,-y];};
  for(let b=-90;b<=90;b+=2)globe.lineTo(...P(-180,b));for(let b=90;b>=-90;b-=2)globe.lineTo(...P(180,b));globe.closePath();
  for(const {rings} of Land.rows)for(const r of rings){for(let i=0;i<r.length;i+=2)i?land.lineTo(...P(r[i],r[i+1])):land.moveTo(...P(r[i],r[i+1]));land.closePath();}
  const grid=new Path2D();for(let l=-150;l<=150;l+=30)for(let b=-90;b<=90;b+=3)b>-90?grid.lineTo(...P(l,b)):grid.moveTo(...P(l,b));
  for(let b=-60;b<=60;b+=30)for(let l=-180;l<=180;l+=5)l>-180?grid.lineTo(...P(l,b)):grid.moveTo(...P(l,b));
  return paths={globe,land,grid};
}
