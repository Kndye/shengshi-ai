'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.RLIntroCore=c;})(typeof window==='undefined'?globalThis:window,()=>{
 const snapshot=x=>JSON.parse(JSON.stringify(x)),names={short:'短路 · 经过泥地',plain:'平路 · 多走两步'},routes={short:[{x:1,y:1,kind:'road'},{x:2,y:1,kind:'mud'},{x:3,y:1,kind:'road'},{x:4,y:1,kind:'goal'}],plain:[{x:0,y:0,kind:'road'},{x:1,y:0,kind:'road'},{x:2,y:0,kind:'road'},{x:3,y:0,kind:'road'},{x:4,y:0,kind:'road'},{x:4,y:1,kind:'goal'}]};
 function rule(mud=-2){if(!Number.isFinite(mud)||mud<-3||mud>0)throw Error('泥地奖励须为−3到0');return {road:-.2,mud,goal:5};}
 function start(route='short',mud=-2){if(!routes[route])throw Error('请选择一条路线');return {route,mud:rule(mud).mud,step:0,total:0,done:false,trace:[]};}
 function advance(episode){if(episode.done)return episode;const tile=routes[episode.route][episode.step],reward=rule(episode.mud)[tile.kind];episode.total+=reward;episode.step++;episode.done=episode.step===routes[episode.route].length;episode.trace.push({...tile,step:episode.step,reward,total:episode.total});return episode;}
 function rollout(route,mud=-2){const e=start(route,mud);while(!e.done)advance(e);return e;}
 function summaries(records){return Object.keys(routes).map(route=>{const rows=records.filter(r=>r.route===route),total=rows.reduce((s,r)=>s+r.total,0);return{route,count:rows.length,total,average:rows.length?total/rows.length:null};});}
 function choose(records){const rows=summaries(records),untried=rows.find(r=>!r.count);if(untried)return{route:untried.route,reason:'先尝试还没有记录的路线',ready:false};const max=Math.max(...rows.map(r=>r.average)),best=rows.filter(r=>Math.abs(r.average-max)<1e-9);return{route:best[0].route,reason:best.length===2?'平均奖励并列，本课按固定顺序选短路':'优先选择已有平均奖励较高的路线',ready:true,tie:best.length===2};}
 function finish(records,episode,mud){if(!episode.done)throw Error('送达后才记录一次完整经历');if(episode.mud!==mud||records.some(r=>r.mud!==mud))throw Error('不同奖励规则的记录不能混合');return [...records,{...snapshot(episode),attempt:records.length+1}];}
 function compare(mud){rule(mud);const short=rollout('short',mud).total,plain=rollout('plain',mud).total,tie=Math.abs(short-plain)<1e-9;return{short,plain,tie,best:tie?'tie':short>plain?'short':'plain',threshold:-.6};}
 return {snapshot,names,routes,rule,start,advance,rollout,summaries,choose,finish,compare};
});
