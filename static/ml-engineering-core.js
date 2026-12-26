'use strict';
((root,factory)=>{const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MLEngineeringCore=api;})(typeof window==='undefined'?globalThis:window,()=>{
 const raw=Array.from({length:81},(_,i)=>{const x=1+Math.floor(i/9),y=1+i%9;return Object.freeze({index:i,id:(i*37+19)%81+1,x,y,label:Number((x-5)**2+(y-5)**2<=12)});});
 // Fixed stratified split from sklearn train_test_split(random_state=42).
 const trainIndex=[66, 68, 65, 11, 24, 77, 73, 46, 55, 67, 32, 56, 38, 53, 50, 22, 69, 19, 40, 30, 3, 71, 21, 60, 54, 12, 78, 9, 6, 59, 14, 61, 37, 43, 8, 4, 47, 74, 52, 1, 29, 79, 5, 63, 18, 57, 16, 64, 58, 0, 27, 15, 25, 39],validIndex=[36, 23, 35, 13, 44, 72, 51, 42, 70, 49, 41, 28, 17, 7, 31, 80, 34, 48, 26, 10, 33, 20, 76, 2, 62, 75, 45];
 const train=Object.freeze(trainIndex.map(i=>raw[i])),valid=Object.freeze(validIndex.map(i=>raw[i]));
 const featureNames={xy:'横纵坐标',distance:'距离平方',id:'位置编号'},order=['xy','distance','id'];
 const snapshot=v=>JSON.parse(JSON.stringify(v));
 function key(keys){if(!Array.isArray(keys)||!keys.length||keys.some(k=>!order.includes(k))||new Set(keys).size!==keys.length)throw Error('请至少选择一项可用线索。');return order.filter(k=>keys.includes(k)).join('+');}
 function features(p,keys){key(keys);if(![p.x,p.y].every(Number.isFinite)||keys.includes('id')&&!Number.isFinite(p.id))throw Error('请输入完整的数值。');return order.filter(k=>keys.includes(k)).flatMap(k=>k==='xy'?[p.x,p.y]:k==='distance'?[(p.x-5)**2+(p.y-5)**2]:[p.id]);}
 function labels(keys){return order.filter(k=>keys.includes(k)).flatMap(k=>k==='xy'?['横坐标x','纵坐标y']:k==='distance'?['距离平方r²']:['位置编号']);}
 const sigmoid=z=>z>=0?1/(1+Math.exp(-z)):Math.exp(z)/(1+Math.exp(z));
 const loss=(z,y)=>Math.max(z,0)-y*z+Math.log1p(Math.exp(-Math.abs(z)));
 function solve(a,b){a=a.map((r,i)=>[...r,b[i]]);for(let j=0;j<b.length;j++){let p=j;for(let k=j+1;k<b.length;k++)if(Math.abs(a[k][j])>Math.abs(a[p][j]))p=k;[a[p],a[j]]=[a[j],a[p]];if(Math.abs(a[j][j])<1e-14)throw Error('当前参数无法求解。');const pivot=a[j][j];for(let k=j;k<=b.length;k++)a[j][k]/=pivot;for(let i=0;i<b.length;i++)if(i!==j){const t=a[i][j];for(let k=j;k<=b.length;k++)a[i][k]-=t*a[j][k];}}return a.map(r=>r[b.length]);}
 function fit(keys,rows=train){const id=key(keys);keys=id.split('+');if(!Array.isArray(rows)||rows.length<2||rows.some(p=>![0,1].includes(p.label))||new Set(rows.map(p=>p.label)).size!==2)throw Error('训练数据需要同时包含两类。');const X=rows.map(p=>[...features(p,keys),1]),d=X[0].length,t=Array(d).fill(0),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),objective=v=>X.reduce((s,x,i)=>s+loss(dot(x,v),rows[i].label),0)+v.slice(0,-1).reduce((s,w)=>s+w*w/2,0);let iterations=0;
 for(;iterations<80;iterations++){const g=t.map((v,j)=>j===d-1?0:v),h=Array.from({length:d},(_,j)=>Array.from({length:d},(_,k)=>j===k?(j===d-1?1e-12:1):0));X.forEach((x,i)=>{const p=sigmoid(dot(x,t)),r=p-rows[i].label,s=p*(1-p);for(let j=0;j<d;j++){g[j]+=r*x[j];for(let k=0;k<d;k++)h[j][k]+=s*x[j]*x[k];}});if(Math.max(...g.map(Math.abs))<1e-9)break;const delta=solve(h,g),before=objective(t),descent=dot(g,delta);let rate=1,next;do{next=t.map((v,j)=>v-rate*delta[j]);if(objective(next)<=before-1e-4*rate*descent)break;rate/=2;}while(rate>1e-10);for(let j=0;j<d;j++)t[j]=next[j];if(rate*Math.max(...delta.map(Math.abs))<1e-11)break;}
 const model={key:id,keys,w:t.slice(0,-1),b:t.at(-1),iterations,validation:null};model.training=evaluate(model,rows);return model;}
 function predict(model,p){const input=features(p,model.keys),z=input.reduce((s,v,i)=>s+v*model.w[i],model.b),probability=sigmoid(z);return{input,z,p:probability,prediction:Number(probability>=.5)};}
 function evaluate(model,rows=valid){const details=rows.map(r=>({...r,...predict(model,r)})),correct=details.filter(r=>r.label===r.prediction).length;return{correct,total:rows.length,accuracy:correct/rows.length,loss:details.reduce((s,r)=>s+loss(r.z,r.label),0)/rows.length,rows:details};}
 return{raw:Object.freeze(raw),train,valid,featureNames,order,key,features,labels,snapshot,sigmoid,fit,predict,evaluate};
});
