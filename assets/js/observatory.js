/* SPDX-License-Identifier: GPL-3.0-or-later */
/* Observatory: one dashboard whose panels filter each other. */
import {$,DB,S,h,fmt,nice,clamp,surface,painter,Tip,tone,ticks,yearTicks,byYear,active,bars,sparkline,set,toggle,toggleGroup,select,writeHash,Route,COLORS,HUE,INK,INK2,LINE,SURFACE,SEA,GRID,LAND,now,places} from './core.js';
import {world,equalEarth,WX,WY} from './geo.js';
let mode='sites',paths,k=1,tx=0,ty=0,over=null,marks=[],drag=null;
const flat=()=>flat.v||=DB.sites.map(s=>{if(s.lat===null)return null;const [x,y]=equalEarth(s.lon,s.lat);return [x,-y];});
const canvas=$('map');
const period=()=>S.from===S.to?String(S.from):S.from+'–'+S.to;
const frame=(w,H)=>{const s=Math.min(w/(2*WX),(H-34)/(2*WY))*k;return [s,w/2+tx*s,(H-34)/2+ty*s];};
const paintMap=painter(canvas,()=>{
  const [c,w,H]=surface(canvas),[s,ox,oy]=frame(w,H);marks=[];
  if(paths){c.save();c.translate(ox,oy);c.scale(s,s);c.fillStyle=SEA;c.fill(paths.globe);c.strokeStyle=GRID;c.lineWidth=.7/s;c.stroke(paths.grid);c.fillStyle=LAND;c.fill(paths.land,'evenodd');c.strokeStyle=SURFACE;c.lineWidth=.6/s;c.stroke(paths.land);c.restore();}
  const XY=flat(),legend=$('maplegend');
  if(mode==='sites'){
    const n=new Map();now.series.forEach(q=>n.set(q.s,(n.get(q.s)||0)+1));
    const list=now.sites.filter(q=>XY[q.i]).map(q=>({ids:[q.i],x:ox+XY[q.i][0]*s,y:oy+XY[q.i][1]*s,r:(2.2+Math.sqrt(n.get(q.i))*1.25)*Math.min(1.6,1+Math.log2(k)*.12),n:n.get(q.i),g:DB.datasets[q.d].group})).sort((a,b)=>b.r-a.r);
    for(const m of list){c.beginPath();c.arc(m.x,m.y,m.r,0,7);c.fillStyle=COLORS[m.g];c.globalAlpha=.82;c.fill();c.globalAlpha=1;c.lineWidth=1;c.strokeStyle=SURFACE;c.stroke();}
    marks=list.reverse();
    legend.replaceChildren(...[1,10,40].map(v=>h('span',{},h('i',{style:`display:inline-block;width:${2*(2.2+Math.sqrt(v)*1.25)}px;height:${2*(2.2+Math.sqrt(v)*1.25)}px;border-radius:50%;border:1px solid var(--ink2);vertical-align:middle;margin-right:5px`}),String(v))),'Species');
  }else{
    const R=k<3?7:9,dx=R*Math.sqrt(3),dy=R*1.5,bins=new Map(),n=new Map(),L=new Map();
    now.series.forEach(q=>{n.set(q.s,(n.get(q.s)||0)+1);L.set(q.s,Math.max(L.get(q.s)||0,q.n));});
    for(const q of now.sites){if(!XY[q.i])continue;const x=ox+XY[q.i][0]*s,y=oy+XY[q.i][1]*s;let r=Math.round(y/dy),p=Math.round(x/dx-(r&1)/2);const d=Math.hypot(x-(p+(r&1)/2)*dx,y-r*dy);
      for(const j of [r-1,r+1]){const o=Math.round(x/dx-(j&1)/2);if(Math.hypot(x-(o+(j&1)/2)*dx,y-j*dy)<d){p=o;r=j;break;}}
      const key=r*4096+p;let b=bins.get(key);if(!b)bins.set(key,b={x:(p+(r&1)/2)*dx,y:r*dy,r:R,ids:[],n:0,L:0});b.ids.push(q.i);b.n+=n.get(q.i);b.L=Math.max(b.L,L.get(q.i));}
    const v=b=>mode==='hex'?b.n:b.L,all=[...bins.values()],top=Math.max(1,...all.map(v)),low=mode==='hex'?1:Math.min(...all.map(v),top);
    const hexagon=(b,r)=>{c.beginPath();for(let a=0;a<6;a++){const t=(60*a-30)*Math.PI/180;c.lineTo(b.x+r*Math.cos(t),b.y+r*Math.sin(t));}c.closePath();};
    for(const b of all){hexagon(b,R*.94);c.fillStyle=tone(top>low?Math.log(v(b)/low)/Math.log(top/low):1);c.fill();}
    marks=all;legend.replaceChildren(String(low),h('i',{class:'ramp'}),fmt(top)+(mode==='hex'?' series':' years')+', log scale');
  }
  if(S.from>DB.first||S.to<DB.last){c.font='600 '+clamp(w*.052,22,46)+'px "Space Grotesk"';c.textAlign='right';c.fillStyle=INK;c.fillText(period(),w-4,H-10);}
  const o=over&&marks.find(m=>m.ids[0]===over);if(o){c.beginPath();c.arc(o.x,o.y,o.r+2.5,0,7);c.strokeStyle=INK;c.lineWidth=2;c.stroke();}
});
const at=e=>{const b=canvas.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top];};
const hit=(x,y)=>{let best=null,d=9;for(const m of marks){const z=Math.max(0,Math.hypot(m.x-x,m.y-y)-m.r);if(z<d){d=z;best=m;if(!z)break;}}return best;};
function zoom(f,x,y){const [s]=frame(canvas.clientWidth,canvas.clientHeight),n=clamp(k*f,1,120),z=s*n/k,cx=canvas.clientWidth/2,cy=(canvas.clientHeight-34)/2;tx+=(x-cx)*(1/z-1/s);ty+=(y-cy)*(1/z-1/s);k=n;if(k===1)tx=ty=0;paintMap();}
const fingers=new Map();
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,at(e));drag={p:at(e),tx,ty,s:frame(canvas.clientWidth,canvas.clientHeight)[0],moved:false};};
canvas.onpointermove=e=>{const p=at(e);
  if(drag){fingers.set(e.pointerId,p);if(fingers.size===2){const [a,b]=[...fingers.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(drag.d)zoom(d/drag.d,(a[0]+b[0])/2,(a[1]+b[1])/2);drag.d=d;drag.moved=true;return;}
    const dx=p[0]-drag.p[0],dy=p[1]-drag.p[1];if(Math.hypot(dx,dy)>3)drag.moved=true;if(drag.moved){tx=drag.tx+dx/drag.s;ty=drag.ty+dy/drag.s;paintMap();}return;}
  const m=hit(...p),id=m?m.ids[0]:null;if(id!==over){over=id;paintMap();}canvas.style.cursor=m?'pointer':'grab';if(!m)return Tip.hide();
  if(m.ids.length===1){const s=DB.sites[m.ids[0]],d=DB.datasets[s.d],q=now.series.filter(x=>x.s===s.i);Tip.show(e,s.label,[q.length===1?DB.species[q[0].p].name:String(q.length),q.length<s.series.length?'of '+s.series.length+' species':q.length===1?'':'species',COLORS[d.group]],[Math.min(...q.map(x=>x.a))+'–'+Math.max(...q.map(x=>x.b)),d.country],[d.id,d.unitText]);}
  else Tip.show(e,m.ids.length+' sites',[fmt(m.n),'series'],[m.L+' years','longest record']);};
canvas.onpointerup=canvas.onpointercancel=e=>{const d=drag;fingers.delete(e.pointerId);drag=null;if(d&&!d.moved){const m=hit(...at(e));if(!m)return;if(m.ids.length===1)Route.go('community',DB.sites[m.ids[0]].id);else zoom(3,m.x,m.y);}};
canvas.onpointerleave=()=>{Tip.hide();if(over!==null){over=null;paintMap();}};
canvas.onwheel=e=>{if(k===1&&e.deltaY>0)return;e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-150,150)*.0026),...at(e));};
canvas.onkeydown=e=>{const w=canvas.clientWidth/2,H=canvas.clientHeight/2;if(e.key==='+')zoom(1.5,w,H);if(e.key==='-')zoom(1/1.5,w,H);const v={ArrowLeft:[1,0],ArrowRight:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];if(v){const s=frame(2*w,2*H)[0];tx+=v[0]*60/s;ty+=v[1]*60/s;paintMap();e.preventDefault();}};
function show(v){mode=v;for(const x of $('mapmode').children)x.setAttribute('aria-pressed',String(x.dataset.v===v));paintMap();}
for(const b of $('mapmode').children)b.onclick=()=>show(b.dataset.v);
export function reset(){halt();k=1;tx=ty=0;show('sites');}

