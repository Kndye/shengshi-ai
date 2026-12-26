'use strict';
(() => {
  const $=id=>document.getElementById(id),root=$('mazeWorkspace'),C=window.MazeCore;
  if(!root||!C)return;
  const create=(tag,text,cls)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;};
  const svg=(tag,attrs,text)=>{const node=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [key,value] of Object.entries(attrs))node.setAttribute(key,String(value));if(text!==undefined)node.textContent=text;return node;};
  const number=(v,digits=2)=>Number(v).toFixed(digits),percent=v=>Math.round(v*100)+'%';
  const robotMarkup='<svg viewBox="0 0 64 68" aria-hidden="true"><ellipse cx="32" cy="62" rx="21" ry="4" fill="#277568" opacity=".15"/><path d="M32 7V2" stroke="#528e80" stroke-width="3"/><circle cx="32" cy="3" r="3" fill="#e5b969"/><rect x="10" y="12" width="44" height="38" rx="13" fill="#568f80"/><rect x="16" y="18" width="32" height="22" rx="8" fill="#eaf7ee"/><circle cx="25" cy="28" r="3" fill="#386f62"/><circle cx="39" cy="28" r="3" fill="#386f62"/><path d="M26 35q6 4 12 0" stroke="#77a994" stroke-width="2" fill="none"/><rect x="16" y="49" width="10" height="10" rx="4" fill="#3c6e61"/><rect x="38" y="49" width="10" height="10" rx="4" fill="#3c6e61"/><path d="M9 27H5v12m50-12h4v12" stroke="#86ad9c" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="45" r="2" fill="#e7c98b"/></svg>';
  let active=false,mode='manual',map=C.preset(0),learner=new C.Learner(map),tool='wall',selected=map.start;
  let timeout=0,frame=0,animation='',path=[map.start],manual=newManual(),saved=[],serial=0,transferId=0;
  const rewardFields=['stepReward','wallReward','mudReward','goalReward'];
  const rewardIds={stepReward:'mzStepReward',wallReward:'mzWallReward',mudReward:'mzMudReward',goalReward:'mzGoalReward'};
  const params=()=>({alpha:Number($('mzAlpha').value),gamma:Number($('mzGamma').value),epsilon:Number($('mzEpsilon').value),episodes:Number($('mzEpisodes').value),maxSteps:100,...Object.fromEntries(rewardFields.map(key=>[key,Number($(rewardIds[key]).value)]))});
  const signed=value=>(value>0?'+':'')+number(value,1);
  const pointsText=value=>value<0?'扣 '+number(-value,1)+' 分':value>0?'加 '+number(value,1)+' 分':'不加分也不扣分';
  function newManual(){return {state:map.start,steps:0,reward:0,done:false,counts:{road:0,wall:0,mud:0,goal:0}};}
  function message(text,error=false){$('mzStatus').textContent=text;$('mzStatus').dataset.error=String(error);}
  function stop(){if(timeout)clearTimeout(timeout);if(frame)cancelAnimationFrame(frame);timeout=0;frame=0;animation='';}
  function pause(){const type=animation;stop();if(type==='transfer'){$('mzTransferResult').textContent='旧方案试跑已暂停。点击试跑按钮可从当前地图起点重新开始。';message('旧方案试跑已暂停，模型经验保持不变。');}else if(type)message(type==='test'?'测试已暂停。点击“测试学到的路线”可从起点重新测试。':'已暂停。经验与进度已保留，点击相应按钮继续。');controls();}
  function at(){return path.at(-1)??map.start;}
  function resetView(){path=[map.start];selected=map.start;manual=newManual();}
  function clearTransfer(){$('mzTransferResult').hidden=true;$('mzTransferResult').textContent='';}
  function retain(){
    if(!learner.trace.length)return '';
    const snapshot=learner.snapshot(),existing=saved.find(item=>JSON.stringify(item.snapshot)===JSON.stringify(snapshot));
    if(existing){transferId=existing.id;return '';}
    const id=++serial;saved.push({id,name:'方案'+id,snapshot,test:learner.evaluate()});if(saved.length>4)saved.shift();transferId=id;
    return '已自动保留改图前的方案'+id+'，可用它试跑当前地图。';
  }
  function reset(messageText='经验已清空。试着让机器人走一步。'){
    stop();learner=new C.Learner(map,params(),2026);resetView();clearTransfer();$('mzTestResult').hidden=true;message(messageText);render();
  }
  function changeMode(value){
    if(!active)return;stop();const notice=value==='edit'?retain():'';mode=value;resetView();clearTransfer();if(mode==='learn'&&learner.episode){path=learner.episode.path.slice();selected=learner.episode.state;}message((mode==='manual'?'用方向按钮或地图内的方向键试走。你操作时不会训练AI。':mode==='edit'?'先选工具，再点击地图。可试跑旧方案，也可让AI从零学习新地图。':'先走一步，看一次行动的反馈；也可以直接开始训练。')+(notice?' '+notice:''));render();
  }
  function chooseMap(index){
    if(!active||animation)return;
    const next=C.preset(index);if(C.key(next)===C.key(map))return;
    const notice=retain();map=next;$('mzPreset').value=String(index);
    reset((mode==='manual'?'已切换地图，从0分重新试玩。可以先试走泥地，再比较绕行。':'已切换地图，当前经验从零开始；已保存方案保留。先训练，再测试这张地图的路线。')+(notice?' '+notice:''));
  }
  function renderMapChoice(){
    $('mzMapPicker').hidden=mode==='edit';
    let matched=false;
    root.querySelectorAll('[data-maze-map]').forEach(button=>{const current=C.key(map)===C.key(C.preset(Number(button.dataset.mazeMap)));button.setAttribute('aria-pressed',String(current));matched||=current;});
    $('mzCustomMapNote').hidden=matched;
    $('mzMapChoiceHint').textContent=mode==='manual'?'两张地图都能试玩。换地图从0分开始；已训练的当前方案会自动保留，最多4个。':'先选地图 → 训练 → 测试路线 → 保存方案。换地图前自动保留已训练方案，最多4个。';
    $('mzMudCompare').hidden=mode!=='learn'||C.key(map)!==C.key(C.preset(1));
    root.querySelectorAll('[data-maze-mud-reward]').forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.mazeMudReward)===Number($('mzMudReward').value))));
    $('mzMudCompareHint').textContent='当前泥地奖励 '+signed(Number($('mzMudReward').value))+'。先训练、测试并保存；再换另一种奖励重新训练，比较步数与泥地次数。改变奖励会清空当前经验。';
  }
  function renderMap(){
    const cells=$('mzMap').children;
    for(let i=0;i<49;i++){
      const cell=cells[i],start=i===map.start,goal=i===map.goal;
      cell.className='maze-cell '+map.cells[i];if(start)cell.classList.add('start');if(goal)cell.classList.add('goal');if(i===selected)cell.classList.add('selected');
      cell.replaceChildren();
      if(start||goal)cell.append(create('span',start?'起':'终','maze-marker'));
      else if(map.cells[i]==='wall')cell.append(create('span','✿','maze-garden'));
      else if(map.cells[i]==='mud')cell.append(create('span','≈','maze-mud-icon'));
      else if(mode==='learn'&&$('mzShowPolicy').checked&&learner.visits[i]>0)cell.append(create('span',C.ACTIONS[learner.greedy(i)].symbol,'maze-policy'));
      cell.setAttribute('aria-label',C.coordinate(i)+'，'+(start?'起点':goal?'终点':map.cells[i]==='wall'?'花坛，不能通过':map.cells[i]==='mud'?'泥地':'道路')+(i===at()?'，机器人当前位置':''));
      cell.setAttribute('aria-pressed',String(i===selected));
    }
    const points=path.map(index=>(index%7*100+50)+','+(Math.floor(index/7)*100+50)).join(' ');
    $('mzRoute').setAttribute('points',points);$('mzRobot').style.left=((at()%7+.5)/7*100)+'%';$('mzRobot').style.top=((Math.floor(at()/7)+.5)/7*100)+'%';
    $('mzPosition').textContent=C.coordinate(at());$('mzMapName').textContent=map.name;
    const connected=C.reachable(map);$('mzMapWarning').hidden=connected;
    $('mzMapWarning').textContent='起点与终点之间没有通路。请用“道路”工具打通，再开始训练。';
    $('mzMap').setAttribute('aria-label','7行7列迷宫，起点'+C.coordinate(map.start)+'，终点'+C.coordinate(map.goal)+'。'+(mode==='manual'?'使用方向键移动机器人。':mode==='edit'?'点击格子绘制地图。':'观察机器人尝试与学到的路线。'));
  }
  function renderExperience(){
    const panel=$('mzExperience');panel.replaceChildren();if(mode!=='manual')return;
    const settings=params(),labels={road:'普通道路',wall:'碰到花坛或边界',mud:'走进泥地',goal:'到达终点'},fields={road:'stepReward',wall:'wallReward',mud:'mudReward',goal:'goalReward'};
    panel.append(create('p','已走 '+manual.steps+' 步 · 累计奖励 '+signed(manual.reward),'maze-action-summary'));
    if(manual.steps){
      const breakdown=create('div',undefined,'maze-manual-breakdown');
      Object.entries(manual.counts).filter(([,count])=>count).forEach(([kind,count])=>breakdown.append(create('p',labels[kind]+' '+count+'次 × ('+signed(settings[fields[kind]])+') = '+signed(count*settings[fields[kind]]))));
      panel.append(breakdown);
    }
    panel.append(create('p',manual.done?'送达成功！点击“回到起点”可以再试一次，也可以切到“看 AI 学习”。':manual.steps?'累计奖励就是以上各项相加。负数表示扣分；到达终点时，还会加上终点奖励。':'从0分开始。先看上方规则，再试着用更少的步数送达。','maze-muted'));
  }
  function renderMetrics(){
    const rows=learner.trace,recent=C.recent(rows);
    $('mzEpisodesDone').textContent=String(rows.length);$('mzSuccessRate').textContent=rows.length?percent(recent.rate):'—';$('mzMeanReward').textContent=rows.length?number(recent.meanReward,1):'—';
    $('mzRecentLabel').textContent=rows.length?'最近'+recent.count+'轮训练':'训练后显示';
    $('mzProgress').style.width=Math.min(100,rows.length/learner.config.episodes*100)+'%';$('mzProgressText').textContent=rows.length+' / '+learner.config.episodes+'轮';
    $('mzEpsilonValue').textContent=percent(Number($('mzEpsilon').value));$('mzEpsilonNote').textContent='每次行动有'+percent(Number($('mzEpsilon').value))+'的机会随机试一个方向，其余按当前经验选择。';
  }
  function renderChart(){
    const box=$('mzChart');box.replaceChildren();const rows=learner.trace;
    if(!rows.length){box.append(svg('text',{x:24,y:60},'训练后，在这里观察奖励与成功率的变化。'));return;}
    const average=rows.map((row,i)=>C.recent(rows.slice(Math.max(0,i-19),i+1))),min=Math.min(0,...average.map(row=>row.meanReward)),max=Math.max(1,...average.map(row=>row.meanReward));
    const x=i=>44+i/Math.max(1,rows.length-1)*470,y=value=>142-(value-min)/(max-min)*102;
    box.append(svg('line',{x1:44,y1:142,x2:514,y2:142,stroke:'#e1e9e5'}),svg('text',{x:44,y:18},'紫：最近最多20轮平均奖励'),svg('text',{x:315,y:18},'绿：相同窗口成功率'));
    box.append(svg('text',{x:37,y:44,'text-anchor':'end'},number(max,0)),svg('text',{x:37,y:145,'text-anchor':'end'},number(min,0)),svg('text',{x:522,y:44},'100%'),svg('text',{x:522,y:145},'0%'));
    box.append(svg('polyline',{points:average.map((row,i)=>x(i)+','+y(row.meanReward)).join(' '),fill:'none',stroke:'#a085b6','stroke-width':2}),svg('polyline',{points:average.map((row,i)=>x(i)+','+(142-row.rate*102)).join(' '),fill:'none',stroke:'#649e89','stroke-width':2}));
    box.append(svg('text',{x:44,y:165},'第1轮'),svg('text',{x:514,y:165,'text-anchor':'end'},'第'+rows.length+'轮'));
  }
  function renderHistory(){
    $('mzHistory').hidden=mode!=='learn'||saved.length===0;const body=$('mzHistoryBody');body.replaceChildren();
    saved.slice().reverse().forEach(item=>{
      const row=create('tr');[item.name,item.snapshot.map.name,item.snapshot.trace.length+'轮',percent(item.snapshot.config.epsilon),number(item.snapshot.config.mudReward,1),item.test.success?item.test.steps+'步 / 泥地'+item.test.mud+'次':'100步内未到终点'].forEach(text=>row.append(create('td',text)));
      const action=create('td'),button=create('button','查看方案','maze-text-button');button.type='button';button.dataset.mazeRestore=String(item.id);button.disabled=!active||Boolean(animation);action.append(button);row.append(action);body.append(row);
    });
  }
  function renderTransfer(){
    const select=$('mzTransferSource');select.replaceChildren();
    if(!saved.length){const option=create('option','还没有已训练的方案');option.value='';select.append(option);}
    else{
      if(!saved.some(item=>item.id===transferId))transferId=saved.at(-1).id;
      saved.slice().reverse().forEach(item=>{const option=create('option',item.name+' · '+item.snapshot.map.name+' · '+item.snapshot.trace.length+'轮');option.value=String(item.id);select.append(option);});
      select.value=String(transferId);
    }
    $('mzTransferHint').textContent=saved.length?'选旧方案 → 点击试跑 → 看它在当前地图能否送达。试跑按当前地图和奖励计分，不更新经验；原方案的地图保持原样。':'先到“看 AI 学习”完成至少1轮训练，再来设计迷宫。进入设计时会自动保留已训练方案。';
  }
  function controls(){
    const locked=Boolean(animation),finished=learner.trace.length>=learner.config.episodes,blocked=!C.reachable(map);
    root.querySelectorAll('button,input,select').forEach(node=>node.disabled=!active||locked);
    root.querySelectorAll('[data-maze-mode]').forEach(node=>{node.disabled=!active;node.setAttribute('aria-pressed',String(node.dataset.mazeMode===mode));});
    root.querySelectorAll('[data-maze-tool]').forEach(node=>node.setAttribute('aria-pressed',String(node.dataset.mazeTool===tool)));
    $('mzPause').hidden=!locked;$('mzPause').disabled=!active||!locked;
    for(const id of ['mzStep','mzWatch','mzTrain'])$(id).disabled=!active||mode!=='learn'||locked||finished||blocked;
    $('mzTest').disabled=!active||mode!=='learn'||locked||learner.trace.length===0;$('mzSave').disabled=!active||mode!=='learn'||locked||learner.trace.length===0;
    $('mzActionHint').textContent=learner.trace.length?'测试只按当前经验走，不随机探索，也不更新经验。保存方案便于换地图或改奖励后比较。清空会从零学习，保存的方案保留。':'至少完成1轮训练后，可以测试和保存。清空当前经验会从零学习，保存的方案保留。';
    for(const id of ['mzDesignPlay','mzDesignLearn'])$(id).disabled=!active||locked||blocked;
    $('mzTransferSource').disabled=!active||locked||!saved.length;
    $('mzTransferTest').disabled=!active||mode!=='edit'||locked||blocked||!saved.length;
    $('mzDesignHint').textContent=blocked?'起点和终点还没有通路。先用“道路”工具连通，再试玩或训练。':'先自己找一条路；再让AI训练、测试，看看它能否送达。地图会跟着你进入下一步。';
    $('mzTrain').textContent=finished?'本次训练已完成':learner.trace.length?'继续训练到 '+learner.config.episodes+'轮':'开始训练 '+learner.config.episodes+'轮';
    $('mzMap').querySelectorAll('button').forEach(node=>node.disabled=!active||locked);
    root.querySelectorAll('[data-maze-move]').forEach(node=>node.disabled=!active||locked||manual.done);
  }
  function render(){
    root.dataset.mode=mode;
    root.querySelectorAll('[data-maze-panel]').forEach(node=>node.hidden=node.dataset.mazePanel!==mode);
    $('mzCoachTitle').textContent=mode==='manual'?'你会怎样送达包裹？':mode==='edit'?'设计自己的校园路线':'让机器人从试错中学会送货';
    $('mzCoachText').textContent=mode==='manual'?'用方向按钮或在地图内按方向键移动。先感受奖励，再交给AI试试。':mode==='edit'?'放置花坛和泥地，也可以移动起点与终点。已训练方案自动保留，可用旧经验试跑，也可从零学习新路线。':'先点“走一步，看反馈”，再观察一轮尝试。熟悉后，开始训练并测试学到的路线。';
    $('mzRewards').hidden=mode==='manual';$('mzExperienceCard').hidden=mode!=='manual';
    $('mzShowPolicy').closest('label').hidden=mode!=='learn';root.querySelector('.maze-policy-note').hidden=mode!=='learn';
    root.querySelector('.maze-map-caption').textContent=mode==='manual'?'从绿色起点出发，把包裹送到金色终点。花坛不能通过，泥地可以通过但会扣分。列 A–G 从左到右，行 1–7 从上到下。':'列 A–G 从左到右，行 1–7 从上到下。地图格子表示机器人当前的“状态”，上、右、下、左是四种“行动”。';
    const settings=params();
    for(const key of rewardFields)$('mzManual'+key[0].toUpperCase()+key.slice(1)).textContent=signed(settings[key])+' 分';
    $('mzManualRuleNote').textContent=settings.stepReward<0?'普通道路每步扣 '+number(-settings.stepReward,1)+' 分，表示走路的成本，鼓励少绕路。奖励可以为负，负数就是扣分。':'当前普通道路不扣分；碰壁、泥地和终点仍按各自规则计分。奖励可以为负，负数就是扣分。';
    renderMapChoice();renderMap();renderExperience();renderMetrics();renderChart();renderHistory();renderTransfer();controls();
  }
  function oneStep(){
    const item=learner.step();if(!item)return null;path=item.path;selected=item.from;
    if(item.ended){const row=learner.trace.at(-1);message('第'+row.episode+'轮结束：'+(row.success?'成功送达':'100步内还没找到终点')+'，总奖励 '+number(row.reward,1)+'。下一步会回到起点。');}
    else message('第'+item.episode+'轮，第'+item.steps+'步：'+(item.kind==='wall'?'碰到花坛或边界':item.kind==='mud'?'进入泥地':'试着走到 '+C.coordinate(item.to))+'。');
    return item;
  }
  function begin(type){
    if(!active||mode!=='learn'||animation||!C.reachable(map)||learner.trace.length>=learner.config.episodes)return;
    $('mzTestResult').hidden=true;animation=type;controls();
    if(type==='watch'){
      const tick=()=>{timeout=0;if(!active||animation!=='watch')return;const item=oneStep();render();if(!item||item.ended){stop();controls();return;}timeout=setTimeout(tick,120);};tick();
    }else{
      message('AI正在反复尝试；每次碰撞和到达终点，都会更新真实经验。');
      const tick=()=>{frame=0;if(!active||animation!=='train')return;
        for(let i=0;i<120&&learner.trace.length<learner.config.episodes;i++)oneStep();render();
        if(learner.trace.length>=learner.config.episodes){stop();message('训练完成。点击“测试学到的路线”，让它只按经验走，不再随机探索。');render();return;}
        frame=requestAnimationFrame(tick);
      };frame=requestAnimationFrame(tick);
    }
  }
  function test(){
    if(!active||mode!=='learn'||animation||!learner.trace.length)return;
    const result=learner.evaluate();animation='test';path=[map.start];$('mzTestResult').hidden=false;
    $('mzTestResult').textContent='正在按当前经验走路线；测试不会更新经验。';controls();let cursor=1;
    const tick=()=>{timeout=0;if(!active||animation!=='test')return;
      path=result.path.slice(0,cursor+1);selected=at();renderMap();cursor++;
      if(cursor>=result.path.length){stop();$('mzTestResult').textContent=result.success?'送达成功 · '+result.steps+'步 · 泥地'+result.mud+'次 · 总奖励 '+number(result.reward,1):'100步内未送达，当前策略可能绕圈或撞墙。可以继续学习或重设参数。';message('测试结束。测试时随机探索为0，经验保持不变。');render();return;}
      timeout=setTimeout(tick,130);
    };timeout=setTimeout(tick,130);
  }
  function transferTest(){
    if(!active||mode!=='edit'||animation||!C.reachable(map))return;
    const source=saved.find(item=>item.id===transferId);if(!source)return;
    const model=C.Learner.restore(source.snapshot),result=model.evaluate(map,params());
    animation='transfer';path=[map.start];selected=map.start;
    $('mzTransferResult').hidden=false;$('mzTransferResult').textContent='正在用'+source.name+'的旧经验试跑当前地图；不重新训练。';
    message('从当前地图起点出发，沿用'+source.name+'记住的行动。');renderMap();controls();let cursor=1;
    const tick=()=>{timeout=0;if(!active||animation!=='transfer')return;
      path=result.path.slice(0,cursor+1);selected=at();renderMap();cursor++;
      if(cursor>=result.path.length){stop();$('mzTransferResult').textContent=source.name+' → 当前地图：'+(result.success?'送达成功':'100步内未送达')+' · '+result.steps+'步 · 碰壁'+result.bumps+'次 · 泥地'+result.mud+'次 · 总奖励 '+number(result.reward,1)+(result.success?'。旧经验在这张地图仍然有效。':'。旧经验可能撞墙或绕圈；可点击“让 AI 学习这张地图”重新训练。');message('旧方案试跑结束。新旧模型的经验都未改变，当前设计保留。');render();return;}
      timeout=setTimeout(tick,130);
    };timeout=setTimeout(tick,130);
  }
  function move(action){
    if(!active||mode!=='manual'||animation||manual.done)return;
    const item=C.transition(map,manual.state,action,params());manual.state=item.to;manual.steps++;manual.reward+=item.reward;manual.counts[item.kind]++;manual.done=item.done;path.push(item.to);selected=item.to;
    const reason=item.done?'包裹送达':item.kind==='wall'?'碰到花坛或边界，原地停留':item.kind==='mud'?'走进泥地':'走到 '+C.coordinate(item.to)+'，普通道路';
    message(reason+'，'+pointsText(item.reward)+'。本步奖励 '+signed(item.reward)+'，累计 '+signed(manual.reward)+'。');render();
  }
  function updateSetting(){if(!active||animation)return;reset('设置已改变，当前经验从零开始。已保存方案仍可查看。');}
  function save(){
    if(!active||mode!=='learn'||animation||!learner.trace.length)return;
    retain();message('已保留方案'+transferId+'的地图、经验和当前路线。下方最多保留最近4个方案；也可在“设计迷宫”用它试跑新地图。');renderHistory();renderTransfer();controls();
  }
  function restore(id){
    if(!active||animation)return;const item=saved.find(row=>row.id===id);if(!item)return;stop();learner=C.Learner.restore(item.snapshot);map=C.cloneMap(learner.map);
    for(const id of ['mzAlpha','mzGamma','mzEpsilon','mzEpisodes']){const key={mzAlpha:'alpha',mzGamma:'gamma',mzEpsilon:'epsilon',mzEpisodes:'episodes'}[id];$(id).value=String(learner.config[key]);}
    rewardFields.forEach(key=>$(rewardIds[key]).value=String(learner.config[key]));$('mzPreset').value='custom';transferId=item.id;resetView();clearTransfer();mode='learn';$('mzTestResult').hidden=true;message('已恢复'+item.name+'的确切经验与地图。可以测试或继续学习。');render();
  }
  for(let i=0;i<49;i++){const cell=create('button');cell.type='button';cell.dataset.mazeCell=String(i);cell.addEventListener('click',()=>{
    if(!active||animation)return;
    if(mode==='edit')try{const next=C.edit(map,i,tool);if(C.key(next)===C.key(map))return;const notice=retain();map=next;$('mzPreset').value='custom';reset('地图已更新，新地图从零学习；下方也可用旧方案试跑。请检查起点到终点是否有通路。'+(notice?' '+notice:''));}catch(error){message(error.message,true);}
    else{if(map.cells[i]==='wall')return;selected=i;renderMap();renderExperience();}
  });$('mzMap').append(cell);}
  $('mzRobot').innerHTML=robotMarkup;
  root.querySelectorAll('[data-maze-mode]').forEach(node=>node.addEventListener('click',()=>changeMode(node.dataset.mazeMode)));
  $('mzDesignPlay').addEventListener('click',()=>{if(active&&!animation&&C.reachable(map))changeMode('manual');});
  $('mzDesignLearn').addEventListener('click',()=>{if(active&&!animation&&C.reachable(map))changeMode('learn');});
  $('mzTransferTest').addEventListener('click',transferTest);
  $('mzTransferSource').addEventListener('change',()=>{if(!active||animation)return;transferId=Number($('mzTransferSource').value);clearTransfer();resetView();render();});
  root.querySelectorAll('[data-maze-map]').forEach(node=>node.addEventListener('click',()=>chooseMap(Number(node.dataset.mazeMap))));
  root.querySelectorAll('[data-maze-mud-reward]').forEach(node=>node.addEventListener('click',()=>{if(!active||animation||mode!=='learn'||Number(node.dataset.mazeMudReward)===Number($('mzMudReward').value))return;$('mzMudReward').value=node.dataset.mazeMudReward;updateSetting();}));
  root.querySelectorAll('[data-maze-tool]').forEach(node=>node.addEventListener('click',()=>{if(!active||animation)return;tool=node.dataset.mazeTool;message('已选择“'+node.textContent+'”，点击地图格子即可。');controls();}));
  root.querySelectorAll('[data-maze-move]').forEach(node=>node.addEventListener('click',()=>move(Number(node.dataset.mazeMove))));
  $('mzMap').addEventListener('keydown',event=>{const direction={ArrowUp:0,ArrowRight:1,ArrowDown:2,ArrowLeft:3}[event.key];if(direction!==undefined&&mode==='manual'){event.preventDefault();move(direction);}});
  $('mzStep').addEventListener('click',()=>{if(active&&mode==='learn'&&!animation&&C.reachable(map)){oneStep();$('mzTestResult').hidden=true;render();}});
  $('mzWatch').addEventListener('click',()=>begin('watch'));$('mzTrain').addEventListener('click',()=>begin('train'));$('mzPause').addEventListener('click',pause);$('mzTest').addEventListener('click',test);
  $('mzReset').addEventListener('click',()=>{if(active&&!animation)reset();});$('mzManualReset').addEventListener('click',()=>{if(active){resetView();message('已回到起点，可以重新试走。');render();}});
  $('mzSave').addEventListener('click',save);$('mzHistoryBody').addEventListener('click',event=>{const button=event.target.closest('[data-maze-restore]');if(button)restore(Number(button.dataset.mazeRestore));});
  $('mzPreset').addEventListener('change',()=>{if($('mzPreset').value!=='custom')chooseMap(Number($('mzPreset').value));});
  ['mzAlpha','mzGamma','mzEpsilon','mzEpisodes',...Object.values(rewardIds)].forEach(id=>$(id).addEventListener('change',updateSetting));
  $('mzEpsilon').addEventListener('input',()=>{$('mzEpsilonValue').textContent=percent(Number($('mzEpsilon').value));});$('mzShowPolicy').addEventListener('change',renderMap);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)pause();});window.addEventListener('pagehide',pause);
  window.MazeExperience={activate(){active=true;render();},deactivate(){active=false;pause();controls();}};
  message('从0分开始。普通道路每步扣0.2分，到达终点加20分；先试着把包裹送到终点。');render();
})();
