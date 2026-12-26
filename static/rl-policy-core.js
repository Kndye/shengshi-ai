'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.RLPolicyCore=c;})(typeof window==='undefined'?globalThis:window,()=>{
 const snapshot=x=>JSON.parse(JSON.stringify(x)),states=['corner','hall'],labels=['就近转交','走到前厅','柜台送达','自助点转交'];
 const valid=s=>s==='corner'?[0,1]:s==='hall'?[2,3]:s==='terminal'?[]:(()=>{throw Error('未知状态');})();
 const initialScores=()=>({corner:[0,0,0,0],hall:[0,0,0,0]});
 function probabilities(z,s){const ids=valid(s);if(!ids.length)throw Error('终点没有动作概率');if(!ids.every(a=>Number.isFinite(z[s][a])))throw Error('有效动作分数须是有限数');const m=Math.max(...ids.map(a=>z[s][a])),weights=ids.map(a=>Math.exp(z[s][a]-m)),sum=weights.reduce((a,b)=>a+b,0);return labels.map((_,a)=>ids.includes(a)?weights[ids.indexOf(a)]/sum:0);}
 function draw(z,s,u){if(!(u>=0&&u<1))throw Error('抽样数须在[0,1)');const p=probabilities(z,s),ids=valid(s);let cumulative=0,a=ids.at(-1);for(const id of ids){cumulative+=p[id];if(u<cumulative){a=id;break;}}return{s,a,p,u};}
 function transition(s,a){if(!valid(s).includes(a))throw Error('动作在当前状态无效');if(s==='corner'&&a===1)return{s,a,r:-.2,next:'hall',done:false};return{s,a,r:a===0?2:a===2?5:1,next:'terminal',done:true};}
 function random(e){e.rng=(Math.imul(1664525,e.rng)+1013904223)>>>0;return e.rng/4294967296;}
 function returns(steps,gamma=.9){if(!steps.length||!steps.at(-1).done)throw Error('先完成本趟送书，再算后续回报');let g=0;const out=steps.map(()=>0);for(let t=steps.length-1;t>=0;t--){g=steps[t].r+gamma*g;out[t]=g;}return out;}
 function gradient(old,steps,gamma=.9){const gs=returns(steps,gamma),grad=initialScores();let loss=0;const rows=steps.map((t,i)=>{const p=probabilities(old,t.s),weight=gamma**i,g=gs[i],row=labels.map((_,a)=>valid(t.s).includes(a)?weight*g*(p[a]-(a===t.a?1:0)):0);for(let a=0;a<4;a++)grad[t.s][a]+=row[a];const logp=old[t.s][t.a]-Math.max(...valid(t.s).map(a=>old[t.s][a]))-Math.log(valid(t.s).reduce((sum,a)=>sum+Math.exp(old[t.s][a]-Math.max(...valid(t.s).map(b=>old[t.s][b]))),0));loss-=weight*g*logp;return{t:i,...t,p,G:g,weight,grad:row};});return{returns:gs,grad,loss,rows};}
 function apply(old,grad,eta=.08){if(!(eta>0&&eta<=.2))throw Error('学习率须在(0,0.2]');return Object.fromEntries(states.map(s=>[s,old[s].map((v,a)=>v-eta*grad[s][a])]));}
 function hand(){const old=initialScores(),steps=[{...transition('corner',1),r:4.3,next:'terminal',done:true}],c=gradient(old,steps),scores=apply(old,c.grad,.1);return{old,...c,eta:.1,scores,after:probabilities(scores,'corner')};}
 const initial=(total=60)=>{if(![20,60,180].includes(total))throw Error('轮次无效');return{scores:initialScores(),total,completed:0,rng:1601,gamma:.9,eta:.08,phase:'ready',pending:null,history:[],events:[],test:null};};
 function advance(e){if(e.completed===e.total&&e.phase==='apply')return false;if(e.phase==='ready'||e.phase==='apply'){e.pending={episode:e.completed+1,old:snapshot(e.scores),state:'corner',steps:[]};e.test=null;}const p=e.pending;
 if(e.phase==='ready'||e.phase==='apply'||e.phase==='feedback'&&!p.steps.at(-1).done){p.selected=draw(p.old,p.state,random(e));e.phase='draw';}
 else if(e.phase==='draw'){const t=transition(p.selected.s,p.selected.a);p.steps.push({...t,...snapshot(p.selected)});p.state=t.next;e.phase='feedback';}
 else if(e.phase==='feedback'){p.returns=returns(p.steps,e.gamma);e.phase='returns';}
 else if(e.phase==='returns'){Object.assign(p,gradient(p.old,p.steps,e.gamma));e.phase='gradient';}
 else if(e.phase==='gradient'){p.new=apply(p.old,p.grad,e.eta);e.scores=snapshot(p.new);e.completed++;e.phase='apply';e.history.push(snapshot(p));}
 e.events.push({phase:e.phase,episode:p.episode,completed:e.completed});return true;}
 function evaluate(e,count=100){if(e.completed!==e.total||e.phase!=='apply')throw Error('先完成当前训练轮次');const scores=snapshot(e.scores),testRng={rng:161001},runs=[];for(let i=0;i<count;i++){let s='corner',path=[];while(s!=='terminal'){const picked=draw(scores,s,random(testRng)),t=transition(s,picked.a);path.push({...t,...picked});s=t.next;}runs.push({steps:path,return:returns(path,e.gamma)[0]});}e.test={sourceEpisodes:e.completed,scores,learning:false,sampling:true,seed:161001,count,runs,average:runs.reduce((sum,r)=>sum+r.return,0)/count,near:runs.filter(r=>r.steps[0].a===0).length,counter:runs.filter(r=>r.steps.at(-1).a===2).length,locker:runs.filter(r=>r.steps.at(-1).a===3).length};return snapshot(e.test);}
 return{snapshot,states,labels,valid,initialScores,probabilities,draw,transition,returns,gradient,apply,hand,initial,advance,evaluate};
});
