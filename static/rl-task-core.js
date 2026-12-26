'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.RLTaskCore=c;})(typeof window==='undefined'?globalThis:window,()=>{
 const snapshot=x=>JSON.parse(JSON.stringify(x)),places=['入口','书库','走廊','图书馆'],actions=['向左','向右','取书','交书'];
 const initial=()=>({position:0,carrying:false,terminal:false});
 function validate(s){if(!s||!Number.isInteger(s.position)||s.position<0||s.position>3||typeof s.carrying!=='boolean'||typeof s.terminal!=='boolean'||s.terminal&&(s.position!==3||s.carrying))throw Error('状态无效');}
 function reason(s,a){validate(s);if(!actions.includes(a))return '未知动作';if(s.terminal)return '任务已经成功结束，请开启新回合';if(a==='向左'&&s.position===0)return '左侧没有相邻位置';if(a==='向右'&&s.position===3)return '右侧没有相邻位置';if(a==='取书'&&s.position!==1)return '这里不是书库';if(a==='取书'&&s.carrying)return '已经携书，不能重复取书';if(a==='交书'&&s.position!==3)return '这里不是图书馆';if(a==='交书'&&!s.carrying)return '没有携书，不能交书';return '';}
 function available(s){return actions.filter(a=>!reason(s,a));}
 function transition(s,a){const error=reason(s,a);if(error)return{accepted:false,reason:error,action:a,before:snapshot(s),after:snapshot(s),reward:null,terminated:s.terminal};const next=snapshot(s);let reward=0;if(a==='向左'||a==='向右'){next.position+=a==='向左'?-1:1;reward=-.2;}if(a==='取书')next.carrying=true;if(a==='交书'){next.carrying=false;next.terminal=true;reward=5;}return{accepted:true,reason:'',action:a,before:snapshot(s),after:next,reward,terminated:next.terminal};}
 function episode(limit=8){if(!Number.isInteger(limit)||limit<1)throw Error('行动上限须为正整数');return {state:initial(),steps:0,limit,total:0,terminated:false,truncated:false,trace:[]};}
 function step(e,a){if(e.terminated||e.truncated)return{accepted:false,reason:e.terminated?'本回合已成功结束':'本回合已达到行动上限，尝试被截断',reward:null};const r=transition(e.state,a);if(!r.accepted)return r;e.steps++;e.total+=r.reward;e.state=snapshot(r.after);e.terminated=r.terminated;e.truncated=!e.terminated&&e.steps>=e.limit;const row={...r,index:e.steps,total:e.total,truncated:e.truncated};e.trace.push(row);return row;}
 function policy(s,kind='careful'){validate(s);if(s.terminal)return null;if(!['careful','hurry'].includes(kind))throw Error('策略不存在');if(kind==='hurry')return s.position<3?'向右':'向左';if(!s.carrying)return s.position<1?'向右':s.position>1?'向左':'取书';return s.position<3?'向右':'交书';}
 function rollout(kind,limit=8){const e=episode(limit);while(!e.terminated&&!e.truncated)step(e,policy(e.state,kind));return e;}
 const describe=s=>s.terminal?'送达完成（终止状态）':`${places[s.position]}，${s.carrying?'携书':'未携书'}`;
 return{snapshot,places,actions,initial,validate,reason,available,transition,episode,step,policy,rollout,describe};
});
