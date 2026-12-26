'use strict';
(() => {
  const $=id=>document.getElementById(id),root=$('balanceWorkspace'),C=window.BalanceCore;
  if(!root||!C)return;
  const create=(tag,text,cls)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;};
  const svg=(tag,attrs,text)=>{const node=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [key,value]of Object.entries(attrs))node.setAttribute(key,String(value));if(text!==undefined)node.textContent=text;return node;};
  const seconds=value=>Number(value).toFixed(2)+'秒',deg=value=>value*180/Math.PI;
  let active=false,mode='manual',trainer=new C.Trainer(19),state=C.initial(),run=null;
  let frame=0,trainFrame=0,training=false,lastTime=null,accumulator=0,action=0,pointer=0,pulse=0,pulseFrames=0,bestManual=0,source='initial',serial=0,restoredSession=false;
  const keys=new Set(),saved=[],sessions=new Map();
  let baseline=null,currentTest=null,currentAmount=Number($('blAmount').value);
  sessions.set(currentAmount,{trainer,currentTest});
  function message(text){$('blStatus').textContent=text;}
  function release(){keys.clear();pointer=0;pulse=0;pulseFrames=0;root.querySelectorAll('[data-bl-drive]').forEach(button=>button.dataset.held='false');}
  function stopScene(){if(frame)cancelAnimationFrame(frame);frame=0;lastTime=null;accumulator=0;release();}
  function stopAll(){stopScene();if(trainFrame)cancelAnimationFrame(trainFrame);trainFrame=0;training=false;run=null;}
  function target(){return Number($('blAmount').value);}
  function initialForChallenge(){return [0,0,$('blTilt').value==='left'?-.045:$('blTilt').value==='large'?.14:.045,0];}
  function selectedSource(){
    if(source==='current'&&trainer.attempts>=target())return {weights:trainer.best,label:'当前方案 · 已比较'+trainer.attempts+'组'};
    const item=saved.find(row=>String(row.id)===source);return item?{weights:item.weights,label:item.name+' · '+item.attempts+'组'}:source==='initial'&&baseline?{weights:trainer.initial,label:'训练前的AI'}:null;
  }
  function draw(){
    $('blTime').textContent=(state.steps*C.DT).toFixed(2);$('blReward').textContent=String(state.steps);
    $('blCart').setAttribute('transform','translate('+(440+state.x*135).toFixed(2)+' 0)');
    $('blPole').setAttribute('transform','rotate('+(-deg(state.angle)).toFixed(3)+' 0 291)');
    $('blArrowLeft').setAttribute('opacity',action===-1?'1':'.2');$('blArrowRight').setAttribute('opacity',action===1?'1':'.2');
    $('blObsX').textContent=state.x.toFixed(2)+' m';$('blObsV').textContent=state.v.toFixed(2)+' m/s';$('blObsAngle').textContent=deg(state.angle).toFixed(1)+'°';$('blObsOmega').textContent=deg(state.omega).toFixed(1)+'°/s';
    $('blSceneLabel').textContent=state.done?state.reason:run?.paused?'已暂停':run?run.kind==='preview'?'训练中 · 预览当前保留方案':action<0?'← 正在向左施力':action>0?'正在向右施力 →':'松开 · 小车仍会滑行':'稳住，别让杆倒下';
    $('blScene').setAttribute('aria-label','小车位置'+state.x.toFixed(2)+'米，杆倾角'+deg(state.angle).toFixed(1)+'度，已坚持'+seconds(state.steps*C.DT)+(state.done?'，'+state.reason:''));
  }
  function renderChart(){
    const chart=$('blChart');chart.replaceChildren();
    for(const y of [0,5,10,15,20]){const py=170-y*7;chart.append(svg('line',{x1:45,y1:py,x2:592,y2:py,stroke:'#e4ebdf'}),svg('text',{x:35,y:py+4,'text-anchor':'end'},y+'秒'));}
    if(!trainer.history.length){chart.append(svg('text',{x:145,y:95},'训练后，看看真实尝试怎样变化。'));return;}
    const x=i=>45+i/Math.max(1,trainer.history.length-1)*547;
    chart.append(svg('polyline',{points:trainer.history.map((row,i)=>x(i)+','+(170-row.seconds*7)).join(' '),fill:'none',stroke:'#a7c1ad','stroke-width':1.5}));
    chart.append(svg('polyline',{points:trainer.history.map((row,i)=>x(i)+','+(170-row.best*7)).join(' '),fill:'none',stroke:'#b7864a','stroke-width':2.5}));
    chart.append(svg('text',{x:45,y:195},'第1组'),svg('text',{x:592,y:195,'text-anchor':'end'},'第'+trainer.attempts+'组参数'));
  }
  function comparison(){
    const body=$('blComparison');body.replaceChildren();
    const entries=[];
    if(baseline)entries.push({name:'训练前',test:baseline,view:'initial'});
    if(currentTest)entries.push({name:'当前测试 · '+currentTest.attempts+'组',test:currentTest.test,view:'current'});
    saved.slice().reverse().forEach(item=>entries.push({name:item.name+' · '+item.attempts+'组',test:item.test,view:String(item.id)}));
    $('blComparisonEmpty').hidden=entries.length>0;body.closest('.bl-table-wrap').hidden=entries.length===0;
    for(const item of entries){const row=create('tr');[item.name,seconds(item.test.mean),item.test.successes+'/5'].forEach(text=>row.append(create('td',text)));const cell=create('td'),button=create('button','观看','bl-small');button.type='button';button.dataset.blView=item.view;cell.append(button);row.append(cell);body.append(row);}
  }
  function renderSources(){
    const select=$('blSource');select.replaceChildren();
    const entries=[];if(baseline)entries.push(['initial','训练前的AI']);if(trainer.attempts>=target())entries.push(['current','当前方案 · '+trainer.attempts+'组']);
    saved.slice().reverse().forEach(item=>entries.push([String(item.id),item.name+' · '+item.attempts+'组']));
    if(!entries.some(([value])=>value===source))source=trainer.attempts>=target()?'current':baseline?'initial':saved.length?String(saved.at(-1).id):'';
    if(!entries.length){const option=create('option','先完成训练，或观看训练前的AI');option.value='';select.append(option);}
    for(const [value,text]of entries){const option=create('option',text);option.value=value;select.append(option);}select.value=source;
  }
  function controls(){
    const running=Boolean(run&&!run.paused),locked=training||running,done=trainer.attempts>=target();
    root.querySelectorAll('button,select').forEach(node=>node.disabled=!active||locked);
    root.querySelectorAll('[data-bl-mode]').forEach(node=>{node.disabled=!active;node.setAttribute('aria-selected',String(node.dataset.blMode===mode));node.tabIndex=node.dataset.blMode===mode?0:-1;});
    root.querySelectorAll('[data-bl-drive]').forEach(node=>node.disabled=!active||mode!=='manual'||!run||run.kind!=='manual'||run.paused||state.done);
    root.querySelectorAll('[data-bl-push]').forEach(node=>node.disabled=!active||mode!=='challenge'||!run||run.kind!=='challenge'||run.paused||state.done);
    $('blTrain').disabled=!active||mode!=='learn'||locked||done;
    $('blTrain').textContent=training?'正在比较参数…':restoredSession&&done?'已恢复'+target()+'组训练，无需重训':done?'已完成这次训练':trainer.attempts?'继续训练到'+target()+'组':'开始训练到'+target()+'组';
    for(const id of ['blTest','blSave'])$(id).disabled=!active||mode!=='learn'||locked||!trainer.attempts||!done;
    $('blPause').hidden=!training&&!run;$('blPause').disabled=!active;
    $('blPause').textContent=run?.paused?'继续运行':'暂停';
    $('blChallengeStart').disabled=!active||mode!=='challenge'||locked||!selectedSource();$('blSource').disabled=!active||locked||!selectedSource();
    $('blTrainHint').textContent=training?'正在真实比较候选参数。画面预览当前保留方案，预览不计入训练曲线。':restoredSession&&done?'已恢复这次训练的参数、进度和曲线，可以直接测试；只有点击“保存方案对照”才新增方案。':done?'本次目标已完成，可以测试或保存。各训练量分别记住进度，来回切换不用重复训练。':trainer.attempts?'本次目标还未完成，先继续训练；完成后才能测试或保存。':'先完成本次训练目标，再测试或保存。切换训练量只记住进度，不会自动新增方案。';
  }
  function progress(){
    $('blProgressText').textContent='已比较 '+trainer.attempts+' / 本次目标 '+target()+'组';$('blProgress').style.width=Math.min(100,trainer.attempts/target()*100)+'%';
    $('blBestTrain').textContent=trainer.attempts?seconds(trainer.bestScore*C.DT):'—';
  }
  function render(){
    root.dataset.mode=mode;root.querySelectorAll('[data-bl-panel]').forEach(panel=>panel.hidden=panel.dataset.blPanel!==mode);
    $('blLearningDetails').hidden=mode!=='learn';
    $('blCoachTitle').textContent=mode==='manual'?'先试一试：你能坚持20秒吗？':mode==='learn'?'先看训练前，再让AI从奖励中学习':'给熟练的AI一点意外';
    $('blCoachText').textContent=mode==='manual'?'点击开始，用左右按钮或方向键施力。杆会绕支点转动，要及时移动小车接住它。':mode==='learn'?'先点“看看训练前的AI”建立基准 → 比较多组参数 → 测试新起点 → 需要时保存方案。每一步都在本机真实计算。':'选择当前方案或已保存方案，试试不同起始倾角，再轻推一下。观察AI能否恢复平衡。';
    $('blPersonalBest').textContent=bestManual?'本次页面内的最好成绩：'+seconds(bestManual):'本次页面内的最好成绩：还没有挑战';
    progress();renderSources();comparison();renderChart();draw();controls();
  }
  function resetScene(){state=C.initial(mode==='challenge'?initialForChallenge():C.TEST_STARTS[0]);action=0;$('blSceneTitle').textContent=mode==='manual'?'准备出发 · 由你驾驶':'准备观察 · 由AI控制';$('blSceneHint').textContent='左右施力改变小车速度；松开后小车仍会滑行。';draw();}
  function modeChange(value){if(!active)return;stopAll();mode=value;resetScene();message(mode==='manual'?'点击“开始我的挑战”，试着稳住小车上的杆。':mode==='learn'?'先点“看看训练前的AI”，再点击训练。学习进度和已保存方案会保留。':'先选择方案与初始倾角，再点击“开始这次测试”。');render();}
  function complete(){
    const ended=run;stopScene();run=null;action=0;
    if(ended.kind==='preview'&&training){startRun('preview',trainer.best,C.TEST_STARTS[0],'当前保留方案预览');return;}
    const result=ended.label+'：坚持'+seconds(state.steps*C.DT)+'，累计奖励'+state.steps+'分。'+state.reason+'。';
    if(ended.kind==='manual'){bestManual=Math.max(bestManual,state.steps*C.DT);message(result+'可再试一次，或打开“02 看AI学习”。');}
    else if(ended.kind==='before')message(result+'训练前基准已记录在对照表，接下来可以开始训练。');
    else if(ended.kind==='challenge'){$('blChallengeResult').hidden=false;$('blChallengeResult').textContent=result+'本次施加扰动'+ended.pushes+'次；参数未改变。';message('这次测试结束。可以换方案，使用相同条件再试。');}
    else message(result+'本次观看只运行策略，不更新参数。');
    render();
  }
  function scheduleScene(){
    const tick=timestamp=>{
      frame=0;if(!active||!run||run.paused)return;
      if(lastTime===null)lastTime=timestamp;
      accumulator+=Math.min(.1,Math.max(0,(timestamp-lastTime)/1000));lastTime=timestamp;
      while(accumulator>=C.DT&&!state.done){
        if(run.kind==='manual'){action=pointer||(keys.has('ArrowLeft')===keys.has('ArrowRight')?0:keys.has('ArrowLeft')?-1:1);if(!action&&pulseFrames>0){action=pulse;pulseFrames--;}}
        else action=C.network(run.weights,state).action;
        state=C.step(state,action);accumulator-=C.DT;
      }
      draw();if(state.done){complete();return;}frame=requestAnimationFrame(tick);
    };frame=requestAnimationFrame(tick);
  }
  function startRun(kind,weights,values,label){
    stopScene();state=C.initial(values);run={kind,weights:weights?.slice(),label,pushes:0,paused:false};action=0;
    $('blSceneTitle').textContent=label;$('blSceneHint').textContent=kind==='preview'?'右侧正在加速试错，这里预览保留方案；预览不计入训练曲线。':kind==='manual'?'按住左右按钮或方向键控制，松开后仍会滑行。':'只运行这套参数。位置和角速度改变后，AI会重新作出动作选择。';
    draw();controls();scheduleScene();
  }
  function testCurrent(){
    if(!active||mode!=='learn'||training||run&&!run.paused||!trainer.attempts||trainer.attempts<target())return;
    currentTest={attempts:trainer.attempts,test:C.evaluate(trainer.best)};
    $('blTestResult').hidden=false;$('blTestResult').textContent=testDescription();
    comparison();startRun('test',trainer.best,C.TEST_STARTS[0],'当前方案 · '+trainer.attempts+'组');message('固定5个新起点已测试，下面的对照表显示完整结果；画面观看第1个起点。');
  }
  function testDescription(){return '固定5个新起点：'+(baseline?'训练前平均'+seconds(baseline.mean)+' → ':'')+'当前平均'+seconds(currentTest.test.mean)+'；当前完成20秒 '+currentTest.test.successes+'/5。画面可观看第1个起点，所有测试均不更新参数。';}
  function train(){
    if(!active||mode!=='learn'||training||run&&!run.paused||trainer.attempts>=target())return;
    stopScene();run=null;training=true;restoredSession=false;currentTest=null;$('blTestResult').hidden=true;
    message('正在比较候选网络参数。每组参数在4种起始状态尝试，坚持更久的方案获得更高奖励。');
    startRun('preview',trainer.best,C.TEST_STARTS[0],'当前保留方案预览');comparison();
    const tick=()=>{trainFrame=0;if(!active||!training)return;
      trainer.attempt();progress();renderChart();
      if(trainer.attempts>=target()){
        training=false;stopScene();run=null;resetScene();source='current';render();message('训练完成。点击“测试当前方案”检验5种固定新起点；需要保留对照时，再点击“保存方案对照”。');return;
      }
      trainFrame=requestAnimationFrame(tick);
    };trainFrame=requestAnimationFrame(tick);controls();
  }
  function pause(){
    if(training){if(trainFrame)cancelAnimationFrame(trainFrame);trainFrame=0;training=false;stopScene();run=null;message('训练已暂停，已完成的比较和参数保留。点击训练按钮可以继续。');}
    else if(run){if(run.paused&&active){run.paused=false;lastTime=null;accumulator=0;scheduleScene();message('继续'+run.label+'。');}else{stopScene();run.paused=true;message('已暂停，当前状态保留。点击“继续运行”可接着运行。');}}
    draw();controls();
  }
  function suspend(){if(training||run&&!run.paused)pause();release();}
  function save(){
    if(!active||mode!=='learn'||training||run&&!run.paused||!trainer.attempts||trainer.attempts<target())return;
    const existing=saved.find(item=>item.attempts===trainer.attempts&&item.weights.every((value,i)=>value===trainer.best[i]));
    if(existing){message('这套网络已保存为'+existing.name+'，无需重复保存。');return;}
    const item={id:++serial,name:'方案'+serial,attempts:trainer.attempts,weights:trainer.best.slice(),test:currentTest?.test||C.evaluate(trainer.best)};saved.push(item);if(saved.length>3)saved.shift();
    renderSources();comparison();controls();message('已保存'+item.name+'（'+item.attempts+'组参数比较后的网络）。可以观看对照，也可到“03 给AI出难题”选择它。最多保留3个方案。');
  }
  root.querySelectorAll('[data-bl-mode]').forEach(button=>button.addEventListener('click',()=>modeChange(button.dataset.blMode)));
  root.querySelector('.bl-tabs').addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;const tabs=[...root.querySelectorAll('[data-bl-mode]')],i=tabs.indexOf(event.target);if(i<0)return;event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?2:(i+(event.key==='ArrowLeft'?2:1))%3;tabs[next].click();tabs[next].focus();});
  $('blManualStart').addEventListener('click',()=>{if(active&&mode==='manual'&&!training&&(!run||run.paused)){startRun('manual',null,C.TEST_STARTS[0],'自己挑战 · 由你驾驶');$('blScene').focus();message('挑战开始！按住左右按钮或方向键施力，尽量坚持20秒。');}});
  root.querySelectorAll('[data-bl-drive]').forEach(button=>{
    button.addEventListener('pointerdown',event=>{if(button.disabled)return;event.preventDefault();pointer=Number(button.dataset.blDrive);button.dataset.held='true';button.setPointerCapture?.(event.pointerId);});
    for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,()=>{pointer=0;button.dataset.held='false';});
    button.addEventListener('click',event=>{if(!button.disabled&&!event.detail){pulse=Number(button.dataset.blDrive);pulseFrames=8;}});
  });
  root.addEventListener('keydown',event=>{if(!active||mode!=='manual'||run?.kind!=='manual'||run.paused||!['ArrowLeft','ArrowRight'].includes(event.key))return;event.preventDefault();keys.add(event.key);});
  root.addEventListener('keyup',event=>{if(['ArrowLeft','ArrowRight'].includes(event.key)){keys.delete(event.key);if(mode==='manual')event.preventDefault();}});
  $('blBefore').addEventListener('click',()=>{if(active&&mode==='learn'&&!training&&(!run||run.paused)){if(!baseline)baseline=C.evaluate(trainer.initial);comparison();startRun('before',trainer.initial,C.TEST_STARTS[0],'训练前的AI · 固定起点');message('已记录训练前在5个固定新起点的基准。画面观看第1个起点，它尚未通过奖励学习。');}});
  $('blTrain').addEventListener('click',train);$('blTest').addEventListener('click',testCurrent);$('blSave').addEventListener('click',save);$('blPause').addEventListener('click',pause);
  $('blAmount').addEventListener('change',()=>{
    if(!active||training||run&&!run.paused)return;
    const amount=target();if(amount===currentAmount)return;
    stopAll();sessions.set(currentAmount,{trainer,currentTest});
    const previous=sessions.get(amount);trainer=previous?previous.trainer:new C.Trainer(19);currentTest=previous?previous.currentTest:null;currentAmount=amount;restoredSession=Boolean(previous&&trainer.attempts);
    sessions.set(amount,{trainer,currentTest});source=trainer.attempts>=amount?'current':'initial';
    $('blTestResult').hidden=!currentTest;if(currentTest)$('blTestResult').textContent=testDescription();$('blChallengeResult').hidden=true;resetScene();render();
    message(restoredSession?trainer.attempts>=amount?'已恢复'+amount+'组训练，参数和曲线保留，无需重训，可以直接测试。':'已恢复'+amount+'组训练的进度（已比较'+trainer.attempts+'组），点击继续训练即可。':'已切换到'+amount+'组训练，从0组开始。其他训练量的进度保留；只有主动点击“保存方案对照”才新增方案。');
  });
  $('blReset').addEventListener('click',()=>{if(!active||training||run&&!run.paused)return;stopAll();trainer=new C.Trainer(19);currentTest=null;restoredSession=false;sessions.set(currentAmount,{trainer,currentTest});source='initial';$('blTestResult').hidden=true;$('blChallengeResult').hidden=true;resetScene();render();message('已清空当前'+currentAmount+'组训练，回到相同随机初始参数；其他训练量的进度和主动保存的方案保留。刷新页面才会全部清空。');});
  $('blComparison').addEventListener('click',event=>{const button=event.target.closest('[data-bl-view]');if(!button||!active||training||run&&!run.paused)return;const value=button.dataset.blView,item=saved.find(row=>String(row.id)===value);const weights=value==='initial'?trainer.initial:value==='current'?trainer.best:item?.weights;if(!weights)return;startRun('view',weights,C.TEST_STARTS[0],value==='initial'?'训练前的AI':value==='current'?'当前方案 · '+trainer.attempts+'组':item.name+' · '+item.attempts+'组');message('从固定相同起点观看这个方案。观察时不改变任何参数。');});
  $('blSource').addEventListener('change',()=>{if(!active||training||run&&!run.paused)return;source=$('blSource').value;stopAll();$('blChallengeResult').hidden=true;resetScene();controls();});
  $('blTilt').addEventListener('change',()=>{if(!active||training||run&&!run.paused)return;stopAll();$('blChallengeResult').hidden=true;resetScene();controls();});
  $('blChallengeStart').addEventListener('click',()=>{if(!active||mode!=='challenge'||training||run&&!run.paused)return;const model=selectedSource();if(!model)return;$('blChallengeResult').hidden=true;$('blPushInfo').textContent='本次还没有施加扰动。运行中点击轻推按钮，观察倾倒速度怎样改变。';startRun('challenge',model.weights,initialForChallenge(),model.label);message('开始测试'+model.label+'。你可以观察它自己保持平衡，也可以轻推一下。');});
  root.querySelectorAll('[data-bl-push]').forEach(button=>button.addEventListener('click',()=>{if(!active||run?.kind!=='challenge'||run.paused||state.done)return;const amount=Number(button.dataset.blPush)*.35;state={...state,omega:state.omega+amount};run.pushes++;$('blPushInfo').textContent='已轻推'+run.pushes+'次；刚才向'+(amount>0?'右':'左')+'推，倾倒速度瞬间改变约20.1°/s。';draw();}));
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)suspend();});window.addEventListener('blur',()=>{if(active)suspend();});window.addEventListener('pagehide',suspend);
  window.BalanceExperience={activate(){active=true;render();},deactivate(){suspend();active=false;controls();}};
  render();
})();
