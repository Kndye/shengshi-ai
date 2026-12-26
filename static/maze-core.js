(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MazeCore=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const SIZE=7,ACTIONS=[{name:'向上',symbol:'↑',dx:0,dy:-1},{name:'向右',symbol:'→',dx:1,dy:0},{name:'向下',symbol:'↓',dx:0,dy:1},{name:'向左',symbol:'←',dx:-1,dy:0}];
  const DEFAULTS={alpha:.25,gamma:.95,epsilon:.3,stepReward:-.2,wallReward:-2,mudReward:-4,goalReward:20,maxSteps:100,episodes:300};
  const PRESETS=[
    {name:'入门 · 绕过花坛',rows:['......G','.##.##.','....#..','##.....','...##..','.#.....','S..MM..']},
    {name:'挑战 · 近路有泥地',rows:['.......','.......','.......','S..MMMG','.......','.......','.......']},
    {name:'创作 · 空白地图',rows:['......G','.......','.......','.......','.......','.......','S......']}
  ];
  function mapFromRows(rows,name='我的迷宫'){
    if(!Array.isArray(rows)||rows.length!==SIZE||rows.some(row=>typeof row!=='string'||row.length!==SIZE||/[^.#MSG]/.test(row)))throw Error('地图需要7行7列。');
    const flat=rows.join('');if([...flat].filter(v=>v==='S').length!==1||[...flat].filter(v=>v==='G').length!==1)throw Error('请设置一个起点和一个终点。');
    return {name,start:flat.indexOf('S'),goal:flat.indexOf('G'),cells:[...flat].map(v=>v==='#'?'wall':v==='M'?'mud':'road')};
  }
  function preset(index=0){const value=PRESETS[index];if(!value)throw Error('地图不存在。');return mapFromRows(value.rows,value.name);}
  function cloneMap(map){validateMap(map);return {name:map.name,start:map.start,goal:map.goal,cells:map.cells.slice()};}
  function validateMap(map){
    if(!map||!Array.isArray(map.cells)||map.cells.length!==49||map.cells.some(v=>!['road','wall','mud'].includes(v))||!Number.isInteger(map.start)||!Number.isInteger(map.goal)||map.start<0||map.start>=49||map.goal<0||map.goal>=49||map.start===map.goal||map.cells[map.start]!=='road'||map.cells[map.goal]!=='road')throw Error('起点和终点需要放在不同的道路格子上。');
  }
  function key(map){return [map.start,map.goal,...map.cells].join('|');}
  function coordinate(index){return String.fromCharCode(65+index%SIZE)+(Math.floor(index/SIZE)+1);}
  function reachable(map){
    validateMap(map);const seen=new Set([map.start]),queue=[map.start];
    for(let i=0;i<queue.length;i++){const s=queue[i];if(s===map.goal)return true;for(const a of ACTIONS){const x=s%SIZE+a.dx,y=Math.floor(s/SIZE)+a.dy,t=y*SIZE+x;if(x>=0&&x<SIZE&&y>=0&&y<SIZE&&map.cells[t]!=='wall'&&!seen.has(t)){seen.add(t);queue.push(t);}}}return false;
  }
  function transition(map,state,action,config=DEFAULTS){
    validateMap(map);if(!Number.isInteger(state)||state<0||state>=49||map.cells[state]==='wall'||!ACTIONS[action])throw Error('位置或行动无效。');
    if(state===map.goal)return {from:state,to:state,action,reward:0,done:true,kind:'goal'};
    const a=ACTIONS[action],x=state%SIZE+a.dx,y=Math.floor(state/SIZE)+a.dy,t=y*SIZE+x;
    if(x<0||x>=SIZE||y<0||y>=SIZE||map.cells[t]==='wall')return {from:state,to:state,action,reward:config.wallReward,done:false,kind:'wall'};
    const kind=t===map.goal?'goal':map.cells[t]==='mud'?'mud':'road';
    return {from:state,to:t,action,reward:kind==='goal'?config.goalReward:kind==='mud'?config.mudReward:config.stepReward,done:kind==='goal',kind};
  }
  function edit(map,index,tool){
    validateMap(map);if(!Number.isInteger(index)||index<0||index>=49)throw Error('请选择地图内的格子。');
    const next=cloneMap(map);next.name='我的迷宫';
    if(['wall','mud','road'].includes(tool)){if(index===map.start||index===map.goal)throw Error('请先移动起点或终点，再修改这一格。');next.cells[index]=tool;}
    else if(tool==='start'||tool==='goal'){if(index===(tool==='start'?map.goal:map.start)||map.cells[index]!=='road')throw Error('请选择一个没有起点或终点的道路格子。');next[tool]=index;}
    else throw Error('请选择画地图的工具。');
    validateMap(next);return next;
  }
  function config(value={}){
    const result={...DEFAULTS,...value};
    for(const field of Object.keys(DEFAULTS))if(!Number.isFinite(result[field]))throw Error('训练参数无效。');
    if(result.alpha<=0||result.alpha>1||result.gamma<0||result.gamma>=1||result.epsilon<0||result.epsilon>1||result.maxSteps<1||!Number.isInteger(result.maxSteps)||result.maxSteps>500||!Number.isInteger(result.episodes)||result.episodes<1||result.episodes>2000)throw Error('训练参数超出范围。');return result;
  }
  class Learner{
    constructor(map,options={},seed=2026){
      this.map=cloneMap(map);this.config=config(options);this.seed=seed>>>0;this.rng=this.seed;this.q=Array.from({length:49},()=>[0,0,0,0]);this.visits=Array(49).fill(0);this.trace=[];this.episode=null;this.last=null;this.totalSteps=0;
    }
    random(){this.rng=(Math.imul(1664525,this.rng)+1013904223)>>>0;return this.rng/4294967296;}
    choose(state){
      if(this.random()<this.config.epsilon)return {action:Math.floor(this.random()*4),source:'随机探索'};
      const values=this.q[state],best=Math.max(...values),choices=values.map((value,i)=>Math.abs(value-best)<1e-10?i:-1).filter(i=>i>=0);
      return {action:choices[Math.floor(this.random()*choices.length)],source:choices.length>1?'经验并列，随机选一个':'按已有经验选择'};
    }
    update(item){
      const old=this.q[item.from][item.action],future=item.done?0:Math.max(...this.q[item.to]),target=item.reward+this.config.gamma*future;
      const value=old+this.config.alpha*(target-old);this.q[item.from][item.action]=value;this.visits[item.from]++;
      return {...item,old,future,target,value};
    }
    step(){
      if(this.trace.length>=this.config.episodes)return null;
      if(!this.episode)this.episode={state:this.map.start,steps:0,reward:0,bumps:0,mud:0,path:[this.map.start]};
      const episode=this.episode,choice=this.choose(episode.state),item=transition(this.map,episode.state,choice.action,this.config);
      // A step limit truncates an attempt; it is not an environmental terminal state.
      const updated=this.update(item);episode.steps++;episode.reward+=item.reward;episode.bumps+=Number(item.kind==='wall');episode.mud+=Number(item.kind==='mud');episode.state=item.to;episode.path.push(item.to);this.totalSteps++;
      this.last={...updated,source:choice.source,episode:this.trace.length+1,steps:episode.steps,path:episode.path.slice(),ended:item.done||episode.steps>=this.config.maxSteps};
      if(this.last.ended){this.trace.push({episode:this.trace.length+1,steps:episode.steps,reward:episode.reward,success:item.done,bumps:episode.bumps,mud:episode.mud});this.episode=null;}
      return this.last;
    }
    greedy(state){const values=this.q[state],best=Math.max(...values);return values.findIndex(value=>Math.abs(value-best)<1e-10);}
    evaluate(environment=this.map,options=this.config){
      validateMap(environment);const settings=config(options);
      let state=environment.start,reward=0,bumps=0,mud=0;const path=[state];
      for(let i=0;i<settings.maxSteps;i++){const item=transition(environment,state,this.greedy(state),settings);state=item.to;reward+=item.reward;bumps+=Number(item.kind==='wall');mud+=Number(item.kind==='mud');path.push(state);if(item.done)return {success:true,steps:i+1,reward,bumps,mud,path};}
      return {success:false,steps:settings.maxSteps,reward,bumps,mud,path};
    }
    snapshot(){return {map:cloneMap(this.map),config:{...this.config},seed:this.seed,rng:this.rng,q:this.q.map(row=>row.slice()),visits:this.visits.slice(),trace:this.trace.map(row=>({...row})),episode:this.episode?{...this.episode,path:this.episode.path.slice()}:null,last:this.last?{...this.last,path:this.last.path.slice()}:null,totalSteps:this.totalSteps};}
    static restore(saved){
      const learner=new Learner(saved.map,saved.config,saved.seed);
      if(!Array.isArray(saved.q)||saved.q.length!==49||saved.q.some(row=>!Array.isArray(row)||row.length!==4||row.some(v=>!Number.isFinite(v))))throw Error('经验记录无效。');
      learner.rng=saved.rng;learner.q=saved.q.map(row=>row.slice());learner.visits=saved.visits.slice();learner.trace=saved.trace.map(row=>({...row}));learner.episode=saved.episode?{...saved.episode,path:saved.episode.path.slice()}:null;learner.last=saved.last?{...saved.last,path:saved.last.path.slice()}:null;learner.totalSteps=saved.totalSteps;return learner;
    }
  }
  function recent(trace,count=20){const rows=trace.slice(-count);return {count:rows.length,successes:rows.filter(row=>row.success).length,rate:rows.length?rows.filter(row=>row.success).length/rows.length:0,meanReward:rows.length?rows.reduce((sum,row)=>sum+row.reward,0)/rows.length:0};}
  return {SIZE,ACTIONS,DEFAULTS,PRESETS,preset,mapFromRows,cloneMap,key,coordinate,reachable,transition,edit,Learner,recent};
});
