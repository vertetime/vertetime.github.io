/* SPDX-License-Identifier: GPL-3.0-or-later */
/* Shared parts of the site: elements, formats, data, selection, tooltip and chart helpers. */
import * as M from './metrics.js';
export const $=id=>document.getElementById(id);
export const fmt=x=>Number(x).toLocaleString('en-US');
export const clamp=(a,b,c)=>Math.max(b,Math.min(a,c));
export const nice=x=>x===null||!Number.isFinite(x)?'–':x===0?'0':Math.abs(x)>=1e6?(x/1e6).toPrecision(3).replace(/\.?0+$/,'')+' M':Math.abs(x)>=1000?fmt(Math.round(x)):Math.abs(x)<.001?x.toExponential(1):fmt(Number(x.toPrecision(3)));
export const RAD=Math.PI/180;
export const still=matchMedia('(prefers-reduced-motion: reduce)');
/* Two layouts. A drawing reads these colours each time that it draws; the style sheet has the same colours as variables. */
const LAYOUTS={
  day:{COLORS:['#c9540f','#cb9c12','#a8408f','#0f9d7a','#2a78c2'],INK:'#14171a',INK2:'#5b6168',LINE:'#d5d6cf',SURFACE:'#f6f6f2',ACCENT:'#0b6e63',SECOND:'#e0a37e',
    RAMP:['#cfe3dc','#86bfb2','#36907f','#0b6e63','#043f3a'],BALANCE:['#1c5cab','#6da7ec','#e1e0d9','#ec8a72','#b3321c'],MATRIX:['#043f3a','#0b6e63','#86bfb2','#e9efe9'],
    GHOST:'#b9bcb5',FAINT:'#9aa09a',SEA:'#e6e7e0',GRID:'#dadbd3',LAND:'#d2d3ca',RIM:'#aeb3ac',NONE:'#8a8f88',SHADE:['#14171a','#f1efe6',.12,.68]},
  night:{COLORS:['#c14820','#bc9225','#ab2b92','#1ab69c','#1a7cf0'],INK:'#e6ebf0',INK2:'#a3b1bf',LINE:'#2b3947',SURFACE:'#141c25',ACCENT:'#4fc3b1',SECOND:'#c98a62',
    RAMP:['#1f3d3f','#24665e','#2f9485','#58c4b3','#b5f0e4'],BALANCE:['#8fc0fa','#3f7fd0','#3a4550','#cc5f42','#ffa791'],MATRIX:['#b5f0e4','#4fb5a5','#24564f','#1a252f'],
    GHOST:'#55636f',FAINT:'#8b99a6',SEA:'#0e151c',GRID:'#1c2732',LAND:'#2e3b48',RIM:'#4a5966',NONE:'#76838f',SHADE:['#10161d','#fbf6ea',.36,.56]}};
export let COLORS,INK,INK2,LINE,SURFACE,ACCENT,SECOND,RAMP,BALANCE,MATRIX,GHOST,FAINT,SEA,GRID,LAND,RIM,NONE,SHADE;
function dress(){({COLORS,INK,INK2,LINE,SURFACE,ACCENT,SECOND,RAMP,BALANCE,MATRIX,GHOST,FAINT,SEA,GRID,LAND,RIM,NONE,SHADE}=LAYOUTS[document.documentElement.dataset.theme]||LAYOUTS.day);}
dress();
addEventListener('layout',()=>{dress();for(const e of document.querySelectorAll('canvas'))e._draw?.();});
/* Text on the colour of a group: dark on the two light colours, so that the contrast stays above 4. */
export const onto=g=>g===1||g===3?'#14171a':'#fff';
/* The colours of the groups as variables, for elements of the page. */
export const HUE=[0,1,2,3,4].map(i=>'var(--g'+i+')');
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
export const mix=(stops,t)=>{const s=stops.map(rgb),u=clamp(t,0,1)*(s.length-1),i=Math.min(s.length-2,Math.floor(u)),f=u-i;return 'rgb('+s[i].map((v,j)=>Math.round(v+(s[i+1][j]-v)*f))+')';};
export const tone=t=>mix(RAMP,t);
/* Below and above the own mean of a series: blue, grey, red. */
export const balance=z=>mix(BALANCE,(clamp(z,-1.5,1.5)+1.5)/3);

