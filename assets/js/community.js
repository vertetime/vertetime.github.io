/* SPDX-License-Identifier: GPL-3.0-or-later */
/* Communities: every view of one site, linked by the year under the pointer. */
import {$,DB,S,h,cap,fmt,nice,clamp,surface,painter,Tip,tone,mix,balance,ticks,yearTicks,community,ring,sparkline,download,csvCell,copy,link,Route,COLORS,HUE,INK,INK2,LINE,SURFACE,ACCENT,SECOND,BALANCE,MATRIX,GHOST,FAINT,SHADE,now} from './core.js';
let site=null,c=null,year=0,timer=0,paused=null,audio=null,marked=0,painters=[];
/* Shades for the species of one group, from the ink to the paper of the layout, so that a species keeps its shade in every panel. */
const shade=j=>{const g=COLORS[DB.species[c.sp[j].p].group];return j<8?mix([SHADE[0],g,SHADE[1]],SHADE[2]+SHADE[3]*((j*3)%8)/7):GHOST;};
const L=46,R=18,B=22;
const X=w=>y=>L+(c.a===c.b?.5:(y-c.a)/(c.b-c.a))*(w-L-R);
const yearOf=(e,cv)=>{const b=cv.getBoundingClientRect();return clamp(Math.round(c.a+(e.clientX-b.left-L)/(cv.clientWidth-L-R)*(c.b-c.a)),c.a,c.b);};
function axes(x,w,H,lo,hi,o={}){
  const Y=v=>H-B-(v-lo)/((hi-lo)||1)*(H-B-10);x.fillStyle=INK2;x.strokeStyle=LINE;x.lineWidth=1;x.textAlign='right';
  for(const t of ticks(lo,hi,o.n||4)){const y=Math.round(Y(t))+.5;x.beginPath();x.moveTo(L,y);x.lineTo(w-R,y);x.stroke();x.fillText(nice(t),L-6,y+4);}
  x.textAlign='center';for(const y of yearTicks(c.a,c.b,w-L-R))x.fillText(y,X(w)(y),H-6);return Y;
}
const cursor=(x,w,H)=>{const q=X(w)(year);x.strokeStyle=INK;x.setLineDash([3,3]);x.lineWidth=1;x.beginPath();x.moveTo(q,4);x.lineTo(q,H-B);x.stroke();x.setLineDash([]);};
function trace(x,w,Y,get,color,width=1.8){x.beginPath();let up=true;for(let y=c.a;y<=c.b;y++){const v=get(y);if(v===null||v===undefined||!Number.isFinite(v)){up=true;continue;}up?x.moveTo(X(w)(y),Y(v)):x.lineTo(X(w)(y),Y(v));up=false;}x.strokeStyle=color;x.lineWidth=width;x.lineJoin='round';x.stroke();
  for(let y=c.a;y<=c.b;y++){const v=get(y),ok=q=>{const z=get(q);return z!==null&&z!==undefined&&Number.isFinite(z);};if(ok(y)&&!ok(y-1)&&!ok(y+1)){x.beginPath();x.arc(X(w)(y),Y(v),1.8,0,7);x.fillStyle=color;x.fill();}}}
/* A panel with one canvas. draw(x,w,H) paints it, tip(year) gives the rows of the tooltip. */
function panel(cls,title,sub,height,draw,o={}){
  const cv=h('canvas',{'aria-label':title,role:'img',style:'width:100%;height:'+height+'px'}),box=h('section',{class:'pane '+cls},h('h2',{},title,h('span',{},sub)),cv,o.note?h('p',{class:'note'},o.note):null);
  const p=painter(cv,()=>{if(!c)return;const [x,w,H]=surface(cv);draw(x,w,H,cv);});painters.push(p);
  cv.onpointermove=e=>{const y=o.at?o.at(e,cv):yearOf(e,cv);if(y===null)return Tip.hide();if(!o.at)go(y);const t=o.tip?.(y,e,cv);t?Tip.show(e,...t):Tip.hide();};cv.onpointerleave=()=>Tip.hide();if(o.click)cv.onclick=e=>o.click(e,cv);return box;
}
function go(y){if(y===year)return;year=y;$('c-year').textContent=y;$('c-range').value=y;painters.forEach(p=>p());values();}
const val=(j,y)=>c.at(c.sp[j],y),name=j=>DB.species[c.sp[j].p].name;
function values(){const rows=$('c-species')?.querySelectorAll('.sprow[data-j]')||[];for(const r of rows){const v=val(+r.dataset.j,year);r.children[2].textContent=v===null?'–':nice(v);}}

