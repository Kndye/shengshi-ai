'use strict';
((root,factory)=>{const value=factory();if(typeof module==='object'&&module.exports)module.exports=value;else root.MLLogisticCore=value;})(typeof window==='undefined'?globalThis:window,()=>{
 const freeze=rows=>Object.freeze(rows.map(([x,y],i)=>Object.freeze({id:i+1,x,y})));
 const train=freeze([[.5,0],[1.2,0],[2,0],[3,0],[3.8,1],[4.5,0],[5.2,1],[6,0],[6.8,1],[7.5,1],[8.5,1],[9.5,1]]);
 const valid=freeze([[.8,0],[2.5,0],[3.5,0],[4.2,1],[4.9,0],[5.6,1],[6.5,1],[7.8,1],[8.9,1],[9.8,1]]);
 const rates=Object.freeze([.05,.1]),budgets=Object.freeze([50,150,300,600]);
 function sigmoid(z){if(!Number.isFinite(z))throw Error('得分需要是有效数值。');return z>=0?1/(1+Math.exp(-z)):Math.exp(z)/(1+Math.exp(z));}
 function predict(w,b,x){if(![w,b,x].every(Number.isFinite))throw Error('请输入有效参数与干燥程度。');const z=w*x+b;return {x,z,p:sigmoid(z)};}
 function lossAt(z,y){if(!Number.isFinite(z)||![0,1].includes(y))throw Error('标签应为0或1。');return Math.max(z,0)-y*z+Math.log1p(Math.exp(-Math.abs(z)));}
 function evaluate(w,b,rows=train){if(!rows.length)throw Error('没有可计算的记录。');const details=rows.map(r=>{const q=predict(w,b,r.x),error=q.p-r.y;return {...r,...q,error,loss:lossAt(q.z,r.y),gw:error*r.x,gb:error};});return {loss:details.reduce((s,r)=>s+r.loss,0)/details.length,gw:details.reduce((s,r)=>s+r.gw,0)/details.length,gb:details.reduce((s,r)=>s+r.gb,0)/details.length,rows:details};}
 function step(w,b,rate){if(!rates.includes(rate))throw Error('学习率请选择0.05或0.1。');const before=evaluate(w,b),nextW=w-rate*before.gw,nextB=b-rate*before.gb,after=evaluate(nextW,nextB);return {w:nextW,b:nextB,before:{w,b,loss:before.loss,gw:before.gw,gb:before.gb},deltaW:-rate*before.gw,deltaB:-rate*before.gb,loss:after.loss};}
 function key(rate,budget){if(!rates.includes(rate)||!budgets.includes(budget))throw Error('学习率或更新预算无效。');return rate+':'+budget;}
 function fresh(rate=.1,budget=300){key(rate,budget);return {rate,budget,w:0,b:0,steps:0,history:[{step:0,loss:evaluate(0,0).loss}],last:null,validation:null};}
 function advance(model,count=1){key(model.rate,model.budget);if(!Number.isInteger(count)||count<1)throw Error('更新次数无效。');for(let i=0;i<count&&model.steps<model.budget;i++){const s=step(model.w,model.b,model.rate);model.w=s.w;model.b=s.b;model.steps++;model.last=s;model.history.push({step:model.steps,loss:s.loss});}model.validation=null;return model;}
 function classify(w,b,threshold=.5,rows=valid){if(!Number.isFinite(threshold)||threshold<=0||threshold>=1)throw Error('门槛需在0与1之间。');const details=evaluate(w,b,rows),results=details.rows.map(r=>({...r,prediction:r.p>=threshold?1:0})),correct=results.filter(r=>r.y===r.prediction).length;return {threshold,correct,total:rows.length,accuracy:correct/rows.length,loss:details.loss,rows:results};}
 const snapshot=v=>JSON.parse(JSON.stringify(v));
 return {train,valid,rates,budgets,sigmoid,predict,lossAt,evaluate,step,key,fresh,advance,classify,snapshot};
});