/* h('a',{href:'x',onclick:f},'text',node): text enters as text and never as markup. */
export function h(tag,props,...kids){
  const e=/^(svg|path|line|circle|rect|g|text|polyline|tspan|title)$/.test(tag)?document.createElementNS('http://www.w3.org/2000/svg',tag):document.createElement(tag);
  for(const [k,v] of Object.entries(props||{})){
    if(v===undefined||v===null||v===false)continue;
    if(k.startsWith('on')||k==='value'||k==='checked')e[k]=v;else e.setAttribute(k,v===true?'':v);
  }
  for(const k of kids.flat(9))if(k!==null&&k!==undefined&&k!==false)e.append(k);
  return e;
}
export const cap=t=>t?t[0].toUpperCase()+t.slice(1):t;
export const dot=g=>h('i',{class:'swatch',style:'background:'+HUE[g]});
export const link=(url,text)=>/^https?:/i.test(url||'')?h('a',{href:url,target:'_blank',rel:'noopener noreferrer'},text||url.replace(/^https?:\/\/(doi\.org\/)?/,'')):null;

export function surface(canvas){
  const s=Math.min(devicePixelRatio||1,2),w=canvas.clientWidth,H=canvas.clientHeight;
  if(canvas.width!==Math.round(w*s)||canvas.height!==Math.round(H*s)){canvas.width=Math.round(w*s);canvas.height=Math.round(H*s);}
  const c=canvas.getContext('2d');c.setTransform(s,0,0,s,0,0);c.clearRect(0,0,w,H);c.font='11.5px "Space Grotesk",sans-serif';
  return [c,w,H,s];
}
export const Tip={
  show(ev,...rows){
    const e=$('tip');e.replaceChildren(...rows.filter(Boolean).map(r=>Array.isArray(r)?h('div',{},r[2]?h('i',{class:'key',style:'background:'+r[2]}):null,h('b',{},r[0]),' ',h('span',{},r[1])):h('div',{class:'head'},r)));
    e.hidden=false;e.style.left=clamp(ev.clientX+14,6,innerWidth-e.offsetWidth-8)+'px';e.style.top=clamp(ev.clientY-e.offsetHeight-12,6,innerHeight-e.offsetHeight-8)+'px';
  },hide(){$('tip').hidden=true;}};
export const ticks=(lo,hi,n=4)=>{
  const raw=(hi-lo)/n||1,p=10**Math.floor(Math.log10(raw)),s=[1,2,5,10].map(k=>k*p).find(k=>k>=raw*.999),out=[];
  for(let v=Math.ceil(lo/s-1e-9)*s;v<=hi+s*1e-9;v+=s)out.push(Math.abs(v)<s*1e-9?0:v);
  return out;
};
export const yearTicks=(a,b,width,gap=52)=>{const step=[1,2,5,10,20,50].find(s=>(b-a)/s<=Math.max(2,width/gap))||100,o=[];for(let y=Math.ceil(a/step)*step;y<=b;y+=step)o.push(y);return o;};
/* Redraw on a change of size, and one frame at most for each request. */
export function painter(node,draw){let wait=0;const go=()=>{if(!wait)wait=requestAnimationFrame(()=>{wait=0;if(node.clientWidth)draw();});};new ResizeObserver(go).observe(node);node._draw=go;return go;}

