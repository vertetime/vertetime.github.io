/* SPDX-License-Identifier: GPL-3.0-or-later */
/* Dynamics: the communities in the plane of two metrics, the distribution of a metric by group, and the cabinet of rings. */
import {$,DB,h,fmt,nice,clamp,surface,painter,Tip,ticks,descriptors,ring,AXES,Route,COLORS,INK,INK2,LINE,SURFACE,now} from './core.js';
let ax='species',ay='turnover',pts=[],over=null,rows=[],marks=[];
const LOG=new Set(['species','richness','q1','cv']);
const cv=$('scatter'),dv=$('dist');
const range=(k,list)=>{const v=list.map(r=>r[k]).filter(Number.isFinite);if(!v.length)return null;let lo=Math.min(...v),hi=Math.max(...v);if(LOG.has(k)){lo=Math.max(lo,1e-3);return [lo/1.12,hi*1.12,true];}const p=(hi-lo||1)*.04;if(lo>=0&&lo<hi*.25)lo=0;return [lo===0?0:lo-p,hi+p,false];};
const scaleOf=([lo,hi,log],a,b)=>v=>a+(log?Math.log(v/lo)/Math.log(hi/lo):(v-lo)/(hi-lo))*(b-a);
const logTicks=(lo,hi)=>{const o=[];for(let e=Math.floor(Math.log10(lo));e<=Math.log10(hi);e++)for(const m of [1,2,5]){const v=m*10**e;if(v>=lo&&v<=hi)o.push(v);}return o;};
const tks=([lo,hi,log],n)=>log?logTicks(lo,hi):ticks(lo,hi,n);
/* Rank correlation of Spearman, with mean ranks for equal values. */
export function spearman(x,y){const rank=v=>{const o=v.map((a,i)=>[a,i]).sort((a,b)=>a[0]-b[0]),r=Array(v.length);for(let i=0;i<o.length;){let j=i;while(j+1<o.length&&o[j+1][0]===o[i][0])j++;for(let k=i;k<=j;k++)r[o[k][1]]=(i+j)/2+1;i=j+1;}return r;},a=rank(x),b=rank(y),m=(x.length+1)/2;let s=0,p=0,q=0;for(let i=0;i<a.length;i++){s+=(a[i]-m)*(b[i]-m);p+=(a[i]-m)**2;q+=(b[i]-m)**2;}return p&&q?s/Math.sqrt(p*q):NaN;}
const paint=painter(cv,()=>{
  const [c,w,H]=surface(cv),L=58,R=14,T=12,B=44,ok=rows.filter(r=>Number.isFinite(r[ax])&&Number.isFinite(r[ay])),rx=range(ax,ok),ry=range(ay,ok);pts=[];if(!rx||!ry){c.fillStyle=INK2;c.fillText('No community of the selection has the two metrics.',20,30);return;}
  const X=scaleOf(rx,L,w-R),Y=scaleOf(ry,H-B,T);c.strokeStyle=LINE;c.fillStyle=INK2;
  for(const t of tks(ry,5)){const y=Math.round(Y(t))+.5;c.beginPath();c.moveTo(L,y);c.lineTo(w-R,y);c.stroke();c.textAlign='right';c.fillText(ay==='first'||ay==='last'?t:nice(t),L-7,y+4);}
  for(const t of tks(rx,6)){const x=Math.round(X(t))+.5;c.beginPath();c.moveTo(x,T);c.lineTo(x,H-B);c.stroke();c.textAlign='center';c.fillText(ax==='first'||ax==='last'?t:nice(t),x,H-B+16);}
  const name=k=>AXES[k][0]+(AXES[k][1]?' ('+AXES[k][1]+')':'')+(LOG.has(k)?', log scale':'');c.fillStyle=INK;c.font='12.5px "Space Grotesk"';c.textAlign='center';c.fillText(name(ax),(L+w-R)/2,H-7);c.save();c.translate(13,(T+H-B)/2);c.rotate(-Math.PI/2);c.fillText(name(ay),0,0);c.restore();
  pts=ok.map(r=>({r,x:X(r[ax]),y:Y(r[ay]),s:3+Math.sqrt(r.sampled)*.62})).sort((a,b)=>b.s-a.s);
  for(const p of pts){c.beginPath();c.arc(p.x,p.y,p.s,0,7);c.globalAlpha=over&&over!==p.r?.35:.78;c.fillStyle=COLORS[p.r.d.group];c.fill();c.globalAlpha=1;c.strokeStyle=over===p.r?INK:SURFACE;c.lineWidth=over===p.r?2:1;c.stroke();}
  const rho=ok.length>4?spearman(ok.map(r=>r[ax]),ok.map(r=>r[ay])):NaN;
  $('scatter-note').textContent=`${ok.length} of ${rows.length} communities have the two metrics. Spearman rank correlation: ${Number.isFinite(rho)?rho.toFixed(2).replace('-','−'):'not available'}. The size of a point is the number of sampled years. The communities differ in methods, units and effort, so a pattern here is a description and not a test.`;
});
const paintDist=painter(dv,()=>{
  const [c,w,H]=surface(dv),L=12,R=16,T=8,B=30,ok=rows.filter(r=>Number.isFinite(r[ax])),rg=range(ax,ok);marks=[];if(!rg)return;const X=scaleOf(rg,L,w-R),gs=DB.groups.map((g,i)=>[g,i,ok.filter(r=>r.d.group===i)]).filter(g=>g[2].length),dy=(H-T-B)/gs.length;
  c.fillStyle=INK2;c.strokeStyle=LINE;c.textAlign='center';for(const t of tks(rg,4)){const x=Math.round(X(t))+.5;c.beginPath();c.moveTo(x,T);c.lineTo(x,H-B);c.stroke();c.fillText(ax==='first'||ax==='last'?t:nice(t),x,H-B+17);}
  gs.forEach(([g,i,list],k)=>{
    const y0=T+k*dy+18,mid=y0+(dy-22)/2,s=list.map(r=>r[ax]).sort((a,b)=>a-b),med=s.length%2?s[(s.length-1)/2]:(s[s.length/2-1]+s[s.length/2])/2,cols=new Map();c.textAlign='left';c.fillStyle=INK;c.font='600 12.5px "Space Grotesk"';c.fillText(g,L,y0-5);const gw=c.measureText(g).width;c.font='11.5px "Space Grotesk"';c.fillStyle=INK2;c.fillText(`${list.length} ${list.length===1?'community':'communities'}, median ${ax==='first'||ax==='last'?Math.round(med):nice(med)}`,L+gw+8,y0-5);
    for(const r of [...list].sort((a,b)=>a[ax]-b[ax])){const x=X(r[ax]),b=Math.round(x/7),n=cols.get(b)||0;cols.set(b,n+1);const off=(n%2?1:-1)*Math.ceil(n/2)*6.4,y=clamp(mid+off,y0+3,y0+dy-24);marks.push({r,x,y});c.beginPath();c.arc(x,y,3.2,0,7);c.fillStyle=COLORS[i];c.globalAlpha=over&&over!==r?.3:.8;c.fill();c.globalAlpha=1;if(over===r){c.strokeStyle=INK;c.lineWidth=2;c.stroke();}}
    c.fillStyle=INK;c.fillRect(X(med)-1,y0+2,2,dy-26);
  });
});
const tipOf=(e,r)=>Tip.show(e,r.site.label,[AXES[ax][0]+' '+(ax==='first'||ax==='last'?r[ax]:nice(r[ax])),'',COLORS[r.d.group]],Number.isFinite(r[ay])?[AXES[ay][0]+' '+(ay==='first'||ay==='last'?r[ay]:nice(r[ay])),'']:null,[r.first+'–'+r.last,r.d.country]);
function wire(node,list,size){
  const near=e=>{const b=node.getBoundingClientRect();let m=9,o=null;for(const p of list()){const z=Math.max(0,Math.hypot(p.x-e.clientX+b.left,p.y-e.clientY+b.top)-size(p));if(z<=m){m=z;o=p;}}return o?.r||null;};
  node.onpointermove=e=>{const r=near(e);if(r!==over){over=r;paint();paintDist();}node.style.cursor=r?'pointer':'';r?tipOf(e,r):Tip.hide();};
  node.onpointerleave=()=>{over=null;Tip.hide();paint();paintDist();};node.onclick=e=>{const r=near(e);if(r)Route.go('community',r.site.id);};
}
const seen=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){seen.unobserve(e.target);const r=e.target._r,[x,w]=surface(e.target);ring(x,r.site,w/2,w/2,w/2-1,COLORS[r.d.group],{max:9});}},{rootMargin:'300px'});
export function update(n){
  rows=descriptors().filter(r=>r.species>1&&n.siteSet.has(r.site.i));paint();paintDist();$('dist-name').textContent=AXES[ax][0];
  const best=[...rows].sort((a,b)=>b.species*b.sampled-a.species*a.sampled);
  $('wall').replaceChildren(...best.map(r=>{const k=h('canvas',{'aria-hidden':'true'});k._r=r;k._draw=()=>seen.observe(k);k._draw();return h('button',{title:DB.atSite[r.site.i].title,onclick:()=>Route.go('community',r.site.id)},k,h('span',{},r.site.label),h('small',{},r.first+'–'+r.last));}));
}
export function start(){
  for(const [id,get,put] of [['ax-x',()=>ax,v=>ax=v],['ax-y',()=>ay,v=>ay=v]]){const e=$(id);e.append(...Object.entries(AXES).map(([k,[t]])=>h('option',{value:k},t)));e.value=get();e.onchange=()=>{put(e.value);$('dist-name').textContent=AXES[ax][0];paint();paintDist();};}
  wire(cv,()=>pts,p=>p.s);wire(dv,()=>marks,()=>3);
  return {update,reset(){$('ax-x').value='species';$('ax-y').value='turnover';ax='species';ay='turnover';}};
}