/* Select a species: its row, the axis of its series and its line in the ranks. */
function choose(j){
  marked=j;const box=$('c-species');if(!box)return;for(const r of box.querySelectorAll('.sprow[data-j]'))r.setAttribute('aria-pressed',String(+r.dataset.j===j));
  $('comm').children[1].querySelector('h2 span').textContent=name(j)+' and the other species of the site';painters.forEach(p=>p());
}
function showRow(){const box=$('c-species')?.querySelector('.body'),r=box?.querySelector('[aria-pressed=true]');if(r)box.scrollTop+=r.getBoundingClientRect().top-box.getBoundingClientRect().top-box.clientHeight/3;}

function draw(){
  const d=DB.datasets[site.d],n=c.sp.length,top=Math.min(n,8),col=COLORS[d.group],mixed=c.mixed,unit=d.unit==='unknown'?'The source does not state the unit.':cap(d.unitText),out=[];painters=[];
  const order=c.sp.map((_,j)=>j);
  /* Abundance */
  out.push(panel(n>1?'w7':'w12','Abundance',n>1?name(marked)+' and the other species of the site':unit,300,(x,w,H)=>{
    const s=c.sp[marked],Y=axes(x,w,H,0,s.max||1);for(const j of order)if(j!==marked){const m=c.sp[j].max||1;x.globalAlpha=n>25?.22:.4;trace(x,w,v=>Y(v/m*(s.max||1)),y=>val(j,y),FAINT,1);}
    x.globalAlpha=1;trace(x,w,Y,y=>val(marked,y),COLORS[s.g],2.4);const v=val(marked,year);cursor(x,w,H);if(v!==null){x.beginPath();x.arc(X(w)(year),Y(v),4.5,0,7);x.fillStyle=COLORS[s.g];x.fill();x.strokeStyle=SURFACE;x.lineWidth=2;x.stroke();}
  },{tip:y=>{const v=val(marked,y);return [String(y),[v===null?'No value':nice(v),name(marked),COLORS[c.sp[marked].g]]];},note:n>1?unit+' The axis is for the selected species. Each grey line is another species, drawn from zero to its own maximum.':null}));
  /* Table of species */
  if(n>1){
    const rows=order.map(j=>{const s=c.sp[j],b=h('button',{class:'sprow','data-j':j,'aria-pressed':String(j===marked),onclick:()=>choose(j),ondblclick:()=>Route.go('species',name(j)),title:'Select the species. Double-click for its page.'},h('i',{},name(j)),h('div',{}),h('span',{},''),h('span',{},nice(s.mean)));return b;});
    out.push(h('section',{class:'pane w5',id:'c-species'},h('h2',{},'Species',h('span',{},n+' species')),h('div',{class:'sprow sphead'},'Name',h('div',{},'Series, own scale'),h('span',{},'Year'),h('span',{},'Mean')),h('div',{class:'body',style:'max-height:285px'},rows)));
  }
  if(n>1&&!mixed){
    const T=c.X.map(r=>r.reduce((a,v)=>a+(v||0),0)),idx=new Map(c.years.map((y,i)=>[y,i]));
    const share=(j,i)=>T[i]>0?(c.X[i][j]||0)/T[i]:null;
    const legend=h('p',{class:'note'},...order.slice(0,top).map(j=>h('span',{style:'margin-right:12px;white-space:nowrap'},h('i',{class:'swatch',style:'background:'+shade(j)}),h('i',{},name(j)))),n>top?h('span',{},h('i',{class:'swatch',style:'background:'+GHOST}),(n-top)+' other species'):null);
    const comp=panel('w6','Composition','Share of the yearly total',270,(x,w,H)=>{
      const Y=axes(x,w,H,0,1),bw=(w-L-R)/Math.max(c.b-c.a,1);
      for(let i=0;i<c.years.length;i++){if(!T[i])continue;let u=0;const q=X(w)(c.years[i]),x0=Math.max(L,q-bw/2),x1=Math.min(w-R,q+bw/2);for(let j=0;j<=top;j++){const v=j<top?share(j,i):order.slice(top).reduce((a,k)=>a+share(k,i),0);if(!v)continue;x.fillStyle=shade(j);x.fillRect(x0,Y(u+v),x1-x0-(bw>6?1:0),Y(u)-Y(u+v)-(Y(u)-Y(u+v)>3?.8:0));u+=v;}}
      cursor(x,w,H);
    },{tip:y=>{const i=idx.get(y);return i===undefined?[y+', no survey']:[String(y),...order.map(j=>[share(j,i),j]).filter(z=>z[0]).sort((a,b)=>b[0]-a[0]).slice(0,8).map(([v,j])=>[(v*100).toFixed(v<.1?1:0)+' %',name(j),shade(j)])];}});comp.append(legend);out.push(comp);
    /* Ranks */
    const rk=c.X.map(r=>{const o=r.map((v,j)=>[v,j]).filter(z=>z[0]>0).sort((a,b)=>b[0]-a[0]||a[1]-b[1]),m=new Map();o.forEach(([,j],i)=>m.set(j,i+1));return m;}),deep=Math.min(10,Math.max(...rk.map(m=>m.size)));
    out.push(panel('w6','Rank of the species','1 is the most abundant species of the year',308,(x,w,H)=>{
      const right=w>520?138:R,XX=y=>L+(c.a===c.b?.5:(y-c.a)/(c.b-c.a))*(w-L-right),Y=r=>14+(r-1)/Math.max(deep-1,1)*(H-B-26);x.fillStyle=INK2;x.textAlign='right';for(let r=1;r<=deep;r++)x.fillText(r,L-14,Y(r)+4);x.textAlign='center';for(const y of yearTicks(c.a,c.b,w-L-right))x.fillText(y,XX(y),H-6);
      const step=(w-L-right)/Math.max(c.b-c.a,1),rad=clamp(step*.3,1.6,5);
      for(const j of [...order].reverse()){const hot=j===marked;x.strokeStyle=x.fillStyle=j<top?shade(j):GHOST;x.lineWidth=hot?3.4:j<top?2:1;x.beginPath();let up=true,py;c.years.forEach((y,i)=>{const r=rk[i].get(j);if(!r||r>deep){up=true;return;}if(up||y-c.years[i-1]>1)x.moveTo(XX(y),Y(r));else{const m=(XX(y)+XX(c.years[i-1]))/2;x.bezierCurveTo(m,py,m,Y(r),XX(y),Y(r));}py=Y(r);up=false;});x.stroke();c.years.forEach((y,i)=>{const r=rk[i].get(j);if(r&&r<=deep){x.beginPath();x.arc(XX(y),Y(r),hot?rad+1:rad,0,7);x.fill();}});}
      if(right>R){const i=c.years.length-1;x.textAlign='left';x.fillStyle=INK;x.font='italic 11.5px "Space Grotesk"';for(const [j,r] of rk[i])if(r<=deep){let t=name(j).replace(/^(\w)\w+/,'$1.');while(x.measureText(t).width>right-18)t=t.slice(0,-2)+'…';x.fillText(t,XX(c.b)+10,Y(r)+4);}}
      const q=XX(year);x.strokeStyle=INK;x.setLineDash([3,3]);x.lineWidth=1;x.beginPath();x.moveTo(q,4);x.lineTo(q,H-B);x.stroke();x.setLineDash([]);
    },{tip:y=>{const i=idx.get(y);return i===undefined?[y+', no survey']:[String(y),...[...rk[i]].slice(0,8).map(([j,r])=>[r+'.',name(j)])];}}));
  }
  if(n>1){
    /* Species by years */
    const rows=Math.min(n,40);
    out.push(panel('w6','Departure from the mean','Each species against its own mean, in standard deviations',Math.max(210,rows*13+B+6),(x,w,H)=>{
      const dy=(H-B-4)/rows,bw=(w-L-R)/(c.b-c.a+1);for(let j=0;j<rows;j++){const s=c.sp[j];for(let y=c.a;y<=c.b;y++){const v=val(j,y);if(v===null)continue;x.fillStyle=s.sd>0?balance((v-s.mean)/s.sd):BALANCE[2];x.fillRect(L+(y-c.a)*bw,j*dy,Math.max(bw-(bw>5?1:0),.8),dy-(dy>5?1:0));}
        x.fillStyle=j===marked?INK:INK2;x.textAlign='right';if(dy>9)x.fillText(j+1,L-6,j*dy+dy/2+4);}
      x.fillStyle=INK2;x.textAlign='center';for(const y of yearTicks(c.a,c.b,w-L-R))x.fillText(y,L+(y-c.a+.5)*bw,H-6);x.strokeStyle=INK;x.lineWidth=1;x.strokeRect(L+(year-c.a)*bw-.5,0,bw,rows*dy);
    },{at:(e,cv)=>{const b=cv.getBoundingClientRect(),y=c.a+Math.floor((e.clientX-b.left-L)/((cv.clientWidth-L-R)/(c.b-c.a+1))),j=Math.floor((e.clientY-b.top)/((cv.clientHeight-B-4)/rows));if(y<c.a||y>c.b||j<0||j>=rows)return null;go(y);return [y,j];},tip:([y,j])=>{const v=val(j,y),s=c.sp[j];return [name(j)+', '+y,v===null?['No value','']:[nice(v),'value'],v!==null&&s.sd>0?[((v-s.mean)/s.sd).toFixed(2)+' SD','from its mean']:null];},note:'Blue is below the mean and red is above it. The rows have the order of the list of species'+(n>rows?', first '+rows+' species.':'.')}));
    /* Diversity */
    const key=[['S',mixed?'Species':'Species (order 0)',INK],...(mixed?[]:[['q1','Effective species (order 1)',ACCENT],['q2','Effective species (order 2)',COLORS[0]]])],ai=new Map(c.years.map((y,i)=>[y,c.alpha[i]])),mx=Math.max(1,...c.alpha.map(a=>a.S));
    const div=panel('w6',mixed?'Species richness':'Hill numbers',mixed?'Species above zero in the year':'Effective number of species',Math.max(188,Math.min(rows*13+B-16,360)),(x,w,H)=>{const Y=axes(x,w,H,0,mx);for(const [k,,color] of key)trace(x,w,Y,y=>ai.get(y)?.[k]??null,color,2);cursor(x,w,H);},{tip:y=>ai.has(y)?[String(y),...key.map(([k,t,color])=>[nice(ai.get(y)[k]),t,color])]:[y+', no survey']});
    div.append(h('p',{class:'note'},...key.map(([,t,color])=>h('span',{style:'margin-right:14px;white-space:nowrap'},h('i',{class:'swatch',style:'background:'+color}),t))),...(mixed?[h('p',{class:'note'},'The species of this dataset have different units. Shares and distances that use abundance are not shown.')]:[]));out.push(div);
  }
  const P=c.path;
  if(P){
    /* Trajectory */
    let pts=[];
    out.push(panel('w4','Path of the community',Math.round(100*(P.share[0]+P.share[1]))+' % of the variation on two axes',330,(x,w,H)=>{
      const lo=k=>Math.min(...P[k]),hi=k=>Math.max(...P[k]),s=Math.min((w-50)/((hi('x')-lo('x'))||1),(H-50)/((hi('y')-lo('y'))||1)),mx=(lo('x')+hi('x'))/2,my=(lo('y')+hi('y'))/2;pts=P.index.map((i,k)=>[w/2+(P.x[k]-mx)*s,H/2-(P.y[k]-my)*s,c.years[i]]);
      const m=pts.length;for(let i=1;i<m;i++){x.strokeStyle=tone(.15+.85*i/m);x.lineWidth=1.8;x.setLineDash(pts[i][2]-pts[i-1][2]>1?[4,4]:[]);x.beginPath();x.moveTo(pts[i-1][0],pts[i-1][1]);x.lineTo(pts[i][0],pts[i][1]);x.stroke();}x.setLineDash([]);
      pts.forEach((p,i)=>{x.beginPath();x.arc(p[0],p[1],p[2]===year?7:3.6,0,7);x.fillStyle=tone(.15+.85*i/m);x.fill();x.strokeStyle=p[2]===year?INK:SURFACE;x.lineWidth=p[2]===year?2:1.2;x.stroke();});
      x.fillStyle=INK;x.textAlign='center';for(const p of [pts[0],pts[m-1]])x.fillText(p[2],p[0],p[1]-10);
    },{at:(e,cv)=>{const b=cv.getBoundingClientRect(),q=pts.reduce((a,p)=>{const z=Math.hypot(p[0]-e.clientX+b.left,p[1]-e.clientY+b.top);return z<a[0]?[z,p[2]]:a;},[30,null]);if(q[1]!==null)go(q[1]);return q[1];},tip:y=>[String(y)],note:'Principal coordinates of the Bray-Curtis dissimilarity. Near points are years with a similar community. Early years have a faint colour and late years a strong one.'}));
    /* Recurrence */
    const m=c.years.length;
    out.push(panel('w4','Dissimilarity of all pairs of years','Bray-Curtis, 0 to 1',330,(x,w,H)=>{
      const s=Math.min(w-L-4,H-B-4),q=s/m;for(let i=0;i<m;i++)for(let j=0;j<m;j++){const v=c.D[i][j];x.fillStyle=Number.isFinite(v)?mix(MATRIX,v):SURFACE;x.fillRect(L+i*q,4+(m-1-j)*q,q+.35,q+.35);}
      x.fillStyle=INK2;const st=Math.max(1,Math.ceil(m/6));for(let i=0;i<m;i+=st){x.textAlign='center';x.fillText(c.years[i],L+(i+.5)*q,s+18);x.textAlign='right';x.fillText(c.years[i],L-5,4+(m-1-i+.5)*q+4);}
      const i=c.years.indexOf(year);if(i>=0){x.strokeStyle=COLORS[0];x.lineWidth=1.5;x.strokeRect(L+i*q,4,q,s);x.strokeRect(L,4+(m-1-i)*q,s,q);}
    },{at:(e,cv)=>{const b=cv.getBoundingClientRect(),q=Math.min(cv.clientWidth-L-4,cv.clientHeight-B-4)/m,i=Math.floor((e.clientX-b.left-L)/q),j=m-1-Math.floor((e.clientY-b.top-4)/q);if(i<0||j<0||i>=m||j>=m)return null;go(c.years[i]);return [i,j];},tip:([i,j])=>[c.years[i]+' and '+c.years[j],[Number.isFinite(c.D[i][j])?c.D[i][j].toFixed(3):'–','dissimilarity']],note:'Cells with a strong colour are similar pairs. A block of them is a period with a stable composition.'}));
  }
  if(n>1){
    const st=new Map(c.steps.map(s=>[s.y,s]));
    out.push(panel(P?'w4':'w12','Change since the previous survey','Sørensen dissimilarity',330,(x,w,H)=>{const Y=axes(x,w,H,0,1),bw=clamp((w-L-R)/Math.max(c.b-c.a,1)-2,1.2,18);for(const s of c.steps){if(!Number.isFinite(s.sor))continue;const q=X(w)(s.y)-bw/2;x.globalAlpha=s.gap>1?.45:1;x.fillStyle=ACCENT;x.fillRect(q,Y(s.sim||0),bw,Y(0)-Y(s.sim||0));x.fillStyle=SECOND;x.fillRect(q,Y(s.sor),bw,Y(s.sim||0)-Y(s.sor));}x.globalAlpha=1;if(!mixed)trace(x,w,Y,y=>st.get(y)?.bray??null,INK,1.4);cursor(x,w,H);},
      {tip:y=>{const s=st.get(y);return s?[(y-s.gap)+' to '+y,[nice(s.sor),'Sørensen'],[nice(s.sim),'replacement of species',ACCENT],[nice(s.nes),'difference in richness',SECOND],mixed?null:[nice(s.bray),'Bray-Curtis']]:[y+', no previous survey'];},note:'Green: replacement of species. Orange: nestedness, a difference in richness.'+(mixed?'':' Line: Bray-Curtis.')+(c.steps.some(s=>s.gap>1)?' Pale bars cross a gap of more than one year.':'')}));
  }
  /* Environment */
  const wide=site.cov.length%3===0?'w4':site.cov.length%4===0?'w3':site.cov.length===1?'w12':site.cov.length===2?'w6':'w4';for(const v of site.cov){const k=v.v.filter(z=>z!==null),lo=Math.min(...k),hi=Math.max(...k),get=y=>v.v[y-v.y0]??null;out.push(panel(wide,v.name,v.unit||'Unit not stated',170,(x,w,H)=>{const Y=axes(x,w,H,lo,hi===lo?lo+1:hi,{n:3});trace(x,w,Y,get,INK2,1.8);cursor(x,w,H);},{tip:y=>[String(y),[get(y)===null?'No value':nice(get(y)),v.unit||'']]}));}
  /* Source and code */
  const code={R:`library(VerteTIME)\ndata(vertetime)\nx <- vt_filter(vertetime, dataset_id == "${d.id}")\nvt_community_summary(x)\nvt_plot_community_spotlight(vertetime, "${d.id}")`,Python:`import pandas as pd\nx = pd.read_csv("https://vertetime.github.io/api/v1/datasets/${d.id}.csv")\nx.pivot_table(index="year", columns="species_id", values="value")`};
  const pre=h('pre',{},code.R),tabs=h('span',{class:'seg'},...Object.keys(code).map((k,i)=>h('button',{'aria-pressed':String(!i),onclick:e=>{pre.textContent=code[k];for(const b of tabs.children)b.setAttribute('aria-pressed',b===e.target);}},k)));
  out.push(h('section',{class:'pane w6 row1'},h('h2',{},'Original study'),h('p',{style:'margin:0 0 6px'},d.cite),h('p',{class:'note'},link(d.url)||'No stable address is recorded for this source.'),h('p',{class:'note'},'Origin of the values: '+d.origin+'.'),h('p',{class:'note'},'Terms of the source: ',link(d.licenceUrl,d.licence)||d.licence,'. ',d.condition?d.condition+' ':'','Cite the original study with the compilation.')),
    h('section',{class:'pane w6'},h('h2',{},'Code',tabs),pre,h('div',{class:'tools'},h('button',{class:'btn',onclick:e=>copy(pre.textContent,e.target)},'Copy the code'))));
  $('comm').replaceChildren(head(d),...out);
  const list=$('c-species')?.querySelectorAll('.sprow[data-j]')||[];for(const r of list)sparkline(r.children[1],c.sp[+r.dataset.j],HUE[c.sp[+r.dataset.j].g],24);values();painters.forEach(p=>p());
  const rg=$('c-ring'),[x,w]=surface(rg);ring(x,site,w/2,w/2,w/2-2,col,{max:16});
}
function head(d){
  const csv=()=>download(site.id+'.csv',['dataset_id,site_id,species_id,year,value',...c.sp.flatMap(s=>s.v.map((v,i)=>[d.id,site.id,DB.species[s.p].name.replace(/ /g,'_'),s.y0+i,v]).map(r=>r.map(csvCell).join(',')))].join('\n')+'\n');
  const sites=d.siteList.length>1?h('select',{'aria-label':'Site',onchange:e=>Route.go('community',e.target.value)},...d.siteList.map(s=>h('option',{value:s.id,selected:s===site},s.label))):null;
  const own=DB.atSite[site.i],all=[...DB.communities,...DB.atSite.filter(q=>q.species<2)],i=all.indexOf(own),step=k=>all[(i+k+all.length)%all.length];
  return h('section',{class:'pane',id:'c-head'},h('h1',{},own.title),h('p',{class:'meta'},h('i',{class:'swatch',style:'background:'+HUE[d.group]}),`${site.id}. ${d.siteList.length>1?'One of the '+d.siteList.length+' sites of the study. ':''}${d.country}. ${d.realm}. ${c.a}–${c.b}, ${c.years.length} sampled years, ${c.sp.length} species.${site.lat===null?' No coordinates are recorded.':''}`),h('p',{},d.unit==='unknown'?'The source does not state the unit of the values.':'Values: '+d.unitText),
    h('div',{class:'tools'},sites,h('button',{class:'play',id:'c-play',onclick:play},'Play'),h('button',{class:'btn',id:'c-reset',title:'Return to the first year',onclick:()=>reset()},'Reset'),h('output',{id:'c-year'},String(year)),h('input',{type:'range',id:'c-range','aria-label':'Year',min:c.a,max:c.b,value:year,style:'width:190px;accent-color:var(--accent)',oninput:e=>go(+e.target.value)}),h('button',{class:'btn',id:'c-sound','aria-pressed':String(!!audio),title:'Each species is a note. A louder note is a higher abundance.',onclick:sound},audio?'Sound on':'Sound off'),
      h('button',{class:'btn',onclick:csv},'CSV of the site'),h('a',{class:'btn',href:'api/v1/datasets/'+d.id+'.json',download:d.id+'.json'},'JSON'),h('a',{class:'btn',href:'study/'+d.id+'.html'},'Page to cite'),h('a',{class:'btn',href:'#community/'+step(-1).id},'Previous'),h('a',{class:'btn',href:'#community/'+step(1).id},'Next')),
    h('canvas',{id:'c-ring','aria-label':'Ring of the community. Years run clockwise from the top. Each circle is a species.',role:'img'}));
}
/* Sound: the species take the notes of a pentatonic scale, the most abundant species the lowest note. */
function sound(){if(audio){audio.close();audio=null;}else audio=new AudioContext();const b=$('c-sound');b.textContent=audio?'Sound on':'Sound off';b.setAttribute('aria-pressed',String(!!audio));if(audio)note();}
function note(){
  if(!audio)return;const t=audio.currentTime+.01,S=[0,2,4,7,9],bus=audio.createGain();bus.gain.value=.55;bus.connect(audio.destination);
  c.sp.slice(0,15).forEach((s,j)=>{const v=val(j,year);if(!v)return;const o=audio.createOscillator(),g=audio.createGain(),a=.2*Math.sqrt(v/(s.max||1))/Math.sqrt(Math.min(c.sp.length,15));o.type='triangle';o.frequency.value=130.81*2**((S[j%5]+12*Math.floor(j/5))/12);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a,t+.02);g.gain.exponentialRampToValueAtTime(.0004,t+.5);o.connect(g).connect(bus);o.start(t);o.stop(t+.55);});
}
/* Play starts in the first year, and continues after a pause. */
function stop(){if(timer)paused=year;clearInterval(timer);timer=0;if($('c-play'))$('c-play').textContent='Play';}
function play(){if(timer)return stop();if(year!==paused||year>=c.b)go(c.a);$('c-play').textContent='Pause';note();timer=setInterval(()=>{if(year>=c.b)return stop();go(year+1);note();},audio?340:260);}
export function reset(){stop();paused=null;if(c)go(c.a);}
export function update(n){
  const one=n.sites.filter(s=>s.series.length<2).map(s=>DB.atSite[s.i]);
  $('list-n').textContent=n.communities.length+' of '+DB.communities.length;
  const row=d=>{const cv=h('canvas',{'aria-hidden':'true'}),b=h('button',{'data-s':d.i,'aria-current':site===d.site?'true':null,onclick:()=>Route.go('community',d.id)},cv,h('span',{},h('b',{},d.title),h('small',{},`${d.y0}–${d.y1}, ${d.species} sp.`)));cv._draw=()=>seen.observe(cv);cv._draw();return b;};
  $('list').replaceChildren(...n.communities.map(row),...(one.length?[h('h3',{},'Sites with one species'),...one.map(row)]:[]));
}
const seen=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){seen.unobserve(e.target);const d=DB.atSite[+e.target.parentNode.dataset.s],[x,w]=surface(e.target);ring(x,d.siteList[0],w/2,w/2,w/2-1,COLORS[d.group],{max:6});}},{rootMargin:'200px'});
/* The legends of a community have mixed colours, so a change of layout builds the page again, at once or at the next visit. */
let stale=false;
addEventListener('layout',()=>{if(!site)return;if($('comm').clientWidth){stop();draw();}else stale=true;});
/* The first site of a dataset inside the selection, and the site that opens without an address: the longest series of the
   species of the search, or the dataset with most species and years. */