/* ---- Data ---- */
/* Lower case text without accents, for the search. */
export const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export const DB={};
export async function load(){
  const r=await fetch('data/vertetime.json?'+(document.documentElement.dataset.stamp||''));if(!r.ok)throw Error('The data file did not load (status '+r.status+').');
  const j=await r.json();Object.assign(DB,j);
  DB.species=j.species.map((s,i)=>({i,name:s[0],class:s[1],order:s[2],family:s[3],group:s[4],series:[]}));
  DB.sites.forEach((s,i)=>{s.i=i;s.series=[];s.cov=[];});
  DB.datasets.forEach((d,i)=>{d.i=i;d.siteList=[];d.seriesList=[];});
  DB.sites.forEach(s=>DB.datasets[s.d].siteList.push(s));
  DB.series=j.series.map(([s,p,y0,v],i)=>{
    v=[].concat(v);const k=v.filter(x=>x!==null),m=M.mean(k),q={i,s,p,d:DB.sites[s].d,g:DB.species[p].group,y0,v,n:k.length,mean:m,sd:Math.sqrt(M.variance(k)),max:Math.max(...k)};
    q.a=y0+v.findIndex(x=>x!==null);q.b=y0+v.length-1;for(let e=v.length-1;v[e]===null;e--)q.b--;
    DB.sites[s].series.push(q);DB.species[p].series.push(q);DB.datasets[q.d].seriesList.push(q);return q;
  });
  DB.covariates.forEach(([s,name,unit,y0,v])=>DB.sites[s].cov.push({name,unit,y0,v:[].concat(v)}));
  DB.byId=new Map(DB.datasets.map(d=>[d.id,d]));
  DB.first=Math.min(...DB.series.map(s=>s.a));DB.last=Math.max(...DB.series.map(s=>s.b));
  for(const p of DB.species)p.taxon=[p.name,p.family,p.order].map(fold);
  for(const s of DB.sites){const d=DB.datasets[s.d];s.text=fold([s.id,s.label,s.title,d.title,d.country,d.region,d.realm,d.cite].join(' | '));}
  /* The community of each site: the fields of its dataset with the title, the years and the counts of the site.
     A community has two species or more. */
  DB.atSite=DB.sites.map(site=>{
    const d=DB.datasets[site.d],q=site.series,years=new Set(q.flatMap(s=>s.v.map((v,j)=>v===null?null:s.y0+j)));years.delete(null);
    return {...d,i:site.i,id:site.id,site,title:site.title,place:site.label,sites:1,siteList:[site],seriesList:q,series:q.length,species:q.length,records:q.reduce((a,s)=>a+s.n,0),sampled:years.size,y0:Math.min(...years),y1:Math.max(...years)};
  });
  DB.communities=DB.atSite.filter(c=>c.species>1);
  clear();return DB;
}
/* The community of a site: years with at least one value, species by mean, and the matrix. */
const cache=new Map();
export function community(site){
  let c=cache.get(site.i);if(c)return c;
  const sp=[...site.series].sort((a,b)=>b.mean-a.mean),a=Math.min(...sp.map(s=>s.a)),b=Math.max(...sp.map(s=>s.b)),at=(s,y)=>{const x=s.v[y-s.y0];return x===undefined?null:x;};
  const years=[],X=[];for(let y=a;y<=b;y++){const row=sp.map(s=>at(s,y));if(row.some(x=>x!==null)){years.push(y);X.push(row);}}
  c={site,sp,a,b,years,X,at,alpha:X.map(M.alpha),mixed:DB.datasets[site.d].mixed};
  c.gaps=X.some(r=>r.some(x=>x===null));
  Object.defineProperty(c,'D',{get(){return c._D||=M.dissimilarity(X);}});
  Object.defineProperty(c,'path',{get(){return c._P===undefined?(c._P=c.mixed||sp.length<2?null:M.pcoa(c.D)):c._P;}});
  /* Consecutive surveys only when the years follow each other. */
  c.steps=years.slice(1).map((y,i)=>({y,gap:y-years[i],bray:c.mixed?NaN:M.bray(X[i],X[i+1]),...M.baselga(X[i],X[i+1])}));
  cache.set(site.i,c);return c;
}
/* One row of dimensionless descriptors for each site. */
let rows;
export function descriptors(){
  return rows||=DB.sites.map(site=>{
    const c=community(site),d=DB.datasets[site.d],one=c.steps.filter(s=>s.gap===1),av=k=>{const v=one.map(s=>s[k]).filter(Number.isFinite);return v.length?M.mean(v):NaN;},m=k=>{const v=c.alpha.map(a=>a[k]).filter(Number.isFinite);return v.length&&!c.mixed?M.mean(v):NaN;};
    return {site,d,sampled:c.years.length,span:c.b-c.a+1,species:c.sp.length,first:c.a,last:c.b,lat:site.lat,abslat:site.lat===null?NaN:Math.abs(site.lat),
      richness:M.mean(c.alpha.map(a=>a.S)),q1:m('q1'),evenness:m('J'),turnover:av('bray'),replace:av('sim'),cv:c.mixed?NaN:M.variability(c.X),sync:c.mixed?NaN:M.synchrony(c.X)};
  });
}
export const AXES={sampled:['Sampled years',''],species:['Species recorded',''],richness:['Mean richness','species per year'],q1:['Mean effective species','Hill number of order 1'],evenness:['Mean evenness','Pielou'],turnover:['Mean yearly dissimilarity','Bray-Curtis'],replace:['Mean species replacement','Simpson component'],cv:['Variability of the total','coefficient of variation'],sync:['Synchrony of species','0 none, 1 complete'],abslat:['Distance from the Equator','degrees of latitude'],lat:['Latitude','degrees north'],first:['First year',''],last:['Last year','']};

