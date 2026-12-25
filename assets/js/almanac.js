/* SPDX-License-Identifier: GPL-3.0-or-later */
/* Almanac: the surveys of one year on two hemispheres, with a play button for the years. */
import {$,DB,S,h,fmt,nice,clamp,surface,painter,Tip,balance,yearTicks,byYear,active,COLORS,HUE,INK,INK2,LINE,SURFACE,SEA,GRID,LAND,RIM,NONE,BALANCE,Route,now,RAD} from './core.js';
import {Land,hemisphere} from './geo.js';
let year=0,paused=0,mode='group',lon0=-110,timer=0,dots=[],back=null,over=null,turn=null,scaleGeo;
const hemi=$('hemi'),scale=$('scale'),SEP=180;
const wrap=l=>((l+540)%360)-180;
/* The state of a community: mean over its species of (value - mean) / standard deviation. */
function state(q,y){let s=0,n=0;for(const z of q){const v=z.v[y-z.y0];if(v===undefined||v===null||!(z.sd>0))continue;s+=(v-z.mean)/z.sd;n++;}return n?s/n:null;}
const bySite=()=>{const m=new Map();for(const s of now.series){if(!m.has(s.s))m.set(s.s,[]);m.get(s.s).push(s);}return m;};
let groups=new Map();
function disc(w,H){const R=Math.min((w-26)/4,(H-8)/2);return {R,cy:H/2,cx:[w/2-R-6,w/2+R+6]};}
function ground(w,H,g,ratio){
  const key=[w,H,lon0,ratio,!!Land.rows].join();if(back?.key===key)return back;
  const cv=document.createElement('canvas');cv.width=w*ratio;cv.height=H*ratio;const c=cv.getContext('2d');c.scale(ratio,ratio);
  [lon0,wrap(lon0+SEP)].forEach((L,k)=>{
    c.save();c.beginPath();c.arc(g.cx[k],g.cy,g.R,0,7);c.fillStyle=SEA;c.fill();c.clip();
    c.strokeStyle=GRID;c.lineWidth=.7;
    for(let l=-180;l<180;l+=30){c.beginPath();let pen=false;for(let b=-90;b<=90;b+=4){const p=hemisphere(l,b,L);if(!p[2]){pen=false;continue;}const x=g.cx[k]+p[0]*g.R,y=g.cy-p[1]*g.R;pen?c.lineTo(x,y):c.moveTo(x,y);pen=true;}c.stroke();}
    for(let b=-60;b<=60;b+=30){c.beginPath();let pen=false;for(let l=-180;l<=180;l+=4){const p=hemisphere(L+l,b,L);if(!p[2]){pen=false;continue;}const x=g.cx[k]+p[0]*g.R,y=g.cy-p[1]*g.R;pen?c.lineTo(x,y):c.moveTo(x,y);pen=true;}c.stroke();}
    if(Land.rows){c.fillStyle=LAND;c.beginPath();for(const {rings} of Land.rows)for(const r of rings){let any=false;const pts=[];for(let i=0;i<r.length;i+=2){const p=hemisphere(r[i],r[i+1],L);any||=p[2];pts.push(p);}if(!any)continue;pts.forEach((p,i)=>{const x=g.cx[k]+p[0]*g.R,y=g.cy-p[1]*g.R;i?c.lineTo(x,y):c.moveTo(x,y);});c.closePath();}c.fill('evenodd');}
    c.restore();c.beginPath();c.arc(g.cx[k],g.cy,g.R,0,7);c.strokeStyle=RIM;c.lineWidth=1;c.stroke();
  });
  return back={key,cv};
}
const paint=painter(hemi,()=>{
  const [c,w,H,s]=surface(hemi),g=disc(w,H);c.drawImage(ground(w,H,g,s).cv,0,0,w,H);dots=[];
  for(const q of now.sites){
    if(q.lat===null)continue;const list=groups.get(q.i)||[],on=list.filter(z=>active(z,year)),first=Math.min(...list.map(z=>z.a)),last=Math.max(...list.map(z=>z.b));if(year<first)continue;
    let p,k=0;for(;k<2;k++){p=hemisphere(q.lon,q.lat,k?wrap(lon0+SEP):lon0);if(p[2])break;}if(k===2)continue;
    dots.push({q,x:g.cx[k]+p[0]*g.R,y:g.cy-p[1]*g.R,n:on.length,r:on.length?3+Math.sqrt(on.length)*1.5:1.6,isNew:year===first,z:on.length?state(on,year):null,done:year>last});
  }
  dots.sort((a,b)=>b.r-a.r);
  for(const d of dots){
    c.beginPath();c.arc(d.x,d.y,d.r,0,7);
    if(!d.n){c.fillStyle=NONE;c.globalAlpha=.7;c.fill();c.globalAlpha=1;continue;}
    c.fillStyle=mode==='group'?COLORS[DB.datasets[d.q.d].group]:d.z===null?BALANCE[2]:balance(d.z);c.globalAlpha=.86;c.fill();c.globalAlpha=1;c.strokeStyle=mode==='group'?SURFACE:INK2;c.lineWidth=.8;c.stroke();
    if(d.isNew){c.beginPath();c.arc(d.x,d.y,d.r+4,0,7);c.strokeStyle=INK;c.lineWidth=1.4;c.stroke();}
    if(over===d.q.i){c.beginPath();c.arc(d.x,d.y,d.r+2,0,7);c.strokeStyle=INK;c.lineWidth=2;c.stroke();}
  }
});
const paintScale=painter(scale,()=>{
  const [c,w,H]=surface(scale),n=DB.last-DB.first+1,bw=w/n,T=4,B=20,rows=scale.rows;scaleGeo={bw};if(!rows)return;
  const tot=Array.from({length:n},(_,i)=>rows.reduce((a,v)=>a+v[i],0)),top=Math.max(1,...tot);
  for(let i=0;i<n;i++){let y=H-B;c.globalAlpha=DB.first+i===year?1:.55;for(let g=0;g<5;g++){const z=rows[g][i]/top*(H-B-T);if(z>.2){c.fillStyle=COLORS[g];c.fillRect(i*bw,y-z,Math.max(bw-(bw>4?1:0),.7),z);y-=z;}}}
  c.globalAlpha=1;c.fillStyle=INK2;c.textAlign='center';for(const y of yearTicks(DB.first,DB.last,w,64))c.fillText(y,clamp((y-DB.first+.5)*bw,14,w-14),H-4);
  const x=(year-DB.first+.5)*bw;c.fillStyle=INK;c.fillRect(x-.75,0,1.5,H-B+2);c.beginPath();c.moveTo(x-6,0);c.lineTo(x+6,0);c.lineTo(x,8);c.fill();
});
function book(){
  const at=dots0(),ds=new Set(at.map(d=>d.q.d)),sp=new Set(),head=$('alma-year');let n=0;for(const s of now.series)if(active(s,year)){sp.add(s.p);n++;}
  head.replaceChildren(String(year),h('small',{},fmt(at.length)+(at.length===1?' site, ':' sites, ')+fmt(sp.size)+' species'));
  scale.setAttribute('aria-valuenow',year);scale.setAttribute('aria-valuemin',DB.first);scale.setAttribute('aria-valuemax',DB.last);
  const row=(q,text)=>h('button',{class:'row',onclick:()=>Route.go('community',q.id)},h('i',{class:'swatch',style:'background:'+HUE[DB.datasets[q.d].group]}),h('span',{title:q.label},q.label),h('span',{},text));
  const begin=[],end=[];for(const q of now.sites){const l=groups.get(q.i);if(!l)continue;if(Math.min(...l.map(z=>z.a))===year)begin.push(q);if(Math.max(...l.map(z=>z.b))===year)end.push(q);}
  const z=at.filter(d=>d.z!==null&&d.n>1).sort((a,b)=>b.z-a.z),high=z.filter(d=>d.z>0).slice(0,5),low=z.filter(d=>d.z<0).slice(-5).reverse(),sig=x=>(x>0?'+':'−')+Math.abs(x).toFixed(2);
  const part=(t,list,f,none)=>[h('h3',{},t+(list.length?' ('+list.length+')':'')),...(list.length?list.slice(0,8).map(f):[h('p',{},none)]),...(list.length>8?[h('p',{},'and '+(list.length-8)+' more')]:[])];
  $('yearbook').replaceChildren(...part('First survey',begin,q=>row(q,DB.datasets[q.d].country),'No site starts in this year.'),...part('Last survey',end,q=>row(q,DB.datasets[q.d].country),'No site ends in this year.'),
    h('h3',{},'Highest abundance against the mean'),...(high.length?high.map(d=>row(d.q,sig(d.z))):[h('p',{},'No community above its mean.')]),h('h3',{},'Lowest abundance against the mean'),...(low.length?low.map(d=>row(d.q,sig(d.z))):[h('p',{},'No community below its mean.')]),
    h('p',{},'The number is the mean over the species of a site of (value − mean) / standard deviation, with the mean and the standard deviation of each complete series. Sites with one species in the year are not in these two lists.'));
}
const dots0=()=>now.sites.map(q=>{const on=(groups.get(q.i)||[]).filter(z=>active(z,year));return on.length?{q,n:on.length,z:state(on,year)}:null;}).filter(Boolean);
function key(){
  $('alma-key').replaceChildren(...(mode==='group'?DB.groups.map((g,i)=>h('span',{},h('i',{class:'swatch',style:'background:'+HUE[i]}),g)):['−1.5 SD',h('i',{class:'ramp'}),'+1.5 SD']),h('span',{},'Ring: first survey'),h('span',{},'Grey: no survey in the year'));
}
function go(y){year=clamp(y,DB.first,DB.last);paint();paintScale();book();}
/* Play starts in the first year, and continues after a pause. */
function stop(){if(timer)paused=year;clearInterval(timer);timer=0;$('play').textContent='Play';$('play').setAttribute('aria-label','Play the years');}
function play(){
  if(timer)return stop();if(year!==paused||year>=DB.last)go(DB.first);$('play').textContent='Pause';$('play').setAttribute('aria-label','Pause the years');
  timer=setInterval(()=>{if(year>=DB.last)return stop();go(year+1);},+$('speed').value);
}
$('play').onclick=play;$('speed').onchange=()=>{if(timer){stop();play();}};$('alma-reset').onclick=()=>{stop();paused=0;Route.id='';go(DB.first);};
function show(v){mode=v;for(const x of $('alma-mode').children)x.setAttribute('aria-pressed',String(x.dataset.v===v));key();paint();}
for(const b of $('alma-mode').children)b.onclick=()=>show(b.dataset.v);
export function reset(){stop();paused=0;Route.id='';lon0=-110;year=DB.first;show('group');}
const pick=e=>{const b=scale.getBoundingClientRect();return DB.first+Math.floor((e.clientX-b.left)/scaleGeo.bw);};let slide=false;
scale.onpointerdown=e=>{slide=true;scale.setPointerCapture(e.pointerId);stop();go(pick(e));};scale.onpointermove=e=>{if(slide)go(pick(e));};scale.onpointerup=scale.onpointercancel=()=>slide=false;
scale.onkeydown=e=>{const d={ArrowLeft:-1,ArrowRight:1,PageDown:-10,PageUp:10}[e.key];if(d){e.preventDefault();stop();go(year+d);}if(e.key==='Home')go(DB.first);if(e.key==='End')go(DB.last);if(e.key===' '){e.preventDefault();play();}};
const near=e=>{const b=hemi.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;let best=null,m=8;for(const d of dots){const z=Math.max(0,Math.hypot(d.x-x,d.y-y)-d.r);if(z<m||(z===0&&best&&d.r<best.r)){m=z;best=d;}}return best;};
hemi.onpointerdown=e=>{hemi.setPointerCapture(e.pointerId);turn={x:e.clientX,l:lon0,moved:false};};
hemi.onpointermove=e=>{
  if(turn){const d=e.clientX-turn.x;if(Math.abs(d)>3)turn.moved=true;if(turn.moved){lon0=wrap(turn.l-d*90/disc(hemi.clientWidth,hemi.clientHeight).R);paint();}return;}
  const d=near(e),i=d?d.q.i:null;if(i!==over){over=i;paint();}hemi.style.cursor=d?'pointer':'grab';if(!d)return Tip.hide();const r=DB.datasets[d.q.d];
  Tip.show(e,d.q.label,d.n?[String(d.n),'species in '+year,COLORS[r.group]]:['No survey','in '+year],d.z!==null?[(d.z>0?'+':'−')+Math.abs(d.z).toFixed(2)+' SD','from the mean']:null,[r.y0+'–'+r.y1,r.country]);
};
hemi.onpointerup=hemi.onpointercancel=e=>{const t=turn;turn=null;if(t&&!t.moved){const d=near(e);if(d)Route.go('community',d.q.id);}};
hemi.onpointerleave=()=>{Tip.hide();if(over!==null){over=null;paint();}};
hemi.onkeydown=e=>{const d={ArrowLeft:-15,ArrowRight:15}[e.key];if(d){e.preventDefault();lon0=wrap(lon0+d);paint();}};
export function update(n){
  groups=bySite();const rows=Array.from({length:5},()=>new Int32Array(DB.last-DB.first+1));
  for(const [i,list] of groups){const g=DB.datasets[DB.sites[i].d].group,ys=new Set();for(const s of list)s.v.forEach((v,j)=>{if(v!==null)ys.add(s.y0+j);});for(const y of ys)rows[g][y-DB.first]++;}
  scale.rows=rows;key();go(year);
}
export const hide=stop;
export function open(id){if(/^\d{4}$/.test(id))go(+id);}
export function start(){year=DB.first;Land.load().then(paint);return {update,open,hide,reset};}
