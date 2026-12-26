'use strict';
((root,factory)=>{const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NNHiddenCore=api;})(typeof window==='undefined'?globalThis:window,()=>{
 const rows=[{id:'00',x1:0,x2:0,y:0},{id:'10',x1:1,x2:0,y:1},{id:'01',x1:0,x2:1,y:1},{id:'11',x1:1,x2:1,y:0}];
 const stages=['选定一种按钮输入','计算第一条隐藏线索','计算第二条隐藏线索','映到隐藏表示坐标图','汇总线索并作判断'];
 const snapshot=value=>JSON.parse(JSON.stringify(value));
 function evaluate(id='10',mode='relu'){
  const row=rows.find(r=>r.id===id);if(!row)throw Error('请选择四种按钮输入之一。');if(!['relu','linear'].includes(mode))throw Error('请选择保留或去掉隐藏层ReLU。');
  const z1=row.x1-row.x2,z2=row.x2-row.x1,h1=mode==='relu'?Math.max(0,z1):z1,h2=mode==='relu'?Math.max(0,z2):z2,sum=h1+h2,z=4*sum-2,p=1/(1+Math.exp(-z)),prediction=z>=0?1:0;
  return{...row,mode,z1,z2,h1,h2,sum,z,p,prediction,correct:prediction===row.y};
 }
 function line(angle=45,offset=-.1){
  if(!Number.isFinite(angle)||!Number.isFinite(offset))throw Error('分界线参数必须是有限数。');
  const rad=angle*Math.PI/180,w1=Math.round(Math.cos(rad)*1e12)/1e12,w2=Math.round(Math.sin(rad)*1e12)/1e12,b=-.5*w1-.5*w2-offset;
  const records=rows.map(row=>{const z=w1*row.x1+w2*row.x2+b,prediction=z>=0?1:0;return{...row,z,prediction,correct:prediction===row.y};});
  return{angle,offset,w1,w2,b,rows:records,correct:records.filter(r=>r.correct).length};
 }
 return{rows,stages,evaluate,line,snapshot};
});
