'use strict';
(() => {
  const $=id=>document.getElementById(id),root=$('ganWorkspace'),C=window.GANCore;if(!root||!C)return;
  let active=false,running=false,timer=null,model=null,history=[],snapshots=[],viewSeed=2026,zs=C.noise(6,2026),viewBaseline=[],mode='both',game=null,gameCount=0;
  const fixedProbe=C.noise(24,827),pct=x=>(x*100).toFixed(1)+'%';
  const fields=['ganPattern','ganRounds','ganJudgeSteps','ganGeneratorSteps','ganDRate','ganGRate','ganMode'];
  const config=()=>({mode,dSteps:Number($('ganJudgeSteps').value),gSteps:Number($('ganGeneratorSteps').value),dRate:Number($('ganDRate').value),gRate:Number($('ganGRate').value)});
  function limit(){const n=Number($('ganRounds').value);if(!Number.isInteger(n)||n<1||n>1000)throw Error('轮数上限请填1—1000的整数。');return n;}
  function grid(values,label){
    const holder=document.createElement('div');holder.className='gan-pattern';holder.setAttribute('role','img');holder.setAttribute('aria-label',label+'；按行亮灭：'+values.map(v=>Number(v>=.5)).join(''));
    values.forEach(v=>{const cell=document.createElement('i');cell.style.setProperty('--lit',String(v));holder.append(cell);});return holder;
  }
  function figure(values,label){const f=document.createElement('figure'),caption=document.createElement('figcaption');caption.textContent=label;f.append(grid(values,label),caption);return f;}
  function controls(){
    let valid=true,target=0;try{target=limit();}catch{valid=false;}
    $('ganTrain').textContent=running?'暂停训练':model?.round?'继续训练':mode==='both'?'开始轮流训练':mode==='judge'?'训练判别器':'训练生成器';$('ganTrain').setAttribute('aria-pressed',String(running));
    $('ganTrain').disabled=!active||(!running&&(!valid||model?.round>=target));$('ganStep').disabled=!active||running||!valid||model?.round>=target;
    $('ganReset').disabled=!active||running;$('ganFreshNoise').disabled=!active||running;fields.forEach(id=>$(id).disabled=running);
    $('ganNewGame').disabled=!active||running;$('ganGuessReal').disabled=!active||running||!game||game.answered;$('ganGuessFake').disabled=$('ganGuessReal').disabled;
    root.querySelectorAll('[data-gan-challenge]').forEach(b=>b.disabled=!active||running);
  }
  function stop(message){running=false;if(timer!==null)clearTimeout(timer);timer=null;if(message)$('ganStatus').textContent=message;controls();}
  function sampleGallery(){
    const real=$('ganRealGallery');real.replaceChildren();for(const p of model.data)real.append(figure(p.pixels,p.name));
    const holder=$('ganGallery');holder.replaceChildren();
    zs.forEach((z,i)=>{
      const values=model.generate(z),item=document.createElement('article');item.className='gan-sample';const title=document.createElement('h4');title.textContent=`随机输入 ${i+1}：(${z.map(n=>n.toFixed(2)).join(', ')})`;
      const row=document.createElement('div');row.className='gan-sample-row';row.append(figure(viewBaseline[i],'本组输入初见时'),figure(values,'当前输出'));
      const score=document.createElement('p');score.textContent='判别器认为来自样本库：'+pct(model.judge(values));item.append(title,row,score);holder.append(item);
    });
    $('ganGalleryHint').textContent=`已进行 ${model.round} 轮操作 · 随机输入固定，换一组不会训练`;
    $('ganStructure').textContent=`生成器 2 → 16 → 25（${model.generator.parameters()}参数）　判别器 25 → 16 → 1（${model.discriminator.parameters()}参数）`;
  }
  function chart(){
    const canvas=$('ganChart'),ctx=canvas.getContext('2d');if(!ctx)return;const w=canvas.width,h=canvas.height,left=43,right=w-18,top=18,bottom=h-30,max=Math.max(1,...history.flatMap(p=>[p.dLoss,p.gLoss]))*1.05;
    ctx.clearRect(0,0,w,h);ctx.font='11px Microsoft YaHei';
    for(let i=0;i<5;i++){const y=top+(bottom-top)*i/4;ctx.strokeStyle='#eee7f3';ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();ctx.fillStyle='#927b9b';ctx.fillText((max*(1-i/4)).toFixed(1),4,y+4);}
    const end=Math.max(1,model.round);for(const [key,color]of [['dLoss','#8a71b4'],['gLoss','#6ca18c']]){ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();history.forEach((p,i)=>{const x=left+p.round/end*(right-left),y=bottom-p[key]/max*(bottom-top);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();}
    ctx.fillStyle='#927b9b';for(let i=0;i<=4;i++)ctx.fillText(String(Math.round(end*i/4)),left+(right-left)*i/4-3,h-8);
    canvas.setAttribute('aria-label',`损失曲线，横轴0至${model.round}轮；紫色判别器、绿色生成器。当前损失${history.at(-1).dLoss.toFixed(3)}与${history.at(-1).gLoss.toFixed(3)}`);
  }
  function filmstrip(){const holder=$('ganFilmstrip');holder.replaceChildren();for(const s of snapshots)holder.append(figure(s.pixels,'第'+s.round+'轮'));}
  function explanation(){
    const texts={both:'① 固定生成器，更新判别器，学习区分样本库和生成作品。② 固定判别器的权重，让误差经过判别器传回生成器，更新生成器。',judge:'本轮只更新判别器。生成器权重和同一随机输入的作品保持不变；改变的是判别器的判断。',generator:'本轮只更新生成器。判别器权重固定，但仍参与计算反馈；生成器可能只利用它的弱点。'};
    $('ganReading').textContent=texts[mode];$('ganDUpdates').textContent=String(model.dUpdates);$('ganGUpdates').textContent=String(model.gUpdates);
  }
  function render(){
    if(!model)return;const m=model.metrics(fixedProbe);$('ganDisLoss').textContent=m.dLoss.toFixed(3);$('ganGenLoss').textContent=m.gLoss.toFixed(3);$('ganJudgeAccuracy').textContent=pct(m.accuracy);$('ganDiversity').textContent=pct(m.difference);
    $('ganNearError').textContent=pct(m.nearestError);$('ganCoverage').textContent=`${m.coverage} / ${m.total}`;$('ganRoundLabel').textContent=`第 ${model.round} / ${$('ganRounds').value} 轮`;
    $('ganObservation').textContent=model.round===0?'尚未训练。随机输出之间有差异，也可能完全不像样本；“变化多”本身不说明学得好。':model.data.length===1?'本实验只有一种真实图案。多张作品相似是合理现象；下一关再换多种图案，检查是否漏学。':m.coverage<model.data.length?'尚未覆盖所有样式。若多张作品十分相似，可能只学会少数样式；结合画廊和误差观察，不能只看判别器分数。':'当前固定24组随机输入接近了所有样式；这只是教学对照，继续训练仍可能变化。';
    sampleGallery();chart();filmstrip();explanation();controls();
  }
  function newGame(){
    if(!model)return;const r=C.noise(3,1701+gameCount++*7919),isReal=r[0][0]>=0;
    game={isReal,pixels:isReal?model.data[Math.floor(Math.abs(r[0][1])*model.data.length)%model.data.length].pixels.slice():model.generate(r[1]),answered:false};game.score=model.judge(game.pixels);
    $('ganMystery').replaceChildren(grid(game.pixels,'来源待猜的图案'));$('ganGameResult').textContent='这一张来自样本库，还是生成器？先猜，再看判别器。';controls();
  }
  function guess(answer){if(!active||running||!game||game.answered)return;game.answered=true;$('ganGameResult').textContent=`${answer===game.isReal?'猜对了！':'这次猜错了。'}来源是${game.isReal?'样本库':'生成器'}。出题时判别器给出的“来自样本库”分数为 ${pct(game.score)}。${(game.score>=.5)===game.isReal?'这次它也判断正确。':'这次它判断错了。'} 真/假表示来源，不是好看/难看。`;controls();}
  function reset(){
    stop();model=new C.GAN({kind:$('ganPattern').value});viewSeed=2026;zs=C.noise(6,viewSeed);viewBaseline=zs.map(z=>model.generate(z));history=[model.metrics(fixedProbe)];snapshots=[{round:0,pixels:model.generate(zs[0])}];gameCount=0;
    $('ganStatus').textContent='尚未训练：先猜真假，再点击单步，或开始训练。';$('ganChallengeHint').textContent=model.kind==='single'?'① 点击开始训练，比较第0轮与第100轮后的十字。② 暂停，换随机数：是否仍像十字？只有一种样本，不要求画出多种物品。':'① 从同一随机起点训练。② 对照样本库，看固定24组输入覆盖了几种样式。③ 调整双方更新次数后重新开始，比较像样程度和变化；改善并非必然。';render();newGame();
  }
  function advance(){
    model.trainRound(config());history.push(model.metrics(fixedProbe));
    if(model.round===1||model.round%25===0||model.round===limit()){snapshots.push({round:model.round,pixels:model.generate(zs[0])});if(snapshots.length>8)snapshots.splice(1,1);}
  }
  function schedule(){timer=setTimeout(()=>{timer=null;if(!active||document.hidden||!running){stop();return;}try{for(let i=0;i<4&&model.round<limit();i++)advance();render();if(model.round>=limit())stop('已到轮数上限。先看图案，再比较分数和样式覆盖。可增加上限继续。');else schedule();}catch(error){stop(error.message);}},40);}
  $('ganTrain').addEventListener('click',()=>{if(!active||document.hidden)return;if(running){stop('训练已暂停，双方权重保留。');return;}try{if(model.round>=limit())return;running=true;controls();$('ganStatus').textContent='正在训练：'+({both:'双方轮流学习',judge:'只学习判断真假',generator:'只学习利用判别器反馈'})[mode];schedule();}catch(error){stop(error.message);}});
  $('ganStep').addEventListener('click',()=>{if(!active||running||document.hidden)return;try{if(model.round>=limit())return;advance();render();$('ganStatus').textContent='完成一轮操作。查看下方哪些网络的更新次数增加了。';}catch(error){stop(error.message);}});
  $('ganReset').addEventListener('click',()=>{if(active&&!running)reset();});$('ganPattern').addEventListener('change',()=>{if(active&&!running)reset();});
  $('ganFreshNoise').addEventListener('click',()=>{if(!active||running)return;zs=C.noise(6,viewSeed+=17);viewBaseline=zs.map(z=>model.generate(z));snapshots=[{round:model.round,pixels:model.generate(zs[0])}];render();$('ganStatus').textContent='只更换展示输入，权重和固定评测没有变化；本组初见图和成长相册从当前状态开始。';});
  $('ganMode').addEventListener('change',()=>{mode=$('ganMode').value;explanation();controls();});
  for(const id of ['ganRounds','ganJudgeSteps','ganGeneratorSteps','ganDRate','ganGRate'])$(id).addEventListener('change',()=>{if(!model)return;try{limit();$('ganStatus').textContent='设置已改变，保留当前权重；重新开始可从同一随机起点比较。';}catch(error){$('ganStatus').textContent=error.message;}controls();});
  $('ganNewGame').addEventListener('click',()=>{if(active&&!running)newGame();});$('ganGuessReal').addEventListener('click',()=>guess(true));$('ganGuessFake').addEventListener('click',()=>guess(false));
  root.querySelectorAll('[data-gan-challenge]').forEach(b=>b.addEventListener('click',()=>{
    if(!active||running)return;const kind=b.dataset.ganChallenge;$('ganPattern').value=kind==='first'?'single':'bars';mode='both';$('ganMode').value=mode;$('ganJudgeSteps').value='1';$('ganGeneratorSteps').value='2';$('ganDRate').value='.003';$('ganGRate').value='.003';$('ganRounds').value='300';reset();
    $('ganChallengeHint').textContent=kind==='first'?'① 点击开始训练，比较第0轮与第100轮后的十字。② 暂停，换随机数：是否仍像十字？只有一种样本，不要求画出多种物品。':'① 用同样参数训练横线与竖线。② 看24个固定随机输入覆盖几种样式。③ 尝试调整双方更新次数、从同一起点重来；有变化不保证像样，高分也不保证覆盖完整。';
  }));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop('页面隐藏，训练暂停，权重保留。');});window.addEventListener('pagehide',()=>{active=false;stop();});
  window.GANExperience={activate(){active=true;if(!model)reset();else render();},deactivate(){active=false;stop('离开实验，训练已暂停。返回后手动继续。');}};
})();
