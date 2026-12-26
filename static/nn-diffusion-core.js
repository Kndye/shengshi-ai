'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.NNDiffusionCore=c;})(typeof window==='undefined'?globalThis:window,()=>{
 const snapshot=x=>JSON.parse(JSON.stringify(x)),mean=a=>a.reduce((s,v)=>s+v,0)/a.length,T=24,HIDDEN=24,MAX=1600;
 const ab=Array.from({length:T+1},(_,t)=>Math.cos(t/T*Math.acos(.1))**2);
 function rng(seed=42){let s=seed>>>0;return {uniform(){s=(Math.imul(s,1664525)+1013904223)>>>0;return (s+.5)/4294967296;},normal(){return Math.sqrt(-2*Math.log(this.uniform()))*Math.cos(2*Math.PI*this.uniform());},get state(){return s;}};}
 function realData(seed=101,count=128){const r=rng(seed);return Array.from({length:count},(_,i)=>[(i%2?1.5:-1.5)+.2*r.normal(),.35*r.normal()]);}
 const real=realData(),pixelImage=[.75,.75,.75,.75,.75,.15,.15,.75,.75,.15,.15,.75,.75,.75,.75,.75];
 function noisePoints(seed=17,count=64){const r=rng(seed);return Array.from({length:count},()=>[r.normal(),r.normal()]);}
 function corrupt(x,t,eps){if(!Number.isInteger(t)||t<0||t>T||x.length!==eps.length)throw Error('步数或数据维数不正确');return x.map((v,i)=>Math.sqrt(ab[t])*v+Math.sqrt(1-ab[t])*eps[i]);}
 function image(t=0,seed=17){const r=rng(seed),eps=pixelImage.map(()=>r.normal());eps[0]=-.5;return {x0:[...pixelImage],eps,xt:corrupt(pixelImage,t,eps),t,ab:ab[t]};}
 function data(){const r=rng(2026);return Array.from({length:512},(_,i)=>{const t=i%T+1,source=Math.floor(r.uniform()*real.length),eps=[r.normal(),r.normal()],xt=corrupt(real[source],t,eps);return{xt,t,eps,source};});}
 const trainData=data();
 function init(){const r=rng(42),W=Array.from({length:3},()=>Array.from({length:HIDDEN},()=>.4*r.normal())),V=Array.from({length:HIDDEN},()=>Array.from({length:2},()=>.2*r.normal()));const params={W,b:Array(HIDDEN).fill(0),V,c:[0,0]},zeros=()=>Object.fromEntries(Object.entries(params).map(([k,v])=>[k,v.map(x=>Array.isArray(x)?x.map(()=>0):0)]));return{...params,step:0,m:zeros(),v:zeros()};}
 function predict(m,x,t){const u=[...x,t/T],h=m.b.map((b,j)=>Math.tanh(b+u.reduce((s,v,i)=>s+v*m.W[i][j],0))),out=m.c.map((c,j)=>c+h.reduce((s,v,i)=>s+v*m.V[i][j],0));return{u,h,eps:out};}
 function loss(m,rows=trainData){return mean(rows.map(r=>mean(predict(m,r.xt,r.t).eps.map((v,j)=>(v-r.eps[j])**2))));}
 function gradients(m,rows){const d={W:m.W.map(row=>row.map(()=>0)),b:m.b.map(()=>0),V:m.V.map(row=>row.map(()=>0)),c:[0,0]};for(const row of rows){const f=predict(m,row.xt,row.t),g=f.eps.map((v,j)=>(v-row.eps[j])/rows.length),dh=f.h.map((v,i)=>(1-v*v)*g.reduce((s,x,j)=>s+x*m.V[i][j],0));for(let j=0;j<2;j++){d.c[j]+=g[j];for(let i=0;i<HIDDEN;i++)d.V[i][j]+=f.h[i]*g[j];}for(let j=0;j<HIDDEN;j++){d.b[j]+=dh[j];for(let i=0;i<3;i++)d.W[i][j]+=f.u[i]*dh[j];}}return d;}
 function update(m){const offset=(m.step*64)%trainData.length,rows=trainData.slice(offset,offset+64),g=gradients(m,rows);m.step++;const apply=(p,d,ma,va)=>{for(let i=0;i<p.length;i++){if(Array.isArray(p[i]))apply(p[i],d[i],ma[i],va[i]);else {ma[i]=.9*ma[i]+.1*d[i];va[i]=.999*va[i]+.001*d[i]*d[i];p[i]-=.003*(ma[i]/(1-.9**m.step))/(Math.sqrt(va[i]/(1-.999**m.step))+1e-8);}}};for(const key of ['W','b','V','c'])apply(m[key],g[key],m.m[key],m.v[key]);return m;}
 function advance(m,steps=80){if(!Number.isInteger(steps)||steps<0)throw Error('训练次数须为非负整数');for(let i=0;i<steps&&m.step<MAX;i++)update(m);return m;}
 function reverse(m,points,t){if(!Number.isInteger(t)||t<1||t>T)throw Error('反向步数须为1～24');const eps=points.map(x=>predict(m,x,t).eps),estimate=points.map((x,i)=>x.map((v,j)=>(v-Math.sqrt(1-ab[t])*eps[i][j])/Math.sqrt(ab[t]))),next=estimate.map((x,i)=>x.map((v,j)=>Math.sqrt(ab[t-1])*v+Math.sqrt(1-ab[t-1])*eps[i][j]));return{t,points:snapshot(points),eps,estimate,next};}
 function sample(m,seed=17,count=64){let points=noisePoints(seed,count);for(let t=T;t>=1;t--)points=reverse(m,points,t).next;return points;}
 function summarize(points){return{count:points.length,left:points.filter(p=>p[0]<0).length,near:mean(points.map(p=>Math.abs(Math.abs(p[0])-1.5)<.6&&Math.abs(p[1])<1?1:0)),mean:[0,1].map(j=>mean(points.map(p=>p[j])))};}
 return{snapshot,mean,T,HIDDEN,MAX,ab,rng,realData,real,pixelImage,noisePoints,corrupt,image,trainData,init,predict,loss,gradients,update,advance,reverse,sample,summarize};
});
