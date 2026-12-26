/* Local one/two-feature regression. Coordinates: (x,y) or (x1,x2,y). */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LinearDataCore=api;})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const avg=a=>a.reduce((s,x)=>s+x,0)/a.length;
  const rng=seed=>{let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};};
  function validate(rows){
    if(!Array.isArray(rows)||rows.length<6||rows.length>1000)throw Error('请准备6～1000行数据，每行2列或3列。');
    const width=rows[0]?.length;
    if(![2,3].includes(width))throw Error('每行需要2列（x,y）或3列（x₁,x₂,y）。');
    rows.forEach((row,i)=>{if(!Array.isArray(row)||row.length!==width||row.some(x=>!Number.isFinite(x)||Math.abs(x)>1e9))throw Error(`第${i+1}行列数不一致，或含有无效数字；绝对值不能超过10亿。`);});
    return width-1;
  }
  function parse(text){
    if(typeof text!=='string'||text.length>512*1024)throw Error('文本不能超过512KB。');
    const lines=text.replace(/^\uFEFF/,'').split(/\r?\n/).map((line,i)=>({line:line.trim(),number:i+1})).filter(p=>p.line);
    if(!lines.length)throw Error('没有读到数据。请先粘贴内容或选择文件。');
    const first=lines[0].line,delimiter=first.includes('\t')?'\t':first.includes(',')?',':first.includes('，')?'，':first.includes(';')?';':null;
    const fields=line=>(delimiter?line.split(delimiter):line.split(/\s+/)).map(v=>v.trim().replace(/^"(.*)"$/,'$1').trim());
    const numeric=s=>s!==''&&/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s);
    const header=fields(first);let names=null;
    if(header.every(v=>v!==''&&!numeric(v)&&!(/^(?:nan|[+-]?infinity)$/i.test(v)))){names=header;lines.shift();}
    const width=(names||fields(lines[0]?.line||'')).length;
    if(![2,3].includes(width))throw Error('需要2列（x,y）或3列（x₁,x₂,y）。请删除序号等多余列，最后一列是预测目标。');
    if(names&&new Set(names).size!==names.length)throw Error('表头名称不能重复。');
    const rows=lines.map(({line,number})=>{const parts=fields(line);if(parts.length!==width||!parts.every(numeric))throw Error(`文本第${number}行格式有误：需要${width}列数字，不能有空值或文字。`);return parts.map(Number);});
    validate(rows);return {rows,features:width-1,names:names||(width===2?['x','y']:['x₁','x₂','y'])};
  }
  function generate({features=1,count=60,noise=.6,seed=2027}={}){
    if(![1,2].includes(features)||!Number.isInteger(count)||count<10||count>500||!Number.isFinite(noise)||noise<0||noise>5)throw Error('生成设置无效：10～500个点、1或2个输入、扰动0～5。');
    const r=rng(seed),w=Array.from({length:features},()=>Math.round((r()*5-2.5)*10)/10),b=Math.round((r()*6-3)*10)/10;
    const rows=Array.from({length:count},()=>{const x=Array.from({length:features},()=>r()*12-6);return [...x,x.reduce((s,v,i)=>s+v*w[i],b)+(r()*2-1)*noise];});
    return {rows,features,names:features===1?['x','y']:['x₁','x₂','y']};
  }
  function prepare(input,seed=73){
    const features=validate(input.rows),rows=input.rows.map(r=>r.slice()),order=rows.map((_,i)=>i),r=rng(seed);
    for(let i=order.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
    const nTest=Math.max(1,Math.round(rows.length*.2)),testIndices=order.slice(0,nTest),trainIndices=order.slice(nTest),train=trainIndices.map(i=>rows[i]),test=testIndices.map(i=>rows[i]);
    const means=Array.from({length:features+1},(_,j)=>avg(train.map(p=>p[j]))),scales=means.map((m,j)=>Math.sqrt(avg(train.map(p=>(p[j]-m)**2))));
    if(scales.slice(0,features).some((v,j)=>v<=Math.max(1,Math.abs(means[j]))*1e-12))throw Error('训练部分有输入列全部相同，无法学习这个方向。请增加有变化的数据。');
    const safeScales=scales.map(v=>v>0?v:1),normalize=row=>row.map((v,j)=>(v-means[j])/safeScales[j]);
    let warning='';if(features===2){const a=train.map(normalize),corr=avg(a.map(p=>p[0]*p[1]));if(Math.abs(corr)>.995)warning='两个输入高度相关：多个平面可能同样贴近这些点，系数与外推结果需要谨慎解释。';}
    const bounds=means.map((_,j)=>{const values=rows.map(p=>p[j]),min=Math.min(...values),max=Math.max(...values),pad=Math.max((max-min)*.12,Math.abs(min)*.02,1e-3);return [min-pad,max+pad];});
    return {features,rows,names:(input.names||[]).slice(),train,test,trainIndices,testIndices,means,scales:safeScales,normalized:train.map(normalize),bounds,warning};
  }
  const initial=features=>({weights:Array(features).fill(0),bias:0});
  function coefficients(model,data){
    const target=data.features,weights=model.weights.map((w,j)=>w*data.scales[target]/data.scales[j]);
    return {weights,bias:data.means[target]+data.scales[target]*model.bias-weights.reduce((s,w,j)=>s+w*data.means[j],0)};
  }
  const predict=(raw,x)=>raw.weights.reduce((s,w,j)=>s+w*x[j],raw.bias);
  function metrics(model,data,rows=data.train){
    const raw=coefficients(model,data),results=rows.map(row=>{const prediction=predict(raw,row),error=prediction-row[data.features];return {actual:row[data.features],prediction,error};});
    return {mse:avg(results.map(p=>p.error**2)),mae:avg(results.map(p=>Math.abs(p.error))),rows:results};
  }
  function step(model,data,rate=.05){
    if(!Number.isFinite(rate)||rate<=0||rate>.3)throw Error('学习率需要在0到0.3之间。');
    const errors=data.normalized.map(p=>predict(model,p)-p[data.features]);
    const gradients={weights:model.weights.map((_,j)=>2*avg(errors.map((e,i)=>e*data.normalized[i][j]))),bias:2*avg(errors)};
    const next={weights:model.weights.map((w,j)=>w-rate*gradients.weights[j]),bias:model.bias-rate*gradients.bias};
    if([...next.weights,next.bias].some(v=>!Number.isFinite(v)||Math.abs(v)>1e8))throw Error('参数过大，请减小学习率并重置模型。');
    return {model:next,gradients};
  }
  function project3(row,bounds,yaw=-.65,tilt=.5){
    const p=row.map((v,j)=>2*(v-bounds[j][0])/(bounds[j][1]-bounds[j][0])-1),u=p[0]*Math.cos(yaw)-p[1]*Math.sin(yaw),depth=p[0]*Math.sin(yaw)+p[1]*Math.cos(yaw);
    return {x:360+180*u,y:230+105*Math.sin(tilt)*depth-140*Math.cos(tilt)*p[2],depth:Math.cos(tilt)*depth+Math.sin(tilt)*p[2]};
  }
  return {validate,parse,generate,prepare,initial,coefficients,predict,metrics,step,project3};
});
