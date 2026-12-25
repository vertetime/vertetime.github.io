/* SPDX-License-Identifier: GPL-3.0-or-later */
/* Start of the site: header, selection strip and change of view. Each view loads on its first visit. */
import {$,DB,S,h,fmt,load,select,set,clear,onChange,readHash,Route,HUE,toggleGroup,now} from './core.js';
const views={observatory:()=>import('./observatory.js'),constellation:()=>import('./constellation.js'),almanac:()=>import('./almanac.js'),community:()=>import('./community.js'),dynamics:()=>import('./dynamics.js'),species:()=>import('./species.js'),data:()=>import('./data.js'),about:()=>import('./about.js')};
const names={observatory:'Observatory',constellation:'Constellation',almanac:'Almanac',community:'Communities',dynamics:'Dynamics',species:'Species',data:'Data',about:'About'};
const ready={};let current;
async function show(view,id){
  if(!views[view]){view='observatory';id='';Route.view=view;Route.id='';}
  if(current&&current!==view)ready[current]?.hide?.();
  const from=current;current=view;
  for(const v of Object.keys(views))$('v-'+v).hidden=v!==view;
  for(const a of $('tabs').children)a.dataset.v===view?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');
  $('tabs').querySelector('[aria-current]')?.scrollIntoView({block:'nearest',inline:'center'});$('strip').hidden=view==='about'||view==='species';document.title=names[view]+' | VerteTIME';
  if(!ready[view]){const m=await views[view]();ready[view]=m.start?m.start()||m:m;}
  if(current!==view)return;
  if(from!==view)scrollTo(0,0);
  ready[view].update?.(now);ready[view].open?.(id);
}
Route.show=show;
/* Links inside the page keep the selection. */
addEventListener('click',e=>{
  const a=e.target.closest?.('a[href^="#"]');if(!a||a.classList.contains('skip')||e.ctrlKey||e.metaKey||e.shiftKey)return;
  const [path]=a.getAttribute('href').slice(1).split('?'),[v,id]=path.split('/');if(!views[v])return;
  e.preventDefault();Route.go(v,id?decodeURIComponent(id):'');
});
addEventListener('popstate',()=>{readHash();select();strip();fill();show(Route.view,Route.id);});
function fill(){$('query').value=S.q;$('f-region').value=S.region;$('f-realm').value=S.realm;$('f-unit').value=S.unit;$('f-min').value=String(S.min);}
function strip(){
  $('groupkeys').replaceChildren(...DB.groups.map((g,i)=>h('button',{'aria-pressed':String(!S.groups.length||S.groups.includes(i)),onclick:()=>toggleGroup(i)},h('i',{class:'swatch',style:'background:'+HUE[i]}),g)));
  const chip=(t,p)=>h('button',{title:'Remove this filter',onclick:()=>{set(p);fill();}},t+' ×'),out=[];
  if(S.q)out.push(chip('“'+S.q+'”',{q:''}));if(S.country)out.push(chip(S.country,{country:''}));if(S.licence)out.push(chip(S.licence,{licence:''}));
  if(S.from>DB.first||S.to<DB.last)out.push(chip(S.from===S.to?String(S.from):S.from+'–'+S.to,{from:DB.first,to:DB.last}));
  $('chips').replaceChildren(...out);
  $('tally').textContent=fmt(now.communities.length)+(now.communities.length===1?' community, ':' communities, ')+fmt(now.series.length)+' series';
}
const options=(id,rows,key,first)=>{const e=$(id);e.append(h('option',{value:''},first),...rows.map(([v,t])=>h('option',{value:v},t)));e.onchange=()=>set({[key]:e.value});};
load().then(()=>{
  readHash();select();$('wait').remove();
  const uniq=k=>[...new Set(DB.datasets.map(d=>d[k]))].sort();
  options('f-region',uniq('region').map(x=>[x,x]),'region','All');options('f-realm',uniq('realm').map(x=>[x,x]),'realm','All');
  options('f-unit',uniq('unit').map(x=>[x,DB.units[x]]),'unit','All');
  const m=$('f-min');m.append(...[0,15,20,25,30,40,50].map(y=>h('option',{value:y},y?y+' or more':'Any')));m.onchange=()=>set({min:+m.value});
  let t;$('query').oninput=()=>{clearTimeout(t);t=setTimeout(()=>set({q:$('query').value.trim()}),180);};
  $('query').onkeydown=e=>{if(e.key!=='Enter')return;const q=$('query').value.trim().toLowerCase(),p=DB.species.find(s=>s.name.toLowerCase()===q);if(DB.byId.has(q.toUpperCase()))Route.go('community',q.toUpperCase());else if(p)Route.go('species',p.name);};
  /* Reset clears the filters and returns the world map and the present view to their first state. */
  $('reset').onclick=()=>{ready.observatory?.reset();if(current!=='observatory')ready[current]?.reset?.();clear();set({});fill();};
  onChange(strip);onChange(n=>ready[current]?.update?.(n));strip();fill();
  document.fonts.ready.then(()=>show(Route.view,Route.id));
}).catch(e=>{const w=$('wait')||document.querySelector('main').appendChild(h('p',{id:'wait'}));w.textContent='The atlas could not start. '+e.message;console.error(e);});
