'use strict';
((root,factory)=>{const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NNForwardCore=api;})(typeof window==='undefined'?globalThis:window,()=>{
 const W1=[[.5,.25],[-.5,.5],[.25,-.5]],b1=[-3,2,0],W2=[[1,1,-1]],b2=[-1],defaults=[6,4];
 const stages=['读入两个数，先看网络结构','第一层加权求和，得到三个分数','逐项经过ReLU，得到隐藏层输出','第二层汇总，得到输出分数','经过Sigmoid，得到模型概率','按50%门槛，作出判断'];
 const snapshot=value=>JSON.parse(JSON.stringify(value));
 function evaluate(x=defaults){if(!Array.isArray(x)||x.length!==2||!x.every(Number.isFinite))throw Error('请提供两个有限数作为输入。');const contributions=W1.map(row=>row.map((w,j)=>w*x[j])),z1=contributions.map((row,i)=>row[0]+row[1]+b1[i]),h=z1.map(z=>Math.max(0,z)),outputTerms=W2[0].map((w,j)=>w*h[j]),s=outputTerms.reduce((a,b)=>a+b,0)+b2[0],p=s>=0?1/(1+Math.exp(-s)):Math.exp(s)/(1+Math.exp(s));return{x:[...x],contributions,z1,h,outputTerms,s,p,prediction:s>=0?1:0};}
 function parameters(inputs=2,hidden=3,outputs=1){if(![inputs,hidden,outputs].every(n=>Number.isInteger(n)&&n>0))throw Error('层的大小需要是正整数。');const hiddenWeights=inputs*hidden,hiddenBiases=hidden,outputWeights=hidden*outputs,outputBiases=outputs;return{hiddenWeights,hiddenBiases,hiddenTotal:hiddenWeights+hiddenBiases,outputWeights,outputBiases,outputTotal:outputWeights+outputBiases,total:hiddenWeights+hiddenBiases+outputWeights+outputBiases};}
 return{W1,b1,W2,b2,defaults,stages,evaluate,parameters,snapshot};
});
