'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.RLBellmanCore=c;})(typeof window==='undefined'?globalThis:window,()=>{
 const snapshot=x=>JSON.parse(JSON.stringify(x)),gamma=.9,states=Object.freeze(['start','corner','hall']),labels=Object.freeze({start:'出发点',corner:'校园路口',hall:'图书馆前厅',terminal:'完成 · 终止'});
 const model=Object.freeze({start:Object.freeze([Object.freeze({probability:1,action:'走到路口',reward:-.2,next:'corner'})]),corner:Object.freeze([Object.freeze({probability:.5,action:'就近转交',reward:2,next:'terminal'}),Object.freeze({probability:.5,action:'走到前厅',reward:-.2,next:'hall'})]),hall:Object.freeze([Object.freeze({probability:1,action:'柜台送达',reward:5,next:'terminal'})]),terminal:Object.freeze([])});
 const zero=()=>({start:0,corner:0,hall:0,terminal:0});
 function validate(values){if(!values||![...states,'terminal'].every(s=>Number.isFinite(values[s]))||values.terminal!==0)throw Error('价值表须含有限数，终止状态固定为0');}
 function calculation(state,old){validate(old);if(!states.includes(state))throw Error('请选择一个普通状态计算');const terms=model[state].map(t=>({...t,nextValue:old[t.next],actionValue:t.reward+gamma*old[t.next],contribution:t.probability*(t.reward+gamma*old[t.next])}));return{state,old:snapshot(old),terms,value:terms.reduce((sum,t)=>sum+t.contribution,0)};}
 function sweep(old){validate(old);const next={...old};for(const state of states)next[state]=calculation(state,old).value;return next;}
 function initial(){return{round:0,values:zero(),old:zero(),pending:{},stage:0,calculations:[],history:[{round:0,values:zero(),old:null,calculations:[]}],events:[]};}
 function advance(e){if(e.round>=3)return false;if(e.stage===4){e.stage=0;e.old=snapshot(e.values);e.pending={};e.calculations=[];}if(e.stage<3){const row=calculation(states[e.stage],e.old);e.pending[row.state]=row.value;e.calculations.push(row);e.stage++;e.events.push({type:'calculate',round:e.round+1,...snapshot(row)});}else{e.values={...e.pending,terminal:0};e.round++;e.stage=4;const row={round:e.round,old:snapshot(e.old),values:snapshot(e.values),calculations:snapshot(e.calculations)};e.history.push(row);e.events.push({type:'publish',...snapshot(row)});}return true;}
 function paths(){return[{name:'就近转交路线',probability:.5,rewards:[-.2,2]},{name:'前厅柜台路线',probability:.5,rewards:[-.2,-.2,5]}].map(p=>({...p,return:p.rewards.reduce((sum,r,i)=>sum+gamma**i*r,0)}));}
 function exact(){const hall=5,corner=.5*2+.5*(-.2+gamma*hall);return{start:paths().reduce((sum,p)=>sum+p.probability*p.return,0),corner,hall,terminal:0};}
 return{snapshot,gamma,states,labels,model,zero,validate,calculation,sweep,initial,advance,paths,exact};
});
