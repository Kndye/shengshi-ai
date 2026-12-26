/* Teaching random forest: bootstrap samples, fresh candidate features at each node, hard votes. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./tree-core'):root.TreeCore);if(typeof module==='object'&&module.exports)module.exports=api;else root.ForestCore=api;})(typeof window==='object'?window:globalThis,function(C){
  'use strict';
  function options(opts={}){
    const o={trees:5,maxDepth:3,maxFeatures:1,bootstrap:true,seed:73,...opts};
    if(![1,3,5,15,30].includes(o.trees)||![0,1,2,3,5].includes(o.maxDepth)||![1,2].includes(o.maxFeatures)||typeof o.bootstrap!=='boolean'||!Number.isInteger(o.seed)||o.seed<0||o.seed>4294967295)throw Error('森林参数无效。');
    return o;
  }
  function trainTree(rows,opts={},index=0){
    const o=options(opts);
    if(!Array.isArray(rows)||!rows.length||rows.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)||![0,1].includes(p.label))||!Number.isInteger(index)||index<0)throw Error('训练样本或树编号无效。');
    // Each tree owns independent streams: growing more trees keeps the earlier trees identical.
    const seed=(o.seed+Math.imul(index+1,2654435761))>>>0,r=C.random(seed),f=C.random(seed^0xa5a5a5a5);
    const draw=Array.from({length:rows.length},(_,i)=>o.bootstrap?Math.floor(r()*rows.length):i),train=draw.map(i=>({...rows[i]}));let serial=0;
    function grow(part,depth,path){
      const node={id:++serial,depth,path,count:part.length,counts:C.counts(part),prediction:C.majority(part),leaf:true,features:[],candidates:[]};
      if(C.impurity(part)===0||(o.maxDepth!==0&&depth>=o.maxDepth))return node;
      node.features=o.maxFeatures===2?['x','y']:[f()<.5?'x':'y'];node.drawnFeatures=node.features.slice();
      // Constant selected features cannot split; then allow the other feature to find a valid partition.
      if(!node.features.some(k=>new Set(part.map(p=>p[k])).size>1)){node.features=['x','y'];node.featureFallback=true;}
      node.candidates=C.candidates(part).filter(q=>node.features.includes(q.feature));
      const split=node.candidates.find(q=>q.gain>1e-8);node.candidates=node.candidates.map(q=>({feature:q.feature,threshold:q.threshold,gain:q.gain,weighted:q.weighted}));
      if(!split)return node;
      Object.assign(node,{leaf:false,feature:split.feature,threshold:split.threshold,gain:split.gain});
      node.left=grow(split.left,depth+1,path.concat({feature:split.feature,threshold:split.threshold,answer:'否'}));
      node.right=grow(split.right,depth+1,path.concat({feature:split.feature,threshold:split.threshold,answer:'是'}));return node;
    }
    const root=grow(train,0,[]),all=C.flatten(root),frequency=Array(rows.length).fill(0);for(const i of draw)frequency[i]++;
    const {trees,...treeOptions}=o;
    return {train,root,draw,frequency,index,seed,options:treeOptions,nodes:all.length,leaves:all.filter(n=>n.leaf).length,depth:Math.max(...all.map(n=>n.depth))};
  }
  function assemble(rows,trees,opts){return {train:rows.map(p=>({...p})),trees,options:options(opts)};}
  function fit(rows,opts={}){const o=options(opts);return assemble(rows,Array.from({length:o.trees},(_,i)=>trainTree(rows,o,i)),o);}
  function vote(forest,row,limit=forest.trees.length){
    if(!Number.isInteger(limit)||limit<1||limit>forest.trees.length)throw Error('投票数量无效。');
    const results=forest.trees.slice(0,limit).map(t=>C.predict(t,row)),counts=[0,0];for(const q of results)counts[q.label]++;
    return {label:counts[1]>counts[0]?1:0,counts,results,agreement:Math.max(...counts)/limit,disagreement:Math.min(...counts)/limit};
  }
  function stats(forest,rows=forest.train){const correct=rows.reduce((s,p)=>s+Number(vote(forest,p).label===p.label),0);return {n:rows.length,correct,accuracy:rows.length?correct/rows.length:0};}
  function copied(rows,n=5){const tree=C.fit(rows,{maxDepth:3});return assemble(rows,Array.from({length:n},(_,index)=>({...tree,index,frequency:Array(rows.length).fill(1),draw:rows.map((_,i)=>i)})),{trees:n,maxFeatures:2,bootstrap:false});}
  return {options,trainTree,assemble,fit,vote,stats,copied};
});
