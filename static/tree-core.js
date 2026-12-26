/* Small CART classifier: displayed questions are fitted to actual samples. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TreeCore=api;})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const FEATURES=['甜度','硬度'];
  function random(seed){let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
  function dataset(seed=3){
    const r=random(seed),used=new Set();let serial=0;
    function make(n,noisy){
      const rows=[],tally=[0,0];
      while(rows.length<n){
        const x=+(1+r()*8).toFixed(2),y=+(1+r()*8).toFixed(2),label=Number(y>6.5||(x>5.4&&y>3.5)),key=x+','+y;
        if(tally[label]>=n/2||used.has(key))continue;
        used.add(key);tally[label]++;rows.push({id:'水果'+(++serial),x,y,label});
      }
      if(noisy){
        const swap=[];
        for(const label of [0,1]){const matches=rows.map((p,i)=>p.label===label?i:-1).filter(i=>i>=0);swap.push(matches[2],matches[7]);}
        for(const i of swap)rows[i].label=1-rows[i].label;
      }
      return rows;
    }
    return {train:make(40,true),validation:make(32,false),test:make(32,false),seed};
  }
  function labelName(label){return label?'橙子':'苹果';}
  function counts(rows){const c=[0,0];for(const p of rows)c[p.label]++;return c;}
  function majority(rows){const c=counts(rows);return c[1]>c[0]?1:0;}
  function criterionCheck(criterion){if(!['gini','entropy'].includes(criterion))throw Error('不支持的分裂标准。');}
  function impurity(rows,criterion='gini'){
    criterionCheck(criterion);if(!rows.length)return 0;
    const n=rows.length,p=counts(rows).map(v=>v/n);
    return criterion==='entropy'?-p.reduce((s,v)=>s+(v?v*Math.log2(v):0),0):1-p.reduce((s,v)=>s+v*v,0);
  }
  function candidate(rows,feature,threshold,criterion='gini'){
    criterionCheck(criterion);
    if(!['x','y'].includes(feature)||!Number.isFinite(threshold))throw Error('问题参数无效。');
    const left=rows.filter(p=>p[feature]<=threshold),right=rows.filter(p=>p[feature]>threshold);
    if(!left.length||!right.length)return null;
    const before=impurity(rows,criterion),weighted=(left.length*impurity(left,criterion)+right.length*impurity(right,criterion))/rows.length;
    return {feature,threshold,left,right,before,weighted,gain:before-weighted};
  }
  function candidates(rows,criterion='gini',minLeaf=1){
    criterionCheck(criterion);const out=[];
    for(const feature of ['x','y']){
      const vals=[...new Set(rows.map(p=>p[feature]))].sort((a,b)=>a-b);
      for(let i=0;i<vals.length-1;i++){
        const c=candidate(rows,feature,(vals[i]+vals[i+1])/2,criterion);
        if(c&&c.left.length>=minLeaf&&c.right.length>=minLeaf)out.push(c);
      }
    }
    return out.sort((a,b)=>b.gain-a.gain||a.feature.localeCompare(b.feature)||a.threshold-b.threshold);
  }
  function bestSplit(rows,criterion='gini',minGain=1e-8,minLeaf=1){return candidates(rows,criterion,minLeaf).find(c=>c.gain>minGain)||null;}
  function fit(rows,opts={}){
    const options={criterion:'gini',maxDepth:3,minLeaf:1,minGain:1e-8,...opts};criterionCheck(options.criterion);
    if(!Array.isArray(rows)||!rows.length||rows.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)||![0,1].includes(p.label)))throw Error('训练样本无效。');
    if(!Number.isInteger(options.maxDepth)||options.maxDepth<0||options.maxDepth>8||!Number.isInteger(options.minLeaf)||options.minLeaf<1||options.minLeaf>16||!Number.isFinite(options.minGain)||options.minGain<0)throw Error('树参数无效。');
    const train=rows.map(p=>({...p}));let id=0;
    function grow(part,depth,path){
      const node={id:++id,depth,count:part.length,counts:counts(part),prediction:majority(part),path,leaf:true};
      const split=depth<options.maxDepth&&part.length>=options.minLeaf*2?bestSplit(part,options.criterion,options.minGain,options.minLeaf):null;
      if(!split)return node;
      Object.assign(node,{leaf:false,feature:split.feature,threshold:split.threshold,gain:split.gain});
      node.left=grow(split.left,depth+1,path.concat({feature:split.feature,threshold:split.threshold,answer:'否'}));
      node.right=grow(split.right,depth+1,path.concat({feature:split.feature,threshold:split.threshold,answer:'是'}));
      return node;
    }
    const root=grow(train,0,[]),all=flatten(root);
    return {train,options,root,leaves:all.filter(n=>n.leaf).length,nodes:all.length,depth:Math.max(...all.map(n=>n.depth))};
  }
  function flatten(root){const out=[];function walk(n){out.push(n);if(!n.leaf){walk(n.left);walk(n.right);}}walk(root);return out;}
  function predict(model,row){
    if(!Number.isFinite(row.x)||!Number.isFinite(row.y))throw Error('新样本特征无效。');
    let node=model.root;const path=[];
    while(!node.leaf){const go=row[node.feature]>node.threshold;path.push({node:node.id,feature:node.feature,threshold:node.threshold,answer:go?'是':'否'});node=go?node.right:node.left;}
    return {label:node.prediction,path,node};
  }
  function rowsAt(model,node){return model.train.filter(p=>node.path.every(q=>(p[q.feature]>q.threshold)===(q.answer==='是')));}
  function stats(model,rows=model.train){const correct=rows.reduce((n,p)=>n+Number(predict(model,p).label===p.label),0);return {correct,n:rows.length,accuracy:rows.length?correct/rows.length:0};}
  function confusion(model,rows){const out=[[0,0],[0,0]];for(const p of rows)out[p.label][predict(model,p).label]++;return out;}
  return {FEATURES,random,dataset,labelName,counts,majority,impurity,candidate,candidates,bestSplit,fit,flatten,predict,rowsAt,stats,confusion};
});

