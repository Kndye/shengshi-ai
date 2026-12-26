'use strict';
((root,factory)=>{const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NNNeuronCore=api;})(typeof window==='undefined'?globalThis:window,()=>{
 const defaults={x1:6,x2:4,w1:.5,w2:.25,b:-3};
 const fields=[{key:'x1',label:'干燥程度 x₁',min:0,max:10,step:.5,type:'输入读数'},{key:'x2',label:'炎热程度 x₂',min:0,max:10,step:.5,type:'输入读数'},{key:'w1',label:'干燥权重 w₁',min:-1,max:1,step:.25,type:'人为指定参数'},{key:'w2',label:'炎热权重 w₂',min:-1,max:1,step:.25,type:'人为指定参数'},{key:'b',label:'偏置 b',min:-6,max:2,step:.25,type:'人为指定参数'}];
 const stages=['先看计算路线','读入两个数','分别乘权重','相加，再加偏置','把分数转成概率','按50%门槛作判断'];
 const snapshot=value=>JSON.parse(JSON.stringify(value));
 function sigmoid(z){if(!Number.isFinite(z))throw Error('判断分数必须是有限数。');return z>=0?1/(1+Math.exp(-z)):Math.exp(z)/(1+Math.exp(z));}
 function evaluate(values=defaults){for(const field of fields)if(!Number.isFinite(values[field.key]))throw Error('读数和参数必须是有限数。');const contribution1=values.x1*values.w1,contribution2=values.x2*values.w2,sum=contribution1+contribution2,z=sum+values.b;if(!Number.isFinite(z))throw Error('数值过大，无法完成计算。');const p=sigmoid(z);return{...values,contribution1,contribution2,sum,z,p,decision:z>=0?1:0,threshold:.5,parameters:3};}
 return{defaults,fields,stages,evaluate,sigmoid,snapshot};
});
