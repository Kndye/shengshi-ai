'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.NNAutoencoderCore=c;})(typeof window==='undefined'?globalThis:window,()=>{
 const snapshot=x=>JSON.parse(JSON.stringify(x)),mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
 const basis=Array.from({length:3},(_,t)=>Array.from({length:16},(_,i)=>{const u=i<8?1:-1,v=i%4<2?1:-1;return [.22*u,.14*v,.07*u*v][t];}));
 const coefficients=[];for(const a of [-1,1])for(const b of [-1,1])for(const c of [-1,1])coefficients.push([a,b,c]);
 const newCoefficients=[[.8,-.5,.2],[-.6,.3,.9],[.3,.8,-.7]],image=co=>basis[0].map((_,i)=>.5+co.reduce((s,v,j)=>s+v*basis[j][i],0)),X=coefficients.map(image),newX=newCoefficients.map(image),mu=Array.from({length:16},(_,j)=>mean(X.map(x=>x[j])));
 function simple(x=[1,.8,.2,0]){if(x.length!==4||x.some(v=>!Number.isFinite(v)))throw Error('需要四个有限亮度');const h=[(x[0]+x[1])/2,(x[2]+x[3])/2],reconstruction=[h[0],h[0],h[1],h[1]],errors=reconstruction.map((v,j)=>v-x[j]),squares=errors.map(v=>v*v);return{x:[...x],h,reconstruction,errors,squares,loss:mean(squares)};}
 function init(k=2){if(![1,2,4].includes(k))throw Error('压缩维数只能为1、2、4');return{k,epoch:0,E:Array.from({length:16},(_,i)=>Array.from({length:k},(_,j)=>.1*Math.sin(i*k+j+1))),D:Array.from({length:k},(_,i)=>Array.from({length:16},(_,j)=>.1*Math.cos(i*16+j+1)))};}
 function forward(x,m){const a=x.map((v,i)=>v-mu[i]),h=Array.from({length:m.k},(_,j)=>a.reduce((s,v,i)=>s+v*m.E[i][j],0)),raw=Array.from({length:16},(_,j)=>h.reduce((s,v,i)=>s+v*m.D[i][j],0)),reconstruction=raw.map((v,j)=>v+mu[j]),errors=reconstruction.map((v,j)=>v-x[j]);return {x:[...x],a,h,raw,reconstruction,errors,loss:mean(errors.map(v=>v*v))};}
 function evaluate(m,data=X){return mean(data.map(x=>forward(x,m).loss));}
 function gradients(m){const dE=m.E.map(row=>row.map(()=>0)),dD=m.D.map(row=>row.map(()=>0));for(const x of X){const r=forward(x,m),g=r.errors.map(v=>2*v/(X.length*16));for(let i=0;i<m.k;i++){for(let j=0;j<16;j++)dD[i][j]+=r.h[i]*g[j];const dh=g.reduce((s,v,j)=>s+v*m.D[i][j],0);for(let j=0;j<16;j++)dE[j][i]+=r.a[j]*dh;}}return{dE,dD};}
 function update(m,alpha=.5){const {dE,dD}=gradients(m);for(let i=0;i<16;i++)for(let j=0;j<m.k;j++)m.E[i][j]-=alpha*dE[i][j];for(let i=0;i<m.k;i++)for(let j=0;j<16;j++)m.D[i][j]-=alpha*dD[i][j];m.epoch++;return m;}
 function advance(m,steps=60){if(!Number.isInteger(steps)||steps<0)throw Error('轮数须为非负整数');for(let i=0;i<steps&&m.epoch<1200;i++)update(m);return m;}
 return{snapshot,mean,basis,coefficients,newCoefficients,X,newX,mu,simple,init,forward,evaluate,gradients,update,advance};
});
