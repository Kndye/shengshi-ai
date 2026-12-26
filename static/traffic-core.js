(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TrafficCore=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const DURATION=180,MIN_GREEN=8,MAX_GREEN=36,YELLOW=2,ALL_RED=1,DECISION=4;
  const SCENARIOS=[{id:'balanced',name:'均匀车流',description:'南北、东西来车数量接近。'},{id:'rush',name:'上学高峰',description:'南北方向持续来车较多。'},{id:'changing',name:'突然变化',description:'前90秒南北车多，后90秒东西车多。'}];
  class Random{constructor(seed=1){this.state=seed>>>0;}next(){this.state=(Math.imul(1664525,this.state)+1013904223)>>>0;return(this.state+.5)/4294967296;}}
  function makePlan(scenario='balanced',seed=1){
    if(!SCENARIOS.some(item=>item.id===scenario))throw Error('未知车流');
    const rng=new Random(seed),rows=[];
    for(let t=0;t<DURATION;t++){
      const peak=scenario==='rush'||scenario==='changing'&&t<90,reverse=scenario==='changing'&&t>=90;
      const rates=peak?[.62,.62,.16,.16]:reverse?[.16,.16,.62,.62]:[.34,.34,.34,.34];
      rows.push(rates.map(rate=>rng.next()<rate?1:0));
    }
    return{scenario,seed,rows};
  }
  class Simulation{
    constructor(plan){this.plan=plan;this.t=0;this.queues=[[],[],[],[]];this.phase='green';this.green=0;this.age=0;this.transition=0;this.target=1;this.arrived=0;this.passed=0;this.cost=0;this.maxWait=0;this.switched=0;this.departed=[];this.lastCost=0;this.lastEvent='南北先亮绿灯。';this.done=false;this.serial=0;}
    groups(){return[this.queues[0].length+this.queues[1].length,this.queues[2].length+this.queues[3].length];}
    oldest(){return[Math.max(0,...this.queues[0].map(c=>c.wait),...this.queues[1].map(c=>c.wait)),Math.max(0,...this.queues[2].map(c=>c.wait),...this.queues[3].map(c=>c.wait))];}
    request(target){
      if(this.done)return'本轮已结束，请重新开始。';
      if(this.phase!=='green')return'正在安全过渡，请等绿灯亮起。';
      if(target===this.green)return'这个方向已经是绿灯。';
      if(this.age<MIN_GREEN)return'绿灯至少保持8秒，还需'+(MIN_GREEN-this.age)+'秒。';
      this.phase='yellow';this.transition=YELLOW;this.target=target;this.switched++;this.lastEvent=(this.green===0?'南北':'东西')+'黄灯2秒，随后全红1秒，再切换。';return'';
    }
    tick(){
      if(this.done)return this.metrics();
      this.departed=[];
      // Every queued vehicle is kept; rendering may abbreviate a long queue.
      this.plan.rows[this.t].forEach((count,side)=>{for(let i=0;i<count;i++){this.queues[side].push({id:++this.serial,side,wait:0});this.arrived++;}});
      if(this.phase==='green'&&this.age>=MAX_GREEN&&this.groups()[1-this.green]>0){this.request(1-this.green);this.lastEvent='另一方向仍有车辆：达到36秒绿灯上限，自动安全切换。';}
      if(this.phase==='green'){
        for(const side of this.green===0?[0,1]:[2,3]){const car=this.queues[side].shift();if(car){this.departed.push(car);this.passed++;}}
        this.age++;
      }else{
        this.transition--;
        if(this.transition===0){if(this.phase==='yellow'){this.phase='red';this.transition=ALL_RED;this.lastEvent='全红1秒，所有方向等待。';}else{this.phase='green';this.green=this.target;this.age=0;this.lastEvent=(this.green===0?'南北':'东西')+'绿灯亮起。';}}
      }
      this.lastCost=this.groups().reduce((a,b)=>a+b,0);this.cost+=this.lastCost;
      for(const queue of this.queues)for(const car of queue){car.wait++;this.maxWait=Math.max(this.maxWait,car.wait);}
      this.t++;this.done=this.t>=DURATION;return this.metrics();
    }
    metrics(){return{time:this.t,arrived:this.arrived,passed:this.passed,queued:this.groups().reduce((a,b)=>a+b,0),average:this.arrived?this.cost/this.arrived:0,totalWait:this.cost,maxWait:this.maxWait,switches:this.switched,reward:-this.cost};}
  }
  const queueBin=n=>n===0?0:n<=3?1:n<=7?2:3,waitBin=n=>n<10?0:n<25?1:2;
  function stateKey(sim){const q=sim.groups(),w=sim.oldest();return[q.map(queueBin).join(','),w.map(waitBin).join(','),sim.green,sim.age<20?0:1].join('|');}
  function decisionReady(sim){return!sim.done&&sim.phase==='green'&&sim.age>=MIN_GREEN&&(sim.age-MIN_GREEN)%DECISION===0;}
  function actions(sim){return sim.age>=MAX_GREEN&&sim.groups()[1-sim.green]>0?[1]:[0,1];}
  function values(q,key){return q[key]||[0,0];}
  function choose(q,sim,rng=null,epsilon=0){const allowed=actions(sim);if(rng&&rng.next()<epsilon)return allowed[Math.floor(rng.next()*allowed.length)];const row=values(q,stateKey(sim));return allowed.reduce((best,action)=>row[action]>row[best]?action:best,allowed[0]);}
  function act(sim,action){if(action===1)sim.request(1-sim.green);}
  function policyTick(sim,q){if(decisionReady(sim))act(sim,choose(q,sim));return sim.tick();}
  function fixedTick(sim,greenSeconds=16){if(sim.phase==='green'&&sim.age>=greenSeconds)sim.request(1-sim.green);return sim.tick();}
  function copyQ(q){return Object.fromEntries(Object.entries(q).map(([key,row])=>[key,row.slice()]));}
  class Trainer{
    constructor(seed=31){this.random=new Random(seed);this.q={};this.episodes=0;this.history=[];this.sim=null;this.pending=null;this.lastChoice='等待绿灯达到8秒，随后每4秒作一次决定。';this.updates=0;}
    update(next=null){
      if(!this.pending)return;const p=this.pending,row=this.q[p.key]||(this.q[p.key]=[0,0]);
      const future=next?Math.max(...actions(next).map(action=>values(this.q,stateKey(next))[action])):0;
      row[p.action]+=.15*(p.reward+.95*future-row[p.action]);this.updates++;this.pending=null;
    }
    tick(){
      if(!this.sim||this.sim.done){this.sim=new Simulation(makePlan(SCENARIOS[this.episodes%3].id,20000+this.episodes));this.pending=null;this.lastChoice='第'+(this.episodes+1)+'轮开始，'+SCENARIOS[this.episodes%3].name+'；先保持南北绿灯8秒，再开始选择行动。';}
      if(decisionReady(this.sim)){
        this.update(this.sim);const action=choose(this.q,this.sim,this.random,Math.max(.06,.3*(1-this.episodes/400)));
        this.pending={key:stateKey(this.sim),action,reward:0};this.lastChoice='观察南北'+this.sim.groups()[0]+'辆、东西'+this.sim.groups()[1]+'辆 → '+(action?'申请切换方向':'继续当前绿灯')+'。';act(this.sim,action);
      }
      const metrics=this.sim.tick();if(this.pending)this.pending.reward-=this.sim.lastCost;
      if(this.sim.done){this.update();this.episodes++;this.history.push({...metrics,episode:this.episodes,scenario:this.sim.plan.scenario});}
      return metrics;
    }
  }
  function evaluate(q,scenario='balanced',seed=701,fixed=16){const plan=makePlan(scenario,seed),ai=new Simulation(plan),baseline=new Simulation(plan);while(!ai.done)policyTick(ai,q);while(!baseline.done)fixedTick(baseline,fixed);return{ai:ai.metrics(),fixed:baseline.metrics()};}
  return{DURATION,MIN_GREEN,MAX_GREEN,YELLOW,ALL_RED,DECISION,SCENARIOS,Random,makePlan,Simulation,stateKey,decisionReady,choose,policyTick,fixedTick,copyQ,Trainer,evaluate};
});
