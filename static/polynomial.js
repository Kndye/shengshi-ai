'use strict';
(()=>{
  const $=id=>document.getElementById(id),root=$('polynomialWorkspace'),C=window.PolynomialCore;if(!root||!C)return;
  const NS='http://www.w3.org/2000/svg',colors={1:'#7c8ca7',2:'#976bb7',3:'#4b9d93',5:'#d0924f'},fmt=(v,n=3)=>Math.abs(v)>=10000?v.toExponential(3):v.toFixed(n);
  const guides=[['看绿色点，小球先升高还是先降低？','拖动预测高度 → 提交预测 → 分别点“拟合直线”和“拟合二次曲线”，看哪种能表示先升后降。'],['先让 a = 0，再把直线弯起来','一次只拖一个参数，看曲线和粉色误差线。再选一个时刻，看 ax²、bx、c 怎样相加得到预测高度。'],['次数决定能画什么，轮数决定学了多久','先选2次 → 单步1轮 → 开始训练。再换1次训练，观察直线能否表达先升后降。'],['同一份数据，比训练点以外的表现','先点“同起点训练四种次数” → 等待完成 → 检查新数据。再改变测量误差，重复对照。']];
  let active=false,tab=0,data=null,models={},degree=2,manual={a:0,b:1,c:2},probe=2,guess=null,intro='none',introModels={},snapshot=null,timer=null,mode=null,comparison=null;
  const svg=(tag,attrs={},text)=>{const el=document.createElementNS(NS,tag);for(const[k,v]of Object.entries(attrs))el.setAttribute(k,String(v));if(text!==undefined)el.textContent=text;return el;};
  const rounds=id=>{const v=Number($(id).value);if(!Number.isInteger(v)||v<1||v>2000)throw Error('训练轮数请填1—2000的整数。');return v;};
  const rate=id=>{const v=Number($(id).value);if(![.01,.08,.2].includes(v))throw Error('请选择列表中的学习率。');return v;};
  const signature=()=>JSON.stringify(C.degrees.map(d=>[models[d].round,models[d].model.weights]));
  function resetAll(){models={};for(const d of C.degrees){const model=C.initial(d,data.train);models[d]={model,round:0,history:[C.metrics(model,data.train).mse]};}comparison=null;}
  function controls(){
    let valid=true,compareValid=true;try{rounds('prRounds');rate('prRate');}catch{valid=false;}try{rounds('prCompareRounds');rate('prCompareRate');}catch{compareValid=false;}
    const busy=Boolean(mode),r=models[degree]?.round||0;
    root.querySelectorAll('input,select,[data-pr-degree]').forEach(e=>e.disabled=!active||busy);
    for(const id of ['prFlatten','prManualReset','prIntroNone','prIntroLine','prIntroCurve','prResetModel'])$(id).disabled=!active||busy;
    $('prReveal').disabled=!active||guess!==null;$('prGuess').disabled=!active||guess!==null;
    $('prTrain').textContent=mode==='single'?'暂停训练':r?'继续训练':'开始训练';$('prTrain').setAttribute('aria-pressed',String(mode==='single'));
    $('prTrain').disabled=!active||mode==='compare'||(!busy&&(!valid||r>=Number($('prRounds').value)));
    $('prStep').disabled=!active||busy||!valid||r>=Number($('prRounds').value);
    $('prCompareTrain').textContent=mode==='compare'?'暂停这次对照':'同起点训练四种次数';$('prCompareTrain').setAttribute('aria-pressed',String(mode==='compare'));
    $('prCompareTrain').disabled=!active||mode==='single'||(!busy&&!compareValid);
    $('prCompareResume').disabled=!active||busy||!comparison||comparison.done>=comparison.target;
    $('prEvaluate').disabled=!active||busy;
  }
  function stop(message){const was=mode;if(timer!==null)clearTimeout(timer);timer=null;mode=null;if(message&&was)$('pr'+(was==='compare'?'Compare':'Train')+'Status').textContent=message;controls();}
  function update(d,r){const s=models[d];s.model=C.step(s.model,data.train,r);s.round++;s.history.push(C.metrics(s.model,data.train).mse);}
  function schedule(){timer=setTimeout(tick,24);}
  function tick(){timer=null;if(!active||document.hidden||!mode){stop('已暂停，返回后可继续。');return;}
    try{if(mode==='single'){update(degree,rate('prRate'));$('prTrainStatus').textContent=`${degree}次模型已真实更新 ${models[degree].round} 轮。`;if(models[degree].round>=rounds('prRounds'))stop(`已到上限 ${models[degree].round} 轮。可提高上限继续，或换次数比较。`);}
      else{for(const d of C.degrees)update(d,comparison.rate);comparison.done++;$('prCompareStatus').textContent=`四种次数各完成 ${comparison.done} / ${comparison.target} 轮；共同学习率 ${comparison.rate}。`;if(comparison.done>=comparison.target)stop(`对照训练完成：四种次数各 ${comparison.done} 轮，学习率 ${comparison.rate}。现在检查新数据。`);}
    }catch(e){stop(e.message);}render();if(mode)schedule();
  }
  function formula(coeff){const powers=['','x','x²','x³','x⁴','x⁵'];return 'y ≈ '+coeff.map((v,i)=>({v,i})).reverse().map(({v,i},j)=>(j?(v<0?' − ':' + '):(v<0?'−':''))+fmt(Math.abs(v),4)+powers[i]).join('');}
  function showFormula(){
    let coeff=null,m=null;
    if(tab===0&&intro!=='none'){m=introModels[intro];coeff=C.coefficients(m);}
    if(tab===1)coeff=[manual.c,manual.b,manual.a];
    if(tab===2){m=models[degree].model;coeff=C.coefficients(m);}
    $('prMetrics').hidden=!coeff;$('prFormula').hidden=!coeff;$('prFullFormula').hidden=!coeff||coeff.length<=3;
    if(!coeff)return;
    $('prLoss').textContent=fmt(tab===1?C.manualMetrics(manual,data.train).mse:C.metrics(m,data.train).mse)+' m²';
    $('prRound').textContent=tab===1?'手动调整':tab===0?'400 · 示例':String(models[degree].round);
    $('prParams').textContent=String(coeff.length);
    $('prFormula').textContent=coeff.length<=3?formula(coeff)+'（显示值四舍五入）':`${degree}次模型：y = a${degree}x${degree===5?'⁵':'³'} + … + a₁x + a₀；共${degree+1}个参数。展开查看当前数值。`;
    $('prFormulaDetails').textContent=formula(coeff)+'。显示值四舍五入，推理与损失使用完整精度。';
  }
  function plot(){
    const s=$('prPlot');s.replaceChildren();const left=58,right=728,top=28,bottom=395,yMin=-3,yMax=18,xMax=5.7,xp=x=>left+x/xMax*(right-left),yp=y=>bottom-(y-yMin)/(yMax-yMin)*(bottom-top);
    const defs=svg('defs'),clip=svg('clipPath',{id:'prPlotClip'});clip.append(svg('rect',{x:left,y:top,width:right-left,height:bottom-top}));defs.append(clip);s.append(defs);
    for(let y=-3;y<=18;y+=3)s.append(svg('line',{x1:left,y1:yp(y),x2:right,y2:yp(y),stroke:'#ece5f1'}),svg('text',{x:left-10,y:yp(y)+4,'text-anchor':'end',fill:'#8d789f','font-size':12},y));
    for(let x=0;x<=5;x++)s.append(svg('line',{x1:xp(x),y1:top,x2:xp(x),y2:bottom,stroke:'#f1ebf6'}),svg('text',{x:xp(x),y:bottom+20,'text-anchor':'middle',fill:'#8d789f','font-size':12},x));
    s.append(svg('text',{x:left,y:16,fill:'#8d789f','font-size':12},'高度 y / 米'),svg('text',{x:right,y:bottom+42,'text-anchor':'end',fill:'#8d789f','font-size':12},'时间 x / 秒'));
    const g=svg('g',{'clip-path':'url(#prPlotClip)'}),curves=[];
    if(tab===0&&intro!=='none')curves.push({fn:x=>C.predict(introModels[intro],x),color:colors[intro==='line'?1:2],label:intro==='line'?'1次直线示例':'2次曲线示例'});
    if(tab===1)curves.push({fn:x=>C.manual(manual,x).y,color:colors[2],label:'手调二次模型'});
    if(tab===2)curves.push({fn:x=>C.predict(models[degree].model,x),color:colors[degree],label:`${degree}次 · ${models[degree].round}轮`});
    if(tab===3)for(const d of C.degrees)curves.push({fn:x=>C.predict(models[d].model,x),color:colors[d],label:`${d}次 · ${models[d].round}轮`});
    let clipped=false;
    for(const curve of curves){let path='';for(let i=0;i<=180;i++){const x=i/180*5.6,y=curve.fn(x);clipped ||= y<yMin||y>yMax;path+=`${i?'L':'M'}${xp(x)} ${yp(y)} `;}g.append(svg('path',{d:path,fill:'none',stroke:curve.color,'stroke-width':3,'data-pr-curve':curve.label}));}
    if(tab===1)for(const p of data.train)g.append(svg('line',{x1:xp(p.x),x2:xp(p.x),y1:yp(p.y),y2:yp(C.manual(manual,p.x).y),stroke:'#db99b3','stroke-width':2,'data-pr-residual':p.x}));
    for(const p of data.train){const dot=svg('circle',{cx:xp(p.x),cy:yp(p.y),r:6,fill:'#65a78b',stroke:'#fff','stroke-width':2});dot.append(svg('title',{},`${fmt(p.x,2)} 秒 · 观测 ${fmt(p.y,4)} 米`));g.append(dot);}
    if(tab===3&&snapshot)for(const p of data.test){const x=xp(p.x),y=yp(p.y),dot=svg('path',{d:`M${x} ${y-6}l6 6-6 6-6-6Z`,fill:'#d9ad65',stroke:'#fff','stroke-width':1.5,'data-pr-test':p.x});dot.append(svg('title',{},`固定留出点 ${fmt(p.x,2)} 秒 · ${fmt(p.y,4)} 米；未参与训练`));g.append(dot);}
    if(tab===0){const x=xp(data.guessX);g.append(svg('line',{x1:x,y1:top,x2:x,y2:bottom,stroke:'#baa1d3','stroke-dasharray':'5 5'}),svg('circle',{cx:x,cy:yp(Number($('prGuess').value)),r:8,fill:'none',stroke:colors[2],'stroke-width':3,'data-pr-guess':'true'}));if(guess!==null){const y=yp(data.guess.y);g.append(svg('path',{d:`M${x} ${y-7}l7 7-7 7-7-7Z`,fill:'#d9ad65',stroke:'#fff','stroke-width':2}));}}
    if(tab===1){const y=C.manual(manual,probe).y;g.append(svg('line',{x1:xp(probe),y1:top,x2:xp(probe),y2:bottom,stroke:'#b99dd0','stroke-dasharray':'5 4'}),svg('circle',{cx:xp(probe),cy:yp(y),r:7,fill:colors[2],stroke:'#fff','stroke-width':2,'data-pr-probe':y}));}
    s.append(g);s.setAttribute('aria-label',`横轴时间0到5.7秒；纵轴高度−3到18米。10个训练点。${curves.map(c=>c.label).join('；')}。${clipped?'部分预测超出显示范围。':''}`);
    $('prPlotTitle').textContent=['小球高度记录 · 先升后降','你调的曲线 · 粉线表示预测偏差',`${degree}次模型 · 每轮真实调整`, '同一坐标中比较四种次数'][tab];
    $('prLegend').replaceChildren();for(const[label,color]of [['训练观测点','#65a78b'],...curves.map(c=>[c.label,c.color]),...(tab===3&&snapshot?[['固定新数据','#d9ad65']]:[]),...(tab===0?[[guess===null?'你的预测':'你的预测 / 金色观测',colors[2]]]:[])]){const el=document.createElement('span');el.textContent='● '+label;el.style.color=color;$('prLegend').append(el);}
    $('prPlotNote').textContent=(clipped?'部分曲线超出固定高度范围，已裁剪；损失仍按真实数值计算。 ':'坐标范围固定，便于对照。 ')+(tab===3?'固定新点与训练点错开，包含少量超出训练时间范围的点；训练只用绿色点。':tab===0?'5.5秒用于猜测，不属于后面的10个留出点。':tab===1?'粉色误差线越长，该点的平方误差越大。':'观察同一组绿色点：训练时曲线逐步移动，下方损失记录真实变化。');
  }
  function contributions(){
    $('prContributionCard').hidden=tab!==1;if(tab!==1)return;const parts=C.manual(manual,probe),max=Math.max(1,...parts.terms.map(Math.abs));$('prContributions').replaceChildren();
    parts.terms.forEach((v,i)=>{const el=document.createElement('div');el.className='pr-term';el.style.setProperty('--term',['#a76eb6','#4c9b95','#c59154'][i]);el.dataset.value=String(v);el.innerHTML='<b></b><strong></strong><span></span><div class="pr-term-track"><i></i></div>';el.querySelector('b').textContent=['ax² · 二次项','bx · 一次项','c · 常数项'][i];el.querySelector('strong').textContent=(v>=0?'+':'−')+fmt(Math.abs(v),2);el.querySelector('span').textContent=[`${fmt(manual.a,2)} × ${fmt(probe,1)}²`,`${fmt(manual.b,2)} × ${fmt(probe,1)}`,`${fmt(manual.c,2)}，不随 x 改变`][i];el.querySelector('i').style.width=Math.abs(v)/max*100+'%';$('prContributions').append(el);});
    $('prContributionAt').textContent=`x = ${fmt(probe,1)} 秒`;$('prContributionSum').textContent=`预测高度 = ${parts.terms.map(v=>'('+fmt(v,3)+')').join(' + ')} = ${fmt(parts.y,3)} 米。${parts.y<0?'这个参数组合预测了负高度；课堂模拟中的参数不一定符合真实小球运动。':''}`;
  }
  function chart(){
    $('prTrainingCard').hidden=tab!==2&&tab!==3;if(tab!==2&&tab!==3)return;const s=$('prChart');s.replaceChildren();const ds=tab===3?C.degrees:[degree],left=60,right=730,top=20,bottom=178,maxY=Math.max(1,...ds.map(d=>models[d].history[0]))*1.08,maxX=Math.max(1,tab===3?(comparison?.target||Number($('prCompareRounds').value)||400):(Number($('prRounds').value)||400),...ds.map(d=>models[d].round)),xp=x=>left+x/maxX*(right-left),yp=y=>bottom-y/maxY*(bottom-top);
    for(let i=0;i<=4;i++){const y=maxY*i/4;s.append(svg('line',{x1:left,y1:yp(y),x2:right,y2:yp(y),stroke:'#ede5f4'}),svg('text',{x:left-8,y:yp(y)+4,'text-anchor':'end','font-size':11,fill:'#9a83aa'},fmt(y,1)));const x=maxX*i/4;s.append(svg('text',{x:xp(x),y:bottom+19,'text-anchor':'middle','font-size':11,fill:'#9a83aa'},fmt(x,0)));}
    for(const d of ds){const h=models[d].history,path=h.map((v,i)=>`${i?'L':'M'}${xp(i)} ${yp(v)}`).join(' ');s.append(svg('path',{d:path,fill:'none',stroke:colors[d],'stroke-width':2,'data-pr-history':d}));s.append(svg('circle',{cx:xp(h.length-1),cy:yp(h[h.length-1]),r:3,fill:colors[d]}));}s.append(svg('text',{x:left,y:12,'font-size':11,fill:'#9a83aa'},'训练MSE / 米²'),svg('text',{x:right,y:216,'text-anchor':'end','font-size':11,fill:'#9a83aa'},'实际轮数 →'));
  }
  function table(){
    $('prCompareCard').hidden=tab!==3;if(tab!==3)return;const fresh=snapshot&&snapshot.signature===signature();$('prCompareRows').replaceChildren();
    for(const d of C.degrees){const s=models[d],old=snapshot?.rows[d],row=document.createElement('tr');row.dataset.degree=String(d);for(const value of [`${d}次`,s.round,fmt(C.metrics(s.model,data.train).mse),old?old.round:'—',old?fmt(old.mse):'未检查',old?fmt(old.mae):'未检查']){const cell=document.createElement('td');cell.textContent=String(value);row.append(cell);}$('prCompareRows').append(row);}
    $('prTestStatus').textContent=!snapshot?'先训练，再点“检查当前四种模型的新数据表现”。新数据结果尚未揭晓。':fresh?'新数据检查已完成；表格保存本次检查快照。':'模型已改变，表格中的新数据仍是上次检查结果。请重新检查后再比较。';
    if(!snapshot){$('prCompareInsight').textContent='先比较训练MSE，再揭晓新数据MSE。你猜次数越高，新数据误差就一定越小吗？';return;}
    const best=C.degrees.reduce((a,b)=>snapshot.rows[a].mse<=snapshot.rows[b].mse?a:b),trainBest=C.degrees.reduce((a,b)=>snapshot.rows[a].trainMse<=snapshot.rows[b].trainMse?a:b),equal=new Set(C.degrees.map(d=>snapshot.rows[d].round)).size===1;
    $('prCompareInsight').textContent=`${fresh?'本次':'上次'}检查：训练MSE最小的是${trainBest}次，新数据MSE最小的是${best}次。${equal?'检查时四种模型轮数相同。':'检查时四种模型轮数不同；请用“同起点训练”做公平对照。'}${best===trainBest?'这次两者一致；其他数据或设置未必相同。':'这次训练误差的名次没有直接变成新数据的名次。'}次数多提供更多表达能力，也可能追随测量误差；本实验不保证每次都出现过拟合。`;
  }
  function render(){if(!data)return;root.dataset.stage=String(tab);root.querySelectorAll('[data-pr-tab]').forEach(e=>{const yes=Number(e.dataset.prTab)===tab;e.setAttribute('aria-selected',String(yes));e.tabIndex=yes?0:-1;});for(let i=0;i<4;i++)$('prPanel'+i).hidden=i!==tab;
    $('prGuideNumber').textContent=String(tab+1).padStart(2,'0');$('prGuideTitle').textContent=guides[tab][0];$('prGuideAction').textContent=guides[tab][1];$('prGuideProgress').textContent=[guess===null?'10个点 · 等你预测':'已揭晓观测','3项相加 → 一个高度',`${degree}次 · ${models[degree].round}轮`,'同训练点 · 同留出点'][tab];
    for(const key of ['a','b','c'])$('pr'+key.toUpperCase()+'Value').textContent=fmt(manual[key],2);$('prProbeValue').textContent=fmt(probe,1)+' 秒';$('prGuessValue').textContent=fmt(Number($('prGuess').value),1)+' m';
    $('prManualHint').textContent=manual.a===0?'a = 0：二次项消失，现在是直线。试着让 a 小于0，看它能否先升后降。':manual.a<0?'a < 0：开口向下。再调 b 和 c，让曲线靠近绿色点。':'a > 0：开口向上。这个方向适合小球先升后降的记录吗？';
    root.querySelectorAll('[data-pr-degree]').forEach(e=>e.setAttribute('aria-pressed',String(Number(e.dataset.prDegree)===degree)));
    for(const[name,key]of [['None','none'],['Line','line'],['Curve','curve']])$('prIntro'+name).setAttribute('aria-pressed',String(intro===key));
    $('prIntroStatus').textContent=intro==='none'?'先猜，再选一种拟合方式。示例训练与第03步独立。':`示例：${intro==='line'?'1次直线':'2次曲线'}使用同10个点、400轮、学习率0.08真实拟合；训练MSE ${fmt(C.metrics(introModels[intro],data.train).mse)} 米²。第03步仍从未训练开始。`;
    plot();showFormula();contributions();chart();table();controls();
  }
  function switchTab(n){stop('已暂停；返回本环节后手动继续。');tab=n;render();}
  root.querySelectorAll('[data-pr-tab]').forEach(el=>{el.addEventListener('click',()=>switchTab(Number(el.dataset.prTab)));el.addEventListener('keydown',e=>{let n=Number(el.dataset.prTab);if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;e.preventDefault();n=e.key==='Home'?0:e.key==='End'?3:(n+(e.key==='ArrowRight'?1:3))%4;switchTab(n);$('prTab'+n).focus();});});
  for(const key of ['a','b','c'])$('pr'+key.toUpperCase()).addEventListener('input',e=>{manual[key]=Number(e.target.value);render();});
  $('prProbe').addEventListener('input',e=>{probe=Number(e.target.value);render();});$('prGuess').addEventListener('input',render);
  $('prReveal').addEventListener('click',()=>{guess=Number($('prGuess').value);$('prGuessResult').textContent=`你猜 ${fmt(guess,1)} 米；5.5秒的观测为 ${fmt(data.guess.y,3)} 米，相差 ${fmt(Math.abs(guess-data.guess.y),3)} 米。这是单点预测，不是整体准确率。`;render();});
  $('prFlatten').addEventListener('click',()=>{manual.a=0;$('prA').value='0';render();});$('prManualReset').addEventListener('click',()=>{manual={a:0,b:1,c:2};for(const key of ['a','b','c'])$('pr'+key.toUpperCase()).value=String(manual[key]);render();});
  for(const[name,key,d]of [['None','none',0],['Line','line',1],['Curve','curve',2]])$('prIntro'+name).addEventListener('click',()=>{intro=key;if(d&&!introModels[key])introModels[key]=C.fit(d,data.train,400,.08);render();});
  root.querySelectorAll('[data-pr-degree]').forEach(e=>e.addEventListener('click',()=>{stop();degree=Number(e.dataset.prDegree);$('prTrainStatus').textContent=`切换到${degree}次模型；保留该模型已有 ${models[degree].round} 轮进度。`;render();}));
  $('prTrain').addEventListener('click',()=>{if(mode==='single'){stop('已暂停；可调整上限或学习率，再继续。');return;}try{rounds('prRounds');rate('prRate');comparison=null;mode='single';controls();schedule();}catch(e){$('prTrainStatus').textContent=e.message;}});
  $('prStep').addEventListener('click',()=>{try{if(models[degree].round>=rounds('prRounds'))return;comparison=null;update(degree,rate('prRate'));$('prTrainStatus').textContent=`单步完成：${degree}次模型共 ${models[degree].round} 轮。`;render();}catch(e){$('prTrainStatus').textContent=e.message;}});
  $('prResetModel').addEventListener('click',()=>{stop();const model=C.initial(degree,data.train);models[degree]={model,round:0,history:[C.metrics(model,data.train).mse]};comparison=null;$('prTrainStatus').textContent=`${degree}次模型已重置，其他次数保留。`;render();});
  for(const id of ['prRounds','prRate','prCompareRounds','prCompareRate'])for(const event of ['change','input'])$(id).addEventListener(event,()=>{if(!mode){try{if(id.includes('Rounds'))rounds(id);else rate(id);}catch(e){$('pr'+(id.includes('Compare')?'Compare':'Train')+'Status').textContent=e.message;}render();}});
  $('prCompareTrain').addEventListener('click',()=>{if(mode==='compare'){stop('对照已暂停；点“继续这次对照”保留进度，或点“同起点训练”重新开始。');return;}try{const target=rounds('prCompareRounds'),r=rate('prCompareRate');resetAll();comparison={done:0,target,rate:r};mode='compare';$('prCompareStatus').textContent=`各自从同一初始水平线开始，共同学习率 ${r}。`;render();schedule();}catch(e){$('prCompareStatus').textContent=e.message;}});
  $('prCompareResume').addEventListener('click',()=>{if(comparison&&comparison.done<comparison.target){mode='compare';$('prCompareStatus').textContent=`继续原对照：各 ${comparison.target} 轮、学习率 ${comparison.rate}；使用开始时的设置。`;controls();schedule();}});
  $('prEvaluate').addEventListener('click',()=>{snapshot={signature:signature(),rows:{}};for(const d of C.degrees){const s=models[d],m=C.metrics(s.model,data.test);snapshot.rows[d]={round:s.round,mse:m.mse,mae:m.mae,trainMse:C.metrics(s.model,data.train).mse};}render();});
  $('prNoise').addEventListener('change',()=>{stop();data=C.dataset({noise:Number($('prNoise').value)});resetAll();intro='none';introModels={};snapshot=null;guess=null;$('prGuessResult').textContent='数据已更新。提交前不显示5.5秒的观测高度。';$('prTrainStatus').textContent='数据已更新，四种模型从初始水平线开始。';$('prCompareStatus').textContent='扰动已改变；四种模型、示例和快照已重置。';render();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop('页面暂离，训练已暂停；返回后手动继续。');});window.addEventListener('pagehide',()=>stop('页面暂离，训练已暂停。'));
  window.PolynomialExperience={activate(){if(!data){data=C.dataset();resetAll();$('prTrainStatus').textContent='尚未训练。先试单步，观察参数与损失。';$('prCompareStatus').textContent='等待你开始同起点对照。';}active=true;render();},deactivate(){active=false;stop('离开实验，训练已暂停；返回后手动继续。');}};
})();
