/* Local classroom regression: full-batch MSE gradient descent and optional L2. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FittingCore=api;})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const degrees=[1,2,9];
  function random(seed){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
  function dataset(seed=629){
    const r=random(seed),truth=x=>2+8*x-1.5*x*x,point=x=>({x,y:truth(x)+(r()*2-1)*1.2});
    // Nested training pools: adding observations keeps every old observation intact.
    const xs=Array.from({length:10},(_,i)=>i*5/9);while(xs.length<40){const ordered=[...xs].sort((a,b)=>a-b);let j=0;for(let i=1;i<ordered.length-1;i++)if(ordered[i+1]-ordered[i]>ordered[j+1]-ordered[j]+1e-12)j=i;xs.push((ordered[j]+ordered[j+1])/2);}
    const pool=xs.map(point),validation=Array.from({length:32},(_,i)=>point((i+.37)*5/32)),exam=Array.from({length:32},(_,i)=>point((i+.71)*5/32));
    return {seed,pool,validation,exam};
  }
  function challengeDataset(seed=1701){
    // Rotate actual generating rules; model choices never select the hidden rule.
    const family=((seed-1701)%5+5)%5,r=random(seed^0x63a52d91),a=r(),b=r(),c=r();
    const scenarios=[
      {rule:x=>3+9/(1+Math.exp(-(1.6+a)*(x-2.1-.6*b))),noise:.8,explanation:'本题模拟响应从缓慢变化到快速变化，再逐渐平缓的过程。二次曲线不一定能表示整个过程。'},
      {rule:x=>2+(.5+a)+9*(1-Math.exp(-(.5+.35*b)*x)),noise:1,explanation:'本题模拟响应逐渐趋于平缓的过程，后面的增量越来越小。请结合实际成绩判断模型是否合适。'},
      {rule:x=>8+(2.5+a)*Math.sin((1.6+.35*b)*x+.5*c),noise:.8,explanation:'本题模拟有起伏的响应。只有一条直线或一个弯曲方向可能不够，但灵活模型也可能追随测量误差。'},
      {rule:x=>3+a+(1.1+.6*b)*x,noise:1.2,explanation:'本题模拟带测量误差的近似匀速增长。较简单的模型也可能抓住主要规律，曲线更复杂不一定更好。'},
      {rule:x=>7+2*a,noise:1.4,explanation:'本题模拟基本稳定的响应，观测的上下波动主要来自测量误差。追随每一个起伏，可能反而损害新题预测。'}
    ],scenario=scenarios[family];
    const xs=Array.from({length:10},(_,i)=>i*5/9);while(xs.length<40){const ordered=[...xs].sort((a,b)=>a-b);let j=0;for(let i=1;i<ordered.length-1;i++)if(ordered[i+1]-ordered[i]>ordered[j+1]-ordered[j]+1e-12)j=i;xs.push((ordered[j]+ordered[j+1])/2);}
    const point=x=>({x,y:scenario.rule(x)+(r()*2-1)*scenario.noise});
    return {seed,pool:xs.map(point),validation:Array.from({length:32},(_,i)=>point((i+.37)*5/32)),exam:Array.from({length:32},(_,i)=>point((i+.71)*5/32)),explanation:scenario.explanation};
  }
  function basis(x,degree){const t=(x-2.5)/2.5,out=[1,t];for(let n=2;n<=degree;n++)out[n]=((2*n-1)*t*out[n-1]-(n-1)*out[n-2])/n;return out.slice(0,degree+1);}
  function initial(degree,points){if(!degrees.includes(degree)||!points.length)throw Error('模型或训练点无效。');return {degree,weights:[points.reduce((s,p)=>s+p.y,0)/points.length,...Array(degree).fill(0)]};}
  const predict=(m,x)=>basis(x,m.degree).reduce((s,v,i)=>s+v*m.weights[i],0);
  function metrics(m,points){const rows=points.map(p=>{const error=predict(m,p.x)-p.y;return {...p,error,prediction:p.y+error};});return {mse:rows.reduce((s,p)=>s+p.error*p.error,0)/rows.length,mae:rows.reduce((s,p)=>s+Math.abs(p.error),0)/rows.length};}
  function objective(m,points,lambda=0){return metrics(m,points).mse+lambda*m.weights.slice(1).reduce((s,w)=>s+w*w,0);}
  function gradient(m,points,lambda=0){const g=Array(m.degree+1).fill(0);for(const p of points){const b=basis(p.x,m.degree),error=b.reduce((s,v,i)=>s+v*m.weights[i],0)-p.y;for(let i=0;i<g.length;i++)g[i]+=2*error*b[i]/points.length;}return g.map((v,i)=>v+(i?2*lambda*m.weights[i]:0));}
  function step(m,points,lambda=0,rate=.06){if(!Number.isFinite(lambda)||lambda<0||lambda>.1||!Number.isFinite(rate)||rate<=0||rate>.1)throw Error('训练参数无效。');const g=gradient(m,points,lambda),weights=m.weights.map((w,i)=>w-rate*g[i]);if(weights.some(v=>!Number.isFinite(v)||Math.abs(v)>1e5))throw Error('参数超出范围，请重新开始。');return {degree:m.degree,weights};}
  function fit(degree,points,lambda=0,rounds=3000){let m=initial(degree,points);for(let i=0;i<rounds;i++)m=step(m,points,lambda);return m;}
  return {degrees,random,dataset,challengeDataset,basis,initial,predict,metrics,objective,gradient,step,fit};
});