/* Series in each year, stacked by group, with a selection by drag. */
const tl=$('timeline');let geo,sel=null,years;
const paintTime=painter(tl,()=>{
  const [c,w,H]=surface(tl),n=DB.last-DB.first+1,L=40,R=8,T=8,B=20,bw=(w-L-R)/n;geo={L,bw,n};
  const S0=S.from,S1=S.to;years=byYear(now.pool,s=>s.g,5);
  const tot=Array.from({length:n},(_,i)=>years.reduce((a,v)=>a+v[i],0)),top=Math.max(1,...tot),Y=v=>v/top*(H-T-B);c.fillStyle=INK2;c.strokeStyle=LINE;c.textAlign='right';
  for(const t of ticks(0,top,3)){const q=Math.round(H-B-Y(t))+.5;c.beginPath();c.moveTo(L,q);c.lineTo(w-R,q);c.stroke();c.fillText(fmt(t),L-6,q+4);}
  const [a,b]=sel?[Math.min(...sel),Math.max(...sel)]:[S0,S1];
  for(let i=0;i<n;i++){let q=H-B;c.globalAlpha=DB.first+i>=a&&DB.first+i<=b?1:.22;for(let g=0;g<5;g++){const z=Y(years[g][i]);if(z>.2){c.fillStyle=COLORS[g];c.fillRect(L+i*bw,q-z,Math.max(bw-(bw>4?1:0),.7),z);q-=z;}}}
  c.globalAlpha=1;c.fillStyle=INK2;c.textAlign='center';for(const y of yearTicks(DB.first,DB.last,w-L-R))c.fillText(y,L+(y-DB.first+.5)*bw,H-5);
});
/* Play: one year, or a period of the selected length, moves along the record from its first year and every panel follows.
   After a pause it continues. */
