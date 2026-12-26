(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./maze-core.js'):root.MazeCore);if(typeof module==='object'&&module.exports)module.exports=api;else root.CourseElevenCore=api;})(typeof window!=='undefined'?window:globalThis,function(M){
 'use strict';
 const copy=x=>JSON.parse(JSON.stringify(x)),seed=20261115;
 const rows={campus:['#######','#....G#','#.##..#','#...#.#','#.#...#','#S....#','#######'],mud:['#######','#######','#.....#','#SMMMG#','#######','#######','#######'],demo:['#######','#######','#######','#S.G###','#######','#######','#######']};
 function map(kind='campus'){if(!rows[kind])throw Error('地图不存在');return M.mapFromRows(rows[kind],{campus:'校园送书路线',mud:'近路与干净路',demo:'三格学习小路'}[kind]);}
 function options(value={}){const c={epsilon:.4,episodes:60,alpha:.5,gamma:.9,mudReward:-6,...value};if(![.1,.4,.8].includes(c.epsilon)||![20,60,180].includes(c.episodes)||![.25,.5,1].includes(c.alpha)||![0,.9,.99].includes(c.gamma)||![-1,-6].includes(c.mudReward))throw Error('请选择课堂提供的参数');return{...c,stepReward:-1,wallReward:-2,goalReward:10,maxSteps:100};}
 function settings(kind='campus'){return kind==='mud'?{epsilon:.4,episodes:180,alpha:.5,gamma:.9,mudReward:-1}:{epsilon:.4,episodes:60,alpha:.5,gamma:.9,mudReward:-6};}
 function key(kind,c){return[kind,c.epsilon,c.episodes,c.alpha,c.gamma,c.mudReward].join('|');}
 function session(kind,c){return{kind,config:options(c),learner:new M.Learner(map(kind),options(c),seed).snapshot(),tested:null};}
 function train(s,count=1,wholeRounds=false){const learner=M.Learner.restore(s.learner);let last=null;for(let i=0;i<count;i++){if(wholeRounds){const round=learner.trace.length;while(learner.trace.length===round){const item=learner.step();if(!item)break;last=item;}}else{const item=learner.step();if(!item)break;last=item;}if(learner.trace.length>=learner.config.episodes)break;}s.learner=learner.snapshot();if(last)s.tested=null;return last;}
 function evaluate(saved){const learner=M.Learner.restore(saved.learner),reference=options({...settings(saved.kind),mudReward:-6});return learner.evaluate(map(saved.kind),reference);}
 function snapshot(s,id){if(!s.learner.trace.length||s.learner.episode)throw Error('请完成当前一轮后再保存');return{id,kind:s.kind,config:copy(s.config),rounds:s.learner.trace.length,learner:copy(s.learner),fingerprint:JSON.stringify([s.kind,s.config,s.learner.q,s.learner.trace.length])};}
 function initialPlay(){return{position:map().start,path:[map().start],items:[],reward:0,done:false};}
 function play(p,action){if(p.done||p.items.length>=100)return false;const item=M.transition(map(),p.position,action,options());p.position=item.to;p.path.push(item.to);p.items.push(item);p.reward+=item.reward;p.done=item.done;return item;}
 function demo(){return{index:0,phase:0,learner:new M.Learner(map('demo'),options(),seed).snapshot(),item:null,guess:'',reason:'',answer:null,history:[]};}
 function demoReveal(d){if(d.phase!==0)return;const learner=M.Learner.restore(d.learner),from=d.index===1?23:22,item=M.transition(learner.map,from,1,learner.config);d.item={...item,old:learner.q[from][1]};d.phase=1;}
 function demoTarget(d){if(d.phase!==1)return;const learner=M.Learner.restore(d.learner),future=d.item.done?0:Math.max(...learner.q[d.item.to]);d.item.future=future;d.item.target=d.item.reward+learner.config.gamma*future;d.phase=2;}
 function demoUpdate(d){if(d.phase!==2)return;const learner=M.Learner.restore(d.learner),result=learner.update(d.item);d.learner=learner.snapshot();d.item=result;d.answer={guess:Number(d.guess),correct:Math.abs(Number(d.guess)-result.value)<1e-8};d.history.push(copy(result));d.phase=3;}
 function demoNext(d){if(d.phase!==3||d.index>=2)return;d.index++;d.phase=0;d.item=null;d.guess='';d.reason='';d.answer=null;}
 function recent(s){return M.recent(s.learner.trace);}
 function fresh(){return{step:0,name:'',play:initialPlay(),demo:demo(),config:{campus:settings(),mud:settings('mud')},sessions:{},saved:[],serial:0,results:{},group:'campus',selected:{campus:map().start,mud:map('mud').start},notes:{opening:'',explore:'',reward:''},noteSaved:{},final:{update:'',explore:'',reward:''},submitted:false,details:{},replay:null};}
 return{M,copy,seed,map,options,settings,key,session,train,evaluate,snapshot,initialPlay,play,demo,demoReveal,demoTarget,demoUpdate,demoNext,recent,fresh};
});
