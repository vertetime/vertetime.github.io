/* SPDX-License-Identifier: GPL-3.0-or-later */
/* Data: downloads, catalogue with a selection for the references, static interface and dictionary. */
import {$,DB,h,fmt,cap,download,csvCell,copy,link,Route,COLORS,now,places} from './core.js';
const BASE='https://vertetime.github.io',basket=new Set();let sort=['id',1],files=[];
const COLS=[['id','Dataset',d=>d.id],['title','Community',d=>d.title],['country','Country',d=>d.country],['group','Group',d=>DB.groups[d.group]],['realm','Realm',d=>d.realm],['y0','First',d=>d.y0,1],['y1','Last',d=>d.y1,1],['sampled','Years',d=>d.sampled,1],['species','Species',d=>d.species,1],['sites','Sites',d=>d.sites,1],['records','Values',d=>d.records,1],['unit','Unit',d=>DB.units[d.unit]],['origin','Origin of the values',d=>cap(d.origin)],['licence','Terms of the source',d=>d.licence],['cite','Original study',d=>d.cite]];
const own=()=>`Picó, S., Almaraz, P. (2026). VerteTIME: a curated repository of world vertebrate community time series. Version ${DB.version}. ${BASE}`;
const chosen=()=>basket.size?DB.datasets.filter(d=>basket.has(d.id)):now.datasets;
const tex=s=>s.replace(/[&%#_]/g,'\\$&');
const FORMATS={
  text:['Text','references.txt','text/plain',l=>[own(),...l.map(d=>`${d.id}. ${d.cite}${d.url&&!d.cite.includes(d.doi||d.url)?' '+d.url:''}`)].join('\n')+'\n'],
  bib:['BibTeX','references.bib','application/x-bibtex',l=>[`@misc{VerteTIME,\n  author = {Pic{\\'o}, Sergio and Almaraz, Pablo},\n  title = {{VerteTIME}: a curated repository of world vertebrate community time series},\n  year = {2026},\n  version = {${DB.version}},\n  url = {${BASE}}\n}`,...l.map(d=>`@misc{${d.id},\n  note = {${tex(d.cite)}}${d.doi?`,\n  doi = {${d.doi}}`:''}${d.url?`,\n  url = {${d.url}}`:''}\n}`)].join('\n\n')+'\n'],
  ris:['RIS','references.ris','application/x-research-info-systems',l=>[`TY  - DATA\nAU  - Picó, Sergio\nAU  - Almaraz, Pablo\nPY  - 2026\nTI  - VerteTIME: a curated repository of world vertebrate community time series\nET  - ${DB.version}\nUR  - ${BASE}\nER  - `,...l.map(d=>`TY  - GEN\nID  - ${d.id}\nN1  - ${d.cite}${d.doi?`\nDO  - ${d.doi}`:''}${d.url?`\nUR  - ${d.url}`:''}\nER  - `)].join('\n\n')+'\n']};
const size=b=>b>1048576?(b/1048576).toFixed(1)+' MB':Math.round(b/1024)+' kB';
function values(list){const ok=new Set(list.map(d=>d.i)),rows=basket.size?DB.series.filter(s=>ok.has(s.d)):now.pool;return ['dataset_id,site_id,site_label,latitude,longitude,species_id,class,year,value,unit_class',...rows.flatMap(s=>{const q=DB.sites[s.s],d=DB.datasets[s.d],p=DB.species[s.p];return s.v.map((v,i)=>[s.y0+i,v]).filter(r=>r[1]!==null).map(([y,v])=>[d.id,q.id,q.label,q.lat,q.lon,p.name.replace(/ /g,'_'),p.class,y,v,d.unit].map(csvCell).join(','));})].join('\n')+'\n';}
function table(){
  const f=COLS.find(c=>c[0]===sort[0])[2],list=[...now.datasets].sort((a,b)=>{const x=f(a),y=f(b);return (typeof x==='number'?x-y:String(x).localeCompare(String(y)))*sort[1];});
  const all=list.length&&list.every(d=>basket.has(d.id));
  $('cat').replaceChildren(h('table',{},h('thead',{},h('tr',{},h('th',{},h('input',{type:'checkbox','aria-label':'Select all rows',checked:all,onchange:e=>{for(const d of list)e.target.checked?basket.add(d.id):basket.delete(d.id);table();}})),...COLS.map(([k,t])=>h('th',{'aria-sort':sort[0]===k?(sort[1]>0?'ascending':'descending'):null},h('button',{onclick:()=>{sort=[k,sort[0]===k?-sort[1]:1];table();}},t+(sort[0]===k?(sort[1]>0?' ▲':' ▼'):'')))))),
    h('tbody',{},...list.map(d=>h('tr',{},h('td',{},h('input',{type:'checkbox','aria-label':'Select '+d.id,checked:basket.has(d.id),onchange:e=>{e.target.checked?basket.add(d.id):basket.delete(d.id);count();}})),...COLS.map(([k,,g,n])=>h('td',{class:n?'n':k==='cite'?'cite':null},k==='id'?h('a',{href:'#community/'+d.id},d.id):k==='group'?[h('i',{class:'swatch',style:'background:'+COLORS[d.group]}),g(d)]:k==='licence'?link(d.licenceUrl,d.licence)||d.licence:k==='cite'?[d.cite,' ',link(d.url)]:n&&k!=='y0'&&k!=='y1'?fmt(g(d)):String(g(d)))))))));
  count();
}
function count(){const l=chosen(),n=basket.size;$('cat-n').textContent=n?`${n} selected ${n===1?'dataset':'datasets'}, ${fmt(l.reduce((a,d)=>a+d.records,0))} values`:`No row is selected. The buttons use the current filters: ${l.length} ${l.length===1?'dataset':'datasets'}, ${fmt(now.pool.length)} series.`;$('cat-clear').hidden=!n;}
const DICTIONARY=[['dataset_id','Identifier of the dataset, VT_ and three digits. It does not change between versions.'],['site_id','Identifier of the site. A dataset with several sites adds a hyphen and a number.'],['species_id','Scientific name after the GBIF Backbone Taxonomy, with an underscore between the words.'],['year','Calendar year. A season across two years has the year that the original study gives.'],['value','Abundance in the unit of the dataset. NA is a year without a value. 0 is a survey without the species.'],['unit_class','Class of the unit: count, breeding_pair, cpue, density, index, mixed or unknown.'],['latitude_dd, longitude_dd','Decimal degrees, WGS 84.'],['coord_precision_km','Precision of the coordinates in kilometres.'],['covariates','Yearly environmental series of the site, with name, value and unit.'],['data_provenance','Reference of the original study, with its DOI or address and its terms of use.']];
export function start(){
  const get=n=>files.find(f=>f.file.includes(n));
  const box=(cls,title,text,file,label,extra)=>{const f=get(file);return h('div',{class:'dl '+cls},h('h2',{},title),h('p',{},text),extra||null,f?h('a',{class:'btn',href:f.file,download:true},label+', '+size(f.bytes)):h('p',{},'This file is part of the published release.'),f?h('small',{},'SHA-256 '+f.sha256):null);};
  const q=(t,code)=>{const pre=h('pre',{},code);return [h('h3',{},t),pre,h('button',{class:'btn',onclick:e=>copy(pre.textContent,e.target)},'Copy')];};
  const body=()=>$('v-data').replaceChildren(
    h('div',{class:'cards',id:'r-package'},
      box('main','R package',['VerteTIME for R holds the complete data, the functions for metrics and figures, and a dashboard. The ',h('a',{href:'https://robustecologies.github.io/VerteTIME/',target:'_blank',rel:'noopener noreferrer'},'documentation of the package'),' has the reference of each function and the articles.'],'VerteTIME_','Download the source package',h('pre',{},`install.packages(\n  "${BASE}/downloads/VerteTIME_${DB.version}.tar.gz",\n  repos = NULL, type = "source")`)),
      box('','CSV tables','All tables as text files, with the data package description and the references.','csv.zip','Download'),
      box('','SQLite database','One file with all the tables and their keys.','vertetime.db','Download'),
      box('','Parquet table','The observations with the metadata of each row, for Arrow, DuckDB, Python and R.','master.parquet','Download')),
    h('section',{class:'sheet',id:'catalogue'},h('h2',{},'Catalogue'),h('p',{id:'cat-n'}),
      h('div',{class:'tools',style:'margin-bottom:10px'},h('button',{class:'btn',onclick:()=>download('vertetime_selection.csv',values(chosen()))},'Values, CSV'),...Object.values(FORMATS).map(([t,n,type,f])=>h('button',{class:'btn',onclick:()=>download(n,f(chosen()),type)},'References, '+t)),h('button',{class:'btn',onclick:e=>copy(FORMATS.text[3](chosen()),e.target)},'Copy the references'),h('button',{class:'btn',id:'cat-clear',hidden:true,onclick:()=>{basket.clear();table();}},'Clear the selection')),
      h('div',{class:'tablebox',id:'cat'})),
    h('section',{class:'sheet',id:'api'},h('h2',{},'Access from code'),h('p',{},'Each dataset has a fixed address as CSV and as JSON. No key is necessary. The index lists all the datasets with their addresses: ',h('a',{href:'api/v1/index.json'},'api/v1/index.json'),'.'),
      ...q('R',`x <- read.csv("${BASE}/api/v1/datasets/VT_019.csv")\nxtabs(value ~ year + species_id, x)`),...q('Python',`import pandas as pd\nx = pd.read_csv("${BASE}/api/v1/datasets/VT_019.csv")\nx.pivot_table(index="year", columns="species_id", values="value")`),
      ...q('SQL with DuckDB, without a download of the file',`INSTALL httpfs; LOAD httpfs;\nSELECT species_id, count(*) AS n, min(year), max(year)\nFROM '${BASE}/data/parquet/master.parquet'\nGROUP BY species_id ORDER BY n DESC LIMIT 10;`)),
    h('section',{class:'sheet',id:'dictionary'},h('h2',{},'Data dictionary'),h('div',{class:'tablebox'},h('table',{},h('thead',{},h('tr',{},h('th',{},'Field'),h('th',{},'Content'))),h('tbody',{},...DICTIONARY.map(([a,b])=>h('tr',{},h('td',{},h('code',{},a)),h('td',{},b))))))));
  body();
  const update=()=>table();
  fetch('downloads/files.json').then(r=>r.ok?r.json():[]).catch(()=>[]).then(l=>{files=l;const y=scrollY;body();table();scrollTo(0,y);});
  return {update,open(id){if(id)$(id)?.scrollIntoView();}};
}
