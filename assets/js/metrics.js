/* SPDX-License-Identifier: GPL-3.0-or-later */
/* Community metrics. They follow the definitions of the R package VerteTIME, and web/test compares the two.
   A matrix holds one row for each year and one column for each species. null is a missing value (no survey), 0 is an absence. */
export const sum=v=>{let s=0;for(const x of v)s+=x;return s;};
export const mean=v=>v.length?sum(v)/v.length:NaN;
export const variance=v=>{if(v.length<2)return NaN;const m=mean(v);let s=0;for(const x of v)s+=(x-m)**2;return s/(v.length-1);};
const known=row=>row.filter(x=>x!==null);

export function alpha(row){
  const v=known(row).filter(x=>x>0),n=sum(v);
  if(!v.length)return {S:0,H:NaN,q1:NaN,q2:NaN,J:NaN,total:known(row).length?0:NaN};
  let H=0,D=0;for(const x of v){const p=x/n;H-=p*Math.log(p);D+=p*p;}
  return {S:v.length,H,q1:Math.exp(H),q2:1/D,J:v.length>1?H/Math.log(v.length):NaN,total:n};
}
/* Dissimilarity of two years over the species with a value in both. */
export function bray(a,b){let d=0,s=0;for(let i=0;i<a.length;i++)if(a[i]!==null&&b[i]!==null){d+=Math.abs(a[i]-b[i]);s+=a[i]+b[i];}return s>0?d/s:NaN;}
/* Partition of Baselga (2010): Sorensen = turnover (Simpson) + nestedness. */
export function baselga(a,b){
  let both=0,x=0,y=0;for(let i=0;i<a.length;i++)if(a[i]!==null&&b[i]!==null){const p=a[i]>0,q=b[i]>0;if(p&&q)both++;else if(p)x++;else if(q)y++;}
  const n=2*both+x+y;if(!n)return {sor:NaN,sim:NaN,nes:NaN};
  const sor=(x+y)/n,sim=both+Math.min(x,y)>0?Math.min(x,y)/(both+Math.min(x,y)):NaN;
  return {sor,sim,nes:sor-sim};
}
/* Synchrony of Loreau and de Mazancourt (2008): variance of the total over the square of the summed standard deviations.
   Only the years with a value for every species enter. */
export function synchrony(M){
  const full=M.filter(r=>r.every(x=>x!==null));if(full.length<3)return NaN;
  const d=sum(full[0].map((_,j)=>Math.sqrt(variance(full.map(r=>r[j])))));
  return d>0&&full[0].length>1?variance(full.map(sum))/(d*d):NaN;
}
export function variability(M){const t=M.filter(r=>r.every(x=>x!==null)).map(sum),m=mean(t);return t.length>2&&m>0?Math.sqrt(variance(t))/m:NaN;}

export function dissimilarity(M){
  const n=M.length,D=Array.from({length:n},()=>new Float64Array(n));
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)D[i][j]=D[j][i]=bray(M[i],M[j]);
  return D;
}
/* Principal coordinates: the two largest axes of the centred matrix of squared dissimilarities, by Jacobi rotations. */
export function pcoa(D){
  const keep=[];for(let i=0;i<D.length;i++)if(D[i].some((x,j)=>j!==i&&Number.isFinite(x)))keep.push(i);
  const n=keep.length;if(n<3)return null;
  const A=keep.map(i=>keep.map(j=>i===j?0:-.5*D[i][j]**2));
  if(A.some(r=>r.some(x=>!Number.isFinite(x))))return null;
  const r=A.map(mean),g=mean(r);for(let i=0;i<n;i++)for(let j=0;j<n;j++)A[i][j]+=g-r[i]-r[j];
  const V=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>+(i===j)));
  for(let sweep=0;sweep<60;sweep++){
    let off=0;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)off+=A[i][j]**2;if(off<1e-22)break;
    for(let p=0;p<n;p++)for(let q=p+1;q<n;q++){
      if(Math.abs(A[p][q])<1e-300)continue;
      const th=(A[q][q]-A[p][p])/(2*A[p][q]),t=Math.sign(th||1)/(Math.abs(th)+Math.sqrt(th*th+1)),c=1/Math.sqrt(t*t+1),s=t*c;
      for(let k=0;k<n;k++){const a=A[k][p],b=A[k][q];A[k][p]=c*a-s*b;A[k][q]=s*a+c*b;}
      for(let k=0;k<n;k++){const a=A[p][k],b=A[q][k];A[p][k]=c*a-s*b;A[q][k]=s*a+c*b;}
      for(let k=0;k<n;k++){const a=V[k][p],b=V[k][q];V[k][p]=c*a-s*b;V[k][q]=s*a+c*b;}
    }
  }
  const e=A.map((row,i)=>[row[i],i]).sort((a,b)=>b[0]-a[0]),pos=sum(e.filter(x=>x[0]>0).map(x=>x[0]));if(!(pos>0))return null;
  const axis=k=>{const [l,i]=e[k];if(!(l>0))return keep.map(()=>0);const v=V.map(row=>row[i]*Math.sqrt(l)),big=v.reduce((a,b)=>Math.abs(b)>Math.abs(a)?b:a);return big<0?v.map(x=>-x):v;};
  const x=axis(0),y=axis(1);
  return {index:keep,x,y,share:[e[0][0]/pos,Math.max(e[1][0],0)/pos]};
}
