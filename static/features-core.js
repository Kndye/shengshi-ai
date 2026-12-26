/* Local feature engineering: identical binary logistic learners, different inputs. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FeatureCore=api;})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  const names={x:'横坐标 X',y:'纵坐标 Y',serial:'记录编号',color:'机身颜色',sum:'横坐标＋纵坐标的和',distance:'离充电站的距离²',product:'横向差×纵向差'};
  const presets={xy:['x','y'],distance:['distance'],sum:['sum'],product:['product'],noise:['x','y','serial','color']};
  const scenarios={ring:{name:'离充电站近或远',labels:['区域外','区域内'],rule:'离充电站不超过3格，属于区域内。'},line:{name:'斜线两侧分区',labels:['区域A','区域B'],rule:'横坐标＋纵坐标达到10，属于区域B。'},xor:{name:'同号与异号分区',labels:['异号区','同号区'],rule:'以原位置(5,5)为新原点，横向差X−5与纵向差Y−5相乘：正数为同号，负数为异号；0是边界，本实验归入同号区。'}};
  function rng(seed){let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return(n+.5)/4294967296;};}
  function label(point,scenario){if(scenario==='ring')return Number((point.x-5)**2+(point.y-5)**2<=9);if(scenario==='line')return Number(point.x+point.y>=10);if(scenario==='xor')return Number((point.x-5)*(point.y-5)>=0);throw Error('请选择已提供的任务。');}
  function dataset(scenario='ring'){
    if(!scenarios[scenario])throw Error('未知任务');const random=rng({ring:781,line:143,xor:924}[scenario]),used=new Set();
    function sample(n,prefix){const rows=[],counts=[0,0];while(rows.length<n){const x=Number((.35+9.3*random()).toFixed(2)),y=Number((.35+9.3*random()).toFixed(2)),p={x,y},tag=label(p,scenario),key=x+','+y;if(used.has(key)||counts[tag]>=n/2)continue;used.add(key);counts[tag]++;rows.push({...p,id:prefix+(rows.length+1),serial:Math.floor(100+900*random()),color:Math.floor(random()*3),label:tag});}return rows;}
    return{scenario,train:sample(64,'T'),validation:sample(40,'V')};
  }
  function validatePoint(p){if(!p||![p.x,p.y].every(Number.isFinite))throw Error('坐标必须是有效数值。');}
  function featureValues(p,keys){validatePoint(p);if(!Array.isArray(keys)||!keys.length||keys.some(k=>!Object.hasOwn(names,k)))throw Error('请选择有效的输入特征。');
    return keys.flatMap(k=>{if(k==='x')return[p.x];if(k==='y')return[p.y];if(k==='distance')return[(p.x-5)**2+(p.y-5)**2];if(k==='sum')return[p.x+p.y];if(k==='product')return[(p.x-5)*(p.y-5)];if(k==='serial'){if(!Number.isFinite(p.serial))throw Error('缺少记录编号');return[p.serial];}if(k==='color'){if(![0,1,2].includes(p.color))throw Error('缺少机身颜色');return[Number(p.color===0),Number(p.color===1),Number(p.color===2)];}return[];});
  }
  function calculate(p,key){const dx=p.x-5,dy=p.y-5;validatePoint(p);if(key==='distance')return{dx,dy,steps:[dx*dx,dy*dy],value:dx*dx+dy*dy};if(key==='sum')return{dx,dy,steps:[p.x,p.y],value:p.x+p.y};if(key==='product')return{dx,dy,steps:[dx,dy],value:dx*dy};throw Error('未知计算方法');}
  function scaler(rows,keys){const values=rows.map(p=>featureValues(p,keys)),dim=values[0].length,mean=Array.from({length:dim},(_,i)=>values.reduce((s,v)=>s+v[i],0)/values.length),scale=mean.map((m,i)=>Math.sqrt(values.reduce((s,v)=>s+(v[i]-m)**2,0)/values.length)||1);return{mean,scale,fitIds:rows.map(p=>p.id)};}
  const sigmoid=z=>z>=0?1/(1+Math.exp(-z)):Math.exp(z)/(1+Math.exp(z));
  const transform=(m,p)=>featureValues(p,m.keys).map((v,i)=>(v-m.mean[i])/m.scale[i]);
  function create(rows,keys){if(!rows.length||rows.some(p=>![0,1].includes(p.label)))throw Error('需要有正确标签的训练数据。');const s=scaler(rows,keys);return{keys:keys.slice(),...s,w:s.mean.map(()=>0),b:0,epoch:0};}
  const score=(m,p)=>transform(m,p).reduce((z,x,i)=>z+x*m.w[i],m.b);
  const probability=(m,p)=>sigmoid(score(m,p));
  function step(m,rows,rate=.35){const dw=m.w.map(()=>0);let db=0;for(const p of rows){const f=transform(m,p),e=sigmoid(f.reduce((z,x,i)=>z+x*m.w[i],m.b))-p.label;db+=e/rows.length;for(let i=0;i<f.length;i++)dw[i]+=e*f[i]/rows.length;}return{...m,w:m.w.map((w,i)=>w-rate*dw[i]),b:m.b-rate*db,epoch:m.epoch+1};}
  function fit(rows,keys,epochs=500){let m=create(rows,keys);for(let i=0;i<epochs;i++)m=step(m,rows);return m;}
  function metrics(m,rows){if(!rows.length)throw Error('没有待评估样本。');let correct=0,loss=0;for(const p of rows){const z=score(m,p);correct+=Number(Number(sigmoid(z)>=.5)===p.label);loss+=Math.max(z,0)-z*p.label+Math.log1p(Math.exp(-Math.abs(z)));}return{correct,n:rows.length,accuracy:correct/rows.length,loss:loss/rows.length};}
  return{names,presets,scenarios,label,dataset,featureValues,calculate,scaler,create,step,fit,transform,probability,score,metrics};
});