/* ---- Selection ---- */
export const S={};
const hooks=[];
export const onChange=f=>hooks.push(f);
export function clear(){Object.assign(S,{q:'',groups:[],realm:'',region:'',country:'',unit:'',licence:'',min:0,from:DB.first,to:DB.last});}
export let now;
/* The search selects series, not whole studies, because most species of a study are not at all its sites. The name of
   a genus, a family or an order, or the start of a name of two words, selects the series of that taxon. In all other
   texts, each word must be in the text of the site and its study, or in the names of the species. */
function finder(text){
  const q=fold(text).replace(/\s+/g,' ').trim(),t=q.replace(/_/g,' ');if(!q)return null;
  const taxa=new Set(DB.species.filter(({taxon:[n,f,o]})=>f===t||o===t||n.split(' ')[0]===t||(t.includes(' ')&&n.startsWith(t))).map(p=>p.i));
  if(taxa.size)return {taxa,ok:s=>taxa.has(s.p)};
  const words=q.split(' ');return {ok:s=>words.every(w=>DB.sites[s.s].text.includes(w)||DB.species[s.p].taxon.some(x=>x.includes(w)))};
}
export function select(){
  const ds=DB.datasets.filter(d=>(!S.realm||d.realm===S.realm)&&(!S.region||d.region===S.region)&&(!S.country||d.country===S.country)&&(!S.unit||d.unit===S.unit)&&(!S.licence||d.licence===S.licence)&&d.sampled>=S.min);
  const ok=new Set(ds.map(d=>d.i)),find=finder(S.q),all=S.from===DB.first&&S.to===DB.last;
  const inside=DB.series.filter(s=>ok.has(s.d)&&(!S.groups.length||S.groups.includes(s.g))&&(!find||find.ok(s)));
  const series=all?inside:inside.filter(s=>s.v.some((x,i)=>x!==null&&s.y0+i>=S.from&&s.y0+i<=S.to));
  const di=new Set(series.map(s=>s.d)),si=new Set(series.map(s=>s.s));
  /* pool: the series of the selected datasets without the limit of years. taxa: the species that the search names. */
  now={series,pool:inside.filter(s=>di.has(s.d)),taxa:find?.taxa||null,datasets:DB.datasets.filter(d=>di.has(d.i)),sites:DB.sites.filter(s=>si.has(s.i)),communities:DB.communities.filter(c=>si.has(c.i)),species:new Set(series.map(s=>s.p)),siteSet:si,dataSet:di};
  return now;
}
export function set(p,quiet){Object.assign(S,p);select();hooks.forEach(f=>f(now));if(!quiet)writeHash();}
export const toggle=(k,v)=>set({[k]:S[k]===v?'':v});
export const toggleGroup=g=>{const a=S.groups.includes(g)?S.groups.filter(x=>x!==g):[...S.groups,g].sort();set({groups:a.length===DB.groups.length?[]:a});};
/* Number of series with a value in a year. */
export const active=(s,y)=>{const x=s.v[y-s.y0];return x!==undefined&&x!==null;};
export function byYear(series,key,n){const out=Array.from({length:n},()=>new Int32Array(DB.last-DB.first+1));for(const s of series){const k=key(s);s.v.forEach((x,i)=>{if(x!==null)out[k][s.y0+i-DB.first]++;});}return out;}

