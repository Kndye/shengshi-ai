/* One-feature linear regression with real full-batch gradient descent. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LinearCore=api;})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
  const random=seed=>{let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};};
  const predict=(model,x)=>model.w*x+model.b;
  function dataset({seed=42,noise=.4,kind='steady',secret=false}={}){
    if(!['steady','accelerating'].includes(kind)||!Number.isFinite(noise)||noise<0||noise>2)throw Error('模拟数据设置无效');
    const r=random(seed),w=secret?1.5+r()*3:3,b=secret?1+r()*4:2,acceleration=kind==='accelerating'?.35:0;
    const truth=x=>b+w*x+acceleration*x*x;
    const point=x=>({x,y:truth(x)+(r()*2-1)*noise});
    const train=[0,1,2,3,4,5].map(point),test=[.5,1.5,2.5,3.5,4.5,6,7,8].map(point);
    return {seed,noise,kind,w,b,acceleration,train,test,truth};
  }
  function metrics(model,points){
    if(!points.length)throw Error('至少需要一个样本');
    const rows=points.map(p=>{const y=predict(model,p.x),error=y-p.y;return {...p,prediction:y,error,squared:error*error};});
    return {mse:mean(rows.map(p=>p.squared)),mae:mean(rows.map(p=>Math.abs(p.error))),rows};
  }
  function gradient(model,points){
    const rows=metrics(model,points).rows;return {w:2*mean(rows.map(p=>p.error*p.x)),b:2*mean(rows.map(p=>p.error))};
  }
  function step(model,points,rate=.03){
    if(!Number.isFinite(rate)||rate<=0||rate>.2||![model.w,model.b].every(Number.isFinite))throw Error('学习参数无效');
    const before={w:model.w,b:model.b},g=gradient(before,points),after={w:before.w-rate*g.w,b:before.b-rate*g.b};
    if(!Object.values(after).every(Number.isFinite))throw Error('数值过大，请减小学习率后重新开始。');
    return {before,gradient:g,after,rate,lossBefore:metrics(before,points).mse,lossAfter:metrics(after,points).mse};
  }
  function bestFit(points){
    const mx=mean(points.map(p=>p.x)),my=mean(points.map(p=>p.y)),variance=mean(points.map(p=>(p.x-mx)**2));
    if(variance===0)throw Error('时间必须有变化');
    const w=mean(points.map(p=>(p.x-mx)*(p.y-my)))/variance;return {w,b:my-w*mx};
  }
  // The surface uses exactly the training objective, with fixed linear axes.
  function lossSurface(points,bounds={wMin:-1,wMax:7,bMin:-5,bMax:10},resolution=20){
    if(!Number.isInteger(resolution)||resolution<2||resolution>60||!Object.values(bounds).every(Number.isFinite)||bounds.wMax<=bounds.wMin||bounds.bMax<=bounds.bMin)throw Error('损失曲面范围无效');
    const vertices=[],cells=[];
    for(let i=0;i<=resolution;i++)for(let j=0;j<=resolution;j++){
      const w=bounds.wMin+(bounds.wMax-bounds.wMin)*i/resolution,b=bounds.bMin+(bounds.bMax-bounds.bMin)*j/resolution;
      vertices.push({w,b,loss:metrics({w,b},points).mse});
    }
    for(let i=0;i<resolution;i++)for(let j=0;j<resolution;j++){
      const k=i*(resolution+1)+j;cells.push([k,k+resolution+1,k+resolution+2,k+1]);
    }
    return {bounds:{...bounds},vertices,cells,maxLoss:Math.max(1,...vertices.map(p=>p.loss))};
  }
  function projectLoss(point,surface,yaw=-.6){
    const d=surface.bounds,u=2*(point.w-d.wMin)/(d.wMax-d.wMin)-1,v=2*(point.b-d.bMin)/(d.bMax-d.bMin)-1;
    const depth=u*Math.sin(yaw)+v*Math.cos(yaw);
    return {x:280+155*(u*Math.cos(yaw)-v*Math.sin(yaw)),y:283+64*depth-170*point.loss/surface.maxLoss,depth};
  }
  return {mean,random,predict,dataset,metrics,gradient,step,bestFit,lossSurface,projectLoss};
});
