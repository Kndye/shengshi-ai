'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.RLQLearningCore=c;})(typeof window==='undefined'?globalThis:window,()=>{
 const snapshot=x=>JSON.parse(JSON.stringify(x)),gamma=.9,alpha=.5,states=Object.freeze(['corner','hall']),labels=Object.freeze({corner:'路口',hall:'前厅',terminal:'完成'}),names=Object.freeze({near:'就近转交',hall:'走到前厅',counter:'柜台送达',locker:'自助点转交'});
 const actions=Object.freeze({corner:Object.freeze(['near','hall']),hall:Object.freeze(['counter','locker']),terminal:Object.freeze([])});
 const model=Object.freeze({corner:Object.freeze({near:Object.freeze({reward:2,next:'terminal'}),hall:Object.freeze({reward:-.2,next:'hall'})}),hall:Object.freeze({counter:Object.freeze({reward:5,next:'terminal'}),locker:Object.freeze({reward:1,next:'terminal'})})});
 const zero=()=>Object.fromEntries(states.map(s=>[s,Object.fromEntries(actions[s].map(a=>[a,0]))]));
 function validateQ(q){if(!q||!states.every(s=>q[s]&&actions[s].every(a=>Number.isFinite(q[s][a]))))throw Error('每个允许动作都需要有限的Q估计');}
 function validateConfig(epsilon,limit){if(!Number.isFinite(epsilon)||epsilon<0||epsilon>1||!Number.isInteger(limit)||limit<1||limit>120)throw Error('ε须在0到1之间，轮数须为1到120的整数');}
 function transition(state,action){if(!states.includes(state)||!actions[state].includes(action))throw Error('当前状态不允许这个动作');return{state,action,...model[state][action],terminated:model[state][action].next==='terminal'};}
 function greedy(q,state){if(!actions[state]?.length)throw Error('完成后没有可执行动作');if(!actions[state].every(a=>Number.isFinite(q[state]?.[a])))throw Error('需要有限的动作价值');return actions[state].reduce((best,a)=>q[state][a]>q[state][best]?a:best,actions[state][0]);}
 function calculate(q,t,rate=alpha){validateQ(q);if(!Number.isFinite(rate)||rate<0||rate>1)throw Error('α须在0到1之间');if(!t||!actions[t.state]?.includes(t.action)||!Number.isFinite(t.reward)||!Object.hasOwn(actions,t.next)||t.terminated!==(t.next==='terminal'))throw Error('需要有效的一步反馈与真正终止标记');const old=q[t.state][t.action],nextRows=t.terminated?[]:actions[t.next].map(a=>({action:a,value:q[t.next][a]})),best=t.terminated?null:greedy(q,t.next),nextMax=t.terminated?0:q[t.next][best],target=t.reward+gamma*nextMax,delta=target-old;return{...snapshot(t),old,nextRows,best,nextMax,target,delta,value:old+rate*delta,alpha:rate};}
 const demo=Object.freeze([Object.freeze(['hall','counter']),Object.freeze(['hall','counter']),Object.freeze(['near']),Object.freeze(['hall','locker'])]);
 function initial(source='train',epsilon=.2,limit=60){if(!['demo','train'].includes(source))throw Error('记录来源无效');validateConfig(epsilon,limit);return{source,epsilon:source==='demo'?null:epsilon,limit:source==='demo'?demo.length:limit,alpha,gamma,q:zero(),counts:zero(),seed:23,completed:0,updates:0,position:'corner',phase:'execute',shown:-1,pending:null,trace:[],rows:[],history:[],events:[]};}
 function draw(e){e.seed=e.seed*48271%2147483647;return e.seed/2147483647;}
 function choose(e){const state=e.position;if(e.source==='demo')return{action:demo[e.completed][e.trace.length],mode:'指定讲解动作',u:null,v:null};const u=draw(e),explore=u<e.epsilon,v=explore?draw(e):null;return{action:explore?actions[state][Math.floor(v*actions[state].length)]:greedy(e.q,state),mode:explore?'探索抽选':'按当前最大Q选择',u,v};}
 function advance(e){if(e.completed>=e.limit)return false;if(e.phase==='done'){e.position='corner';e.phase='execute';e.pending=null;e.trace=[];e.rows=[];}
  const episode=e.completed+1;
  if(e.phase==='execute'){const selection=choose(e),t=transition(e.position,selection.action);e.pending={...t,...selection};e.trace.push(snapshot(e.pending));e.position=t.next;e.shown=0;e.phase='read';e.events.push({type:'observe',episode,...snapshot(e.pending)});}
  else if(e.phase==='read'){const p=e.pending,r=calculate(e.q,p,e.alpha);Object.assign(p,{old:r.old,nextRows:r.nextRows,best:r.best,nextMax:r.nextMax});e.shown=1;e.phase='target';e.events.push({type:'read',episode,state:p.state,action:p.action,old:p.old,nextRows:snapshot(p.nextRows),best:p.best,nextMax:p.nextMax});}
  else if(e.phase==='target'){const p=e.pending;p.target=p.reward+e.gamma*p.nextMax;e.shown=2;e.phase='delta';e.events.push({type:'target',episode,state:p.state,action:p.action,target:p.target});}
  else if(e.phase==='delta'){const p=e.pending;p.delta=p.target-p.old;e.shown=3;e.phase='update';e.events.push({type:'delta',episode,state:p.state,action:p.action,delta:p.delta});}
  else if(e.phase==='update'){const p=e.pending;p.value=p.old+e.alpha*p.delta;e.q[p.state][p.action]=p.value;e.counts[p.state][p.action]++;e.updates++;e.rows.push(snapshot(p));e.events.push({type:'update',episode,...snapshot(p)});e.shown=4;if(p.terminated){e.history.push({number:episode,trace:snapshot(e.trace),rows:snapshot(e.rows),q:snapshot(e.q),counts:snapshot(e.counts),total:e.trace.reduce((a,t)=>a+t.reward,0),discounted:e.trace.reduce((a,t,i)=>a+e.gamma**i*t.reward,0)});e.completed++;e.phase='done';}else e.phase='execute';}
  return true;
 }
 function completeEpisode(e){const n=e.completed;while(e.completed===n&&advance(e));return e.completed>n;}
 function run(epsilon=.2,limit=60){const e=initial('train',epsilon,limit);while(advance(e));return e;}
 function testSession(e){validateQ(e.q);if(e.completed<1||e.phase!=='done')throw Error('请先完成至少一轮训练，再测试当前Q表');return{q:snapshot(e.q),counts:snapshot(e.counts),trainedRounds:e.completed,epsilon:e.epsilon,position:'corner',trace:[],done:false};}
 function advanceTest(e){if(e.done)return false;const t=transition(e.position,greedy(e.q,e.position));e.trace.push({...t,qAtChoice:snapshot(e.q[e.position])});e.position=t.next;e.done=t.terminated;return true;}
 return{snapshot,gamma,alpha,states,labels,names,actions,model,zero,validateQ,validateConfig,transition,greedy,calculate,demo,initial,advance,completeEpisode,run,testSession,advanceTest};
});
