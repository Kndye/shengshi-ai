'use strict';
((r,f)=>{const k=f();if(typeof module==='object'&&module.exports)module.exports=k;else r.NNMemoryCore=k;})(typeof window==='undefined'?globalThis:window,()=>{
 const snapshot=v=>JSON.parse(JSON.stringify(v)),weights=[.8,1,1.2];
 const sigmoid=s=>s>=0?1/(1+Math.exp(-s)):Math.exp(s)/(1+Math.exp(s));
 function run(holds=20,wh=.8,start=Math.tanh(1)){
  if(!Number.isInteger(holds)||holds<0||holds>100||!weights.includes(wh)||!Number.isFinite(start))throw Error('请选择0～100次保持与本课的旧记忆权重。');
  let h=start,product=1;const rows=[{n:0,t:1,h,previous:0,z:1,factor:null,product,right:sigmoid(2*h)}];
  for(let n=1;n<=holds;n++){const previous=h,z=wh*previous;h=Math.tanh(z);const factor=wh*(1-h*h);product*=factor;rows.push({n,t:n+1,previous,z,h,factor,product,right:sigmoid(2*h)});}
  return{holds,wh,start,rows,final:rows.at(-1),factors:rows.slice(1).map(r=>r.factor),upper:Math.pow(wh,holds),note:'导数为最终h对h1的局部敏感度；不包含损失层或参数梯度'};
 }
 function backward(run,links){if(!Number.isInteger(links)||links<0||links>run.holds)throw Error('反传连接数越界');const rows=run.rows.slice(1).reverse().slice(0,links);let product=1;return rows.map(row=>({...row,cumulative:product*=row.factor}));}
 function gates(sequence,keep=1){if(![1,.95].includes(keep)||!sequence.every(x=>[-1,0,1].includes(x)))throw Error('门控示例输入不合法');let h=0;return sequence.map((x,i)=>{const previous=h,retain=x===0?keep:0,write=x===0?0:1,candidate=x;h=retain*previous+write*candidate;return{t:i+1,x,previous,retain,write,candidate,h,right:sigmoid(2*h)};});}
 return{snapshot,weights,sigmoid,run,backward,gates};
});
