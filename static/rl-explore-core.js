'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.RLExploreCore=c;})(typeof window==='undefined'?globalThis:window,()=>{
 const snapshot=x=>JSON.parse(JSON.stringify(x)),limit=60,epsilons=Object.freeze([0,.2,.5]);
 function validate(epsilon){if(!Number.isFinite(epsilon)||epsilon<0||epsilon>1)throw Error('ε须在0到1之间');}
 function stream(seed,size=limit){if(!Number.isInteger(seed)||seed<1||seed>2147483646||!Number.isInteger(size)||size<0)throw Error('随机记录编号无效');const values=[];for(let i=0;i<size+8;i++){seed=seed*48271%2147483647;if(i>=8)values.push(seed/2147483647);}return values;}
 function environment(seed=23){if(!Number.isInteger(seed)||seed<1||seed>2147274188)throw Error('随机记录编号无效');return{seed,branch:stream(seed),action:stream(seed+104729),reward:stream(seed+209458)};}
 function probability(epsilon){validate(epsilon);return{exploit:1-epsilon,explore:epsilon,A:1-epsilon+epsilon/2,B:epsilon/2};}
 function initial(epsilon){validate(epsilon);return{epsilon,q:[3,1],counts:[1,1],chosen:[0,0],total:0,phase:-1,pending:null,trace:[]};}
 function reward(env,action,index){if(![0,1].includes(action)||!Number.isInteger(index)||index<0||index>=limit)throw Error('订单或尝试编号无效');return action===0?3:env.reward[index]<.25?1:5;}
 function advance(e,env){if(e.trace.length>=limit)return false;if(e.phase===4){e.phase=-1;e.pending=null;}e.phase++;
  if(e.phase===0)e.pending={round:e.trace.length+1,before:{q:[...e.q],counts:[...e.counts]},explore:null,action:null,reward:null};
  const p=e.pending,t=e.trace.length;
  if(e.phase===1){p.u=env.branch[t];p.explore=p.u<e.epsilon;}
  if(e.phase===2){p.v=p.explore?env.action[t]:null;p.action=p.explore?(p.v<.5?0:1):(e.q[0]>=e.q[1]?0:1);}
  if(e.phase===3)p.reward=reward(env,p.action,e.chosen[p.action]);
  if(e.phase===4){const a=p.action;e.chosen[a]++;e.counts[a]++;e.total+=p.reward;e.q[a]+=(p.reward-e.q[a])/e.counts[a];p.after={q:[...e.q],counts:[...e.counts],total:e.total};e.trace.push(snapshot(p));}
  return true;
 }
 function run(epsilon,seed=23){const e=initial(epsilon),env=environment(seed);while(advance(e,env));return e;}
 return{snapshot,limit,epsilons,validate,stream,environment,probability,initial,reward,advance,run};
});
