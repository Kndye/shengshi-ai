'use strict';
((root,factory)=>{const core=factory();if(typeof module==='object'&&module.exports)module.exports=core;else root.MLPrepareCore=core;})(typeof window==='undefined'?globalThis:window,()=>{
 const columns=['记录编号','土壤湿度','温度','摆放位置','需要浇水'];
 const rows=[['A01',20,22,'教室',1],['A02',null,25,'走廊',1],['A03',60,24,'露台',0],['A04','40',23,'教室',1],['A05','故障',26,'走廊',0],['A06',140,21,'露台',0],['A07',20,22,'教室',1],['A08',60,24,'走廊',0],['A09',80,28,'温室',0],['A10',null,27,'教室',1],['A11',35,24,'走廊',null],['A01',20,22,'教室',1]];
 const known=v=>v!==null&&String(v).trim()!==''&&Number.isFinite(Number(v));
 const audit=()=>({rows:rows.length,missingMoisture:2,missingTarget:1,exactDuplicate:1,invalidText:1,outOfRange:1,numericText:1});
 function clean(){const seen=new Set(),out=[];for(const row of rows){const key=JSON.stringify(row);if(seen.has(key))continue;seen.add(key);const r=[...row];r[1]=known(r[1])&&Number(r[1])>=0&&Number(r[1])<=100?Number(r[1]):null;out.push(r);}return out;}
 function split(){const data=clean();return {train:data.filter(r=>Number(r[0].slice(1))<=8),check:data.filter(r=>['A09','A10'].includes(r[0])),pending:data.filter(r=>r[4]===null)};}
 function summary(values){const a=values.filter(known).map(Number);if(!a.length)throw Error('没有可用于计算的数值。');const sorted=[...a].sort((a,b)=>a-b),n=a.length;return {values:a,sum:a.reduce((a,b)=>a+b,0),mean:a.reduce((a,b)=>a+b,0)/n,median:n%2?sorted[(n-1)/2]:(sorted[n/2-1]+sorted[n/2])/2,min:sorted[0],max:sorted[n-1]};}
 function impute(method='mean'){if(!['mean','drop'].includes(method))throw Error('请选择均值填补或删除缺失行。');const {train,check}=split(),rule=summary(train.map(r=>r[1]));const apply=a=>a.filter(r=>method!=='drop'||r[1]!==null).map(r=>r.map((v,j)=>j===1&&v===null?rule.mean:v));return {train:apply(train),check:apply(check),rule};}
 const categories=['教室','走廊','露台'];
 const encode=value=>categories.map(c=>Number(c===value));
 function scale(value,min=20,max=60){if(!known(value))throw Error('请输入有限数值。');if(max===min)throw Error('最大值与最小值相同，不能直接除以0。');return (Number(value)-min)/(max-min);}
 function distance(multiplier=1){if(![1,1000].includes(multiplier))throw Error('单位选项无效。');return [['A01',20,22],['A03',60,24]].map(([id,x,t])=>({id,moisture:(x-30)**2,temperature:((t-24)*multiplier)**2,raw:Math.hypot(x-30,(t-24)*multiplier),scaled:Math.hypot((x-30)/40,(t-24)/5)}));}
 function pipeline(a){return a.map(r=>[scale(r[1]===null?40:r[1]),scale(r[2],21,26),...encode(r[3])]);}
 return {columns,rows,audit,clean,split,summary,impute,categories,encode,scale,distance,pipeline};
});
