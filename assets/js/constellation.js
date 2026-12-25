/* SPDX-License-Identifier: GPL-3.0-or-later */
/* Constellation: each community is a circle, the circles gather by a property, and a close circle opens into its species. */
import {$,DB,S,h,fmt,clamp,surface,painter,Tip,COLORS,INK,INK2,SURFACE,SEA,LAND,onto,Route,now,still,shared,places,ring} from './core.js';
import {world,equalEarth,WX,WY} from './geo.js';
const terms=d=>/^(CC BY( [\d.]+)?|CC BY 4.0 or CC0|CC0.*|Public domain)$/.test(d.licence)?'CC BY, CC0 or public domain':/^CC/.test(d.licence)?'Creative Commons with conditions':/^Copyright/.test(d.licence)?'Copyright':/^Not |not located/.test(d.licence)?'Not stated or not verified':'Own terms';
const BY={group:['Group',d=>DB.groups[d.group]],realm:['Realm',d=>d.realm],region:['Region',d=>d.region],start:['First year',d=>Math.floor(d.y0/10)*10+'s'],unit:['Unit',d=>DB.units[d.unit]],kind:['Source',d=>DB.kinds[d.kind]],licence:['Terms',terms]};
const SIZE={series:['Series',d=>d.series],records:['Values',d=>d.records],species:['Species',d=>d.species],sampled:['Years',d=>d.sampled]};
const sky=$('sky'),loc=$('sky-loc');let by='group',size='species',balls=[],hulls=[],k=1,tx=0,ty=0,t0=0,over=null,picked=null,drag=null,paths,scale=1,W=0,H=0,links=[];
const LINES=new Map();
/* Half-size of the smallest box with the given shape that holds the circles, with a small weight for the distance. */
function frame(p,x,y,r,aspect){let a=x-r,b=x+r,c=y-r,d=y+r;for(const o of p){a=Math.min(a,o.x-o.r);b=Math.max(b,o.x+o.r);c=Math.min(c,o.y-o.r);d=Math.max(d,o.y+o.r);}return Math.max((b-a)/aspect,d-c)+.02*Math.hypot(x,y);}
/* Places circles from the largest to the smallest at the free position nearest to the centre.
   A candidate position touches two placed circles. aspect stretches the shape along the horizontal axis. */
