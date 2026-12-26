'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MetricsCore=api;})(typeof window!=='undefined'?window:this,()=>{
  const CELLS=['tp','fn','fp','tn'];
  const METRICS=['accuracy','precision','recall','f1'];
  const LABELS={tp:'正确拦截',fn:'漏掉广告',fp:'误拦通知',tn:'正确放行'};
  const safe=(n,d)=>d===0?null:n/d;
  function fromCounts(counts){
    if(!counts||!CELLS.every(k=>Number.isInteger(counts[k])&&counts[k]>=0&&counts[k]<=1000000))throw Error('四格数量需要是0～1000000的整数。');
    const {tp,fn,fp,tn}=counts,n=tp+fn+fp+tn;
    return {counts:{tp,fn,fp,tn},n,correct:tp+tn,accuracy:safe(tp+tn,n),precision:safe(tp,tp+fp),recall:safe(tp,tp+fn),f1:safe(2*tp,2*tp+fp+fn)};
  }
  function validate(rows){
    if(!Array.isArray(rows)||rows.length>10000)throw Error('一次最多评估10000条结果。');
    const ids=new Set();return rows.map(r=>{
      if(!r||typeof r.id!=='string'||!r.id||ids.has(r.id)||![0,1].includes(r.label)||!Number.isFinite(r.score)||r.score<0||r.score>1||typeof r.text!=='string')throw Error('每条消息需要独立编号、真实类别和0～1的模型得分。');
      ids.add(r.id);return {id:r.id,text:r.text,label:r.label,score:r.score};
    });
  }
  function bucket(actual,predicted){if(![0,1].includes(actual)||![0,1].includes(predicted))throw Error('类别只能是0或1。');return actual?(predicted?'tp':'fn'):(predicted?'fp':'tn');}
  function evaluate(rows,threshold=.5){
    if(!Number.isFinite(threshold)||threshold<0||threshold>1)throw Error('判断门槛需要在0～1之间。');
    const entries=validate(rows).map(r=>{const predicted=Number(r.score>=threshold);return {...r,predicted,cell:bucket(r.label,predicted)};}),counts={tp:0,fn:0,fp:0,tn:0};
    for(const r of entries)counts[r.cell]++;
    return {...fromCounts(counts),entries,threshold};
  }
  function formula(result,metric){
    if(!METRICS.includes(metric))throw Error('请选择已有的分类指标。');
    const {tp,fn,fp,tn}=result.counts;
    return metric==='accuracy'?{title:'准确率',question:'所有消息中，判断正确的占多少？',expression:`(${tp} + ${tn}) ÷ ${result.n}`,symbol:'(TP + TN) ÷ 全部样本',num:tp+tn,den:result.n,numerator:['tp','tn'],denominator:CELLS,undefinedReason:'还没有评估任何消息。'}:
      metric==='precision'?{title:'精确率 · 查准',question:'被拦下的消息中，真正是广告的占多少？',expression:`${tp} ÷ (${tp} + ${fp})`,symbol:'TP ÷ (TP + FP)',num:tp,den:tp+fp,numerator:['tp'],denominator:['tp','fp'],undefinedReason:'没有拦截任何消息，分母为0，精确率未定义。'}:
      metric==='recall'?{title:'召回率 · 查全',question:'所有真正的广告中，成功拦住了多少？',expression:`${tp} ÷ (${tp} + ${fn})`,symbol:'TP ÷ (TP + FN)',num:tp,den:tp+fn,numerator:['tp'],denominator:['tp','fn'],undefinedReason:'这批样本里没有广告，分母为0，召回率未定义。'}:
      {title:'F1 · 兼顾查准与查全',question:'查准和查全，能不能兼顾？',expression:`2 × ${tp} ÷ (2 × ${tp} + ${fp} + ${fn})`,symbol:'2TP ÷ (2TP + FP + FN)',num:2*tp,den:2*tp+fp+fn,numerator:['tp'],denominator:['tp','fp','fn'],undefinedReason:'既没有真实广告，也没有拦截结果，F1未定义。'};
  }
  function dataset(){
    return [
      {id:'M01',text:'限时优惠礼包，点击购买。',label:1,score:.95},
      {id:'M02',text:'明天下午有免费科普讲座。',label:0,score:.81},
      {id:'M03',text:'免费试用新品，优惠活动开始。',label:1,score:.86},
      {id:'M04',text:'图书馆今天下午正常开放。',label:0,score:.12},
      {id:'M05',text:'本店新品上架，欢迎选购。',label:1,score:.42},
      {id:'M06',text:'运动会安排已经发布，请查阅。',label:0,score:.48},
      {id:'M07',text:'购买会员，可领取体验券。',label:1,score:.75},
      {id:'M08',text:'明天请带好美术课的画笔。',label:0,score:.05},
      {id:'M09',text:'本周末到店看看新产品。',label:1,score:.18},
      {id:'M10',text:'周四午休后进行消防演练。',label:0,score:.32},
      {id:'M11',text:'优惠套餐正在热卖，欢迎购买。',label:1,score:.62},
      {id:'M12',text:'请同学们按时提交观察日记。',label:0,score:.22}
    ];
  }
  function imbalanced(mode){
    if(!['pass','filter'].includes(mode))throw Error('请选择演示方案。');
    return Array.from({length:100},(_,i)=>{
      const label=Number(i<5),caught=mode==='filter'&&(i<4||i>=5&&i<9);
      return {id:'C'+String(i+1).padStart(3,'0'),text:label?`广告消息 ${i+1}`:`校园通知 ${i-4}`,label,score:caught?.8:.2};
    });
  }
  function multiclass(matrix,positive){
    if(!Array.isArray(matrix)||matrix.length<2||matrix.length>10||!matrix.every(r=>Array.isArray(r)&&r.length===matrix.length&&r.every(n=>Number.isInteger(n)&&n>=0&&n<=10000))||!Number.isInteger(positive)||positive<0||positive>=matrix.length)throw Error('多类矩阵需要合法的方阵与目标类别。');
    const n=matrix.flat().reduce((a,b)=>a+b,0),tp=matrix[positive][positive],fn=matrix[positive].reduce((a,b)=>a+b,0)-tp,fp=matrix.reduce((a,r)=>a+r[positive],0)-tp,tn=n-tp-fn-fp;
    return {...fromCounts({tp,fn,fp,tn}),overallAccuracy:safe(matrix.reduce((a,r,i)=>a+r[i],0),n),matrix:matrix.map(r=>[...r]),positive};
  }
  return {CELLS,METRICS,LABELS,bucket,fromCounts,evaluate,formula,dataset,imbalanced,multiclass};
});
