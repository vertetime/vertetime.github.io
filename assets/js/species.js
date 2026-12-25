/* SPDX-License-Identifier: GPL-3.0-or-later */
/* Species: a taxonomic wheel, and one page for each species with its series in all the sites. */
import {$,DB,h,cap,fmt,nice,clamp,surface,painter,Tip,bars,sparkline,yearTicks,link,Route,COLORS,HUE,INK,INK2,LINE,SURFACE,SEA,LAND,onto,places,mix,now} from './core.js';
import {world,equalEarth,WX,WY} from './geo.js';
const tree=$('tree');let k=1,tx=0,ty=0,leaves=[],arcs=[],pick=null,over=null,drag=null,paths;
function build(){
  const list=DB.species.filter(s=>s.series.length).sort((a,b)=>a.group-b.group||a.order.localeCompare(b.order)||a.family.localeCompare(b.family)||a.name.localeCompare(b.name));
  /* A small gap between the groups and between the orders. */
  let u=0;const at=[];list.forEach((s,i)=>{const p=list[i-1];if(p&&p.group!==s.group)u+=7;else if(p&&p.order!==s.order)u+=1.6;at.push(u);u++;});const full=u+7,A=x=>-Math.PI/2+x/full*Math.PI*2;
  leaves=list.map((s,i)=>({s,a:A(at[i]+.5),n:new Set(s.series.map(q=>q.s)).size}));
  const span=(key,label,r0,r1)=>{const o=[];let i=0;while(i<list.length){let j=i;while(j+1<list.length&&key(list[j+1])===key(list[i]))j++;o.push({t:label(list[i]),g:list[i].group,a:A(at[i]),b:A(at[j]+1),r0,r1,n:j-i+1});i=j+1;}return o;};
  arcs=[...span(s=>s.group,s=>DB.groups[s.group],.2,.4),...span(s=>s.group+s.order,s=>s.order,.41,.62),...span(s=>s.group+s.order+s.family,s=>s.family,.63,.8)];
}
const view=()=>{const w=tree.clientWidth,H=tree.clientHeight,R=Math.min(w,H)/2-10;return [w/2+tx*k,H/2+ty*k,R*k];};
const paint=painter(tree,()=>{
  const [c,w,H]=surface(tree),[cx,cy,R]=view();
  for(const a of arcs){
    c.beginPath();c.arc(cx,cy,a.r1*R,a.a,a.b);c.arc(cx,cy,a.r0*R,a.b,a.a,true);c.closePath();c.fillStyle=a.r0<.3?COLORS[a.g]:mix([COLORS[a.g],SURFACE],a.r0<.5?.35:.66);c.globalAlpha=over===a?.75:1;c.fill();c.globalAlpha=1;c.strokeStyle=SURFACE;c.lineWidth=.7;c.stroke();
    const mid=(a.a+a.b)/2,rm=(a.r0+a.r1)/2*R,arc=(a.b-a.a)*rm,room=(a.r1-a.r0)*R-6;if(arc<11)continue;
    const big=a.r0<.3;c.font=(big?'600 ':'')+clamp(big?R*.05:arc*.75,9.5,big?20:13)+'px "Space Grotesk"';c.fillStyle=big?onto(a.g):INK;c.textAlign='center';let t=a.t;const wide=c.measureText(t).width;
    c.save();c.translate(cx+Math.cos(mid)*rm,cy+Math.sin(mid)*rm);
    if(big&&wide<arc*.8){let r=mid+Math.PI/2;if(Math.sin(mid)>0)r+=Math.PI;c.rotate(r);}else{const m=c.measureText(t).width;if(m>room)c.font=(big?'600 ':'')+Math.max(8.5,(big?clamp(R*.05,9.5,20):parseFloat(c.font))*room/m)+'px "Space Grotesk"';while(c.measureText(t).width>room&&t.length>4)t=t.slice(0,-2)+'…';c.rotate(Math.cos(mid)<0?mid+Math.PI:mid);}
    c.fillText(t,0,4);c.restore();
  }
  for(const l of leaves){
    const r=(.815+.02)*R,x=cx+Math.cos(l.a)*r,y=cy+Math.sin(l.a)*r;l.x=x;l.y=y;if(x<-90||y<-90||x>w+90||y>H+90)continue;const len=Math.sqrt(l.n)*.022*R,on=pick===l.s||over===l;
    c.beginPath();c.moveTo(cx+Math.cos(l.a)*.812*R,cy+Math.sin(l.a)*.812*R);c.lineTo(cx+Math.cos(l.a)*(.812*R+len),cy+Math.sin(l.a)*(.812*R+len));c.strokeStyle=on?INK:COLORS[l.s.group];c.lineWidth=clamp(R*.0065,1.2,5)+(on?1:0);c.lineCap='round';c.stroke();l.x=cx+Math.cos(l.a)*(.812*R+len);l.y=cy+Math.sin(l.a)*(.812*R+len);
    if(R*2*Math.PI*.85/leaves.length>10.5){c.save();c.translate(cx+Math.cos(l.a)*(.812*R+len+7),cy+Math.sin(l.a)*(.812*R+len+7));const left=Math.cos(l.a)<0;c.rotate(left?l.a+Math.PI:l.a);c.textAlign=left?'right':'left';c.font='italic '+(on?'600 ':'')+'11.5px "Space Grotesk"';if(on){const m=c.measureText(l.s.name).width;c.fillStyle=SURFACE+'ee';c.fillRect(left?-m-3:-3,-8,m+6,16);}c.fillStyle=INK;c.fillText(l.s.name,0,4);c.restore();}
    else if(on){c.font='italic 600 12.5px "Space Grotesk"';const m=c.measureText(l.s.name).width,q=clamp(l.x+(Math.cos(l.a)<0?-m/2-8:m/2+8),m/2+6,w-m/2-6),z=clamp(l.y+(Math.sin(l.a)<0?-10:14),14,H-6);c.fillStyle=SURFACE+'ee';c.fillRect(q-m/2-3,z-12,m+6,17);c.fillStyle=INK;c.textAlign='center';c.fillText(l.s.name,q,z);}
  }
});
const pos=e=>{const b=tree.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top];};
function hit(x,y){const [cx,cy,R]=view(),r=Math.hypot(x-cx,y-cy)/R;let a=Math.atan2(y-cy,x-cx);if(a<-Math.PI/2)a+=2*Math.PI;if(r>.805&&r<1.02){let b=null,m=.03;for(const l of leaves){const z=Math.abs(l.a-a);if(z<m){m=z;b=l;}}return b;}return arcs.find(q=>r>=q.r0&&r<=q.r1&&a>=q.a&&a<=q.b)||null;}
function zoom(f,x,y){const n=clamp(k*f,1,14),w=tree.clientWidth/2,H=tree.clientHeight/2;tx+=(x-w)*(1/n-1/k);ty+=(y-H)*(1/n-1/k);k=n;if(k===1)tx=ty=0;paint();}
tree.onwheel=e=>{if(k===1&&e.deltaY>0)return;e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-150,150)*.0024),...pos(e));};
tree.onpointerdown=e=>{tree.setPointerCapture(e.pointerId);drag={p:pos(e),tx,ty,moved:false};};
tree.onpointermove=e=>{const p=pos(e);if(drag){const dx=p[0]-drag.p[0],dy=p[1]-drag.p[1];if(Math.hypot(dx,dy)>3)drag.moved=true;if(drag.moved&&k>1){tx=drag.tx+dx/k;ty=drag.ty+dy/k;paint();}return;}const q=hit(...p);if(q!==over){over=q;paint();}tree.style.cursor=q?'pointer':'';if(!q)return Tip.hide();q.s?Tip.show(e,q.s.name,[q.s.family,q.s.order],[String(q.n),q.n===1?'site':'sites',COLORS[q.s.group]]):Tip.show(e,q.t,[String(q.n),'species',COLORS[q.g]]);};
tree.onpointerup=e=>{const d=drag;drag=null;if(!d||d.moved)return;const q=hit(...pos(e));if(!q)return;if(q.s)Route.go('species',q.s.name);else{const m=(q.a+q.b)/2,R=Math.min(tree.clientWidth,tree.clientHeight)/2-12,n=clamp(2.2*Math.PI/Math.max(q.b-q.a,.12),1,9);k=n<1.6?1:n;tx=k===1?0:-Math.cos(m)*R*.78;ty=k===1?0:-Math.sin(m)*R*.78;paint();}};
tree.onpointerleave=()=>{Tip.hide();if(over){over=null;paint();}};tree.ondblclick=()=>reset();$('tree-reset').onclick=()=>reset();
function reset(){k=1;tx=ty=0;paint();}
tree.onkeydown=e=>{if(e.key==='+')zoom(1.5,tree.clientWidth/2,tree.clientHeight/2);if(e.key==='-')zoom(1/1.5,tree.clientWidth/2,tree.clientHeight/2);};
function page(){
  const s=pick,box=$('sp-body'),n=new Set(s.series.map(q=>q.s)).size,rel=DB.species.filter(x=>x!==s&&x.family===s.family&&x.group===s.group&&x.series.length),map=h('canvas',{role:'img','aria-label':'Sites with '+s.name}),series=[...s.series].sort((a,b)=>b.n-a.n);
  const cards=series.map(q=>{const d=DB.datasets[q.d],t=DB.sites[q.s];return h('a',{class:'spcard',href:'#community/'+t.id,'data-mark':s.i,style:'text-decoration:none;color:inherit'},h('b',{},t.label),h('small',{},`${d.country}. ${q.a}–${q.b}, ${q.n} values, maximum ${nice(q.max)}. ${d.unit==='unknown'?'Unit not stated.':cap(d.unitText)}`),h('div',{}));});
  box.replaceChildren(h('h2',{},h('i',{},s.name)),h('p',{class:'note'},h('i',{class:'swatch',style:'background:'+HUE[s.group]}),`${s.class}, ${s.order}, ${s.family}. ${n} ${n===1?'site':'sites'}, ${fmt(series.reduce((a,q)=>a+q.n,0))} annual values. `,link('https://www.gbif.org/species/search?q='+encodeURIComponent(s.name),'Search in GBIF')),map,
    h('h3',{},'Series'),h('p',{class:'note'},'Each series has its own scale, from zero to its maximum. The units differ between sites.'),...cards,rel.length?h('h3',{},'Other species of '+s.family):null,h('div',{},...rel.map(x=>h('a',{class:'pill',href:'#species/'+x.name,style:'text-decoration:none;color:inherit;font-style:italic'},x.name))));
  cards.forEach((e,i)=>sparkline(e.lastChild,series[i],HUE[s.group],46));box.scrollTop=0;
  world().then(p=>{if(pick!==s)return;painter(map,()=>{const [c,w,H]=surface(map),z=Math.min(w/(2*WX),H/(2*WY));c.save();c.translate(w/2,H/2);c.scale(z,z);c.fillStyle=SEA;c.fill(p.globe);c.fillStyle=LAND;c.fill(p.land,'evenodd');c.restore();for(const i of new Set(s.series.map(q=>q.s))){const q=DB.sites[i];if(q.lat===null)continue;const [x,y]=equalEarth(q.lon,q.lat);c.beginPath();c.arc(w/2+x*z,H/2-y*z,4.5,0,7);c.fillStyle=COLORS[s.group];c.fill();c.strokeStyle=SURFACE;c.lineWidth=1.4;c.stroke();}})();});
}
/* A search for one species opens its page. */
const named=()=>now.taxa?.size===1?DB.species[[...now.taxa][0]].name:'';
export function follow(){const n=named();if(n){Route.id=n;open(n);}}
export function open(id){
  id||=named();
  const s=DB.species.find(x=>x.name.toLowerCase()===(id||'').replace(/_/g,' ').toLowerCase());
  if(s&&s!==pick||!pick){pick=s||[...DB.species].sort((a,b)=>b.series.length-a.series.length)[0];page();paint();}
}
export function start(){
  build();const wide=leaves.filter(l=>l.n>1).sort((a,b)=>b.n-a.n||a.s.name.localeCompare(b.s.name)).slice(0,45);
  bars($('b-wide'),wide.map(l=>[l.s.name,l.n,l.s.name,HUE[l.s.group]]),{pick:n=>{Route.go('species',n);}});return {open,follow};
}
