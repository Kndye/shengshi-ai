/* Exact small-data KNN; all feature scales are fitted on training samples only. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.KNNCore=api;})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const KS=[1,3,5,7,11],KINDS=['blobs','moons','rings','noise'];
  function random(seed){let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
  function dataset(kind='blobs',seed=731){
    if(!KINDS.includes(kind))throw Error('未知挑战。');
    const rng=random(seed),used=new Set();
    function sample(n,prefix){const rows=[];for(let i=0;i<n;i++){
      const label=i%2;let x,y,key;
      do{if(kind==='rings'){const angle=rng()*Math.PI*2,radius=(label?3.5:1.45)+(rng()-.5)*.9;x=5+radius*Math.cos(angle);y=5+radius*Math.sin(angle);}
        else if(kind==='moons'){const angle=rng()*Math.PI,rad=2.7+(rng()-.5)*.7;x=(label?6.2:3.8)+rad*Math.cos(angle);y=label?5.8-rad*Math.sin(angle):4.2+rad*Math.sin(angle);}
        else{x=(label?6.9:3.1)+(rng()-.5)*5.1;y=(label?6.5:3.5)+(rng()-.5)*5.1;}
        x=Math.round(Math.max(.3,Math.min(9.7,x))*1000)/1000;y=Math.round(Math.max(.3,Math.min(9.7,y))*1000)/1000;key=x+','+y;
      }while(used.has(key));used.add(key);rows.push({id:prefix+(i+1),x,y,label});
    }return rows;}
    const train=sample(48,'练习'),validation=sample(32,'验证'),test=sample(32,'测试');
    if(kind==='noise')for(const i of [3,10,17,24,31,38])train[i].label=1-train[i].label;
    return {kind,seed,train,validation,test};
  }
  function options(opts={}){const o={k:5,metric:'euclidean',normalize:false,sweetScale:1,weighted:false,...opts};
    if(!KS.includes(o.k)||!['euclidean','manhattan'].includes(o.metric)||![1,10].includes(o.sweetScale)||typeof o.normalize!=='boolean'||typeof o.weighted!=='boolean')throw Error('分类参数无效。');return o;
  }
  function build(points,opts={}){const o=options(opts);if(points.length<o.k)throw Error('样本数量不足。');
    if(points.some(p=>![p.x,p.y].every(Number.isFinite)||![0,1].includes(p.label)))throw Error('样本无效。');
    const train=points.map(p=>({...p})),xs=train.map(p=>p.x),ys=train.map(p=>p.y);
    return {train,opts:o,range:{x:Math.max(...xs)-Math.min(...xs)||1,y:Math.max(...ys)-Math.min(...ys)||1}};
  }
  function components(model,a,b){let dx=Math.abs(a.x-b.x)*model.opts.sweetScale,dy=Math.abs(a.y-b.y);if(model.opts.normalize){dx/=model.range.x*model.opts.sweetScale;dy/=model.range.y;}return {dx,dy};}
  function distance(model,a,b){const {dx,dy}=components(model,a,b);return model.opts.metric==='manhattan'?dx+dy:Math.hypot(dx,dy);}
  function predict(model,q){if(![q.x,q.y].every(Number.isFinite))throw Error('待测特征无效。');
    const sorted=model.train.map((p,index)=>({...p,index,distance:distance(model,p,q)})).sort((a,b)=>a.distance-b.distance||a.index-b.index),neighbors=sorted.slice(0,model.opts.k);
    const zero=model.opts.weighted&&neighbors.some(p=>p.distance===0),votes=[0,0];
    for(const p of neighbors){p.weight=model.opts.weighted?(zero?Number(p.distance===0):1/p.distance):1;votes[p.label]+=p.weight;}
    const tied=Math.abs(votes[0]-votes[1])<=1e-12*Math.max(1,...votes),label=tied?neighbors[0].label:Number(votes[1]>votes[0]);
    return {neighbors,sorted,votes,label,tied,support:votes[label]/(votes[0]+votes[1]),zero};
  }
  function metrics(model,rows){if(!rows.length)throw Error('没有评估样本。');let correct=0;const confusion=[[0,0],[0,0]];for(const p of rows){const pred=predict(model,p).label;correct+=Number(pred===p.label);confusion[p.label][pred]++;}return {correct,n:rows.length,accuracy:correct/rows.length,confusion};}
  function editExample(kind='error'){
    if(kind==='minority'){const rows=[];for(let i=0;i<5;i++)rows.push({id:'局部A'+i,x:5+.25*Math.cos(i*2*Math.PI/5),y:5+.25*Math.sin(i*2*Math.PI/5),label:0});for(let i=0;i<12;i++)rows.push({id:'外围B'+i,x:5+1.4*Math.cos(i*Math.PI/6),y:5+1.4*Math.sin(i*Math.PI/6),label:1});return {train:rows,probe:{x:5,y:5}};}
    const train=dataset('blobs').train;train.push({id:'错误标签',x:3.45,y:3.6,label:1});return {train,probe:{x:3.5,y:3.6}};
  }
  function scaleExample(){const train=[{id:'A1',x:5.2,y:2,label:0},{id:'B1',x:4,y:4.8,label:1},{id:'范围A',x:0,y:0,label:0},{id:'范围B',x:10,y:10,label:1}];for(let i=0;i<8;i++)train.push({id:'边缘'+i,x:i%2?9.7:.3,y:.3+Math.floor(i/2)*3.1,label:i%2});return {train,probe:{x:5,y:5}};}
  return {KS,KINDS,random,dataset,options,build,components,distance,predict,metrics,editExample,scaleExample};
});
