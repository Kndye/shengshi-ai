'use strict';
((root,factory)=>{const core=factory();if(typeof module==='object'&&module.exports)module.exports=core;else root.NNConvolutionCore=core;})(typeof window==='undefined'?globalThis:window,()=>{
 const snapshot=value=>JSON.parse(JSON.stringify(value));
 const kernels={
  line:{name:'关注竖细线 · 中间亮、两侧暗',weights:[[-1,2,-1],[-1,2,-1],[-1,2,-1]]},
  horizontal:{name:'关注横细线 · 中间亮、上下暗',weights:[[-1,-1,-1],[2,2,2],[-1,-1,-1]]},
  edge:{name:'关注竖向边缘 · 右亮、左暗',weights:[[-1,0,1],[-1,0,1],[-1,0,1]]}
 };
 function image(name='vertical'){
  if(!['vertical','horizontal','cross'].includes(name))throw Error('未知图案');
  return Array.from({length:8},(_,r)=>Array.from({length:8},(_,c)=>Number((name!=='horizontal'&&c===3&&r>=1&&r<=6)||(name!=='vertical'&&r===3&&c>=1&&c<=6))));
 }
 function shape(height,width,k=3,stride=1,padding=0){
  if(![height,width,k,stride].every(v=>Number.isInteger(v)&&v>0)||!Number.isInteger(padding)||padding<0||k>height+2*padding||k>width+2*padding)throw Error('尺寸、步长或补零不合法');
  return [Math.floor((height+2*padding-k)/stride)+1,Math.floor((width+2*padding-k)/stride)+1];
 }
 function patch(input,weights,row,col,bias=0,stride=1,padding=0){
  if(!Array.isArray(input)||!input.length||!input.every(r=>r.length===input[0].length&&r.every(Number.isFinite)))throw Error('图片必须是矩形数值矩阵');
  if(!Array.isArray(weights)||!weights.length||!weights.every(r=>r.length===weights.length&&r.every(Number.isFinite))||!Number.isFinite(bias))throw Error('卷积核必须是方形数值矩阵');
  const [h,w]=shape(input.length,input[0].length,weights.length,stride,padding);
  if(!Number.isInteger(row)||!Number.isInteger(col)||row<0||col<0||row>=h||col>=w)throw Error('输出位置越界');
  const terms=[];let sum=0;
  weights.forEach((line,i)=>line.forEach((weight,j)=>{const r=row*stride+i-padding,c=col*stride+j-padding,padded=r<0||c<0||r>=input.length||c>=input[0].length,pixel=padded?0:input[r][c],product=pixel*weight||0;sum+=product;terms.push({r,c,i,j,pixel,weight,product,padded});}));
  return {row,col,terms,sum,bias,value:sum+bias};
 }
 function convolve(input,weights,bias=0,stride=1,padding=0){const [h,w]=shape(input.length,input[0].length,weights.length,stride,padding);return Array.from({length:h},(_,r)=>Array.from({length:w},(_,c)=>patch(input,weights,r,c,bias,stride,padding).value));}
 return{snapshot,kernels,image,shape,patch,convolve};
});