export function pack(items,gap=2,aspect=0){
  const p=[];const list=[...items].sort((a,b)=>b.r-a.r);
  for(const c of list){
    const r=c.r+gap/2;
    if(!p.length){p.push({c,x:0,y:0,r});continue;}
    if(p.length===1){p.push({c,x:p[0].r+r,y:0,r});continue;}
    let best=null,bd=Infinity;
    for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++){
      const a=p[i],b=p[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),A=a.r+r,B=b.r+r;if(d>A+B||d<1e-9)continue;
      const u=(d*d+A*A-B*B)/(2*d),v2=A*A-u*u;if(v2<0)continue;const v=Math.sqrt(v2);
      for(const s of [1,-1]){const x=a.x+(u*dx-s*v*dy)/d,y=a.y+(u*dy+s*v*dx)/d,q=aspect?frame(p,x,y,r,aspect):Math.hypot(x,y);if(q>=bd)continue;
        let ok=true;for(const o of p)if((o.x-x)**2+(o.y-y)**2<(o.r+r)**2-1e-6){ok=false;break;}
        if(ok){bd=q;best={c,x,y,r};}}
    }
    p.push(best);
  }
  /* Smallest enclosing circle by steps towards the farthest circle. */
  let x=0,y=0;for(let i=1;i<=400;i++){let f=null,m=-1;for(const o of p){const d=Math.hypot(o.x-x,o.y-y)+o.r;if(d>m){m=d;f=o;}}const d=Math.hypot(f.x-x,f.y-y)||1;x+=(f.x-x)/d*m*.5/i;y+=(f.y-y)/d*m*.5/i;}
  return {p,x,y,r:Math.max(...p.map(o=>Math.hypot(o.x-x,o.y-y)+o.r))};
}
function layout(){
  const f=BY[by][1],m=SIZE[size][1],keys=new Map();for(const d of now.communities){const q=f(d);if(!keys.has(q))keys.set(q,[]);keys.get(q).push({d,r:Math.sqrt(m(d))});}
  const packs=[...keys].map(([name,list])=>{const g=pack(list,list.length>1?.5:0);return {name,g,r:g.r+1.2,n:list.length};});
  const all=pack(packs,sky.clientWidth>900?2.4:6,sky.clientWidth>900?1.75:.9),old=new Map(balls.map(b=>[b.d.i,b]));balls=[];hulls=[];
  for(const o of all.p){const {name,g,n}=o.c,cx=o.x-all.x,cy=o.y-all.y;hulls.push({name,n,x:cx,y:cy,r:o.c.r});
    for(const q of g.p){const x=cx+q.x-g.x,y=cy+q.y-g.y,z=old.get(q.c.d.i);balls.push({d:q.c.d,r:q.c.r,x,y,x0:z?z.X:cx,y0:z?z.Y:cy,r0:z?z.R:0,X:0,Y:0,R:0});}}
  const xs=hulls.flatMap(b=>[b.x-b.r,b.x+b.r]),ys=hulls.flatMap(b=>[b.y-b.r,b.y+b.r]);layout.box=[Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)];
  t0=still.matches?-1e9:performance.now();
  links=[];const pool=now.communities;for(let i=0;i<pool.length;i++)for(let j=i+1;j<pool.length;j++){const key=pool[i].i+'-'+pool[j].i;let n=LINES.get(key);if(n===undefined)LINES.set(key,n=shared(pool[i],pool[j]));if(n)links.push([pool[i].i,pool[j].i,n]);}
}
const inner=b=>b.d.inner||=pack(b.d.seriesList.filter((s,i,a)=>a.findIndex(z=>z.p===s.p)===i).map(s=>({p:s.p,r:1})),.16);
const wrap=(c,t,w,lines)=>{const out=[''];for(const q of t.split(' ')){const z=out.at(-1)?out.at(-1)+' '+q:q;if(c.measureText(z).width>w&&out.at(-1))out.push(q);else out[out.length-1]=z;}if(out.length>lines){out.length=lines;out[lines-1]+='…';}return out;};
const paint=painter(sky,()=>{
  const [c,w,h1]=surface(sky);W=w;H=h1;const [a,b,e,f]=layout.box||[-1,1,-1,1],left=w>900?250:10,up=w>900?0:$('sky-tools').offsetHeight+16,s=Math.min((w-left-20)/(b-a),(h1-up-58)/(f-e));scale=s*k;
  const ox=left+(w-left)/2-(a+b)/2*s*k+tx*k,oy=(h1+up-14)/2+10-(e+f)/2*s*k+ty*k,q=clamp((performance.now()-t0)/750,0,1),u=q<.5?4*q**3:1-(-2*q+2)**3/2;
  for(const z of hulls){c.beginPath();c.arc(ox+z.x*scale,oy+z.y*scale,z.r*scale,0,7);c.fillStyle=c.strokeStyle=INK2;c.globalAlpha=.08*u;c.fill();c.globalAlpha=.25*u;c.lineWidth=1;c.stroke();}c.globalAlpha=1;
  const at=new Map();for(const z of balls){z.X=z.x0+(z.x-z.x0)*u;z.Y=z.y0+(z.y-z.y0)*u;z.R=z.r0+(z.r-z.r0)*u;z.sx=ox+z.X*scale;z.sy=oy+z.Y*scale;z.sr=z.R*scale;at.set(z.d.i,z);}
  const focus=over??picked,near=new Map();
  if(focus!==null)for(const [i,j,n] of links)if(i===focus)near.set(j,n);else if(j===focus)near.set(i,n);
  const arc=(p,r,n,al)=>{const mx=(p.sx+r.sx)/2,my=(p.sy+r.sy)/2,dx=r.sx-p.sx,dy=r.sy-p.sy;c.beginPath();c.moveTo(p.sx,p.sy);c.quadraticCurveTo(mx-dy*.16,my+dx*.16,r.sx,r.sy);c.strokeStyle=INK;c.globalAlpha=al;c.lineWidth=clamp(Math.sqrt(n)*.55,.5,3.4);c.stroke();c.globalAlpha=1;};
  const min=+$('sky-min').value;if($('sky-links').checked&&u===1&&focus===null)for(const [i,j,n] of links)if(n>=min)arc(at.get(i),at.get(j),n,.36);
  for(const z of balls){
    if(z.sx+z.sr<0||z.sy+z.sr<0||z.sx-z.sr>w||z.sy-z.sr>h1)continue;
    const dim=focus!==null&&z.d.i!==focus&&!near.has(z.d.i),open=z.sr>78;c.globalAlpha=dim?.28:1;c.beginPath();c.arc(z.sx,z.sy,Math.max(z.sr,.5),0,7);
    if(open){c.fillStyle=SEA;c.fill();c.strokeStyle=COLORS[z.d.group];c.lineWidth=2.5;c.stroke();const p=inner(z),m=z.sr*.94/p.r;for(const o of p.p){const x=z.sx+(o.x-p.x)*m,y=z.sy+(o.y-p.y)*m,r=o.c.r*m;c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=COLORS[DB.species[o.c.p].group];c.globalAlpha=dim?.25:.86;c.fill();if(r>17&&!dim){c.globalAlpha=1;c.fillStyle=onto(DB.species[o.c.p].group);c.font='italic '+clamp(r*.27,9.5,16)+'px "Space Grotesk"';c.textAlign='center';const [g1,...sp]=DB.species[o.c.p].name.split(' ');const t=r>34?[g1,sp.join(' ')]:[g1[0]+'.',sp.join(' ')];t.forEach((v,i)=>{let l=v;while(c.measureText(l).width>r*1.85&&l.length>3)l=l.slice(0,-2)+'…';c.fillText(l,x,y+(i-.5)*clamp(r*.3,10.5,18)+4);});}}}
    else{c.fillStyle=COLORS[z.d.group];c.fill();if(z.d.i===picked||z.d.i===over){c.strokeStyle=INK;c.lineWidth=2;c.stroke();}
      if(z.sr>25&&!dim){c.fillStyle=onto(z.d.group);c.textAlign='center';const fs=clamp(z.sr*.24,9.5,14);c.font='500 '+fs+'px "Space Grotesk"';const t=wrap(c,z.d.place,z.sr*1.62,Math.max(1,Math.floor(z.sr*1.3/(fs*1.18))));if(t.every((l,i)=>c.measureText(l).width/2<Math.sqrt(Math.max(0,z.sr**2-(Math.abs(i-(t.length-1)/2)*fs*1.18+fs*.4)**2))))t.forEach((l,i)=>c.fillText(l,z.sx,z.sy+(i-(t.length-1)/2)*fs*1.18+fs*.34));}}
  }
  c.globalAlpha=1;if(focus!==null){const p=at.get(focus);if(p)for(const [j,n] of near){const r=at.get(j);if(r)arc(p,r,n,.8);}}
  if(u>.7){c.textAlign='center';for(const z of hulls){const x=ox+z.x*scale,y=oy+(z.y-z.r)*scale-7;if(y<-20||y>h1)continue;c.font='600 14px "Space Grotesk"';const t=z.name+'  '+z.n,m=c.measureText(t).width;c.strokeStyle=SURFACE;c.lineWidth=4;c.lineJoin='round';const xx=clamp(x,m/2+6,w-m/2-6),yy=Math.max(y,16);c.strokeText(t,xx,yy);c.fillStyle=INK;c.fillText(t,xx,yy);}}
  $('sky-note').hidden=k>1;locator(focus);if(q<1)paint();
});
function locator(focus){
  const [c,w,h1]=surface(loc);if(!paths||!w)return;const s=Math.min(w/(2*WX),h1/(2*WY));c.save();c.translate(w/2,h1/2);c.scale(s,s);c.fillStyle=SEA;c.fill(paths.globe);c.fillStyle=LAND;c.fill(paths.land,'evenodd');c.restore();
  const sites=focus!==null&&focus!==undefined?DB.atSite[focus].siteList:now.sites;for(const z of sites){if(z.lat===null)continue;const [x,y]=equalEarth(z.lon,z.lat);c.beginPath();c.arc(w/2+x*s,h1/2-y*s,focus!==null?3.4:1.9,0,7);c.fillStyle=COLORS[DB.datasets[z.d].group];c.fill();if(focus!==null){c.strokeStyle=INK;c.lineWidth=1;c.stroke();}}
  $('sky-map-t').textContent=focus!==null&&focus!==undefined?DB.atSite[focus].place:'Sites of the selection';
}
const pt=e=>{const b=sky.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top];},hit=(x,y)=>balls.find(b=>Math.hypot(b.sx-x,b.sy-y)<=Math.max(b.sr,5));
function zoomTo(f,x,y){const n=clamp(k*f,.7,40),w=W>900?250+(W-250)/2:10+(W-10)/2,h1=(H+(W>900?0:$('sky-tools').offsetHeight+16)-14)/2+10;tx+=(x-w)*(1/n-1/k);ty+=(y-h1)*(1/n-1/k);k=n;if(k<=1)tx=ty=0;paint();}
const touch=new Map();
sky.onpointerdown=e=>{sky.setPointerCapture(e.pointerId);touch.set(e.pointerId,pt(e));drag={p:pt(e),tx,ty,moved:false};};
sky.onpointermove=e=>{const p=pt(e);if(drag){touch.set(e.pointerId,p);if(touch.size===2){const [a,b]=[...touch.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(drag.d)zoomTo(d/drag.d,(a[0]+b[0])/2,(a[1]+b[1])/2);drag.d=d;drag.moved=true;return;}const dx=p[0]-drag.p[0],dy=p[1]-drag.p[1];if(Math.hypot(dx,dy)>3)drag.moved=true;if(drag.moved){tx=drag.tx+dx/k;ty=drag.ty+dy/k;paint();}return;}
  const b=hit(...p),i=b?b.d.i:null;if(i!==over){over=i;paint();}sky.style.cursor=b?'pointer':'grab';if(!b)return Tip.hide();
  if(b.sr>78){const g=inner(b),m=b.sr*.94/g.r,o=g.p.find(o=>Math.hypot(b.sx+(o.x-g.x)*m-p[0],b.sy+(o.y-g.y)*m-p[1])<=o.c.r*m);if(o){const s=DB.species[o.c.p],all=now.series.filter(z=>z.p===s.i);return Tip.show(e,b.d.title,[s.name,s.family],[String(new Set(all.map(z=>z.s)).size),'sites in the selection']);}}
  Tip.show(e,b.d.title,[b.d.y0+'–'+b.d.y1,b.d.country],[String(b.d.species),'species'],[fmt(b.d.records),'annual values']);};
sky.onpointerup=sky.onpointercancel=e=>{const d=drag;touch.delete(e.pointerId);drag=null;if(!d||d.moved)return;const p=pt(e),b=hit(...p);
  if(b&&b.sr>78){const g=inner(b),m=b.sr*.94/g.r,o=g.p.find(o=>Math.hypot(b.sx+(o.x-g.x)*m-p[0],b.sy+(o.y-g.y)*m-p[1])<=o.c.r*m);if(o)return Route.go('species',DB.species[o.c.p].name);}
  picked=b?b.d.i:null;info();paint();};
sky.ondblclick=e=>zoomTo(2.4,...pt(e));sky.onpointerleave=()=>{Tip.hide();if(over!==null){over=null;paint();}};
sky.onwheel=e=>{e.preventDefault();zoomTo(Math.exp(-clamp(e.deltaY,-150,150)*.0024),...pt(e));};
sky.onkeydown=e=>{if(e.key==='+')zoomTo(1.5,W/2,H/2);if(e.key==='-')zoomTo(1/1.5,W/2,H/2);if(e.key==='Escape'){picked=null;info();paint();}const v={ArrowLeft:[50,0],ArrowRight:[-50,0],ArrowUp:[0,50],ArrowDown:[0,-50]}[e.key];if(v){e.preventDefault();tx+=v[0]/k;ty+=v[1]/k;paint();}};
function info(){
  const box=$('sky-info');box.hidden=picked===null;if(picked===null)return;const d=DB.atSite[picked],cv=h('canvas',{style:'width:150px;height:150px;margin:4px auto 8px'});
  const near=links.filter(l=>l[0]===picked||l[1]===picked).map(l=>[DB.atSite[l[0]===picked?l[1]:l[0]],l[2]]).sort((a,b)=>b[1]-a[1]);
  box.replaceChildren(h('button',{class:'x','aria-label':'Close',onclick:()=>{picked=null;info();paint();}},'×'),h('h3',{},d.title),h('p',{},d.country+'. '+d.y0+'–'+d.y1+', '+d.species+' species. '+(d.unit==='unknown'?'The source does not state the unit.':'Unit: '+d.unitText)),h('a',{class:'open',href:'#community/'+d.id},'Open the community'),cv,
    h('h2',{},near.length?'Communities with the same species':'No other community of the selection has these species'),...near.slice(0,14).map(([o,n])=>h('button',{class:'rel',onclick:()=>{picked=o.i;info();paint();}},h('span',{},o.title),h('span',{},String(n)))));
  const [c]=surface(cv);ring(c,d.siteList[0],75,75,73,COLORS[d.group]);
}
const seg=(id,map,get,put)=>{$(id).replaceChildren(...Object.entries(map).map(([key,[t]])=>h('button',{'aria-pressed':String(get()===key),onclick:()=>{put(key);seg(id,map,get,put);k=1;tx=ty=0;layout();paint();}},t)));};
addEventListener('layout',()=>{if(sky.clientWidth)info();});
export function update(){layout();if(picked!==null&&!now.siteSet.has(picked)){picked=null;}info();paint();}
/* The first arrangement, without zoom, links or a selected community. */
function reset(){by='group';size='species';k=1;tx=ty=0;picked=null;$('sky-links').checked=false;$('sky-min-l').hidden=true;$('sky-min').value=5;$('sky-min-o').textContent='5';keys();}
const keys=()=>{seg('sky-by',BY,()=>by,v=>by=v);seg('sky-size',SIZE,()=>size,v=>size=v);};
export function start(){
  keys();
  $('sky-links').onchange=()=>{$('sky-min-l').hidden=!$('sky-links').checked;paint();};$('sky-min').oninput=()=>{$('sky-min-o').textContent=$('sky-min').value;paint();};
  world().then(p=>{paths=p;paint();});return {update,reset};
}
