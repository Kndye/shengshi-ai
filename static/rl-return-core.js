'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.RLReturnCore=c;})(typeof window==='undefined'?globalThis:window,()=>{
 const snapshot=x=>JSON.parse(JSON.stringify(x));
 const plans=Object.freeze({near:Object.freeze({name:'近处订单',rewards:Object.freeze([2]),actions:Object.freeze(['送达近处'])}),far:Object.freeze({name:'远处订单',rewards:Object.freeze([-.2,-.2,5]),actions:Object.freeze(['走第一段','走第二段','送达远处'])})});
 function validate(rewards,gamma){if(!Array.isArray(rewards)||!rewards.every(Number.isFinite))throw Error('奖励须为有限数列表');if(!Number.isFinite(gamma)||gamma<0||gamma>1)throw Error('折扣系数须在0到1之间');}
 function terms(rewards,gamma){validate(rewards,gamma);return rewards.map((reward,i)=>({step:i+1,reward,weight:gamma**i,contribution:reward*gamma**i}));}
 function direct(rewards,gamma){return terms(rewards,gamma).reduce((sum,t)=>sum+t.contribution,0);}
 function returns(rewards,gamma){validate(rewards,gamma);const values=Array(rewards.length+1).fill(0);for(let i=rewards.length-1;i>=0;i--)values[i]=rewards[i]+gamma*values[i+1];return values;}
 function compare(gamma){const near=direct(plans.near.rewards,gamma),far=direct(plans.far.rewards,gamma);return{gamma,near,far,winner:Math.abs(near-far)<1e-10?'tie':near>far?'near':'far'};}
 function episode(plan='far'){if(!plans[plan])throw Error('请选择存在的订单');return{plan,steps:0,total:0,last:null,terminated:false,trace:[]};}
 function step(e){if(e.terminated)return null;const p=plans[e.plan],reward=p.rewards[e.steps];e.steps++;e.total+=reward;e.last=reward;e.terminated=e.steps===p.rewards.length;const row={step:e.steps,action:p.actions[e.steps-1],reward,total:e.total,terminated:e.terminated};e.trace.push(row);return snapshot(row);}
 return{snapshot,plans,validate,terms,direct,returns,compare,episode,step};
});
