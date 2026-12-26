'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.RLTDCore=c;})(typeof window==='undefined'?globalThis:window,()=>{
 const snapshot=x=>JSON.parse(JSON.stringify(x)),gamma=.9,states=Object.freeze(['start','corner','hall']),labels=Object.freeze({start:'出发点',corner:'路口',hall:'前厅',terminal:'完成'});
 const row=(state,action,reward,next)=>Object.freeze({state,action,reward,next,terminated:next==='terminal'});
 const episodes=Object.freeze([Object.freeze([row('start','走到路口',-.2,'corner'),row('corner','走到前厅',-.2,'hall'),row('hall','柜台送达',5,'terminal')]),Object.freeze([row('start','走到路口',-.2,'corner'),row('corner','就近转交',2,'terminal')]),Object.freeze([row('start','走到路口',-.2,'corner'),row('corner','走到前厅',-.2,'hall'),row('hall','柜台送达',1,'terminal')])]);
 const zero=()=>({start:0,corner:0,hall:0,terminal:0});
 function validateAlpha(alpha){if(!Number.isFinite(alpha)||alpha<0||alpha>1)throw Error('学习率α须在0到1之间');}
 function validateRow(t){if(!t||!states.includes(t.state)||![...states,'terminal'].includes(t.next)||!Number.isFinite(t.reward)||t.terminated!==(t.next==='terminal'))throw Error('需要有效的一步实收反馈与真正终止标记');}
 function calculate(values,t,alpha){validateAlpha(alpha);validateRow(t);if(!Number.isFinite(values[t.state])||!t.terminated&&!Number.isFinite(values[t.next]))throw Error('需要有限的当前估计');const old=values[t.state],nextValue=t.terminated?0:values[t.next],target=t.reward+(t.terminated?0:gamma*nextValue),delta=target-old;return{...snapshot(t),alpha,old,nextValue,target,delta,value:old+alpha*delta};}
 function returns(trace){if(!trace.length||!trace.at(-1).terminated)throw Error('完整回报必须等本次真正结束');const seen=new Set();trace.forEach((t,i)=>{validateRow(t);if(seen.has(t.state)||i<trace.length-1&&(t.terminated||t.next!==trace[i+1].state))throw Error('本课记录应连贯且没有重复状态');seen.add(t.state);});let G=0;return trace.slice().reverse().map(t=>{const nextReturn=G;G=t.reward+gamma*G;return{state:t.state,reward:t.reward,nextReturn,target:G};});}
 function initial(alpha=.5,source='compare'){validateAlpha(alpha);if(!['demo','compare'].includes(source))throw Error('示例来源无效');return{alpha,source,limit:source==='demo'?1:episodes.length,completed:0,step:0,position:'start',phase:'execute',shown:-1,td:zero(),mc:zero(),tdCounts:Object.fromEntries(states.map(s=>[s,0])),mcCounts:Object.fromEntries(states.map(s=>[s,0])),trace:[],pending:null,tdRows:[],mcRows:[],history:[],events:[]};}
 function finish(e){e.history.push({number:e.completed+1,trace:snapshot(e.trace),tdRows:snapshot(e.tdRows),mcRows:snapshot(e.mcRows),td:snapshot(e.td),mc:snapshot(e.mc)});e.completed++;e.phase='done';}
 function advance(e){if(e.completed>=e.limit)return false;if(e.phase==='done'){e.step=0;e.position='start';e.phase='execute';e.trace=[];e.pending=null;e.tdRows=[];e.mcRows=[];}
  const episode=e.completed+1;
  if(e.phase==='execute'){const t=snapshot(episodes[e.completed][e.step]);e.pending={...t};e.trace.push(t);e.position=t.next;e.phase='read';e.shown=0;e.events.push({type:'observe',episode,...t});}
  else if(e.phase==='read'){const p=e.pending;p.old=e.td[p.state];p.nextValue=p.terminated?0:e.td[p.next];e.phase='target';e.shown=1;e.events.push({type:'read',episode,state:p.state,old:p.old,nextValue:p.nextValue,terminated:p.terminated});}
  else if(e.phase==='target'){const p=e.pending;p.target=p.reward+(p.terminated?0:gamma*p.nextValue);e.phase='delta';e.shown=2;e.events.push({type:'target',episode,state:p.state,target:p.target});}
  else if(e.phase==='delta'){const p=e.pending;p.delta=p.target-p.old;e.phase='update';e.shown=3;e.events.push({type:'delta',episode,state:p.state,delta:p.delta});}
  else if(e.phase==='update'){const p=e.pending;p.value=p.old+e.alpha*p.delta;e.td[p.state]=p.value;e.tdCounts[p.state]++;e.tdRows.push(snapshot(p));e.events.push({type:'td-update',episode,...snapshot(p),alpha:e.alpha});e.shown=4;if(p.terminated){if(e.source==='demo')finish(e);else e.phase='mc';}else{e.step++;e.phase='execute';}}
  else if(e.phase==='mc'){e.mcRows=returns(e.trace).map(r=>{const old=e.mc[r.state],value=old+e.alpha*(r.target-old);e.mc[r.state]=value;e.mcCounts[r.state]++;return{...r,old,value,alpha:e.alpha};});e.events.push({type:'mc-update',episode,rows:snapshot(e.mcRows),values:snapshot(e.mc)});e.shown=5;finish(e);}
  return true;
 }
 function run(alpha=.5,source='compare'){const e=initial(alpha,source);while(advance(e));return e;}
 return{snapshot,gamma,states,labels,episodes,zero,validateAlpha,validateRow,calculate,returns,initial,advance,run};
});