/* ---- Address: #view/id?filters ---- */
/* mark: the species that a link to a community selects. */
export const Route={view:'observatory',id:'',mark:null,go(view,id='',mark=null){Route.view=view;Route.id=id;Route.mark=mark;writeHash(true);Route.show?.(view,id);}};
let writing=false;
export function writeHash(push){
  const p=new URLSearchParams();
  for(const k of ['q','realm','region','country','unit','licence'])if(S[k])p.set(k,S[k]);
  if(S.groups.length)p.set('group',S.groups.map(g=>DB.groups[g].toLowerCase()).join('.'));if(S.min)p.set('min',S.min);
  if(S.from>DB.first)p.set('from',S.from);if(S.to<DB.last)p.set('to',S.to);
  const t='#'+Route.view+(Route.id?'/'+Route.id:'')+(p.size?'?'+p:'');if(t===location.hash)return;
  writing=true;push?history.pushState(null,'',t):history.replaceState(null,'',t);writing=false;
}
export function readHash(){
  const [path,query]=location.hash.slice(1).split('?'),[view,id]=path.split('/'),p=new URLSearchParams(query||'');clear();
  for(const k of ['q','realm','region','country','unit','licence'])if(p.get(k))S[k]=p.get(k);
  if(p.get('group'))S.groups=p.get('group').split('.').map(g=>DB.groups.findIndex(x=>x.toLowerCase()===g)).filter(i=>i>=0);
  S.min=clamp(parseInt(p.get('min'))||0,0,100);S.from=clamp(parseInt(p.get('from'))||DB.first,DB.first,DB.last);S.to=clamp(parseInt(p.get('to'))||DB.last,S.from,DB.last);
  Route.view=view||'observatory';Route.id=decodeURIComponent(id||'');
}

/* ---- Small shared views ---- */
export function bars(box,items,o={}){
  const top=Math.max(1,...items.map(r=>r[1]));
  box.replaceChildren(...items.map(([name,n,key,color])=>h('button',{class:'bar','aria-pressed':String(o.on?.(key)??false),title:name,onclick:()=>o.pick(key)},
    h('span',{class:'bar-name'},name),h('span',{class:'bar-track'},h('i',{style:`width:${n?Math.max(1.2,n/top*100):0}%;`+(color?'background:'+color:'')})),h('span',{class:'bar-n'},fmt(n)))));
}
/* A line with breaks at the years without a value. The scale starts at zero. */
export function sparkline(box,s,color,height=46){
  const W=box.clientWidth||200,H=height,x=i=>3+(s.a===s.b?0:(s.y0+i-s.a)/(s.b-s.a))*(W-6),y=v=>H-3-v/(s.max||1)*(H-7);let d='',up=true;
  s.v.forEach((v,i)=>{if(v===null){up=true;return;}d+=(up?'M':'L')+x(i).toFixed(1)+','+y(v).toFixed(1);up=false;});
  box.replaceChildren(h('svg',{viewBox:`0 0 ${W} ${H}`,width:'100%',height:H,preserveAspectRatio:'none','aria-hidden':'true'},h('path',{d,fill:'none',style:'stroke:'+color,'stroke-width':1.6,'stroke-linejoin':'round','stroke-linecap':'round','vector-effect':'non-scaling-stroke'})));
}
/* The ring of a community: one turn from the first to the last year, one circle for each species, with the strongest colour at its own maximum. */
export function ring(c,site,cx,cy,R,color,o={}){
  const k=community(site),sp=k.sp.slice(0,o.max||12),n=k.b-k.a+1,r0=R*.24,dr=(R-r0)/sp.length,st=-Math.PI/2,da=(Math.PI*2-.28)/n;
  sp.forEach((s,j)=>{const r=R-(j+.5)*dr;for(let i=0;i<n;i++){const v=k.at(s,k.a+i);if(v===null)continue;c.beginPath();c.arc(cx,cy,r,st+i*da,st+(i+1)*da+.004);c.lineWidth=Math.max(dr*.86,.5);c.globalAlpha=v===0?.07:.16+.84*Math.sqrt(v/(s.max||1));c.strokeStyle=color;c.stroke();}});
  c.globalAlpha=1;
}
export const download=(name,text,type='text/csv')=>{const a=h('a',{href:URL.createObjectURL(new Blob([text],{type:type+';charset=utf-8'})),download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);};
export const csvCell=x=>{x=x===null||x===undefined?'NA':String(x);return /[",\n]/.test(x)?'"'+x.replace(/"/g,'""')+'"':x;};
export async function copy(text,button){const t=button.textContent;try{await navigator.clipboard.writeText(text);button.textContent='Copied';}catch{button.textContent='Copy failed';}setTimeout(()=>button.textContent=t,1500);}
export const places=d=>d.sites===1?d.country:d.sites+' sites, '+d.country;
export function shared(a,b){const A=new Set(a.seriesList.map(s=>s.p));return new Set(b.seriesList.map(s=>s.p).filter(p=>A.has(p))).size;}
