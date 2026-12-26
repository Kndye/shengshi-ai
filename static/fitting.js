'use strict';
(()=>{
  const $=id=>document.getElementById(id),root=$('fittingWorkspace'),C=window.FittingCore;if(!root||!C)return;
  const NS='http://www.w3.org/2000/svg',ROUNDS=3000,COACH_ROUNDS=[100,500,1000,3000],RATE=.06,colors={1:'#7c8ca7',2:'#976bb7',9:'#d0924f'},names={1:'简单模型',2:'适中模型',9:'灵活模型'},coachNames={1:'直线模型（一次）',2:'二次多项式模型',9:'九次多项式模型'},fmt=v=>Math.abs(v)>=10000?v.toExponential(3):v.toFixed(3);
  const guides=[['先看练习表现，再作一个预测','点击“开始三模型训练” → 等到3000轮完成 → 选择你猜的新题冠军。'],['让曲线不动，用没练过的点检查','点击“用新数据考一考” → 比较练习和验证两根误差条 → 看看你的猜测。'],['一次改一件事，对照修改前后','选择要救的模型 → 简化模型、增加样本或限制参数 → 等训练完成，比较验证误差。'],['同一份数据，先训练，再检查验证数据','①训练模型，只看训练MSE → ②在右侧图表点击“检查验证数据”，比较验证MSE → ③选一个参加独立测试。']];
  let active=false,tab=0,data=null,base={},baseRound=0,guess=null,revealed=false,repair=null,challenge=null,challengeSeed=1701,mode=null,timer=null;
  const svg=(tag,attrs={},text)=>{const e=document.createElementNS(NS,tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;return e;};
  const clone=m=>({degree:m.degree,weights:[...m.weights]});
  function fresh(d,n=10,lambda=0,source=data){const points=source.pool.slice(0,n),model=C.initial(d,points);return {degree:d,n,lambda,model,round:0,history:[{round:0,loss:C.metrics(model,points).mse}]};}
  function initialize(){data=C.dataset();for(const d of C.degrees)base[d]=fresh(d);resetRepair();newChallenge();}
  function resetRepair(){const d=Number($('ftBase').value)||9;repair={...fresh(d),model:clone(base[d].model),round:baseRound,history:base[d].history.map(p=>({...p})),anchor:d};$('ftLambda').value='0';}
  const coachDegree=()=>Number($('ftCoachDegree').value)||2;
  const completed=()=>C.degrees.filter(d=>challenge.models[d].round===challenge.rounds);
  const validated=()=>completed().filter(d=>Number.isFinite(challenge.models[d].scores?.validation));
  function newChallenge(){const source=challenge?.source.seed===challengeSeed?challenge.source:C.challengeDataset(challengeSeed),n=Number($('ftCoachCount').value)||10,requested=Number($('ftCoachRounds').value),rounds=COACH_ROUNDS.includes(requested)?requested:500;challenge={n,rounds,source,models:{},visible:new Set(C.degrees),submitted:false,result:null,finalDegree:null};$('ftCoachRounds').value=String(rounds);for(const d of C.degrees)challenge.models[d]=fresh(d,n,0,source);$('ftFinalModel').value='';$('ftReason').value='';root.querySelectorAll('[data-ft-visible]').forEach(e=>e.checked=true);$('ftCoachStatus').textContent=`尚未训练。共同目标${rounds}轮；依次训练不同模型，结果会保留，完成只显示训练MSE。`;$('ftReasonFeedback').textContent='根据最终选中模型的练习与试卷误差作解释。';}
  function controls(){const busy=Boolean(mode),ready=baseRound===ROUNDS,exam=challenge?.submitted;
    root.querySelectorAll('input,select,button:not([data-ft-tab])').forEach(e=>e.disabled=!active||busy);
    $('ftTrain').disabled=!active||mode&&mode!=='base'||!mode&&ready;$('ftTrain').textContent=mode==='base'?'暂停三模型训练':baseRound?'继续三模型训练':'开始三模型训练';$('ftTrain').setAttribute('aria-pressed',String(mode==='base'));
    root.querySelectorAll('[data-ft-guess]').forEach(e=>e.disabled=!active||busy||!ready||revealed);
    $('ftReveal').disabled=!active||busy||!ready||guess===null||revealed;
    for(const id of ['ftBase','ftSimplify','ftMore','ftLambda','ftRegularize','ftRepairReset'])$(id).disabled=!active||busy||!revealed||repair?.round!==ROUNDS;
    // Reset is also the way to discard a paused modification.
    $('ftRepairReset').disabled=!active||busy||!revealed;
    $('ftSimplify').disabled ||= repair?.degree===2;$('ftMore').disabled ||= repair?.n===40;
    $('ftRepairResume').disabled=!active||mode&&mode!=='repair'||!mode&&(!revealed||repair?.round===ROUNDS);$('ftRepairResume').textContent=mode==='repair'?'暂停这次修改':'继续这次修改';$('ftRepairResume').setAttribute('aria-pressed',String(mode==='repair'));
    for(const id of ['ftCoachDegree','ftCoachCount','ftCoachRounds'])$(id).disabled=!active||busy||exam;
    const selected=challenge?.models[coachDegree()],done=challenge?completed():[],checked=challenge?validated():[],pending=done.filter(d=>!checked.includes(d));
    $('ftCoachTrain').disabled=!active||mode&&mode!=='coach'||!mode&&(exam||selected?.round===challenge?.rounds);$('ftCoachTrain').textContent=mode==='coach'?'暂停当前模型训练':selected?.round===challenge?.rounds?'当前模型训练完成':selected?.round?'继续当前模型训练':'训练当前模型';$('ftCoachTrain').setAttribute('aria-pressed',String(mode==='coach'));
    $('ftCoachTrainAll').disabled=!active||mode&&mode!=='coachAll'||!mode&&(exam||done.length===3);$('ftCoachTrainAll').textContent=mode==='coachAll'?'暂停全部训练':'训练全部三种模型';$('ftCoachTrainAll').setAttribute('aria-pressed',String(mode==='coachAll'));
    $('ftValidate').disabled=!active||busy||exam||pending.length===0;
    $('ftValidate').textContent=pending.length?`检查验证数据 · ${pending.length}个模型待检查`:'检查验证数据';
    $('ftFinalModel').disabled=!active||busy||exam||checked.length<2;
    $('ftSubmit').disabled=!active||busy||exam||checked.length<2||!checked.includes(Number($('ftFinalModel').value));
    root.querySelectorAll('[data-ft-visible]').forEach(e=>e.disabled=!active);
    $('ftReason').disabled=!active||busy||!exam;
  }
  function stop(message){const previous=mode;if(timer!==null)clearTimeout(timer);timer=null;mode=null;if(previous&&message)$({base:'ftTrainStatus',repair:'ftRepairStatus',coach:'ftCoachStatus',coachAll:'ftCoachStatus'}[previous]).textContent=message;controls();}
  function update(s,source,target=ROUNDS){const points=source.pool.slice(0,s.n);s.model=C.step(s.model,points,s.lambda,RATE);s.round++;if(s.round%30===0||s.round===target)s.history.push({round:s.round,loss:C.metrics(s.model,points).mse});}
  function finishCoach(s){if(s.round===challenge.rounds&&!s.scores)s.scores={train:C.metrics(s.model,challenge.source.pool.slice(0,s.n)).mse,validation:null};}
  function start(next){if(!active||document.hidden)return;mode=next;controls();timer=setTimeout(tick,30);}
  function tick(){timer=null;if(!active||document.hidden||!mode){stop('已暂停，回来后手动继续。');return;}try{
    const current=mode;if(current==='base'){for(let i=0;i<30&&baseRound<ROUNDS;i++){for(const d of C.degrees)update(base[d],data);baseRound++;}$('ftTrainStatus').textContent=`三种模型各完成 ${baseRound} / ${ROUNDS} 轮，共同学习率 ${RATE}。`;if(baseRound===ROUNDS){resetRepair();stop('训练完成。只看练习误差，你猜谁预测新题最好？');}}
    else if(current==='repair'){const s=repair;for(let i=0;i<30&&s.round<ROUNDS;i++)update(s,data);$('ftRepairStatus').textContent=`真实训练 ${s.round} / ${ROUNDS} 轮；${s.degree}次、${s.n}点、λ=${s.lambda}。`;if(s.round===ROUNDS)stop('修改完成。对照原始基准与修改后的验证误差；改善并非必然。');}
    else{const ds=current==='coachAll'?C.degrees:[coachDegree()];for(let i=0;i<30;i++)for(const d of ds){const s=challenge.models[d];if(s.round<challenge.rounds)update(s,challenge.source,challenge.rounds);}for(const d of ds)finishCoach(challenge.models[d]);$('ftCoachStatus').textContent=ds.map(d=>`${coachNames[d]} ${challenge.models[d].round}/${challenge.rounds}轮`).join('；');if(ds.every(d=>challenge.models[d].round===challenge.rounds))stop(`已达到${challenge.rounds}轮，保留训练MSE。到右侧点击“检查验证数据”，比较新数据的表现。`);}
  }catch(e){stop(e.message);}render();if(mode)timer=setTimeout(tick,30);}
  function shown(){
    if(tab<2)return C.degrees.map(d=>({state:base[d],source:data,label:names[d],color:colors[d],showNew:revealed,newPoints:data.validation}));
    if(tab===2)return [{state:base[repair.anchor],source:data,label:'修改前 · 原始基准',color:'#8895aa',showNew:revealed,newPoints:data.validation},{state:repair,source:data,label:'修改后 · 当前模型',color:'#976bb7',showNew:revealed&&repair.round===ROUNDS,newPoints:data.validation}];
    const started=C.degrees.filter(d=>challenge.models[d].round>0),ds=started.length?started:[coachDegree()];return ds.filter(d=>challenge.visible.has(d)).map(d=>({state:challenge.models[d],source:challenge.source,label:coachNames[d],color:colors[d],showNew:validated().includes(d),newPoints:challenge.source.validation}));
  }
  function plot(){const s=$('ftPlot');s.replaceChildren();const left=55,right=730,top=28,bottom=395,xp=x=>left+x/5*(right-left),yp=y=>bottom-(y+4)/23*(bottom-top),shownModels=shown(),source=tab===3?challenge.source:data;
    const defs=svg('defs'),clip=svg('clipPath',{id:'ftClip'});clip.append(svg('rect',{x:left,y:top,width:right-left,height:bottom-top}));defs.append(clip);s.append(defs);
    for(let y=-3;y<=18;y+=3)s.append(svg('line',{x1:left,y1:yp(y),x2:right,y2:yp(y),stroke:'#ece5f1'}),svg('text',{x:left-9,y:yp(y)+4,'text-anchor':'end',fill:'#8d789f','font-size':12},y));
    for(let x=0;x<=5;x++)s.append(svg('line',{x1:xp(x),y1:top,x2:xp(x),y2:bottom,stroke:'#f2edf5'}),svg('text',{x:xp(x),y:bottom+20,'text-anchor':'middle',fill:'#8d789f','font-size':12},x));
    s.append(svg('text',{x:left,y:16,fill:'#8d789f','font-size':12},tab===3?'响应值 / 分':'高度 / 米'),svg('text',{x:right,y:bottom+42,'text-anchor':'end',fill:'#8d789f','font-size':12},tab===3?'输入设置 x':'时间 / 秒'));
    const g=svg('g',{'clip-path':'url(#ftClip)'});let clipped=false;
    for(let k=0;k<shownModels.length;k++){const row=shownModels[k],{state,color}=row;let path='';for(let i=0;i<=240;i++){const x=i/240*5,y=C.predict(state.model,x);clipped ||= y< -4||y>19;path+=`${i?'L':'M'}${xp(x)} ${yp(y)} `;}g.append(svg('path',{d:path,fill:'none',stroke:color,'stroke-width':tab===2&&k===0?2:3,'stroke-dasharray':tab===2&&k===0?'7 5':'none','data-ft-curve':state.degree,'data-ft-model':row.label}));}
    const n=tab<2?10:tab===2?repair.n:challenge.n;
    for(let i=0;i<n;i++){const p=source.pool[i],dot=svg('circle',{cx:xp(p.x),cy:yp(p.y),r:i>=10?4.5:6,fill:i>=10?'#3d9a8c':'#65a78b',stroke:'#fff','stroke-width':1.5,'data-ft-training':i});dot.append(svg('title',{},`${i>=10?'新增训练点':'训练点'} · ${tab===3?'输入 '+fmt(p.x)+' / 响应 '+fmt(p.y)+'分':fmt(p.x)+'秒 / '+fmt(p.y)+'米'}`));g.append(dot);}
    const showNew=tab===3?validated().length>0:revealed;if(showNew)for(const p of source.validation){const x=xp(p.x),y=yp(p.y),dot=svg('path',{d:`M${x} ${y-4}l4 4-4 4-4-4Z`,fill:'#d5a358',opacity:.85,'data-ft-new':p.x});dot.append(svg('title',{},`${tab===3?'验证点 · 输入 '+fmt(p.x)+' / 响应 '+fmt(p.y)+'分':'验证点 · '+fmt(p.x)+'秒 / '+fmt(p.y)+'米'}`));g.append(dot);}
    if(tab===3&&challenge.submitted)for(const p of source.exam){const dot=svg('rect',{x:xp(p.x)-3,y:yp(p.y)-3,width:6,height:6,fill:'#7295c9',opacity:.8,'data-ft-exam':p.x});dot.append(svg('title',{},`独立试卷 · 输入 ${fmt(p.x)} / 响应 ${fmt(p.y)}分`));g.append(dot);}
    s.append(g);s.setAttribute('aria-label',`${tab===3?'横轴输入设置0到5，纵轴响应−4到19分':'横轴时间0到5秒，纵轴高度−4到19米'}；${n}个训练点，${showNew?'32个验证点已揭晓':'验证点尚未揭晓'}${tab===3&&challenge.submitted?'；32个独立试卷点已揭晓':''}，${shownModels.map(r=>r.label+' '+r.state.degree+'次 '+r.state.round+'轮').join('；')}`);
    $('ftPlotTitle').textContent=tab<2?'三种模型，同样的练习点':tab===2?'虚线：原始基准 · 实线：修改后':'实验装置响应 · 从记录判断规律';$('ftAxisCaption').textContent=tab===3?'横轴：输入设置 x · 纵轴：响应值 / 分':'横轴：时间 / 秒 · 纵轴：高度 / 米';$('ftLegend').replaceChildren();
    for(const[label,color]of [['训练点','#65a78b'],...shownModels.map(r=>[`${r.label} · ${r.state.round}轮`,r.color]),...(showNew?[['验证点','#d5a358']]:[]),...(tab===3&&challenge.submitted?[['独立试卷','#7295c9']]:[])]){const el=document.createElement('span');el.textContent='● '+label;el.style.color=color;$('ftLegend').append(el);}
    $('ftPlotNote').textContent=(clipped?'部分预测超出固定坐标，图形裁剪，误差仍按真实值计算。 ':'固定坐标，曲线和成绩使用同一模型。 ')+(tab===2?'新增样本保留原10点；灰色虚线始终是所选原始模型，验证点不变。':tab===3?(showNew?'金色菱形是已主动检查的共同验证题。':'点击“检查验证数据”后才显示金色验证点。')+'蓝色方块只在最终提交后出现；隐藏曲线仅影响显示。':showNew?'金色点是没有参加训练的固定验证集。':'新点尚未显示；绿色观测含有测量误差，不等于精确规律。');
  }
  function scoreLine(card,label,value,max,isNew){const row=document.createElement('div');row.className='ft-score-line';row.dataset.new=String(isNew);row.innerHTML='<span></span><div class="ft-score-track"><i></i></div><strong></strong>';row.querySelector('span').textContent=label;row.querySelector('strong').textContent=value===null?'未揭晓':fmt(value);if(value!==null){row.dataset.mse=String(value);row.querySelector('i').style.width=Math.min(100,value/max*100)+'%';}card.append(row);}
  function scores(){if(tab===3){coachScores();return;}$('ftCoachCompare').hidden=true;$('ftScores').hidden=false;const rows=shown().map(row=>({...row,train:C.metrics(row.state.model,row.source.pool.slice(0,row.state.n)).mse,validation:row.showNew?C.metrics(row.state.model,row.newPoints).mse:null})),max=Math.max(1,...rows.flatMap(r=>[r.train,r.validation||0]))*1.1;$('ftScores').replaceChildren();
    for(const r of rows){const card=document.createElement('div');card.className='ft-score';card.dataset.degree=String(r.state.degree);card.style.setProperty('--model',r.color);const heading=document.createElement('div');heading.className='ft-score-heading';const b=document.createElement('b'),info=document.createElement('span');b.textContent=r.label;info.textContent=`${r.state.degree}次 · ${r.state.n}点 · ${r.state.round}轮`;heading.append(b,info);card.append(heading);scoreLine(card,'练习 MSE',r.train,max,false);scoreLine(card,tab===3?'试卷 MSE':'验证 MSE',r.validation,max,true);$('ftScores').append(card);}
    $('ftScoresTitle').textContent=tab===0?'先看练习误差':tab===1?'练习成绩，能代表新题成绩吗？':tab===2?'原始基准与修改后 · 同一份验证题':'提交后，检查独立试卷';
    $('ftScoreNote').textContent=`所有误差越小越好，单位${tab===3?'分²':'米²'}。当前各条共用0～${fmt(max)}的线性刻度；重绘时刻度可调整，以数字为准。${tab===2?'样本量改变时，练习题已不同；重点比较同一验证集。':''}`;
    let finding='';
    if(tab<2){if(baseRound<ROUNDS)finding=`先等三种模型训练完成。当前 ${baseRound} / ${ROUNDS} 轮；训练不足也可能导致误差大。`;else if(!revealed)finding='只看练习误差，灵活模型可能更贴近绿色点。先猜新题冠军，再到第02步揭晓。';else{const best=rows.reduce((a,b)=>a.validation<=b.validation?a:b),bestTrain=rows.reduce((a,b)=>a.train<=b.train?a:b);finding=`你猜${names[guess]}；本次验证误差最小的是${best.label}。练习误差最小的是${bestTrain.label}。直线难表达先升后降，显示欠拟合线索；灵活曲线追随少量点的起伏，验证误差反而较高，显示过拟合线索。这些是本次数据的结果，不是按次数固定贴标签。`;}}
    if(tab===2){if(!revealed)finding='先回第01步完成训练并猜测，再到第02步揭晓验证成绩。';else if(repair.round<ROUNDS)finding='修改后尚未训练完成，先不报告它的验证成绩；暂停后可继续，或恢复原始设置。';else{const before=rows[0].validation,after=rows[1].validation,delta=after-before;finding=`同一验证集：${fmt(before)} → ${fmt(after)} 米²。${Math.abs(delta)<1e-9?'当前设置与基准相同。':delta<0?'这次误差减少 '+fmt(-delta)+'。':'这次误差增加 '+fmt(delta)+'，修改没有改善。'}${repair.degree===1?'即使增加样本，1次模型仍只能画直线。':'更多表达能力也可能追随偶然误差。'}这些验证成绩用于调参，不是最终独立考试。`;}}
    $('ftFinding').textContent=finding;
  }
  function coachScores(){
    $('ftCoachCompare').hidden=false;$('ftScores').hidden=true;$('ftCoachRows').replaceChildren();const done=completed(),checked=validated(),pending=done.filter(d=>!checked.includes(d)),best=checked.length?Math.min(...checked.map(d=>challenge.models[d].scores.validation)):null;
    for(const d of C.degrees){const s=challenge.models[d],row=document.createElement('tr');row.dataset.coachDegree=String(d);row.dataset.round=String(s.round);row.dataset.target=String(challenge.rounds);const isChecked=checked.includes(d),winner=isChecked&&Math.abs(s.scores.validation-best)<1e-12;row.dataset.best=String(winner);const values=[coachNames[d],s.round===challenge.rounds?`已完成 · ${s.round}/${challenge.rounds}轮`:s.round?`训练中 · ${s.round}轮 / 目标${challenge.rounds}轮`:'尚未训练',s.scores?fmt(s.scores.train):'—',isChecked?fmt(s.scores.validation):s.scores?'待检查':'—',winner?checked.length===3?'本次最低':'已检查中最低':''];
      values.forEach((value,i)=>{const cell=document.createElement(i===0?'th':'td');if(i===0){cell.scope='row';cell.style.color=colors[d];}cell.textContent=value;row.append(cell);});if(s.scores)row.dataset.train=String(s.scores.train);if(isChecked)row.dataset.validation=String(s.scores.validation);$('ftCoachRows').append(row);
      const option=$('ftFinalModel').querySelector(`option[value="${d}"]`);option.disabled=!isChecked;option.textContent=isChecked?`${coachNames[d]} · 验证MSE ${fmt(s.scores.validation)}`:`${coachNames[d]} · ${s.scores?'待检查验证数据':'尚未完成训练'}`;
    }
    $('ftScoresTitle').textContent='同一题，谁练习最好？谁验证最好？';$('ftScoreNote').textContent=`共同设置：${challenge.n}个相同训练样本、相同32个验证点、学习率${RATE}、每种模型目标${challenge.rounds}轮。达到共同目标后再比较；MSE单位分²，越小越好。“—”表示训练未完成；“待检查”表示还没有点击检查验证数据。`;
    let finding=done.length<2?'至少训练两种模型；训练后点击右侧图表的“检查验证数据”，比较练习与验证误差。':checked.length<2?`已完成${done.length}/3种模型训练，已检查${checked.length}种模型的验证数据。请点击“检查验证数据”，取得至少两种模型的验证MSE，再比较选择。`:(()=>{const trainMin=Math.min(...done.map(d=>challenge.models[d].scores.train)),trainBest=done.filter(d=>Math.abs(challenge.models[d].scores.train-trainMin)<1e-12).map(d=>coachNames[d]).join('、'),validBest=checked.filter(d=>Math.abs(challenge.models[d].scores.validation-best)<1e-12).map(d=>coachNames[d]).join('、');return `已完成${done.length}/3种模型训练，已检查${checked.length}/3种模型的验证数据。已训练模型中练习误差最低：${trainBest}；已检查模型中验证误差最低：${validBest}。${done.length<3?'还可训练剩余模型再比较。':''}只看练习成绩不能选出新题表现最好的模型。`;})();
    if(pending.length)finding+=` ${pending.map(d=>coachNames[d]).join('、')}的验证MSE待检查。`;
    if(challenge.submitted)finding+=` 已选${coachNames[challenge.finalDegree]}参加独立测试。${challenge.source.explanation}单次结果提供线索，不代表所有同类数据。`;
    $('ftValidationStatus').textContent=challenge.submitted?'验证比较已结束，最终模型已参加独立测试。':pending.length?`${pending.length}种已训练模型待检查。点击后计算验证MSE，模型参数不会改变。`:checked.length?`已检查${checked.length}种模型，共用同一组32个验证点。再训练其他模型后，需要再次点击检查。`:'先完成至少一种模型的训练，再点击检查验证数据。';
    $('ftFinding').textContent=finding;$('ftFinalHint').textContent=challenge.submitted?'最终模型已提交，测试MSE只属于这一个选中的模型；本题不再调整设置。':checked.length<2?'先训练至少两种模型，并在右侧点击“检查验证数据”得到验证MSE。再选一个模型，用另一份独立试卷计算测试MSE，每题一次。':`已有${checked.length}种模型的验证MSE可比较。选一个参加独立测试，得到测试MSE；独立试卷与验证数据不同，每题只打开一次。`;
    $('ftExamResult').textContent=challenge.submitted?`最终选定：${coachNames[challenge.finalDegree]}。测试MSE：${fmt(challenge.result.mse)}分²；测试MAE：${fmt(challenge.result.mae)}分。来自另一组32个独立测试样本。本题设置与模型锁定。`:'测试MSE尚未揭晓。点击“用独立试卷检验选中的模型”后显示；右侧比较表显示的是验证MSE。';
  }
  function history(){const s=$('ftHistory');s.replaceChildren();const rows=shown(),target=tab===3?challenge.rounds:ROUNDS,divisions=tab===3?4:3,left=55,right=730,top=22,bottom=170,max=Math.max(1,...(tab===3?C.degrees.map(d=>challenge.models[d].history[0].loss):rows.map(r=>r.state.history[0].loss)))*1.1,xp=x=>left+x/target*(right-left),yp=y=>bottom-y/max*(bottom-top);
    for(let i=0;i<=divisions;i++){const x=i*target/divisions,y=max*i/divisions;s.append(svg('line',{x1:left,y1:yp(y),x2:right,y2:yp(y),stroke:'#ede5f4'}),svg('text',{x:left-8,y:yp(y)+4,'text-anchor':'end','font-size':11,fill:'#9a83aa'},fmt(y)),svg('text',{x:xp(x),y:bottom+20,'text-anchor':'middle','font-size':11,fill:'#9a83aa','data-ft-round-tick':x},x));}
    for(const r of rows){s.append(svg('path',{d:r.state.history.map((p,i)=>`${i?'L':'M'}${xp(p.round)} ${yp(p.loss)}`).join(' '),fill:'none',stroke:r.color,'stroke-width':2,'data-ft-history':r.label}));}s.append(svg('text',{x:left,y:12,'font-size':11,fill:'#9a83aa'},tab===3?'训练MSE / 分²':'训练MSE / 米²'),svg('text',{x:right,y:207,'text-anchor':'end','font-size':11,fill:'#9a83aa'},'真实轮数 →'));s.setAttribute('aria-label',rows.map(r=>r.label+' '+r.state.degree+'次').join('；')+`的真实训练MSE历史，横轴0到${target}轮`);
    $('ftHistoryNote').textContent=`横轴真实轮数，纵轴训练MSE，线性刻度从0开始。颜色与模型一致；每30轮及目标终点保存真实读数。${tab===3?`当前目标${target}轮；达到目标只表示完成设定次数，不等于已经学好。增加轮次后比较同一验证集，误差未必下降。`:'当前模型训练不足也会表现差，先等3000轮完成再比较。'}`;
  }
  function render(){if(!data)return;root.dataset.stage=String(tab);root.querySelectorAll('[data-ft-tab]').forEach(e=>{const yes=Number(e.dataset.ftTab)===tab;e.setAttribute('aria-selected',String(yes));e.tabIndex=yes?0:-1;});for(let i=0;i<4;i++)$('ftPanel'+i).hidden=i!==tab;
    $('ftCoachPlotControls').hidden=tab!==3;
    $('ftGuideNumber').textContent=String(tab+1).padStart(2,'0');$('ftGuideTitle').textContent=guides[tab][0];$('ftGuideAction').textContent=guides[tab][1];$('ftGuideProgress').textContent=[`${baseRound} / ${ROUNDS}轮`,revealed?'验证成绩已揭晓':'先猜，再揭晓',`${repair.n}点 · λ=${repair.lambda}`,challenge.submitted?'已提交 · 设置锁定':`挑战 ${challengeSeed-1700} · 目标${challenge.rounds}轮`][tab];
    root.querySelectorAll('[data-ft-guess]').forEach(e=>e.setAttribute('aria-pressed',String(Number(e.dataset.ftGuess)===guess)));
    $('ftGuessStatus').textContent=guess===null?'训练完成后，猜一个新题冠军。':`已选择${names[guess]}。${revealed?'到第02步对照结果。':'现在进入第02步，用新题验证。'}`;
    $('ftRevealStatus').textContent=revealed?'成绩已揭晓，模型保持原样。比较两种误差，再到第03步动手改善。':baseRound!==ROUNDS?'先回第01步，完成三种模型训练。':guess===null?'先回第01步，选择你猜的新题冠军。':'准备好了。点击按钮揭晓固定验证集。';$('ftConcepts').hidden=!revealed;
    $('ftRepairSetup').textContent=`原始基准：${names[repair.anchor]}，10点、不限制。修改后：${repair.degree}次、${repair.n}点、λ=${repair.lambda}，${repair.round}轮。${!revealed?'先完成前两步再操作。':''}`;
    $('ftSimplify').querySelector('b').textContent=repair.degree===1?'① 换成能弯曲的模型':'① 让模型简单一些';
    $('ftSimplify').querySelector('small').textContent=repair.degree===1?'1次 → 2次，增加表达能力后再训练':'把模型改成2次，再训练';
    $('ftChallengeLabel').textContent=`当前挑战：第${challengeSeed-1700}题`;
    $('ftReflection').hidden=!challenge.submitted;$('ftSummary').hidden=tab!==3||!challenge.submitted;plot();scores();history();controls();
  }
  function go(n){stop('已暂停；回来后点继续。');tab=n;render();}
  root.querySelectorAll('[data-ft-tab]').forEach(e=>{e.addEventListener('click',()=>go(Number(e.dataset.ftTab)));e.addEventListener('keydown',event=>{if(!['ArrowRight','ArrowLeft','Home','End'].includes(event.key))return;event.preventDefault();const n=event.key==='Home'?0:event.key==='End'?3:(Number(e.dataset.ftTab)+(event.key==='ArrowRight'?1:3))%4;go(n);$('ftTab'+n).focus();});});
  $('ftTrain').addEventListener('click',()=>{if(mode==='base'){stop('三模型训练已暂停，点继续保留已有进度。');return;}start('base');});
  root.querySelectorAll('[data-ft-guess]').forEach(e=>e.addEventListener('click',()=>{guess=Number(e.dataset.ftGuess);render();}));$('ftReveal').addEventListener('click',()=>{revealed=true;render();});
  $('ftBase').addEventListener('change',()=>{resetRepair();$('ftRepairStatus').textContent='已切换原始基准。选择一种办法试试。';render();});
  function modify(changes){const anchor=repair.anchor;repair={...fresh(changes.degree??repair.degree,changes.n??repair.n,changes.lambda??repair.lambda),anchor};$('ftRepairStatus').textContent='从初始参数重新训练修改后的模型；原始基准与验证集保留。';start('repair');render();}
  $('ftSimplify').addEventListener('click',()=>modify({degree:2}));$('ftMore').addEventListener('click',()=>modify({n:repair.n===10?20:40}));$('ftRegularize').addEventListener('click',()=>modify({lambda:Number($('ftLambda').value)}));
  $('ftRepairResume').addEventListener('click',()=>{if(mode==='repair')stop('修改已暂停，可继续或恢复设置。');else start('repair');});$('ftRepairReset').addEventListener('click',()=>{resetRepair();$('ftRepairStatus').textContent='已恢复所选原始模型；可以单独尝试另一种办法。';render();});
  $('ftCoachDegree').addEventListener('change',()=>{if(challenge.submitted)return;const s=challenge.models[coachDegree()];$('ftCoachStatus').textContent=`切换到${coachNames[s.degree]}，保留已有${s.round}轮；其他模型结果保留。`;render();});
  $('ftCoachCount').addEventListener('change',()=>{if(challenge.submitted)return;newChallenge();$('ftCoachStatus').textContent='共同样本数量已改变，三种模型的进度与比较成绩已清空，本题原始观测保留。';render();});
  $('ftCoachRounds').addEventListener('change',()=>{const next=Number($('ftCoachRounds').value),previous=challenge.rounds;if(!active||mode||challenge.submitted||!COACH_ROUNDS.includes(next)){$('ftCoachRounds').value=String(previous);return;}if(next===previous)return;
    if(next<previous){newChallenge();$('ftCoachStatus').textContent=`目标降为${next}轮，三种模型从第0轮重新训练；本题训练点和验证点保持相同。`;}
    else{challenge.rounds=next;for(const d of C.degrees)challenge.models[d].scores=null;$('ftFinalModel').value='';$('ftCoachStatus').textContent=`共同目标从${previous}轮增至${next}轮，保留各模型的参数和进度。点击继续训练，补足到总计${next}轮；旧成绩已清空，完成后需重新检查验证数据。`;}
    render();
  });
  $('ftCoachTrain').addEventListener('click',()=>{if(challenge.submitted)return;if(mode==='coach')stop('当前模型已暂停，点继续保留进度。');else start('coach');});
  $('ftCoachTrainAll').addEventListener('click',()=>{if(challenge.submitted)return;if(mode==='coachAll')stop('三种模型训练已暂停，可继续；已有进度保留。');else start('coachAll');});
  $('ftValidate').addEventListener('click',()=>{if(!active||tab!==3||mode||challenge.submitted)return;for(const d of completed()){const s=challenge.models[d];if(!Number.isFinite(s.scores.validation))s.scores.validation=C.metrics(s.model,challenge.source.validation).mse;}render();});
  root.querySelectorAll('[data-ft-visible]').forEach(e=>e.addEventListener('change',()=>{const d=Number(e.dataset.ftVisible);if(e.checked)challenge.visible.add(d);else challenge.visible.delete(d);render();}));
  $('ftFinalModel').addEventListener('change',controls);
  $('ftSubmit').addEventListener('click',()=>{const d=Number($('ftFinalModel').value),checked=validated();if(!active||tab!==3||challenge.submitted||mode||checked.length<2||!checked.includes(d))return;challenge.submitted=true;challenge.finalDegree=d;challenge.result=C.metrics(challenge.models[d].model,challenge.source.exam);$('ftCoachStatus').textContent='最终模型已提交，测试MSE已揭晓，本题模型与设置锁定。请选择一句解释。';render();});
  $('ftReason').addEventListener('change',()=>{const s=challenge,train=s.models[s.finalDegree]?.scores.train,test=s.result?.mse,key=$('ftReason').value;let message='请选择一句，结合两种误差说明理由。';if(key==='simple')message=train>2&&test>2?'这次练习和试卷MSE都高于2分²，支持“主要规律可能还没学好”的观察；这是课堂参考范围，也可能与观测误差或训练不足有关，不能只凭分数断言欠拟合。':'这次并非两种误差都高于2分²，这个解释缺少明显依据；请结合当前数字再判断。';if(key==='gap')message=test>train*2&&test-train>.3?'这次有训练与试卷差距，存在过拟合线索。有限样本的测量差异也会产生差距，不能只看一次分数下定论。':'这次误差差距没有明显支持这句话；请再比较数字与模型能力。';if(key==='balanced')message=train<2&&test<2?'这次两种MSE都低于2分²，与学到主要规律的解释相符；这是课堂观察范围，不是通用合格线。':'这次至少一种误差仍较大，暂不宜说两者都低。可以换挑战检验你的想法。';if(key==='uncertain')message='谨慎是合理的。固定模型后，再用更多独立数据检查，才能得到更可靠的判断。';$('ftReasonFeedback').textContent=message;});
  $('ftNewChallenge').addEventListener('click',()=>{challengeSeed++;newChallenge();render();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop('页面暂离，训练已暂停；回来后手动继续。');});window.addEventListener('pagehide',()=>stop('页面暂离，训练已暂停。'));
  window.FittingExperience={activate(){if(!data)initialize();active=true;render();},deactivate(){active=false;stop('离开实验，训练已暂停；回来后手动继续。');}};
})();