let timer=0,paused='';
const here=()=>S.from+'-'+S.to;
function halt(){if(!timer)return;clearInterval(timer);timer=0;paused=here();$('tl-play').textContent='Play';writeHash();}
function play(){
  if(timer)return halt();
  const span=S.from===DB.first&&S.to===DB.last?0:S.to-S.from,at=S.from,more=here()===paused;
  Object.assign(S,{from:DB.first,to:DB.last});select();if(!now.series.length)return;
  const first=now.series.reduce((a,s)=>Math.min(a,s.a),DB.last),last=now.series.reduce((a,s)=>Math.max(a,s.b),DB.first);
  let from=more&&at+span<last?at:first;const go=()=>set({from,to:from+span},true);
  go();$('tl-play').textContent='Pause';
  timer=setInterval(()=>{if(S.from!==from||S.to!==from+span||from+span>=last)return halt();from++;go();},260);
}
$('tl-play').onclick=play;$('tl-reset').onclick=()=>{halt();paused='';set({from:DB.first,to:DB.last});};
export const hide=()=>halt();
const yearAt=e=>clamp(DB.first+Math.floor((e.clientX-tl.getBoundingClientRect().left-geo.L)/geo.bw),DB.first,DB.last);
tl.onpointerdown=e=>{halt();tl.setPointerCapture(e.pointerId);const y=yearAt(e);sel=[y,y];paintTime();};
tl.onpointermove=e=>{if(!geo||!years)return;const y=yearAt(e);if(sel){sel[1]=y;paintTime();}Tip.show(e,sel&&sel[0]!==sel[1]?Math.min(...sel)+' to '+Math.max(...sel):String(y),...DB.groups.map((g,i)=>years[i][y-DB.first]?[fmt(years[i][y-DB.first]),g,COLORS[i]]:null));};
tl.onpointerup=()=>{if(!sel)return;const [a,b]=[Math.min(...sel),Math.max(...sel)];sel=null;set(a===b?{from:DB.first,to:DB.last}:{from:a,to:b});};tl.onpointerleave=()=>Tip.hide();

