'use strict';
((root,factory)=>{const core=factory();if(typeof module==='object'&&module.exports)module.exports=core;else root.MLGradientCore=core;})(typeof window==='undefined'?globalThis:window,()=>{
 const x=Object.freeze([1,2,3,4,5]),y=Object.freeze([5,7,8,11,14]);
 function evaluate(w,b){if(!Number.isFinite(w)||!Number.isFinite(b))throw Error('参数需要是有限数。');const rows=x.map((v,i)=>{const prediction=w*v+b,error=prediction-y[i];return {x:v,y:y[i],prediction,error,squared:error*error,xe:v*error};});const loss=rows.reduce((a,r)=>a+r.squared,0)/5,gw=2*rows.reduce((a,r)=>a+r.xe,0)/5,gb=2*rows.reduce((a,r)=>a+r.error,0)/5;return {w,b,loss,gw,gb,rows};}
 const scalar=b=>(b-3)**2+.4;
 function step(w,b,alpha,mode='joint'){if(!Number.isFinite(alpha)||alpha<=0)throw Error('学习率需要大于0。');const before=evaluate(w,b),dw=mode==='scalar'?0:-alpha*before.gw,db=-alpha*before.gb,after=evaluate(w+dw,b+db);return {before,alpha,dw,db,after};}
 function create({w=2,b=1,alpha=.05,target=60,mode='joint'}={}){if(!['joint','scalar'].includes(mode)||!Number.isInteger(target)||target<1||target>600||!Number.isFinite(alpha)||alpha<=0||alpha>2)throw Error('实验参数无效。');if(mode==='scalar')w=2;evaluate(w,b);return {config:{w,b,alpha,target,mode},history:[{...evaluate(w,b),iteration:0}],last:null,status:'ready'};}
 function advance(run){if(run.status!=='ready')return false;const a=run.history.at(-1);if(a.iteration>=run.config.target){run.status='complete';return false;}const gradient=run.config.mode==='scalar'?Math.abs(a.gb):Math.hypot(a.gw,a.gb);if(gradient<1e-9){run.status='small-gradient';return false;}const update=step(a.w,a.b,run.config.alpha,run.config.mode),b=update.after;if(![b.w,b.b,b.loss].every(Number.isFinite)||Math.max(Math.abs(b.w),Math.abs(b.b),b.loss)>1e8){run.status='limit';return false;}run.last=update;run.history.push({...b,iteration:a.iteration+1});if(a.iteration+1===run.config.target)run.status='complete';return true;}
 function train(config){const run=create(config);while(advance(run)){}return run;}
 function forwardDifference(b,h){if(!Number.isFinite(b)||!Number.isFinite(h)||h<=0)throw Error('h需要是大于0的有限数。');return {left:scalar(b),right:scalar(b+h),difference:(scalar(b+h)-scalar(b))/h,exact:2*(b-3),algebra:2*(b-3)+h};}
 function central(w,b,h=1e-4){if(!Number.isFinite(h)||h<=0)throw Error('h需要大于0。');return {gw:(evaluate(w+h,b).loss-evaluate(w-h,b).loss)/(2*h),gb:(evaluate(w,b+h).loss-evaluate(w,b-h).loss)/(2*h)};}
 const snapshot=run=>JSON.parse(JSON.stringify(run));
 return {x,y,evaluate,scalar,step,create,advance,train,forwardDifference,central,snapshot};
});
