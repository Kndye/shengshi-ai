/* Real full-batch polynomial regression in an equivalent Legendre basis. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PolynomialCore=api;})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const degrees=[1,2,3,5],mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
  function random(seed){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
  function dataset({seed=2042,noise=.35}={}){
    if(!Number.isFinite(noise)||noise<0||noise>2)throw Error('测量扰动设置无效。');
    const r=random(seed),truth=x=>-1.5*x*x+8*x+2,point=x=>({x,y:truth(x)+noise*(r()*2-1)});
    const train=Array.from({length:10},(_,i)=>point(i*.55)),test=Array.from({length:10},(_,i)=>point(.25+i*.55));
    return {seed,noise,truth,train,test,guessX:5.5,guess:point(5.5)};
  }
  function basis(x,degree){const t=(x-2.475)/2.475,values=[1,t];for(let n=2;n<=degree;n++)values[n]=((2*n-1)*t*values[n-1]-(n-1)*values[n-2])/n;return values.slice(0,degree+1);}
  function initial(degree,points){if(!degrees.includes(degree)||!points?.length)throw Error('请选择1、2、3或5次。');return {degree,weights:[mean(points.map(p=>p.y)),...Array(degree).fill(0)]};}
  const predict=(model,x)=>basis(x,model.degree).reduce((s,v,i)=>s+v*model.weights[i],0);
  const rawPredict=(coeff,x)=>coeff.reduceRight((s,c)=>s*x+c,0);
  function metrics(model,points){if(!points.length)throw Error('数据不能为空。');const rows=points.map(p=>{const prediction=predict(model,p.x),error=prediction-p.y;return {...p,prediction,error,squared:error*error};});return {mse:mean(rows.map(p=>p.squared)),mae:mean(rows.map(p=>Math.abs(p.error))),rows};}
  function gradient(model,points){const rows=metrics(model,points).rows;return model.weights.map((_,i)=>2*mean(rows.map(p=>p.error*basis(p.x,model.degree)[i])));}
  function step(model,points,rate=.08){
    if(!Number.isFinite(rate)||rate<=0||rate>.3)throw Error('学习率必须在0到0.3之间。');
    const g=gradient(model,points),weights=model.weights.map((v,i)=>v-rate*g[i]);if(weights.some(v=>!Number.isFinite(v)||Math.abs(v)>1e6))throw Error('参数过大，请减小学习率后重置。');return {degree:model.degree,weights};
  }
  function coefficients(model){
    // Expand each Legendre polynomial in raw time x; no rounded values enter inference.
    const k=1/2.475,t=[-1,k],polys=[[1],t];
    for(let n=2;n<=model.degree;n++){const result=Array(n+1).fill(0),last=polys[n-1],previous=polys[n-2];for(let i=0;i<last.length;i++){result[i]+=(2*n-1)/n*t[0]*last[i];result[i+1]+=(2*n-1)/n*t[1]*last[i];}for(let i=0;i<previous.length;i++)result[i]-=(n-1)/n*previous[i];polys[n]=result;}
    const result=Array(model.degree+1).fill(0);for(let n=0;n<=model.degree;n++)polys[n].forEach((v,i)=>result[i]+=model.weights[n]*v);return result;
  }
  function manual({a,b,c},x){const terms=[a*x*x,b*x,c];return {terms,y:terms.reduce((s,v)=>s+v,0)};}
  function manualMetrics(m,points){const rows=points.map(p=>{const prediction=manual(m,p.x).y,error=prediction-p.y;return {...p,prediction,error,squared:error*error};});return {mse:mean(rows.map(p=>p.squared)),rows};}
  function fit(degree,points,rounds=400,rate=.08){let model=initial(degree,points);for(let i=0;i<rounds;i++)model=step(model,points,rate);return model;}
  return {degrees,random,dataset,basis,initial,predict,rawPredict,metrics,gradient,step,coefficients,manual,manualMetrics,fit};
});
