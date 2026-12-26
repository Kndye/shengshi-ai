'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.RLValueCore=c;})(typeof window==='undefined'?globalThis:window,()=>{
 const snapshot=x=>JSON.parse(JSON.stringify(x)),gamma=.9;
 const rules=Object.freeze({corner:Object.freeze({near:Object.freeze({reward:2,next:'terminal',name:'就近转交'}),hall:Object.freeze({reward:-.2,next:'hall',name:'走到前厅'})}),hall:Object.freeze({counter:Object.freeze({reward:5,next:'terminal',name:'柜台送达'}),locker:Object.freeze({reward:1,next:'terminal',name:'自助点转交'})}),terminal:Object.freeze({})});
 function validate(p,hall){if(!Number.isFinite(p)||p<0||p>1)throw Error('走到前厅的概率须在0到1之间');if(!['counter','locker'].includes(hall))throw Error('请选择柜台送达或自助点转交');}
 function evaluate(p=.5,hall='counter'){validate(p,hall);const hallQ={counter:5,locker:1},hallV=hallQ[hall],cornerQ={near:2,hall:-.2+gamma*hallV};return{p,hall,gamma,terminalV:0,hallQ,hallV,cornerQ,cornerV:(1-p)*cornerQ.near+p*cornerQ.hall,contributions:{near:(1-p)*cornerQ.near,hall:p*cornerQ.hall}};}
 function transition(state,action){const rule=rules[state]?.[action];if(!rule)throw Error('该状态没有这个可执行动作');return{state,action,reward:rule.reward,next:rule.next,terminated:rule.next==='terminal'};}
 function trajectory(first='hall',hall='counter'){validate(.5,hall);if(!['near','hall'].includes(first))throw Error('请选择路口允许的动作');const rows=[transition('corner',first)];if(!rows[0].terminated)rows.push(transition('hall',hall));return rows;}
 function discounted(rows){return rows.reduce((sum,row,i)=>sum+gamma**i*row.reward,0);}
 return{snapshot,gamma,rules,validate,evaluate,transition,trajectory,discounted};
});
