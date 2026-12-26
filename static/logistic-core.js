/* Small binary logistic regression for an offline classroom simulation. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LogisticCore=api;})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const initial=()=>({w:[0,0],b:0});
  function random(seed){let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
  function dataset(seed=418){
    const r=random(seed),used=new Set();
    function sample(n,prefix){const rows=[],count=[0,0];while(rows.length<n){const x=Math.round((.5+9*r())*100)/100,y=Math.round((.5+9*r())*100)/100,key=x+','+y,label=Number(x+y>10+(r()-.5)*1.8);if(used.has(key)||count[label]>=n/2)continue;used.add(key);count[label]++;rows.push({id:prefix+rows.length,x,y,label});}return rows;}
    return {seed,train:sample(32,'练习'),validation:sample(24,'验证'),test:sample(24,'测试'),probes:sample(6,'猜测')};
  }
  function ring(){const train=[];for(let label=0;label<2;label++)for(let i=0;i<24;i++){const angle=i*Math.PI/12,radius=label===1?1.5:4;train.push({id:'圆环'+label+'-'+i,x:5+radius*Math.cos(angle),y:5+radius*Math.sin(angle),label});}return train;}
  const features=p=>[p.x/10,p.y/10];
  const score=(m,p)=>{const f=features(p);return m.w[0]*f[0]+m.w[1]*f[1]+m.b;};
  function sigmoid(z){if(z>=0)return 1/(1+Math.exp(-z));const e=Math.exp(z);return e/(1+e);}
  const probability=(m,p)=>sigmoid(score(m,p));
  // Stable BCE from the unbounded score; no rounded or clipped probabilities in training.
  const loss=(z,label)=>Math.max(z,0)-z*label+Math.log1p(Math.exp(-Math.abs(z)));
  function metrics(m,points,threshold=.5){if(!points.length||!(threshold>0&&threshold<1))throw Error('数据或判断门槛无效。');let ce=0,correct=0,fp=0,fn=0,positive=0;for(const p of points){const z=score(m,p),pred=Number(sigmoid(z)>=threshold);ce+=loss(z,p.label);correct+=Number(pred===p.label);positive+=pred;fp+=Number(pred===1&&p.label===0);fn+=Number(pred===0&&p.label===1);}return {loss:ce/points.length,accuracy:correct/points.length,correct,n:points.length,fp,fn,positive};}
  function gradient(m,points){const g={w:[0,0],b:0};if(!points.length)throw Error('没有训练样本。');for(const p of points){const f=features(p),error=probability(m,p)-p.label;g.w[0]+=error*f[0]/points.length;g.w[1]+=error*f[1]/points.length;g.b+=error/points.length;}return g;}
  function step(m,points,rate=.5){if(![.1,.5,1].includes(rate))throw Error('请选择列表中的学习率。');const g=gradient(m,points),next={w:m.w.map((w,i)=>w-rate*g.w[i]),b:m.b-rate*g.b};if([...next.w,next.b].some(v=>!Number.isFinite(v)))throw Error('参数无效，请重新训练。');return next;}
  function fit(points,rounds=300,rate=.5){let m=initial();for(let i=0;i<rounds;i++)m=step(m,points,rate);return m;}
  function boundary(m,threshold=.5){const z=Math.log(threshold/(1-threshold)),out=[];const add=(x,y)=>{if(x>=-1e-8&&x<=10+1e-8&&y>=-1e-8&&y<=10+1e-8&&!out.some(p=>Math.hypot(p.x-x,p.y-y)<1e-7))out.push({x:Math.max(0,Math.min(10,x)),y:Math.max(0,Math.min(10,y))});};
    if(Math.abs(m.w[1])>1e-10)for(const x of [0,10])add(x,10*(z-m.b-m.w[0]*x/10)/m.w[1]);
    if(Math.abs(m.w[0])>1e-10)for(const y of [0,10])add(10*(z-m.b-m.w[1]*y/10)/m.w[0],y);
    return out.slice(0,2);
  }
  return {initial,random,dataset,ring,features,score,sigmoid,probability,loss,metrics,gradient,step,fit,boundary};
});
