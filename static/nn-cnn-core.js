'use strict';
((r,f)=>{const c=f(typeof module==='object'&&module.exports?require('./nn-convolution-core.js'):r.NNConvolutionCore);if(typeof module==='object'&&module.exports)module.exports=c;else r.NNCNNCore=c;})(typeof window==='undefined'?globalThis:window,K=>{
 const snapshot=K.snapshot,names=['竖线','横线','十字'],kernels=[K.kernels.line.weights,K.kernels.horizontal.weights];
 const weights=[Array.from({length:18},(_,i)=>i<9?.1:0),Array.from({length:18},(_,i)=>i<9?0:.1),Array(18).fill(.1)],biases=[0,0,-1.2];
 const relu=matrix=>matrix.map(row=>row.map(z=>Math.max(0,z)));
 function pool(matrix){if(!matrix.length||matrix.length%2||!matrix.every(row=>row.length===matrix[0].length)||matrix[0].length%2)throw Error('本课池化要求高宽均为偶数');return Array.from({length:matrix.length/2},(_,r)=>Array.from({length:matrix[0].length/2},(_,c)=>Math.max(...[matrix[2*r][2*c],matrix[2*r][2*c+1],matrix[2*r+1][2*c],matrix[2*r+1][2*c+1]])));}
 function softmax(scores){if(!scores.length||!scores.every(Number.isFinite))throw Error('分数须为有限数');const m=Math.max(...scores),e=scores.map(s=>Math.exp(s-m)),total=e.reduce((a,b)=>a+b,0);return e.map(v=>v/total);}
 function run(pattern='vertical'){
  const image=K.image(pattern),raw=kernels.map(k=>K.convolve(image,k)),active=raw.map(relu),pooled=active.map(pool),features=pooled.flat(2),scores=weights.map((w,k)=>w.reduce((s,v,i)=>s+v*features[i],biases[k])),probabilities=softmax(scores);
  return{pattern,image,raw,active,pooled,features,scores,probabilities,prediction:names[probabilities.indexOf(Math.max(...probabilities))],parameters:77};
 }
 function region(result,channel,index){if(![0,1].includes(channel)||!Number.isInteger(index)||index<0||index>8)throw Error('池化位置越界');const r=Math.floor(index/3),c=index%3,terms=[0,1,2,3].map(i=>({r:r*2+Math.floor(i/2),c:c*2+i%2})).map(t=>({...t,value:result.active[channel][t.r][t.c]})),max=Math.max(...terms.map(t=>t.value));return{row:r,col:c,terms,max,winners:terms.filter(t=>t.value===max)};}
 return{snapshot,names,kernels,weights,biases,relu,pool,softmax,run,region};
});
