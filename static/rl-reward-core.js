'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.RLRewardCore=c;})(typeof window==='undefined'?globalThis:window,()=>{
 const snapshot=x=>JSON.parse(JSON.stringify(x)),gamma=.9,alpha=.5,epsilon=.3,horizon=6,rounds=600,actions=Object.freeze(['register','deliver']),names=Object.freeze({register:'登记一下',deliver:'交书'}),schemes=Object.freeze({old:Object.freeze({title:'旧规则：登记＋1',bonus:1}),revised:Object.freeze({title:'修正规则：登记−0.2',bonus:-.2})});
 function validateBonus(b){if(!Number.isFinite(b)||b<-.2||b>1)throw Error('登记奖励须在−0.2到1之间');}
 function transition(remaining,action,bonus){validateBonus(bonus);if(!Number.isInteger(remaining)||remaining<1||remaining>horizon||!actions.includes(action))throw Error('需要剩余1到6次行动，且动作有效');const success=action==='deliver',terminated=success||remaining===1;return{remaining,action,reward:success?5:bonus,next:remaining-1,terminated,success,reason:success?'成功交书':terminated?'任务期限到，未交书':'仍可行动'};}
 function route(k,b=1){validateBonus(b);if(!Number.isInteger(k)||k<0||k>5)throw Error('成功路线最多先登记5次');const trace=[];let h=horizon;for(let i=0;i<k;i++)trace.push(transition(h--,'register',b));trace.push(transition(h,'deliver',b));return metrics(trace);}
 function metrics(trace){return{trace:snapshot(trace),success:trace.at(-1)?.success===true,steps:trace.length,registrations:trace.filter(t=>t.action==='register').length,total:trace.reduce((sum,t)=>sum+t.reward,0),discounted:trace.reduce((sum,t,i)=>sum+gamma**i*t.reward,0)};}
 const zero=()=>Object.fromEntries(Array.from({length:horizon},(_,i)=>[i+1,{register:0,deliver:0}]));
 function validateQ(q){if(!q||!Array.from({length:6},(_,i)=>i+1).every(h=>actions.every(a=>Number.isFinite(q[h]?.[a]))))throw Error('每个剩余行动状态都需要有限的动作价值');}
 function greedy(q,h){if(!Number.isInteger(h)||h<1||h>6||!actions.every(a=>Number.isFinite(q[h]?.[a])))throw Error('终止后没有下一动作');return q[h].register>=q[h].deliver?'register':'deliver';}
 function calculate(q,t){validateQ(q);if(!t||!Number.isInteger(t.remaining)||t.remaining<1||t.remaining>6||!actions.includes(t.action)||!Number.isFinite(t.reward)||t.next!==t.remaining-1||t.terminated!==(t.action==='deliver'||t.remaining===1)||t.success!==(t.action==='deliver'))throw Error('反馈与任务终止条件不一致');const old=q[t.remaining][t.action],future=t.terminated?0:Math.max(q[t.next].register,q[t.next].deliver),target=t.reward+gamma*future,delta=target-old;return{...snapshot(t),old,future,target,delta,value:old+alpha*delta};}
 function initial(scheme='old'){if(!Object.hasOwn(schemes,scheme))throw Error('请选本课奖励方案');return{scheme,bonus:schemes[scheme].bonus,limit:rounds,q:zero(),counts:zero(),seed:23,completed:0,updates:0,remaining:6,phase:'execute',shown:-1,pending:null,trace:[],rows:[],history:[],events:[]};}
 function draw(e){e.seed=e.seed*48271%2147483647;return e.seed/2147483647;}
 function advance(e){if(e.completed>=e.limit)return false;if(e.phase==='done'){e.remaining=6;e.phase='execute';e.pending=null;e.trace=[];e.rows=[];}const episode=e.completed+1;
  if(e.phase==='execute'){const u=draw(e),explore=u<epsilon,v=explore?draw(e):null,action=explore?actions[Math.floor(v*2)]:greedy(e.q,e.remaining),t=transition(e.remaining,action,e.bonus);e.pending={...t,mode:explore?'探索抽选':'按当前最大Q选择',u,v};e.trace.push(snapshot(t));e.remaining=t.next;e.phase='read';e.shown=0;e.events.push({type:'observe',episode,...snapshot(e.pending)});}
  else if(e.phase==='read'){const p=e.pending,r=calculate(e.q,p);p.old=r.old;p.future=r.future;e.phase='target';e.shown=1;e.events.push({type:'read',episode,remaining:p.remaining,action:p.action,old:p.old,future:p.future});}
  else if(e.phase==='target'){const p=e.pending;p.target=p.reward+gamma*p.future;e.phase='delta';e.shown=2;e.events.push({type:'target',episode,target:p.target});}
  else if(e.phase==='delta'){const p=e.pending;p.delta=p.target-p.old;e.phase='update';e.shown=3;e.events.push({type:'delta',episode,delta:p.delta});}
  else if(e.phase==='update'){const p=e.pending;p.value=p.old+alpha*p.delta;e.q[p.remaining][p.action]=p.value;e.counts[p.remaining][p.action]++;e.updates++;e.rows.push(snapshot(p));e.events.push({type:'update',episode,...snapshot(p)});e.shown=4;if(p.terminated){e.history.push({number:episode,...metrics(e.trace),rows:snapshot(e.rows),q:snapshot(e.q),counts:snapshot(e.counts)});e.completed++;e.phase='done';}else e.phase='execute';}
  return true;
 }
 function completeEpisode(e){const n=e.completed;while(e.completed===n&&advance(e));return e.completed>n;}
 function run(scheme='old'){const e=initial(scheme);while(advance(e));return e;}
 function frozen(e){validateQ(e.q);if(e.completed!==e.limit||e.phase!=='done')throw Error('先完成本方案600轮，再冻结验收');return{scheme:e.scheme,bonus:e.bonus,trainedRounds:e.completed,q:snapshot(e.q),counts:snapshot(e.counts),remaining:6,trace:[],done:false};}
 function advanceTest(t){if(t.done)return false;const row=transition(t.remaining,greedy(t.q,t.remaining),t.bonus);t.trace.push(row);t.remaining=row.next;t.done=row.terminated;return true;}
 function freezePair(old,revised){if(old.scheme!=='old'||revised.scheme!=='revised')throw Error('两边应使用本课固定的旧规则与修正规则');return{old:frozen(old),revised:frozen(revised)};}
 function testPair(t){if(t.old.done&&t.revised.done)return false;for(const key of ['old','revised'])advanceTest(t[key]);return true;}
 return{snapshot,gamma,alpha,epsilon,horizon,rounds,actions,names,schemes,validateBonus,transition,route,metrics,zero,validateQ,greedy,calculate,initial,advance,completeEpisode,run,frozen,advanceTest,freezePair,testPair};
});
