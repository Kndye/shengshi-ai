'use strict';
((root,factory)=>{const core=factory();if(typeof module==='object'&&module.exports)module.exports=core;else root.MLTableCore=core;})(typeof window==='undefined'?globalThis:window,()=>{
 const columns=Object.freeze(['记录编号','土壤湿度','温度','需要浇水']);
 const rows=Object.freeze([18,27,39,45,50,61,74,86].map((x,i)=>Object.freeze([`A${String(i+1).padStart(2,'0')}`,x,[22,25,24,28,23,21,26,23][i],i<4?1:0])));
 const parcelCSV='记录编号,包裹重量kg,运送距离m,实际运送时间min\nP01,0.5,100,4\nP02,1,200,6\nP03,1.5,150,5\nP04,2,300,8\nP05,3,250,7\nP06,4,400,10\n';
 const numeric=v=>String(v).trim()!==''&&/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(String(v).trim())&&Number.isFinite(Number(v));
 function parseCSV(text,delimiter=','){
  if(typeof text!=='string'||text.length>32768)throw Error('请选择不超过32KB的小型CSV。');
  if(![',',';','\t'].includes(delimiter))throw Error('请选择逗号、分号或制表符分隔。');
  if(text.includes('\0'))throw Error('文件包含无法读取的空字符，请另存为文本CSV。');
  text=text.replace(/^\uFEFF/,'');let records=[],row=[],field='',quoted=false,closed=false;
  const endField=()=>{row.push(field);field='';closed=false;};
  const endRow=()=>{if(!row.length&&!closed&&!field.trim()){field='';return;}endField();records.push(row);row=[];if(records.length>202)throw Error('本课最多读取200条记录。');};
  for(let i=0;i<text.length;i++){
   const c=text[i];
   if(quoted){if(c==='"'){if(text[i+1]==='"'){field+='"';i++;}else{quoted=false;closed=true;}}else field+=c;continue;}
   if(c==='"'){if(field!==''||closed)throw Error('引号位置不正确。含逗号的字段请用成对双引号包住。');quoted=true;continue;}
   if(c===delimiter){endField();continue;}
   if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;endRow();continue;}
   if(closed)throw Error('闭合引号后应当是分隔符或换行，请检查CSV格式。');
   field+=c;
  }
  if(quoted)throw Error('有双引号未闭合，请检查后重新上传。');
  if(field!==''||row.length||closed)endRow();
  if(records.length<2)throw Error('需要第一行列名，以及至少一条数据记录。');
  const headers=records.shift();
  if(headers.length<2)throw Error('只读到一列。请展开读取选项，检查分隔符是否与文件一致。');
  if(headers.length>12)throw Error('本课最多读取12列，请先准备一张小表。');
  if(headers.some(v=>!v.trim()))throw Error('有空列名，请先补齐第一行的列名。');
  if(new Set(headers).size!==headers.length)throw Error('列名重复，请先为每列设置不同名称。');
  if(records.length>200)throw Error('本课最多读取200条记录。');
  for(let i=0;i<records.length;i++)if(records[i].length!==headers.length)throw Error(`第${i+2}行有${records[i].length}格，但表头有${headers.length}列，请检查分隔符或引号。`);
  return {columns:headers,rows:records};
 }
 function stats(table,column){const i=table.columns.indexOf(column);if(i<0)throw Error('请先选择统计列。');const values=table.rows.map(r=>r[i]);if(!values.every(numeric))throw Error('这列包含空白或非数值，暂不能按本课的数值公式求平均。下一课学习处理这些问题。');const numbers=values.map(Number),sum=numbers.reduce((a,b)=>a+b,0);return {count:numbers.length,sum,mean:sum/numbers.length,values:numbers};}
 function filter(table,column,threshold){stats(table,column);if(!numeric(threshold))throw Error('筛选门槛需要填写一个有限数。');const i=table.columns.indexOf(column);return table.rows.map(r=>Number(r[i])>Number(threshold));}
 function validateXY(table,features,target,idColumn=''){
  if(!target||!table.columns.includes(target))throw Error('请先选择要预测的目标列y。');
  if(!features.length)throw Error('请至少选择一列输入特征X。');
  if(features.includes(target))throw Error('答案列y不能同时放进X：预测新记录时，这一列正是未知的结果。');
  if(idColumn&&features.includes(idColumn))throw Error('本例记录编号只用于找到样本，请不要把它作为预测线索。');
  if(new Set(features).size!==features.length||features.some(c=>!table.columns.includes(c)))throw Error('所选特征列无效，请重新选择。');
  return {X:table.rows.map(r=>features.map(c=>r[table.columns.indexOf(c)])),y:table.rows.map(r=>r[table.columns.indexOf(target)]),shape:[table.rows.length,features.length]};
 }
 return {columns,rows,parcelCSV,numeric,parseCSV,stats,filter,validateXY};
});
