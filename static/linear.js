'use strict';
(()=>{
  const $=id=>document.getElementById(id),root=$('linearWorkspace'),C=window.LinearCore;if(!root||!C)return;
  const NS='http://www.w3.org/2000/svg',initial=()=>({w:1,b:0}),fmt=(v,n=2)=>Math.abs(v)>=10000?v.toExponential(2):v.toFixed(n);
  let active=false,tab=0,data=null,model=initial(),observed=6,time=0,seed=42,kind='steady',secret=false,round=0,history=[],last=null,guess=null,lock=null,timer=null,mode=null;
  let surface=null,yaw=-34*Math.PI/180,manualMoves=0,transition=null,lossBefore=null,lossSource='',motionId=0;
  const reducedMotion=()=>Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const svg=(tag,attrs={},text)=>{const e=document.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;return e;};
  function limit(){const n=Number($('lrRounds').value);if(!Number.isInteger(n)||n<1||n>1000)throw Error('轮数上限请填1—1000的整数。');return n;}
  function controls(){let valid=true;try{limit();}catch{valid=false;}const busy=Boolean(mode);
    $('lrTrain').textContent=mode==='train'?'暂停学习':round?'继续自动学习':'开始自动学习';$('lrTrain').setAttribute('aria-pressed',String(mode==='train'));
    $('lrTrain').disabled=!active||mode==='observe'||(!mode&&(!valid||round>=Number($('lrRounds').value)));
    $('lrStep').disabled=!active||busy||!valid||round>=Number($('lrRounds').value);
    for(const id of ['lrRate','lrRounds','lrNoise','lrNewData','lrDefault','lrSecret','lrNoisy','lrAccelerate','lrResetModel','lrSpeedChallenge','lrStartChallenge','lrUnlock'])$(id).disabled=!active||busy;
    $('lrWeight').disabled=!active||busy||lock==='w';$('lrBias').disabled=!active||busy||lock==='b';$('lrGuess').disabled=!active||busy||Boolean(guess);$('lrSubmitGuess').disabled=!active||busy||observed<6||Boolean(guess);

  }
  function stop(message){if(timer!==null)clearTimeout(timer);timer=null;mode=null;transition=null;root.querySelectorAll('animate,animateTransform').forEach(e=>e.remove());if(message)$('lrTrainStatus').textContent=message;controls();}
  function parameterSliders(){for(const [id,key,baseMin,baseMax]of [['lrWeight','w',-1,7],['lrBias','b',-5,10]]){const n=model[key];$(id).min=String(Math.min(baseMin,Math.floor(n)));$(id).max=String(Math.max(baseMax,Math.ceil(n)));$(id).value=String(n);}$('lrWeightValue').textContent=fmt(model.w)+' cm/s';$('lrBiasValue').textContent=fmt(model.b)+' cm';}
  function formula(){parameterSliders();$('lrFormulaW').textContent=fmt(model.w);$('lrFormulaB').textContent=fmt(model.b);$('lrFormulaSample').textContent=`y = wx + b；在 ${fmt(time,1)} s：${fmt(model.w)} × ${fmt(time,1)} + (${fmt(model.b)}) ≈ ${fmt(C.predict(model,time))} cm（显示系数已四舍五入）`;;}
  function plot(){const s=$('lrPlot');s.replaceChildren();const yMin=-5,yMax=kind==='accelerating'?75:secret?45:35,left=55,right=692,top=20,bottom=348,xp=x=>left+x/8.5*(right-left),yp=y=>bottom-(y-yMin)/(yMax-yMin)*(bottom-top),within=y=>Math.max(yMin,Math.min(yMax,y));
    const defs=svg('defs'),clip=svg('clipPath',{id:'lrPlotClip'});clip.append(svg('rect',{x:left,y:top,width:right-left,height:bottom-top}));defs.append(clip);s.append(defs);
    for(let y=0;y<yMax;y+=kind==='accelerating'?10:5){s.append(svg('line',{x1:left,y1:yp(y),x2:right,y2:yp(y),stroke:'#ece5f1'}),svg('text',{x:left-10,y:yp(y)+4,'text-anchor':'end',fill:'#8d789f','font-size':12},String(y)));}
    for(let x=0;x<=8;x++){s.append(svg('line',{x1:xp(x),y1:top,x2:xp(x),y2:bottom,stroke:'#f3edf6'}),svg('text',{x:xp(x),y:bottom+18,'text-anchor':'middle',fill:'#b19bbf','font-size':11},String(x)));}
    s.append(svg('text',{x:left,y:12,fill:'#aa93ba','font-size':11},'位置 y / cm'),svg('text',{x:right,y:bottom+38,'text-anchor':'end',fill:'#aa93ba','font-size':11},'时间 x / s'));
    const g=svg('g',{'clip-path':'url(#lrPlotClip)'});
    if(tab>0){const line=svg('line',{id:'lrFittedLine',x1:xp(0),y1:yp(C.predict(model,0)),x2:xp(8.5),y2:yp(C.predict(model,8.5)),stroke:'#9370b7','stroke-width':3});
      if(transition&&!reducedMotion())for(const [attr,x]of [['y1',0],['y2',8.5]])line.append(svg('animate',{attributeName:attr,from:yp(C.predict(transition.before,x)),to:yp(C.predict(model,x)),dur:transition.duration+'s',fill:'remove'}));g.append(line);
      g.append(svg('line',{x1:xp(time),y1:top,x2:xp(time),y2:bottom,stroke:'#d4c0e3','stroke-dasharray':'5 4'}),svg('circle',{cx:xp(time),cy:yp(within(C.predict(model,time))),r:6,fill:'#a48ac4',stroke:'#fff','stroke-width':2}));}
    for(let i=0;i<observed;i++){const p=data.train[i],yhat=C.predict(model,p.x);
      if(tab>0&&$('lrResiduals').checked){const segment=svg('line',{'data-residual':i,x1:xp(p.x),y1:yp(p.y),x2:xp(p.x),y2:yp(yhat),stroke:'#d77fa2','stroke-width':3});if(transition&&!reducedMotion())segment.append(svg('animate',{attributeName:'y2',from:yp(C.predict(transition.before,p.x)),to:yp(yhat),dur:transition.duration+'s',fill:'remove'}));g.append(segment);}
      const circle=svg('circle',{cx:xp(p.x),cy:yp(p.y),r:6,fill:'#65a78b',stroke:'#fff','stroke-width':2,'aria-label':`${p.x}秒，观测${fmt(p.y)}厘米${tab===1?'，查看偏差':''}`});circle.append(svg('title',{},`${p.x}s · 观测${fmt(p.y)} cm`));if(tab===1){circle.setAttribute('tabindex','0');circle.setAttribute('role','button');circle.addEventListener('click',()=>selectPoint(i));circle.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectPoint(i);}});}g.append(circle);
    }
    if(guess&&tab===0){const p=data.test.find(p=>p.x===6),x=xp(6);g.append(svg('path',{d:`M${x} ${yp(p.y)-7}l7 7-7 7-7-7Z`,fill:'#dfb985',stroke:'#fff','stroke-width':2}));}
    if(tab===0&&observed===6){const x=xp(6),v=Number($('lrGuess').value);g.append(svg('line',{x1:x,y1:top,x2:x,y2:bottom,stroke:'#cdb7e2','stroke-dasharray':'5 5'}),svg('circle',{'data-guess-point':'true',cx:x,cy:yp(v),r:8,fill:'none',stroke:'#a17ac4','stroke-width':3,'stroke-dasharray':'3 2'}),svg('text',{x:x+13,y:Math.max(top+12,Math.min(bottom-10,yp(v)-12)),fill:'#9872af','font-size':12},guess?'你的预测':'x = 6，y = ?'));}
    $('lrTestLegend').hidden=tab!==0||!guess;
    s.append(g);s.setAttribute('aria-label',`横轴时间0到8秒，纵轴位置${yMin}到${yMax}厘米；${observed}个已观察训练点，${guess?'x=6的观测已揭晓':'x=6的观测未揭晓'}；${tab===0?'先观察与猜测':'预测直线 y='+fmt(model.w)+'x+'+fmt(model.b)}`);
  }
  function selectPoint(i){$('lrPoint').value=String(i);pointMath();$('lrPointMath').scrollIntoView?.({block:'nearest',behavior:reducedMotion()?'instant':'smooth'});}
  function pointMath(){root.querySelectorAll('[data-error-index]').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.errorIndex===$('lrPoint').value)));if(!observed){$('lrPointMath').textContent='先观察小车，得到第一条记录。';return;}const p=data.train[Math.min(Number($('lrPoint').value)||0,observed-1)],prediction=C.predict(model,p.x),error=prediction-p.y;$('lrPointMath').textContent=`${p.x}秒这一点：观测 ${fmt(p.y,4)} cm；预测 = ${fmt(model.w,4)} × ${p.x} + (${fmt(model.b,4)}) ≈ ${fmt(prediction,4)} cm。偏差 = ${fmt(prediction,4)} − (${fmt(p.y,4)}) ≈ ${fmt(error,4)} cm；平方误差 ≈ ${fmt(error*error,4)} cm²。显示值经过四舍五入，程序使用完整精度。`;}
  function guide(){
    const titles=['看这6个点：x = 6 时，y 会是多少？','拖动滑块，让直线靠近绿色点','先单步，再看电脑怎样沿坡调整','生成或导入数据，训练你的直线或平面'];
    const actions=[guess?'预测已揭晓。对照你的空心点和橙色观测点，再进入下一步，用直线表示规律。':'看右边 x = 0～5 的绿色点 → 拖动滑块移动 x = 6 的紫色空心点 → 提交预测并揭晓。',manualMoves?'对照：预测直线的粉色误差线 → 下方6个平方误差 → 曲面小球的高度。损失变小了吗？':'先只拖“速度 w”，再只拖“起点 b”。看直线、损失和橙球怎样一起变化。',round?'每轮按同一公式更新。先暂停，再切换学习率；要公平比较，可回到初始直线重新走。':'点击“单步学习一轮”。看灰点（出发）→ 橙箭头（实际更新）→ 橙球（到达），同时看看直线和损失。','① 选择二维或三维、随机生成，或导入自己的数据。② 点击训练，观察拟合。③ 检查留出数据，看新点的误差。'];
    $('lrGuideNumber').textContent=String(tab+1).padStart(2,'0');$('lrGuideTitle').textContent=titles[tab];$('lrGuideAction').textContent=actions[tab];$('lrGuideProgress').textContent=[guess?'已完成一次预测':'6个点 · 等你预测',manualMoves?`已调整 ${manualMoves} 次`:'动手调一调',`真实更新 ${round} 轮`,'独立数据与模型'][tab];
    [Boolean(guess),manualMoves>0,round>0].forEach((done,i)=>$(`lrTab${i}`).dataset.done=String(done));
    const loss=C.metrics(model,data.train).mse;$('lrManualScore').textContent=fmt(loss)+' cm²';$('lrManualFeedback').textContent=loss<1?'做到了！这是6个点整体的误差分。继续调未必更低，下一步试试电脑如何找方向。':'先只调一个参数，看损失升还是降；再换另一个参数。你的目标是让整体误差变小。';
  }
  function lossDetails(){
    if(observed<6)return;const m=C.metrics(model,data.train),sum=m.rows.reduce((s,p)=>s+p.squared,0);
    $('lrLossSum').textContent=`本条直线：6个平方误差之和 ${fmt(sum,3)} ÷ 6 = ${fmt(m.mse,3)} cm²（显示值四舍五入）`;
    if(!$('lrErrorBars').children.length)for(let i=0;i<6;i++){
      const button=document.createElement('button');button.type='button';button.className='lr-error-bar';button.dataset.errorIndex=String(i);button.innerHTML=`<span>${i}秒的点</span><strong></strong><span class="lr-bar-track"><i></i></span><small></small>`;button.addEventListener('click',()=>selectPoint(i));$('lrErrorBars').append(button);
    }
    m.rows.forEach((p,i)=>{const b=$('lrErrorBars').children[i];b.dataset.squared=String(p.squared);b.querySelector('strong').textContent=fmt(p.squared,3);b.querySelector('i').style.width=Math.min(100,p.squared/100*100)+'%';b.querySelector('small').textContent=p.squared>100?'cm² · 长条超出100，已截断':'cm² · 固定刻度0～100';b.setAttribute('aria-label',`${p.x}秒的点，偏差${fmt(p.error,3)}厘米，平方误差${fmt(p.squared,3)}平方厘米，查看计算`);});
  }
  function noteChange(before,source,duration=.18){
    lossBefore=C.metrics(before,data.train).mse;lossSource=source;transition={before:{...before},duration,id:++motionId};
  }
  function lossFeedback(){
    const loss=C.metrics(model,data.train).mse,e=$('lrLossChange');
    if(lossBefore===null){e.textContent='先动一动 w 或 b：同一张曲面上，小球会换一个位置。';e.dataset.direction='same';return;}
    const delta=loss-lossBefore;e.dataset.direction=Math.abs(delta)<1e-10?'same':delta<0?'down':'up';
    e.textContent=`${lossSource}：${fmt(lossBefore,3)} → ${fmt(loss,3)} cm²。${Math.abs(delta)<1e-10?'损失基本不变。':delta<0?'↓ 损失减少 '+fmt(-delta,3)+'，整体更贴近训练点。':'↑ 损失增加 '+fmt(delta,3)+'；这一步没有改善。'}${tab===2?' 读数显示本步终点。':''}`;
  }
  function drawSurface(rebuild=false){
    if(!surface||tab!==1&&tab!==2)return;
    const s=$('lrSurface'),inside=p=>p.w>=surface.bounds.wMin&&p.w<=surface.bounds.wMax&&p.b>=surface.bounds.bMin&&p.b<=surface.bounds.bMax;
    const project=p=>C.projectLoss(p,surface,yaw),point=m=>({...m,loss:C.metrics(m,data.train).mse});
    if(rebuild||!s.querySelector('[data-surface-mesh]')){
      s.replaceChildren();const defs=svg('defs'),arrow=svg('marker',{id:'lrSurfaceArrow',viewBox:'0 0 10 10',refX:8,refY:5,markerWidth:6,markerHeight:6,orient:'auto-start-reverse'});arrow.append(svg('path',{d:'M0 0L10 5L0 10Z',fill:'#d4903c'}));defs.append(arrow);s.append(defs);
      const mesh=svg('g',{'data-surface-mesh':'true'}),coords=surface.vertices.map(project);
      const cells=surface.cells.map(c=>({c,depth:c.reduce((v,i)=>v+coords[i].depth,0)/4})).sort((a,b)=>a.depth-b.depth);
      for(const {c}of cells){const loss=c.reduce((v,i)=>v+surface.vertices[i].loss,0)/4,t=loss/surface.maxLoss;const cell=svg('polygon',{points:c.map(i=>`${coords[i].x},${coords[i].y}`).join(' '),fill:`hsl(${160-125*t},${30+20*t}%,${83-13*t}%)`,stroke:'#ffffff80','stroke-width':.55,'data-loss':loss});mesh.append(cell);}
      s.append(mesh);
      const d=surface.bounds,origin={w:d.wMin,b:d.bMin,loss:0},o=project(origin),ends=[{...origin,w:d.wMax,label:'速度 w →'},{...origin,b:d.bMax,label:'起点 b →'},{...origin,loss:surface.maxLoss,label:'损失 J ↑'}];
      ends.forEach((end,i)=>{const q=project(end);s.append(svg('line',{x1:o.x,y1:o.y,x2:q.x,y2:q.y,stroke:'#8d78a1','stroke-width':1.3}));const label=svg('text',{x:Math.max(62,Math.min(490,q.x)),y:Math.max(20,Math.min(395,q.y+(i<2?23:-10))),'text-anchor':'middle',fill:'#765b8b','font-size':12},end.label);s.append(label);});
      for(const v of [0,.5,1]){
        const p=project({...origin,w:d.wMin+(d.wMax-d.wMin)*v}),q=project({...origin,b:d.bMin+(d.bMax-d.bMin)*v}),z=project({...origin,loss:surface.maxLoss*v});
        [[p,fmt(d.wMin+(d.wMax-d.wMin)*v,0),-5,13],[q,fmt(d.bMin+(d.bMax-d.bMin)*v,1),5,13],[z,fmt(surface.maxLoss*v,0),-10,0]].forEach(([a,label,dx,dy])=>s.append(svg('text',{x:a.x+dx,y:a.y+dy,'text-anchor':'end',fill:'#a18bad','font-size':10},label)));
      }
      s.append(svg('g',{'data-surface-overlay':'true'}));
    }
    const overlay=s.querySelector('[data-surface-overlay]');overlay.replaceChildren();
    const visibleHistory=history.filter(inside),segments=[];let pen=false,previous=null;for(const h of history){if(!inside(h)){pen=false;previous=null;continue;}if(previous)for(let i=1;i<5;i++){const t=i/5,q=project(point({w:previous.w+(h.w-previous.w)*t,b:previous.b+(h.b-previous.b)*t}));segments.push(`L${q.x} ${q.y}`);}const q=project(h);segments.push(`${pen?'L':'M'}${q.x} ${q.y}`);pen=true;previous=h;}
    if(visibleHistory.length>1)overlay.append(svg('path',{d:segments.join(' '),fill:'none',stroke:'#9370b6','stroke-width':2.5,opacity:.85,'data-descent-trail':'true'}));
    if(last&&inside(last.before)&&inside(last.after)){
      const a=project(point(last.before));overlay.append(svg('circle',{cx:a.x,cy:a.y,r:4,fill:'#b7a8c2',stroke:'#fff','stroke-width':1}));
      const path=[];for(let i=0;i<=20;i++){const t=i/20,m={w:last.before.w+(last.after.w-last.before.w)*t,b:last.before.b+(last.after.b-last.before.b)*t},q=project(point(m));path.push(`${i?'L':'M'}${q.x} ${q.y}`);}overlay.append(svg('path',{d:path.join(' '),fill:'none',stroke:'#d4903c','stroke-width':3,'marker-end':'url(#lrSurfaceArrow)','data-update-arrow':'true'}));
      overlay.append(svg('text',{x:a.x,y:a.y-11,'text-anchor':'middle','font-size':10,fill:'#a090ab'},'本步出发'));
    }
    const loss=C.metrics(model,data.train).mse;
    if(inside(model)){
      const current=point(model),q=project(current),floor=project({...model,loss:0});overlay.append(svg('line',{x1:q.x,y1:q.y,x2:floor.x,y2:floor.y,stroke:'#c5afc9','stroke-dasharray':'4 4'}));
      const marker=svg('g',{'data-current-marker':'true','data-w':model.w,'data-b':model.b,'data-loss':loss});marker.append(svg('circle',{cx:q.x,cy:q.y,r:13,fill:'#e9b969',opacity:.3,class:'lr-current-halo'}),svg('circle',{cx:q.x,cy:q.y,r:7,fill:'#e6a348',stroke:'#fff','stroke-width':2}));
      if(transition&&inside(transition.before)&&!reducedMotion()){
        const values=[],times=[];for(let i=0;i<=24;i++){const t=i/24,m={w:transition.before.w+(model.w-transition.before.w)*t,b:transition.before.b+(model.b-transition.before.b)*t},a=project(point(m));values.push(`${a.x-q.x} ${a.y-q.y}`);times.push(t);}marker.append(svg('animateTransform',{attributeName:'transform',type:'translate',values:values.join(';'),keyTimes:times.join(';'),calcMode:'linear',dur:transition.duration+'s',fill:'remove','data-real-mse-motion':transition.id}));
      }
      overlay.append(marker);
    }else overlay.append(svg('text',{x:280,y:42,'text-anchor':'middle','font-size':13,fill:'#b06773'},'当前参数超出固定视窗，请看下方真实读数'));
    $('lrSurfaceW').textContent=fmt(model.w,3);$('lrSurfaceB').textContent=fmt(model.b,3);$('lrSurfaceLoss').textContent=fmt(loss,3);
    $('lrSurfaceHint').textContent=`固定视窗：w ${surface.bounds.wMin}～${surface.bounds.wMax}，b ${surface.bounds.bMin}～${surface.bounds.bMax}。${inside(model)?'高度越低，6个训练点的平均平方误差越小。':'小球已离开视窗，没有把它伪装在边界上；可重置参数再试。'}${tab===2&&last?' 橙箭头是本轮实际更新，不是预设路线；方向来自损失的负梯度。':''}`;
    s.setAttribute('aria-label',`三维均方误差曲面，固定线性高度；当前速度w=${fmt(model.w,3)}，起点b=${fmt(model.b,3)}，损失${fmt(loss,3)}平方厘米；真实更新${round}轮。${inside(model)?'小球位于真实损失高度。':'参数超出视窗，小球隐藏。'}`);lossFeedback();
  }
  function chart(){const canvas=$('lrChart'),ctx=canvas.getContext('2d');if(!ctx)return;const w=canvas.width,h=canvas.height,l=49,r=w-15,t=15,b=h-28,max=Math.max(1,...history.map(p=>p.loss))*1.05;ctx.clearRect(0,0,w,h);ctx.font='10px Microsoft YaHei';if(observed<6){ctx.fillStyle='#b09abd';ctx.fillText('先完成6个点的观察，再比较自动学习曲线。',45,90);canvas.setAttribute('aria-label','尚未完成观察，训练曲线暂不显示');return;}for(let i=0;i<5;i++){const y=t+(b-t)*i/4;ctx.strokeStyle='#eee6f4';ctx.beginPath();ctx.moveTo(l,y);ctx.lineTo(r,y);ctx.stroke();ctx.fillStyle='#b09abd';ctx.fillText(fmt(max*(1-i/4),1),2,y+4);}ctx.strokeStyle='#a48ac4';ctx.lineWidth=2;ctx.beginPath();history.forEach((p,i)=>{const x=l+p.round/Math.max(1,round)*(r-l),y=b-p.loss/max*(b-t);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();ctx.fillStyle='#b09abd';for(let i=0;i<=4;i++)ctx.fillText(String(Math.round(round*i/4)),l+(r-l)*i/4-3,h-8);canvas.setAttribute('aria-label',`训练均方误差曲线：0至${round}轮，初始${fmt(history[0].loss)}，当前${fmt(history.at(-1).loss)} cm²`);}
  function render(){if(!data)return;formula();plot();$('lrObserved').textContent=`${observed} / 6`;$('lrLoss').textContent=observed?fmt(C.metrics(model,data.train.slice(0,observed)).mse):'—';$('lrRoundLabel').textContent=`${round} / ${$('lrRounds').value}`;$('lrDataHint').textContent=observed<6?'当前误差只针对已观察的点；增加点后不可直接与之前的数字比较。':kind==='accelerating'?'6个训练点呈弯曲趋势，线性模型只有速度和起点两个参数，不能让速度随时间变化。':'6个训练点全部参与学习。测量有误差时，一条直线通常不能同时穿过每个点。';
    const selectedPoint=$('lrPoint').value;
    $('lrPoint').replaceChildren(...data.train.slice(0,observed).map((p,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=`${p.x}秒 · 观测 ${fmt(p.y)} cm`;return o;}));$('lrPoint').value=String(Math.min(Number(selectedPoint)||0,Math.max(0,observed-1)));lossDetails();pointMath();if(tab===2)chart();else if(observed<6)chart();drawSurface();guide();controls();root.querySelectorAll('animate,animateTransform').forEach(e=>{e.setAttribute('begin','indefinite');e.beginElement?.();});transition=null;}
  function beginHistory(){round=0;last=null;lossBefore=null;transition=null;history=[{...model,round:0,loss:C.metrics(model,data.train).mse}];$('lrUpdate').textContent='点击“单步学习一轮”：先算当前坡度，再更新两个参数，最后比较前后损失。';$('lrGradientMath').textContent='尚未执行自动更新。w和b都是待学习的参数，一共2个。';}
  function newMission({newSeed=seed,newKind=kind,newSecret=secret}={}){stop();seed=newSeed;kind=newKind;secret=newSecret;data=C.dataset({seed,kind,secret,noise:Number($('lrNoise').value)});model=initial();observed=6;time=0;guess=null;lock=null;manualMoves=0;lossBefore=null;transition=null;surface=C.lossSurface(data.train);$('lrSurface').replaceChildren();$('lrGuess').max=String(kind==='accelerating'?75:secret?45:35);$('lrGuess').value='20';$('lrGuessValue').textContent='20.0 cm';$('lrGuessResult').textContent='先在坐标图上猜测，再提交揭晓；这份观测记录可能含有测量误差。';$('lrManualHint').textContent='速度错了，越往后可能偏得越多；起点错了，整条线的位置会偏。';$('lrTrainStatus').textContent='尚未自动学习。可以先手动调，再从当前直线开始。';$('lrChallengeHint').textContent=kind==='accelerating'?'任务：先拟合再测试，找出直线顾不了的地方。这个规律需要曲线表达。':secret?'任务：仅根据观测点调整速度与起点；真实参数暂不揭晓。':'先完成入门实验，再选择任务卡。';beginHistory();tab=0;tabState();render();}
  function tabState(focus=false){root.dataset.stage=String(tab);$('lrSurfaceCard').hidden=tab!==1&&tab!==2;$('lrLossCard').hidden=tab!==1;$('lrChartCard').hidden=tab!==2;$('lrPlotCard').hidden=tab===3;$('lrDataView').hidden=tab!==3;$('lrFormula').hidden=tab===0;$('lrResidualLabel').hidden=tab===0;$('lrLineLegend').hidden=tab===0;$('lrErrorLegend').hidden=tab===0;$('lrTestLegend').hidden=tab!==0||!guess;$('lrPlotTitle').textContent=['把6条记录变成6个点：猜 x = 6 的 y','① 你调的直线，贴近数据了吗？','① 参数更新，预测直线跟着变','自由数据拟合'][tab];if(tab===3&&active)window.LinearDataExperience?.activate();else window.LinearDataExperience?.deactivate();root.querySelectorAll('[data-lr-tab]').forEach((button,i)=>{button.setAttribute('aria-selected',String(tab===i));button.tabIndex=tab===i?0:-1;$(`lrPanel${i}`).hidden=tab!==i;if(tab===i&&focus)button.focus();});}
  function chooseTab(n,focus=false){if(!active)return;stop('切换环节，自动学习已暂停，参数保留。');window.LinearDataExperience?.deactivate();tab=n;if(n>0)observed=6;else time=Math.min(time,guess?6:Math.max(0,observed-1));tabState(focus);render();}
  $('lrGuess').addEventListener('input',()=>{if(!active||mode||guess)return;$('lrGuessValue').textContent=fmt(Number($('lrGuess').value),1)+' cm';plot();});
  $('lrSubmitGuess').addEventListener('click',()=>{if(!active||mode||observed<6||guess)return;const target=data.test.find(p=>p.x===6);guess={value:Number($('lrGuess').value),target:target.y};time=6;$('lrGuessResult').textContent=`你猜 x = 6 时 y = ${fmt(guess.value)} cm，第6秒观测为 ${fmt(target.y)} cm，相差 ${fmt(Math.abs(guess.value-target.y))} cm。${secret?'先保留真实速度与起点，继续用数据探索。':'这辆模拟车每秒前进3cm，从2cm处出发；观测另有测量误差。'}`;render();});
  for(const [id,key]of [['lrWeight','w'],['lrBias','b']])$(id).addEventListener('input',()=>{if(!active||mode||lock===key)return;const before={...model};model[key]=Number($(id).value);manualMoves++;beginHistory();noteChange(before,key==='w'?'你调整了速度 w':'你调整了起点 b');$('lrTrainStatus').textContent='手动改变了直线；下一次自动学习从当前参数重新计为第0轮。';render();});
  function challenge(which){if(!active||mode)return;observed=6;if(which==='speed'){model={w:1,b:data.b};lock='b';$('lrManualHint').textContent='起点已固定为这辆车的真实起点，只调速度。测量有误差时，最佳拟合速度不一定等于真实速度。';}else{model={w:data.w,b:0};lock='w';$('lrManualHint').textContent='速度已固定为这辆车的初始真实速度，只调起点。加速任务中，仅调起点无法解释所有点。';}beginHistory();render();}
  $('lrSpeedChallenge').addEventListener('click',()=>challenge('speed'));$('lrStartChallenge').addEventListener('click',()=>challenge('start'));$('lrUnlock').addEventListener('click',()=>{if(active&&!mode){lock=null;$('lrManualHint').textContent='两个参数均可调整。只调速度让线绕截距转动，只调起点让整条线上下移动。';controls();}});
  function advance(){last=C.step(model,data.train,Number($('lrRate').value));model=last.after;round++;history.push({...model,round,loss:last.lossAfter});noteChange(last.before,`第${round}轮梯度下降`,mode==='train'&&Number($('lrPace').value)===90?.065:.65);$('lrUpdate').textContent=`第${round}轮：速度 ${fmt(last.before.w,4)} → ${fmt(model.w,4)}，起点 ${fmt(last.before.b,4)} → ${fmt(model.b,4)}。本轮训练误差 ${fmt(last.lossBefore,4)} → ${fmt(last.lossAfter,4)} cm²。`;$('lrGradientMath').textContent=`w新 = ${fmt(last.before.w,6)} − ${last.rate} × (${fmt(last.gradient.w,6)}) ≈ ${fmt(model.w,6)}；b新 = ${fmt(last.before.b,6)} − ${last.rate} × (${fmt(last.gradient.b,6)}) ≈ ${fmt(model.b,6)}。计算保留完整精度，显示经过四舍五入。`;}
  function finishRound(){if(history.at(-1).loss>1e6||Math.max(Math.abs(model.w),Math.abs(model.b))>10000){stop('误差持续放大：学习率过大时会越走越偏。请减小学习率，并点击“回到初始直线”。');return true;}if(round>=limit()){stop('已到轮数上限。看看直线与误差，再到第04步自由数据实验；也可以提高上限继续。');return true;}return false;}
  function trainTick(){timer=setTimeout(()=>{timer=null;if(!active||document.hidden||mode!=='train'){stop();return;}try{advance();render();if(!finishRound())trainTick();}catch(e){stop(e.message);}},Number($('lrPace').value));}
  $('lrTrain').addEventListener('click',()=>{if(!active||document.hidden||mode==='observe')return;if(mode==='train'){stop('学习已暂停，当前参数与进度保留。');return;}try{if(round>=limit())return;observed=6;lock=null;mode='train';$('lrTrainStatus').textContent='正在学习：每轮根据6个训练点的误差，同时更新w与b。';controls();trainTick();}catch(e){stop(e.message);}});
  $('lrStep').addEventListener('click',()=>{if(!active||mode||document.hidden)return;try{if(round>=limit())return;observed=6;lock=null;advance();render();if(!finishRound())$('lrTrainStatus').textContent='完成一次真实梯度下降。两参数都来自同一批更新前的误差。';}catch(e){stop(e.message);}});
  $('lrResetModel').addEventListener('click',()=>{if(!active||mode)return;model=initial();lock=null;beginHistory();$('lrTrainStatus').textContent='直线已回到 w=1、b=0；当前数据保持不变。';render();});
  for(const id of ['lrRate','lrRounds'])$(id).addEventListener('change',()=>{if(!data)return;try{limit();$('lrTrainStatus').textContent='设置已改变，参数保留；提高轮数上限可以继续学习。';}catch(e){$('lrTrainStatus').textContent=e.message;}controls();$('lrRoundLabel').textContent=`${round} / ${$('lrRounds').value}`;});
  $('lrPoint').addEventListener('change',pointMath);$('lrResiduals').addEventListener('change',()=>{if(data)plot();});
  $('lrViewAngle').addEventListener('input',()=>{yaw=Number($('lrViewAngle').value)*Math.PI/180;drawSurface(true);});$('lrResetView').addEventListener('click',()=>{yaw=-34*Math.PI/180;$('lrViewAngle').value='-34';drawSurface(true);});
  $('lrNoise').addEventListener('change',()=>{if(active&&!mode)newMission();});$('lrNewData').addEventListener('click',()=>{if(active&&!mode)newMission({newSeed:seed+173,newSecret:true,newKind:'steady'});});$('lrSecret').addEventListener('click',()=>{if(active&&!mode)newMission({newSeed:seed+173,newSecret:true,newKind:'steady'});});
  $('lrDefault').addEventListener('click',()=>{if(active&&!mode){$('lrNoise').value='.4';newMission({newSeed:42,newSecret:false,newKind:'steady'});}});$('lrNoisy').addEventListener('click',()=>{if(active&&!mode){$('lrNoise').value='1.5';newMission();$('lrChallengeHint').textContent='保留同一小车、同一组随机测量扰动，只放大测量误差并重训。看看直线为什么难以穿过所有点。';}});$('lrAccelerate').addEventListener('click',()=>{if(active&&!mode)newMission({newKind:'accelerating'});});
  root.querySelectorAll('[data-lr-tab]').forEach(b=>{b.addEventListener('click',()=>chooseTab(Number(b.dataset.lrTab)));b.addEventListener('keydown',e=>{const n={ArrowRight:(tab+1)%4,ArrowLeft:(tab+3)%4,Home:0,End:3}[e.key];if(n!==undefined){e.preventDefault();chooseTab(n,true);}});});root.querySelectorAll('[data-lr-next]').forEach(b=>b.addEventListener('click',()=>chooseTab(Number(b.dataset.lrNext),true)));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop('页面隐藏，观察与学习已暂停，返回后手动继续。');});window.addEventListener('pagehide',()=>{active=false;stop();});
  window.LinearExperience={activate(){active=true;if(!data)newMission();else{tabState();render();}},deactivate(){active=false;window.LinearDataExperience?.deactivate();stop('离开实验，观察与学习已暂停。返回后手动继续。');}};
})();
