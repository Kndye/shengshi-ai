'use strict';
((root,factory)=>{const core=factory();if(typeof module==='object'&&module.exports)module.exports=core;else root.MLFitCore=core;})(typeof window==='undefined'?globalThis:window,()=>{
 const frozen=rows=>Object.freeze(rows.map(r=>Object.freeze(r)));
 // Fixed classroom simulation: input dial x and measured response y.
 const base=frozen([[0,6],[1,5.95],[2,11.1],[3,12.45],[4,19.4],[6,29],[7,38.55],[8,44.5],[9,56.05],[10,64]]);
 const extra=frozen([[.4,5.172],[1.4,8.382],[2.4,10.892],[3.4,15.802],[4.6,21.022],[5.4,26.522],[6.4,32.532],[7.4,41.142],[8.4,49.052],[9.6,61.372]]);
 const valid=frozen([[.2,5.518],[.8,6.188],[1.8,9.558],[2.8,12.528],[3.8,17.498],[4.8,22.168],[5.2,25.168],[6.2,31.298],[7.2,39.528],[8.2,47.358],[9.2,57.188],[9.8,62.518]]);
 const test=frozen([[.6,5.862],[1.6,8.852],[2.6,11.542],[3.6,16.432],[4.4,20.012],[5.6,27.912],[6.6,34.302],[7.6,42.692],[8.6,50.782],[9.4,59.062]]);
 const degrees=Object.freeze([1,2,9]),counts=Object.freeze([10,20]);
 function config(degree,count){if(!degrees.includes(degree)||!counts.includes(count))throw Error('请选择1、2、9次，以及10或20条训练记录。');}
 function training(count=10){if(!counts.includes(count))throw Error('训练记录数量无效。');return count===10?base:[...base,...extra];}
 function features(x,degree){if(!Number.isFinite(x)||!degrees.includes(degree))throw Error('输入或次数无效。');const t=(x-5)/5;return Array.from({length:degree+1},(_,i)=>t**i);}
 function qr(X,y){const n=X.length,p=X[0].length,Q=[],R=Array.from({length:p},()=>Array(p).fill(0));for(let j=0;j<p;j++){const v=X.map(r=>r[j]);for(let pass=0;pass<2;pass++)for(let i=0;i<j;i++){const h=Q[i].reduce((a,q,k)=>a+q*v[k],0);R[i][j]+=h;for(let k=0;k<n;k++)v[k]-=h*Q[i][k];}R[j][j]=Math.hypot(...v);if(R[j][j]<1e-11)throw Error('无法唯一求解这组参数。');Q.push(v.map(a=>a/R[j][j]));}const rhs=Q.map(q=>q.reduce((a,v,k)=>a+v*y[k],0)),coef=Array(p).fill(0);for(let i=p-1;i>=0;i--){let a=rhs[i];for(let j=i+1;j<p;j++)a-=R[i][j]*coef[j];coef[i]=a/R[i][i];}return coef;}
 function predict(model,x){return features(x,model.degree).reduce((a,v,i)=>a+v*model.coef[i],0);}
 function score(model,rows){if(!rows.length)throw Error('没有可检查的记录。');const details=rows.map(([x,y],i)=>{const prediction=predict(model,x),error=prediction-y;return {index:i,x,y,prediction,error,squared:error**2};});return {loss:details.reduce((a,r)=>a+r.squared,0)/details.length,rows:details};}
 function fit(degree=2,count=10){config(degree,count);const rows=training(count),model={degree,count,coef:qr(rows.map(r=>features(r[0],degree)),rows.map(r=>r[1])),parameterCount:degree+1};model.train=score(model,rows);return model;}
 const key=(degree,count)=>{config(degree,count);return degree+':'+count;},snapshot=v=>JSON.parse(JSON.stringify(v));
 return {base,extra,valid,test,degrees,counts,training,features,fit,predict,score,key,snapshot};
});
