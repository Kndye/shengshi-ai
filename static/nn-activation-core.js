'use strict';
((root,factory)=>{const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NNActivationCore=api;})(typeof window==='undefined'?globalThis:window,()=>{
 const names={sigmoid:'Sigmoid',tanh:'Tanh',relu:'ReLU'};
 const snapshot=value=>JSON.parse(JSON.stringify(value));
 const finite=v=>{if(!Number.isFinite(v))throw Error('输入需要是有限数。');return v;};
 function activation(kind,z){finite(z);if(kind==='relu')return Math.max(0,z);if(kind==='tanh')return Math.tanh(z);if(kind==='sigmoid')return z>=0?1/(1+Math.exp(-z)):Math.exp(z)/(1+Math.exp(z));throw Error('请选择本课提供的激活函数。');}
 function chain(x,mode='linear'){finite(x);if(!['linear','relu'].includes(mode))throw Error('请选择直接传递或ReLU。');const z=2*x+1,h=mode==='relu'?activation('relu',z):z;return{x,mode,z,h,y:3*h-2,merged:6*x+1,kink:-.5};}
 function combined(x){finite(x);const z1=x-3,z2=3-x,h1=Math.max(0,z1),h2=Math.max(0,z2);return{x,z1,z2,h1,h2,y:h1+h2,without:z1+z2};}
 return{names,snapshot,activation,chain,combined};
});
