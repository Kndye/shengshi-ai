(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BalanceCore=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const DT=.02,LIMIT=2.4,ANGLE_LIMIT=Math.PI/9,MAX_STEPS=1000,PARAMETERS=25,POPULATION=12;
  const TRAIN_STARTS=[[-.2,0,.035,0],[.2,0,-.035,0],[0,.08,.018,-.04],[0,-.08,-.018,.04]];
  const TEST_STARTS=[[0,0,.045,0],[.1,-.06,-.04,.02],[-.15,.04,.025,-.03],[.25,0,-.06,0],[-.25,0,.06,0]];
  class Random{
    constructor(seed=2026){this.state=seed>>>0;}
    next(){this.state=(Math.imul(1664525,this.state)+1013904223)>>>0;return (this.state+.5)/4294967296;}
    normal(){return Math.sqrt(-2*Math.log(this.next()))*Math.cos(2*Math.PI*this.next());}
  }
  function initial(values=TEST_STARTS[0]){return {x:values[0],v:values[1],angle:values[2],omega:values[3],steps:0,done:false,reason:''};}
  function step(state,action){
    if(![-1,0,1].includes(action))throw Error('行动必须是向左、松开或向右。');
    if(state.done)return {...state};
    const force=action*10,c=Math.cos(state.angle),s=Math.sin(state.angle),mass=1.1,polemassLength=.06,length=.6;
    const temp=(force+polemassLength*state.omega*state.omega*s)/mass;
    const angular=(9.8*s-c*temp)/(length*(4/3-.1*c*c/mass));
    const acceleration=temp-polemassLength*angular*c/mass;
    // Semi-implicit Euler: the picture and the policy use the same physical state.
    const v=state.v+DT*acceleration,omega=state.omega+DT*angular;
    const next={x:state.x+DT*v,v,angle:state.angle+DT*omega,omega,steps:state.steps+1,done:false,reason:''};
    if(Math.abs(next.x)>LIMIT)next.reason='越过轨道边界';
    else if(Math.abs(next.angle)>ANGLE_LIMIT)next.reason='杆倾斜超过20°';
    else if(next.steps>=MAX_STEPS)next.reason='完成20秒挑战';
    next.done=Boolean(next.reason);return next;
  }
  function observe(state){return [state.x/LIMIT,state.v/3,state.angle/ANGLE_LIMIT,state.omega/3].map(value=>Math.max(-3,Math.min(3,value)));}
  function network(weights,state){
    const input=observe(state),hidden=[];
    for(let h=0;h<4;h++){let sum=weights[h*5+4];for(let i=0;i<4;i++)sum+=weights[h*5+i]*input[i];hidden.push(Math.tanh(sum));}
    let output=weights[24];for(let h=0;h<4;h++)output+=weights[20+h]*hidden[h];
    return {input,hidden,output,action:output>=0?1:-1};
  }
  function rollout(weights,values=TEST_STARTS[0],push=null){
    let state=initial(values);const events=[];
    while(!state.done){if(push&&state.steps===push.at){state={...state,omega:state.omega+push.amount};events.push(state.steps);}state=step(state,network(weights,state).action);}
    return {seconds:state.steps*DT,reward:state.steps,success:state.steps===MAX_STEPS&&state.reason==='完成20秒挑战',reason:state.reason,state,events};
  }
  function evaluate(weights){const rows=TEST_STARTS.map(values=>rollout(weights,values));return {mean:rows.reduce((sum,row)=>sum+row.seconds,0)/rows.length,successes:rows.filter(row=>row.success).length,rows};}
  function score(weights){return TRAIN_STARTS.reduce((sum,start)=>sum+rollout(weights,start).reward,0)/TRAIN_STARTS.length;}
  class Trainer{
    constructor(seed=2026){
      this.random=new Random(seed);this.mean=Array(PARAMETERS).fill(0);this.spread=Array(PARAMETERS).fill(.8);
      this.initial=Array.from({length:PARAMETERS},()=>this.random.normal()*.5);this.best=this.initial.slice();this.bestScore=score(this.best);
      this.attempts=0;this.generation=0;this.population=[];this.history=[];
    }
    attempt(){
      const weights=this.population.length===0?this.best.slice():this.mean.map((mean,i)=>mean+this.spread[i]*this.random.normal());
      const value=score(weights);this.population.push({weights,score:value});this.attempts++;
      if(value>this.bestScore){this.bestScore=value;this.best=weights.slice();}
      this.history.push({attempt:this.attempts,seconds:value*DT,best:this.bestScore*DT});
      if(this.population.length===POPULATION){
        const elite=this.population.slice().sort((a,b)=>b.score-a.score).slice(0,3);
        for(let i=0;i<PARAMETERS;i++){
          const mean=elite.reduce((sum,item)=>sum+item.weights[i],0)/elite.length;
          const deviation=Math.sqrt(elite.reduce((sum,item)=>sum+(item.weights[i]-mean)**2,0)/elite.length);
          this.mean[i]=.25*this.mean[i]+.75*mean;this.spread[i]=Math.max(.08,.25*this.spread[i]+.75*deviation);
        }
        this.generation++;this.population=[];
      }
      return this.history.at(-1);
    }
  }
  return {DT,LIMIT,ANGLE_LIMIT,MAX_STEPS,PARAMETERS,POPULATION,TRAIN_STARTS,TEST_STARTS,Random,initial,step,observe,network,rollout,evaluate,Trainer};
});
