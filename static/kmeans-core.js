/* Small, deterministic Lloyd K-Means for the interactive classroom lesson. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.KMeansCore=api;})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  const copy=points=>points.map(p=>({...p}));
  function rng(seed){let s=seed>>>0;return()=>{s+=0x6D2B79F5;let t=Math.imul(s^s>>>15,1|s);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296;};}
  const d2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
  function validate(points,k){
    if(!Array.isArray(points)||!points.length||points.length>100)throw Error('请保留1～100个地址。');
    if(!Number.isInteger(k)||k<1||k>6||k>points.length)throw Error('K必须是1～6，且不能超过地址数量。');
    if(points.some(p=>!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.x>10||p.y<0||p.y>10))throw Error('地址坐标应在0～10之间。');
  }
  function dataset(kind='town',seed=19){
    const random=rng(seed),out=[];
    function group(x,y,n,s){for(let i=0;i<n;i++)out.push({x:Math.max(.3,Math.min(9.7,x+(random()-.5)*s)),y:Math.max(.3,Math.min(9.7,y+(random()-.5)*s))});}
    if(kind==='town'){group(2,7.6,8,2.2);group(5.1,2.1,8,2.1);group(8,7.2,8,2.0);}
    else if(kind==='islands'){group(2,2,14,1.9);group(2,8,14,1.9);group(8,2,6,1.4);group(8,8,6,1.4);}
    else if(kind==='rings'){for(let i=0;i<48;i++){const a=2*Math.PI*(i%24)/24,r=(i<24?1.6:3.8)+(random()-.5)*.24;out.push({x:5+r*Math.cos(a),y:5+r*Math.sin(a)});}}
    else throw Error('未知地图');
    return out.map((p,i)=>({id:'P'+(i+1),x:+p.x.toFixed(2),y:+p.y.toFixed(2)}));
  }
  function initial(points,k,seed=1,method='random'){
    validate(points,k);if(!Number.isInteger(seed)||seed<0||seed>9999)throw Error('初始位置编号为0～9999的整数。');
    if(!['random','plus'].includes(method))throw Error('未知初始化方式');
    const random=rng(seed),indices=[Math.floor(random()*points.length)];
    while(indices.length<k){
      const available=points.map((_,i)=>i).filter(i=>!indices.includes(i));let next;
      if(method==='plus'){
        const weights=available.map(i=>Math.min(...indices.map(j=>d2(points[i],points[j])))),sum=weights.reduce((a,b)=>a+b,0);
        if(sum>0){let target=random()*sum;next=available[available.length-1];for(let j=0;j<weights.length;j++){target-=weights[j];if(target<0){next=available[j];break;}}}
        else next=available[Math.floor(random()*available.length)];
      }else next=available[Math.floor(random()*available.length)];
      indices.push(next);
    }
    return indices.map(i=>({x:points[i].x,y:points[i].y}));
  }
  function nearest(point,centers){
    if(!centers.length)throw Error('至少需要一个中心。');
    const distances=centers.map(c=>d2(point,c));let cluster=0;
    for(let i=1;i<distances.length;i++)if(distances[i]<distances[cluster]-1e-12)cluster=i;
    return {cluster,distances};
  }
  function objective(points,centers,labels){return points.reduce((sum,p,i)=>sum+d2(p,centers[labels[i]]),0);}
  function create(points,k=3,seed=1,method='random',centers){
    validate(points,k);const c=centers?copy(centers):initial(points,k,seed,method);validate(c,k);if(c.length!==k)throw Error('中心数量与K不一致。');
    return {points:copy(points),centers:c,labels:null,phase:'assign',round:0,history:[],empty:[],changed:null,done:false,limited:false,seed,method,k};
  }
  function step(state){
    if(state.done)return state;
    const s={...state,points:copy(state.points),centers:copy(state.centers),history:state.history.map(h=>({...h})),empty:[]};
    if(s.phase==='assign'){
      s.labels=s.points.map(p=>nearest(p,s.centers).cluster);
      s.changed=state.labels?s.labels.filter((v,i)=>v!==state.labels[i]).length:s.labels.length;
      s.empty=s.centers.map((_,i)=>i).filter(i=>!s.labels.includes(i));
      s.done=state.labels!==null&&s.changed===0;
      s.limited=!s.done&&s.round>=50;if(s.limited)s.done=true;
      s.phase=s.done?'done':'update';
      s.history.push({phase:'assign',round:s.round,loss:objective(s.points,s.centers,s.labels)});
    }else{
      s.labels=[...state.labels];
      s.centers=s.centers.map((c,j)=>{const group=s.points.filter((_,i)=>s.labels[i]===j);if(!group.length){s.empty.push(j);return c;}return{x:group.reduce((a,p)=>a+p.x,0)/group.length,y:group.reduce((a,p)=>a+p.y,0)/group.length};});
      s.round++;s.phase='assign';s.history.push({phase:'update',round:s.round,loss:objective(s.points,s.centers,s.labels)});
    }
    return s;
  }
  function run(state){let s=state;for(let i=0;i<102&&!s.done;i++)s=step(s);return s;}
  function signature(points){return JSON.stringify(points.map(p=>[p.x,p.y]));}
  function summary(state){
    if(!state.done||state.limited)throw Error('请先运行到分组稳定。');
    return {k:state.k,seed:state.seed,method:state.method,round:state.round,loss:objective(state.points,state.centers,state.labels),active:new Set(state.labels).size,signature:signature(state.points),state:JSON.parse(JSON.stringify(state))};
  }
  return {rng,d2,validate,dataset,initial,nearest,objective,create,step,run,signature,summary};
});