/* Life lines. */
const life=$('life');let lines=[],hot=-1;
const paintLife=painter(life,()=>{
  const [c,w,H]=surface(life),L=8,R=8,T=22,B=8,X=y=>L+(y-DB.first)/(DB.last-DB.first+1)*(w-L-R);
  const list=[...now.communities].sort((a,b)=>a.y0-b.y0||b.y1-a.y1),dy=(H-T-B)/Math.max(list.length,1);
  c.strokeStyle=LINE;c.fillStyle=INK2;c.textAlign='center';for(const y of yearTicks(DB.first,DB.last,w,70)){const x=Math.round(X(y))+.5;c.beginPath();c.moveTo(x,T-4);c.lineTo(x,H-B);c.stroke();c.fillText(y,x,12);}
  lines=list.map((d,i)=>{
    const y=T+(i+.5)*dy,th=clamp(Math.sqrt(d.species)*Math.min(dy,26)*.17,1.1,Math.min(dy*.86,20)),on=new Set(d.seriesList.flatMap(s=>s.v.map((v,j)=>v===null?null:s.y0+j)));c.fillStyle=COLORS[d.group];c.globalAlpha=hot===-1||hot===i?.92:.3;
    for(let a=d.y0;a<=d.y1;a++){if(!on.has(a))continue;let b=a;while(on.has(b+1))b++;c.fillRect(X(a),y-th/2,X(b+1)-X(a)-.5,th);a=b;}
    return {d,y};});c.globalAlpha=1;
  if(hot>=0&&lines[hot]){const {d,y}=lines[hot],t=d.title;c.font='600 12.5px "Space Grotesk"';const tw=c.measureText(t).width,right=X(d.y1+1)+8+tw<w,x=right?X(d.y1+1)+8:Math.max(4,X(d.y0)-tw-10);c.fillStyle=SURFACE+'e8';c.fillRect(x-4,y-9,tw+8,18);c.fillStyle=INK;c.textAlign='left';c.fillText(t,x,y+4);}
  life._dy=dy;life._T=T;
});
const lifeAt=e=>{const i=Math.floor((e.clientY-life.getBoundingClientRect().top-life._T)/life._dy);return i>=0&&i<lines.length?i:-1;};
life.onpointermove=e=>{const i=lifeAt(e);if(i!==hot){hot=i;paintLife();}life.style.cursor=i>=0?'pointer':'';if(i<0)return Tip.hide();const d=lines[i].d;Tip.show(e,d.title+', '+d.country,[d.y0+'–'+d.y1,d.sampled+' sampled years',COLORS[d.group]],[String(d.species),'species']);};
life.onpointerleave=()=>{hot=-1;Tip.hide();paintLife();};life.onclick=e=>{const i=lifeAt(e);if(i>=0)Route.go('community',lines[i].d.id);};

/* Species with a record in each decade, by order. */
const heat=$('heat');let cells;
const paintHeat=painter(heat,()=>{
  const [c,w,H]=surface(heat),d0=Math.floor(DB.first/10),n=Math.floor(DB.last/10)-d0+1,map=new Map();
  for(const s of now.series){const p=DB.species[s.p];let r=map.get(p.order);if(!r)map.set(p.order,r={o:p.order,g:p.group,s:Array.from({length:n},()=>new Set()),all:new Set()});r.all.add(s.p);s.v.forEach((v,i)=>{if(v!==null)r.s[Math.floor((s.y0+i)/10)-d0].add(s.p);});}
  const rows=[...map.values()].sort((a,b)=>b.all.size-a.all.size).slice(0,34),L=126,bw=(w-L-2)/n,bh=Math.min(24,(H-20)/Math.max(rows.length,1)),top=Math.max(1,...rows.flatMap(r=>r.s.map(x=>x.size)));cells={rows,L,bw,bh,d0,n};
  rows.forEach((r,y)=>{c.fillStyle=COLORS[r.g];c.beginPath();c.arc(5,y*bh+bh/2,3.5,0,7);c.fill();c.fillStyle=INK;c.textAlign='left';c.fillText(r.o,14,y*bh+bh/2+4);r.s.forEach((x,i)=>{if(x.size){c.fillStyle=tone(Math.log(x.size)/Math.log(Math.max(top,2)));c.fillRect(L+i*bw,y*bh+.5,bw-1.5,bh-1.5);}});});
  c.fillStyle=INK2;c.textAlign='center';for(let i=0;i<n;i++)if(n<8||i%2===0)c.fillText((d0+i)*10,L+(i+.5)*bw,rows.length*bh+14);
});
heat.onpointermove=e=>{if(!cells)return;const b=heat.getBoundingClientRect(),i=Math.floor((e.clientX-b.left-cells.L)/cells.bw),y=Math.floor((e.clientY-b.top)/cells.bh),r=cells.rows[y];if(!r)return Tip.hide();i<0||i>=cells.n?Tip.show(e,r.o,[String(r.all.size),'species in the selection']):Tip.show(e,r.o+', '+(cells.d0+i)*10+'s',[String(r.s[i].size),'species with a record']);};heat.onpointerleave=()=>Tip.hide();

