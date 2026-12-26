/* Classroom capstone: local fitted pipelines and genuine classifiers. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ChallengeCore=api;})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  const algorithms={logistic:'逻辑回归',knn:'KNN',tree:'决策树'},features={xy:'原始X、Y',radial:'离参考点的距离²',product:'相对参考点的差值乘积'};
  const missions=[
    {name:'校园物品分拣',hint:'两个传感器给物品打分。观察A站与B站样本，尝试找到分拣办法。',kind:'line',factor:1},
    {name:'环形检测工位',hint:'同一类物品可能分布在中央或外围。试试换一种特征表达。',kind:'ring',factor:1},
    {name:'更换量程的传感器',hint:'X传感器换了量程，数值范围扩大。距离近，是否就表示两种读数都接近？',kind:'scale',factor:10},
    {name:'组合信号分拣',hint:'有些物品单看一个读数很难区分。观察两个传感器怎样一起变化。',kind:'xor',factor:1},
    {name:'补救缺测记录',hint:'部分训练记录缺少一个读数。先决定怎样处理，再比较新物品的分类效果。',kind:'missing',factor:1}
  ];
  function rng(seed){let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return(n+.5)/4294967296;};}
  const classOf=(x,y,kind)=>Number(kind==='ring'?(x-5)**2+(y-5)**2<8.5:kind==='xor'?(x-5)*(y-5)>=0:kind==='scale'?y>5+.08*(x-5):x+y>10);
  function challenge(number=1,seed=1){
    if(!Number.isInteger(number)||number<1||!Number.isInteger(seed))throw Error('挑战编号无效。');
    const mission=missions[(number-1)%missions.length],random=rng(seed+Math.imul(number,7919)),used=new Set();
    function make(n,prefix){const rows=[],counts=[0,0];while(rows.length<n){const u=+(.4+9.2*random()).toFixed(2),v=+(.4+9.2*random()).toFixed(2),key=u+','+v,label=classOf(u,v,mission.kind);if(used.has(key)||counts[label]>=n/2)continue;used.add(key);counts[label]++;rows.push({id:prefix+(rows.length+1),x:+(u*mission.factor).toFixed(2),y:v,label});}return rows;}
    const train=make(64,'T'),validation=make(40,'V'),test=make(40,'E');
    if(mission.kind==='missing')for(let i=7;i<train.length;i+=9)train[i][i%2?'x':'y']=null;
    return{number,id:number+'-'+(seed>>>0),...mission,reference:[5*mission.factor,5],rangeX:[0,10*mission.factor],rangeY:[0,10],train,validation,test};
  }
  const complete=p=>Number.isFinite(p.x)&&Number.isFinite(p.y);
  const median=values=>{if(!values.length)throw Error('这一列没有有效训练读数，无法填补。');const sorted=values.slice().sort((a,b)=>a-b),n=sorted.length;return(sorted[Math.floor((n-1)/2)]+sorted[Math.floor(n/2)])/2;};
  function validate(config){
    if(!config||!['median','drop'].includes(config.missing)||!Object.hasOwn(features,config.feature)||typeof config.scale!=='boolean'||!Object.hasOwn(algorithms,config.algorithm))throw Error('请选择有效的数据处理与模型。');
    if(![50,150,300,600].includes(config.epochs)||![1,3,5,9].includes(config.k)||![1,2,3,4,5,6].includes(config.depth))throw Error('模型参数无效。');
  }
  function filled(p,pipe){if(!complete(p)&&pipe.missing==='drop')return null;return{...p,x:Number.isFinite(p.x)?p.x:pipe.medians[0],y:Number.isFinite(p.y)?p.y:pipe.medians[1]};}
  function rawFeatures(p,pipe){const dx=p.x-pipe.reference[0],dy=p.y-pipe.reference[1];return pipe.feature==='radial'?[dx*dx+dy*dy]:pipe.feature==='product'?[dx*dy]:[p.x,p.y];}
  function transform(pipe,p){const point=filled(p,pipe);if(!point)return null;return rawFeatures(point,pipe).map((v,i)=>pipe.scale?(v-pipe.low[i])/pipe.span[i]:v);}
  function prepare(rows,config,reference){
    validate(config);if(!Array.isArray(rows)||rows.length<2||rows.some(p=>![0,1].includes(p.label)))throw Error('训练样本无效。');
    const medians=['x','y'].map(key=>median(rows.map(p=>p[key]).filter(Number.isFinite))),pipe={missing:config.missing,feature:config.feature,scale:config.scale,reference:reference.slice(),medians};
    const kept=rows.map(p=>filled(p,pipe)).filter(Boolean);if(kept.length<2||new Set(kept.map(p=>p.label)).size<2)throw Error('处理后至少要保留两类训练样本。');
    const values=kept.map(p=>rawFeatures(p,pipe)),dim=values[0].length;pipe.low=Array.from({length:dim},(_,i)=>Math.min(...values.map(v=>v[i])));pipe.high=Array.from({length:dim},(_,i)=>Math.max(...values.map(v=>v[i])));pipe.span=pipe.high.map((v,i)=>v-pipe.low[i]||1);pipe.fitIds=kept.map(p=>p.id);
    const samples=kept.map(p=>({...p,values:transform(pipe,p)}));return{pipe,samples,dropped:rows.length-kept.length,filled:config.missing==='median'?rows.filter(p=>!complete(p)).length:0};
  }
  const sigmoid=z=>z>=0?1/(1+Math.exp(-z)):Math.exp(z)/(1+Math.exp(z));
  function begin(rows,config,reference){const prepared=prepare(rows,config,reference),dim=prepared.samples[0].values.length,rate=Math.min(.8,2/(1+prepared.samples.reduce((s,p)=>s+p.values.reduce((a,v)=>a+v*v,0),0)/prepared.samples.length));return{...prepared,config:{...config},fitIds:prepared.pipe.fitIds.slice(),w:Array(dim).fill(0),b:0,epoch:0,rate,done:false,trace:[]};}
  function impurity(rows){if(!rows.length)return 0;const p=rows.reduce((s,r)=>s+r.label,0)/rows.length;return 2*p*(1-p);}
  function treeFit(rows,maxDepth){
    function grow(part,depth){const positive=part.reduce((s,p)=>s+p.label,0),node={count:part.length,p:positive/part.length,leaf:true};if(depth>=maxDepth||positive===0||positive===part.length)return node;
      let best=null;for(let feature=0;feature<part[0].values.length;feature++){const vals=[...new Set(part.map(p=>p.values[feature]))].sort((a,b)=>a-b);for(let i=1;i<vals.length;i++){const threshold=(vals[i-1]+vals[i])/2,left=part.filter(p=>p.values[feature]<=threshold),right=part.filter(p=>p.values[feature]>threshold),cost=(left.length*impurity(left)+right.length*impurity(right))/part.length;if(!best||cost<best.cost-1e-12)best={feature,threshold,left,right,cost};}}
      if(!best||impurity(part)-best.cost<=1e-10)return node;return{...node,leaf:false,feature:best.feature,threshold:best.threshold,left:grow(best.left,depth+1),right:grow(best.right,depth+1)};
    }return grow(rows,0);
  }
  function prediction(model,p){
    if(!model.done&&model.config.algorithm!=='logistic')throw Error('模型尚未建立。');const values=transform(model.pipe,p);if(!values)return{label:null,p:null,reason:'缺少读数，需补测'};
    if(model.config.algorithm==='logistic'){const z=values.reduce((s,v,i)=>s+v*model.w[i],model.b),prob=sigmoid(z);return{label:Number(prob>=.5),p:prob,z,values};}
    if(model.config.algorithm==='knn'){const neighbors=model.samples.map(r=>({id:r.id,label:r.label,distance:Math.sqrt(r.values.reduce((s,v,i)=>s+(v-values[i])**2,0))})).sort((a,b)=>a.distance-b.distance||a.id.localeCompare(b.id)).slice(0,Math.min(model.config.k,model.samples.length)),prob=neighbors.reduce((s,r)=>s+r.label,0)/neighbors.length;return{label:Number(prob>=.5),p:prob,values,neighbors};}
    let node=model.tree;const path=[];while(!node.leaf){const right=values[node.feature]>node.threshold;path.push({feature:node.feature,threshold:node.threshold,right});node=right?node.right:node.left;}return{label:Number(node.p>=.5),p:node.p,values,path};
  }
  function evaluate(model,rows){
    const matrix=[[0,0],[0,0]],results=rows.map(p=>({id:p.id,actual:p.label,...prediction(model,p)}));let correct=0,rejected=0;
    for(const r of results){if(r.label===null){rejected++;continue;}matrix[r.actual][r.label]++;correct+=Number(r.label===r.actual);}return{correct,n:rows.length,accuracy:rows.length?correct/rows.length:0,rejected,matrix,results};
  }
  function loss(model){return model.samples.reduce((sum,p)=>{const z=p.values.reduce((s,v,i)=>s+v*model.w[i],model.b);return sum+Math.max(z,0)-z*p.label+Math.log1p(Math.exp(-Math.abs(z)));},0)/model.samples.length;}
  function advance(model,rounds=20){
    if(model.done)return model;
    if(model.config.algorithm==='knn'){model.done=true;return model;}
    if(model.config.algorithm==='tree'){model.tree=treeFit(model.samples,model.config.depth);model.done=true;return model;}
    if(!model.trace.length)model.trace.push({epoch:0,loss:loss(model)});
    for(let round=0;round<rounds&&model.epoch<model.config.epochs;round++){const dw=model.w.map(()=>0);let db=0;for(const p of model.samples){const error=sigmoid(p.values.reduce((s,v,i)=>s+v*model.w[i],model.b))-p.label;db+=error/model.samples.length;for(let i=0;i<dw.length;i++)dw[i]+=error*p.values[i]/model.samples.length;}model.w=model.w.map((w,i)=>w-model.rate*dw[i]);model.b-=model.rate*db;model.epoch++;}
    model.trace.push({epoch:model.epoch,loss:loss(model)});model.done=model.epoch>=model.config.epochs;return model;
  }
  function fit(rows,config,reference){const model=begin(rows,config,reference);while(!model.done)advance(model,50);return model;}
  function settings(config){return algorithms[config.algorithm]+(config.algorithm==='logistic'?' · '+config.epochs+'轮':config.algorithm==='knn'?' · K＝'+config.k:' · 深度'+config.depth);}
  function processing(config){return(config.missing==='median'?'中位数填补':'删除缺测训练行')+'；'+(config.scale?'按训练范围缩放':'不缩放')+'；'+features[config.feature];}
  return{algorithms,features,missions,challenge,complete,median,validate,filled,rawFeatures,transform,prepare,begin,advance,fit,prediction,evaluate,settings,processing};
});
