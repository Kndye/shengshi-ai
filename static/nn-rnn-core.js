'use strict';
((root,factory)=>{const core=factory();if(typeof module==='object'&&module.exports)module.exports=core;else root.NNRNNCore=core;})(typeof window==='undefined'?globalThis:window,()=>{
 const snapshot=v=>JSON.parse(JSON.stringify(v)),params={wx:1,wh:.8,b:0,wo:2,c:0},presets=[[-1,1,0],[1,-1,0],[1,0,0]];
 const name=x=>({'-1':'切到左出口','0':'保持设置','1':'切到右出口'})[x];
 const sigmoid=z=>z>=0?1/(1+Math.exp(-z)):Math.exp(z)/(1+Math.exp(z));
 function run(sequence,p=params){
  if(!Array.isArray(sequence)||!sequence.length||!sequence.every(x=>[-1,0,1].includes(x)))throw Error('消息编码只能是−1、0、1，序列不能为空。');
  if(!Object.keys(params).every(k=>Number.isFinite(p[k])))throw Error('五个参数都必须是有限数。');
  let h=0,setting=null;const steps=sequence.map((x,i)=>{const previous=h,inputTerm=p.wx*x,memoryTerm=p.wh*previous,z=inputTerm+memoryTerm+p.b;h=Math.tanh(z);if(x!==0)setting=x;return{t:i+1,x,message:name(x),previous,inputTerm,memoryTerm,bias:p.b,z,h,setting};});
  const score=p.wo*h+p.c,right=sigmoid(score),left=1-right,prediction=score>0?'右出口':score<0?'左出口':'左右概率相同';
  return{sequence:[...sequence],params:{...p},steps,h,score,right,left,prediction,expected:setting===null?'尚未收到方向设置':setting===1?'右出口':'左出口',setting};
 }
 return{snapshot,params,presets,name,sigmoid,run};
});