const first=d=>d&&(d.siteList.find(q=>now.siteSet.has(q.i))||d.siteList[0]);
const best=()=>now.taxa&&now.series.length?DB.sites[now.series.reduce((a,b)=>b.n>a.n?b:a).s]:first([...now.datasets].sort((a,b)=>b.species*b.sampled-a.species*a.sampled)[0]);
/* A search moves the page to a community of its result. */
export function follow(n){if(!S.q||!site||!n.sites.length)return;const s=n.siteSet.has(site.i)?site:best();Route.id=s.id;open(s.id);}
export function open(id){
  const s=DB.sites.find(q=>q.id===id)||first(DB.byId.get(id))||(site&&now.siteSet.has(site.i)?site:null)||best()||site||DB.sites[0];
  /* The species of the link, or the most abundant species of the selection. */
  const mark=Route.mark,all=new Set(now.series),find=()=>Math.max(0,c.sp.findIndex(q=>mark===null?all.has(q):q.p===mark));Route.mark=null;
  stop();if(s===site&&$('c-head')&&!stale){if(mark!==null||!all.has(c.sp[marked])){choose(find());showRow();}return;}
  stale=false;site=s;c=community(s);marked=find();year=c.a;paused=null;draw();showRow();
  for(const b of $('list').children){const on=b.dataset.s===String(s.i);on?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current');if(on){const p=$('list');p.scrollTop=b.offsetTop-p.clientHeight/3;}}
}
export function hide(){stop();if(audio){audio.close();audio=null;if($('c-sound'))$('c-sound').textContent='Sound off';}}
