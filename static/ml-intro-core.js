'use strict';
((root,factory)=>{const core=factory();if(typeof module==='object'&&module.exports)module.exports=core;else root.MLIntroCore=core;})(typeof window==='undefined'?globalThis:window,()=>{
 const training=Object.freeze([18,27,39,61,74,86].map((x,i)=>Object.freeze({id:i+1,x,y:i<3?1:0})));
 const candidates=Object.freeze([30,40,50,60,70]);
 const newRecords=Object.freeze([{id:1,x:24,y:1},{id:2,x:45,y:1},{id:3,x:55,y:0},{id:4,x:80,y:0}].map(Object.freeze));
 function predict(x,t){if(!Number.isFinite(x)||!Number.isFinite(t))throw Error('湿度和门槛必须是有限数。');return x<t?1:0;}
 function evaluate(t,records=training){if(!records.length)throw Error('至少需要一条记录。');const rows=records.map(r=>{const p=predict(r.x,t);return {...r,p,loss:p===r.y?0:1};});const wrong=rows.reduce((s,r)=>s+r.loss,0);return {t,rows,wrong,total:rows.length,loss:wrong/rows.length,accuracy:1-wrong/rows.length};}
 // Candidates are visited in their displayed order; ties retain the first one.
 function best(results){return results.reduce((chosen,r)=>!chosen||r.loss<chosen.loss?r:chosen,null);}
 return {training,candidates,newRecords,predict,evaluate,best};
});
