/* Teaching data and real preprocessing / least-squares / KNN calculations. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PreprocessCore=api;})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  const copy=rows=>rows.map(r=>({...r}));
  const mean=values=>{if(!values.length||values.some(v=>!Number.isFinite(v)))throw Error('无法计算均值');return values.reduce((a,b)=>a+b,0)/values.length;};
  const median=values=>{if(!values.length||values.some(v=>!Number.isFinite(v)))throw Error('无法计算中位数');const s=[...values].sort((a,b)=>a-b),m=Math.floor(s.length/2);return s.length%2?s[m]:(s[m-1]+s[m])/2;};
  function plants(){
    const xs=[1,2,3,4,5,6,7,8,16],ys=[3.2,4.1,5.3,6.1,7.2,8.5,9.1,10.2,18.2];
    return xs.map((x,i)=>({id:'T'+(i+1),x,y:ys[i]}));
  }
  function validation(){const noise=[.1,-.2,.2,-.1,.1,-.2];return[1.5,3.5,5.5,7.5,10,15].map((x,i)=>({id:'V'+(i+1),x,y:x+2+noise[i]}));}
  function raw(){const rows=plants();rows[3].x=null;rows[7].y=102;return rows;}
  function issue(row,key){if(!['x','y'].includes(key))throw Error('未知字段');const v=row[key];if(v===null)return'missing';if(!Number.isFinite(v)||v<0||v>(key==='x'?16:25))return'suspect';return'valid';}
  function imputeFit(train,method){
    if(!['drop','mean','median'].includes(method))throw Error('未知缺失值处理方式');
    const known=train.map(r=>r.x).filter(v=>v!==null);
    if(known.some(v=>!Number.isFinite(v)))throw Error('训练数据含无效值');
    return {method,value:method==='drop'?null:method==='mean'?mean(known):median(known),known:[...known],fitIds:train.filter(r=>r.x!==null).map(r=>r.id)};
  }
  function imputeTransform(rows,fitted){
    const after=copy(rows).filter(r=>fitted.method!=='drop'||r.x!==null);for(const r of after)if(r.x===null){r.x=fitted.value;r.filled=true;}return after;
  }
  function missingExperiment(method){
    // This exercise isolates missing input; the separate entry error is already audited.
    const before=plants();before[3].x=null;
    const fitted=imputeFit(before,method),after=imputeTransform(before,fitted),model=fitLine(after),valid=validation();
    return{method,before,after,fitted,model,trainMSE:mse(model,after),validationMSE:mse(model,valid),validation:valid};
  }
  function fitLine(rows){
    if(rows.length<2||rows.some(r=>!Number.isFinite(r.x)||!Number.isFinite(r.y)))throw Error('需要至少两个完整数值样本，不能直接把缺失值当作0。');
    const mx=mean(rows.map(r=>r.x)),my=mean(rows.map(r=>r.y)),den=rows.reduce((s,r)=>s+(r.x-mx)**2,0);if(den<1e-12)throw Error('所有X相同，无法拟合斜率。');
    const slope=rows.reduce((s,r)=>s+(r.x-mx)*(r.y-my),0)/den;return{slope,intercept:my-slope*mx};
  }
  function predict(model,x){return model.slope*x+model.intercept;}
  function mse(model,rows){return mean(rows.map(r=>(predict(model,r.x)-r.y)**2));}
  function outlierExperiment(method='keep'){
    if(!['keep','correct','drop'].includes(method))throw Error('未知异常值处理方式');
    const before=plants();before[7].y=102;const after=copy(before);if(method==='correct')after[7].y=10.2;else if(method==='drop')after.splice(7,1);
    const beforeModel=fitLine(before),model=fitLine(after),valid=validation();return{method,before,after,beforeModel,model,beforeMean:mean(before.map(r=>r.y)),afterMean:mean(after.map(r=>r.y)),beforeValidationMSE:mse(beforeModel,valid),trainMSE:mse(model,after),validationMSE:mse(model,valid),validation:valid};
  }
  function routeTrain(){
    return[[4,4,'A'],[6,4,'A'],[4,6,'A'],[6,6,'A'],[5.05,1,'B'],[5.1,9,'B'],[1,5,'B'],[9,5,'B']].map(([x,y,label],i)=>({id:'R'+(i+1),x,y,label}));
  }
  function scaleFit(train){
    if(!train.length||train.some(r=>!Number.isFinite(r.x)||!Number.isFinite(r.y)))throw Error('缩放只接受完整的训练特征。');
    return{minX:Math.min(...train.map(r=>r.x)),maxX:Math.max(...train.map(r=>r.x)),minY:Math.min(...train.map(r=>r.y)),maxY:Math.max(...train.map(r=>r.y)),fitIds:train.map(r=>r.id)};
  }
  function scaleTransform(rows,f){return rows.map(r=>({...r,x:(r.x-f.minX)/(f.maxX-f.minX||1),y:(r.y-f.minY)/(f.maxY-f.minY||1)}));}
  function knn(train,query,k=3){
    if(!Number.isInteger(k)||k<1||k>train.length)throw Error('无效K值');
    const ranked=train.map((r,i)=>({...r,d2:(r.x-query.x)**2+(r.y-query.y)**2,index:i})).sort((a,b)=>a.d2-b.d2||a.index-b.index),neighbors=ranked.slice(0,k);
    const votes={A:neighbors.filter(r=>r.label==='A').length,B:neighbors.filter(r=>r.label==='B').length};return{ranked,neighbors,votes,label:votes.A===votes.B?null:votes.A>votes.B?'A':'B'};
  }
  function unitsExperiment(unit='m'){
    if(!['m','cm'].includes(unit))throw Error('未知单位');const factor=unit==='cm'?100:1,train=routeTrain().map(r=>({...r,x:r.x*factor})),query={id:'Q',x:5*factor,y:5};
    const fitted=scaleFit(train),scaled=scaleTransform(train,fitted),scaledQuery=scaleTransform([query],fitted)[0];return{unit,train,query,fitted,scaled,scaledQuery,before:knn(train,query),after:knn(scaled,scaledQuery)};
  }
  return{copy,mean,median,plants,validation,raw,issue,imputeFit,imputeTransform,missingExperiment,fitLine,predict,mse,outlierExperiment,routeTrain,scaleFit,scaleTransform,knn,unitsExperiment};
});