const EDGES=[10,15,20,25,30,40,50];
export function update(n){
  const count=f=>{const m=new Map();for(const s of n.series){const k=f(s);m.set(k,(m.get(k)||0)+1);}return [...m].sort((a,b)=>b[1]-a[1]);},D=s=>DB.datasets[s.d];
  const rec=n.series.reduce((a,s)=>a+s.v.reduce((b,x,i)=>b+(x!==null&&s.y0+i>=S.from&&s.y0+i<=S.to),0),0),lands=new Set(n.datasets.filter(d=>d.iso).map(d=>d.iso)).size;
  $('kpis').replaceChildren(...[[n.communities.length,'Communities'],[n.species.size,'Species'],[n.series.length,'Series'],[rec,'Annual values'],[lands,'Countries and territories'],[n.datasets.length,'Studies']].map(([v,t])=>h('div',{class:'kpi'},h('b',{},fmt(v)),h('span',{},t))));
  bars($('b-group'),DB.groups.map((g,i)=>[g,n.series.filter(s=>s.g===i).length,i,HUE[i]]).filter(r=>r[1]),{pick:toggleGroup,on:i=>S.groups.includes(i)});
  bars($('b-realm'),count(s=>D(s).realm).map(([a,b])=>[a,b,a]),{pick:v=>{toggle('realm',v);$('f-realm').value=S.realm;},on:v=>S.realm===v});
  bars($('b-country'),count(s=>D(s).country).map(([a,b])=>[a,b,a]),{pick:v=>toggle('country',v),on:v=>S.country===v});
  bars($('b-unit'),count(s=>D(s).unit).map(([a,b])=>[DB.units[a],b,a]),{pick:v=>{toggle('unit',v);$('f-unit').value=S.unit;},on:v=>S.unit===v});
  bars($('b-length'),EDGES.map((e,i)=>{const z=EDGES[i+1];return [z?e+' to '+(z-1):e+' or more',n.series.filter(s=>s.n>=e&&(!z||s.n<z)).length,e];}).concat([['Below 10',n.series.filter(s=>s.n<10).length,0]]).filter(r=>r[1]),{pick:v=>{set({min:S.min===v?0:v});$('f-min').value=String(S.min);},on:v=>v>0&&S.min===v});
  $('tl-year').textContent=S.from>DB.first||S.to<DB.last?period():'Drag to select years';paintMap();paintTime();paintLife();paintHeat();
  const best=new Map();for(const s of n.series){const b=best.get(s.d);if(!b||s.n>b.n||(s.n===b.n&&s.mean>b.mean))best.set(s.d,s);}
  const box=$('cards'),list=[...best.values()].sort((a,b)=>b.n-a.n).slice(0,18);
  box.replaceChildren(...list.map(s=>{const d=D(s);return h('button',{class:'mini',onclick:()=>Route.go('community',DB.sites[s.s].id,s.p)},h('b',{class:'taxon'},DB.species[s.p].name),h('small',{},s.a+'–'+s.b+' '+DB.sites[s.s].label),h('div',{}));}));
  list.forEach((s,i)=>sparkline(box.children[i].lastChild,s,HUE[s.g],50));
}
export function start(){world().then(p=>{paths=p;paintMap();});return {update,reset,hide};}
