'use strict';
((root,factory)=>{const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NNLossCore=api;})(typeof window==='undefined'?globalThis:window,()=>{
 const labels=[1,0,1,0],plans={A:[.6,.4,.8,.2],B:[.9,.1,.7,.3]};
 const snapshot=value=>JSON.parse(JSON.stringify(value));
 function record(y,p){
  if(![0,1].includes(y)||!Number.isFinite(p)||p<0||p>1)throw Error('答案只能是0或1，概率需要在0到1之间。');
  const q=y===1?p:1-p,loss=y===1?-Math.log(p):-Math.log1p(-p),prediction=p>=.5?1:0;
  return{y,p,q,loss:loss===0?0:loss,prediction,correct:prediction===y};
 }
 function batch(ys=labels,ps=plans.A){
  if(!Array.isArray(ys)||!Array.isArray(ps)||!ys.length||ys.length!==ps.length)throw Error('答案和概率需要逐行对应，且至少有一条记录。');
  const rows=ys.map((y,i)=>record(y,ps[i])),sum=rows.reduce((s,r)=>s+r.loss,0),correct=rows.filter(r=>r.correct).length;
  return{rows,sum,mean:sum/rows.length,correct,total:rows.length,accuracy:correct/rows.length};
 }
 return{labels,plans,record,batch,snapshot};
});
