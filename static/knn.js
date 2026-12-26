'use strict';
(()=>{
  const $=id=>document.getElementById(id),root=$('knnWorkspace'),C=window.KNNCore;if(!root||!C)return;
  const NS='http://www.w3.org/2000/svg',colors=['#63a084','#d4a05e'],fmt=(v,n=3)=>v.toFixed(n),pct=v=>(v*100).toFixed(1)+'%',names=['品种A','品种B'];
  const guides=[['先观察、猜一猜，再找最近的一位','点击空白处或拖动问号 → 猜它属于哪一类 → 点击“找最近的邻居”，查看连线和投票结果。'],['K位邻居一起投票','选择K → 先猜哪一类会获胜 → 点击“逐个找邻居” → 比较两类票数。改K后再找一次。'],['换一种距离，邻居会变吗？','选择距离与计分方式 → 先预测变化 → 点击“逐个找邻居” → 点击邻居编号拆开计算。'],['同一个问号，为什么会改判？','加载错误标签 → 分别选K＝1与5并点击找邻居 → 再比较局部少数样本的K＝3与11。']];
  const takeaways=[['KNN的第一步：相近的特征，可能对应相同类别','已知水果有甜度、酸度和标签；新水果只有两个特征。K＝1时采用最近邻居的类别。先自己观察，再让电脑找出最近的一位。'],['K是邻居数量，不是训练轮次','每位一票，少数服从多数。改变K会改变参与投票的样本，分类结果可能改变，也可能保持相同。支持比例只描述这些邻居。'],['“最近”取决于距离规则与特征尺度','欧氏距离走直线，曼哈顿距离沿两轴走。计分范围改变可能让某个特征主导距离；统一尺度后更容易公平比较，但归一化也不是每个任务都必然更好。'],['K较小看细节，K较大看更广的范围','K＝1容易受附近错误标签影响；K过大可能淹没一小片少数样本。样本质量、分布和K共同影响结果，不能只靠增大K解决所有问题。']];
  let active=false,tab=0,base=null,distanceData=null,edit=null;
  let probes=Array.from({length:4},()=>({x:5,y:5})),revision=0,regionCache=null,neighborId=null,revealed=0,timer=null,animating=false,drag=null,moveId=null,undo=[],probeIndex=0;
  const svg=(tag,attrs={},content)=>{const e=document.createElementNS(NS,tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,String(v));if(content!==undefined)e.textContent=content;return e;};
  const rows=()=>tab===3?edit.train:tab===2?distanceData:base;
  const findLabel=()=>tab===0?'找最近的邻居':'逐个找邻居';
  function config(){return {k:tab===0?1:Number($('knK').value),metric:tab===2?$('knMetric').value:'euclidean',normalize:tab===2&&Boolean($('knNormalize').checked),sweetScale:tab===2?Number($('knScale').value):1,weighted:tab>=2&&Boolean($('knWeighted').checked)};}
  function model(){return C.build(rows(),config());}
  function initialize(){base=C.dataset().train;distanceData=base;edit=C.editExample();probes[3]={...edit.probe};$('knEditHint').textContent='错误标签紧挨着问号。先用K＝1，再改成K＝5，每次点击“逐个找邻居”：附近多数样本能否纠正它？';}
  function stop(){if(timer!==null)clearTimeout(timer);timer=null;animating=false;}
  function invalidate(){stop();revealed=0;neighborId=null;revision++;regionCache=null;}
  function controlState(){root.querySelectorAll('button,input,select').forEach(e=>{if(!e.hasAttribute('data-kn-tab'))e.disabled=!active;});
    $('knUndo').disabled=!active||!undo.length;$('knAnimate').disabled=!active||animating;
    $('knShowRegions').disabled=!active||revealed<config().k;
  }
  function layoutPoint(event){const r=$('knPlot').getBoundingClientRect();if(!r.width||!r.height)return null;const sx=(event.clientX-r.left)/r.width*600,sy=(event.clientY-r.top)/r.height*600;return {x:Math.max(0,Math.min(10,(sx-54)/512*10)),y:Math.max(0,Math.min(10,(544-sy)/512*10))};}
  function drawPlot(m,result,count){const s=$('knPlot');s.replaceChildren();const left=54,right=566,top=32,bottom=544,xp=x=>left+x/10*(right-left),yp=y=>bottom-y/10*(bottom-top),q=probes[tab];
    if($('knShowRegions').checked&&count===m.opts.k){const key=JSON.stringify([tab,revision,m.opts]);if(!regionCache||regionCache.key!==key){const cells=[];for(let x=0;x<25;x++)for(let y=0;y<25;y++)cells.push({x,y,label:C.predict(m,{x:(x+.5)/2.5,y:(y+.5)/2.5}).label});regionCache={key,cells};}for(const c of regionCache.cells)s.append(svg('rect',{x:xp(c.x/2.5),y:yp((c.y+1)/2.5),width:(right-left)/25+.3,height:(bottom-top)/25+.3,fill:colors[c.label],opacity:.13}));}
    for(let n=0;n<=10;n+=2){s.append(svg('line',{x1:xp(n),y1:top,x2:xp(n),y2:bottom,stroke:'#eae3f0'}),svg('text',{x:xp(n),y:bottom+22,'text-anchor':'middle','font-size':12,fill:'#887297'},n*m.opts.sweetScale),svg('line',{x1:left,y1:yp(n),x2:right,y2:yp(n),stroke:'#eae3f0'}),svg('text',{x:left-10,y:yp(n)+4,'text-anchor':'end','font-size':12,fill:'#887297'},n));}
    s.append(svg('text',{x:left,y:17,'font-size':12,fill:'#745d84'},'酸度 ↑'),svg('text',{x:right,y:590,'text-anchor':'end','font-size':12,fill:'#745d84'},'甜度 →'+(m.opts.sweetScale===10?'（换成100分制）':'')));
    result.neighbors.slice(0,count).forEach((p,i)=>{const selectedLine=neighborId===p.id,d=m.opts.metric==='manhattan'?`M${xp(q.x)} ${yp(q.y)} L${xp(p.x)} ${yp(q.y)} L${xp(p.x)} ${yp(p.y)}`:`M${xp(q.x)} ${yp(q.y)} L${xp(p.x)} ${yp(p.y)}`;s.append(svg('path',{d,fill:'none',stroke:selectedLine?'#79539c':'#b5a0c6','stroke-width':selectedLine?2.7:1.4,'stroke-dasharray':selectedLine?'':'4 4','data-kn-connection':p.id}),svg('circle',{cx:xp(p.x),cy:yp(p.y),r:11,fill:'none',stroke:'#9a74b4','stroke-width':2,'data-kn-neighbor-ring':p.id}),svg('text',{x:xp(p.x)+11,y:yp(p.y)-10,'font-size':11,fill:'#795599'},i+1));});
    m.train.forEach(p=>{const attrs={fill:colors[p.label],stroke:p.id===moveId?'#775197':'#fff','stroke-width':p.id===moveId?3:1.5,'data-kn-point':p.id,tabindex:0,role:'button','aria-label':`${p.id}，${names[p.label]}，甜度${fmt(p.x*m.opts.sweetScale,2)}，酸度${fmt(p.y,2)}`};const el=p.label?svg('rect',{...attrs,x:xp(p.x)-5,y:yp(p.y)-5,width:10,height:10,rx:1}):svg('circle',{...attrs,cx:xp(p.x),cy:yp(p.y),r:5.5});el.append(svg('title',{},attrs['aria-label']));s.append(el);});
    const g=svg('g',{'data-kn-probe':'true',tabindex:0,role:'button','aria-label':'待判断水果，使用方向键移动，甜度'+fmt(q.x*m.opts.sweetScale,1)+'，酸度'+fmt(q.y,1)});g.append(svg('circle',{cx:xp(q.x),cy:yp(q.y),r:12,fill:'#fff',stroke:'#9270ad','stroke-width':2.5}),svg('text',{x:xp(q.x),y:yp(q.y)+5,'text-anchor':'middle','font-size':17,fill:'#795397','pointer-events':'none'},'?'));s.append(g);
    $('knPlotTitle').textContent=tab===0?'最近的邻居是谁？':tab===2?'换一条路线，重新找邻居':tab===3?'修改样本，观察投票':'最近的'+m.opts.k+'位邻居';
    $('knPlotCaption').textContent=`图中${m.train.length}个已知样本。颜色与形状表示已登记的类别${tab===3?'，本步将观察错误标签的影响':''}。${count===0?'先猜一猜，再点击“'+findLabel()+'”查看连线、紫色圈与投票结果。':'连线与紫色外圈表示已找到的邻居。'}${count===m.opts.k?'勾选“显示分类区域”可查看不同位置的判断。':''}`;
    s.setAttribute('aria-label',`${m.train.length}个带标签样本，横轴甜度，纵轴酸度，K=${m.opts.k}，紫色问号甜度${fmt(q.x*m.opts.sweetScale,1)}酸度${fmt(q.y,1)}，最近邻投票${count}/${m.opts.k}。`);
  }
  function drawCalculation(m,result,count){const q=probes[tab],done=count===m.opts.k,shown=result.neighbors.slice(0,count),votes=[0,0];for(const p of shown)votes[p.label]+=p.weight;
    $('knProbeX').value=String(q.x);$('knProbeY').value=String(q.y);$('knProbeXValue').textContent=fmt(q.x*m.opts.sweetScale,1);$('knProbeYValue').textContent=fmt(q.y,1);
    $('knCurrentOptions').textContent=`K＝${m.opts.k} · ${m.opts.metric==='euclidean'?'欧氏距离':'曼哈顿距离'} · ${m.opts.normalize?'统一尺度':'原始尺度'} · ${m.opts.weighted?'距离加权':'每位一票'}。`;
    for(let label=0;label<2;label++){$(label?'knVotesB':'knVotesA').textContent=count===0?'—':m.opts.weighted?fmt(votes[label],2):String(votes[label]);$(label?'knVoteLabelB':'knVoteLabelA').textContent=names[label]+(m.opts.weighted?'的票重总和':'的票数');}
    $('knDecision').textContent=done?`预测：${names[result.label]}。邻居支持比例：${pct(result.support)}。${result.tied?'两类票重并列，采用最近邻居的类别。':''}${result.zero?'有距离为0的邻居，仅重合邻居参与加权投票。':''}`:count===0&&!animating?`先观察图中的样本，猜猜新水果的类别。点击“${findLabel()}”后再查看投票结果。`:`正在找邻居：${count}/${m.opts.k}。等K位全部找到后，再给出最终判断。`;
    $('knDecision').dataset.label=done?String(result.label):'';$('knDecision').dataset.support=done?String(result.support):'';
    $('knAnimationStatus').textContent=animating?`正在寻找：已找到${count}/${m.opts.k}位邻居。`:count===0?`还没有开始寻找。先猜一猜，再点击“${findLabel()}”。`:count<m.opts.k?`演示暂停：已找到${count}/${m.opts.k}位。点击“${findLabel()}”重新演示。`:`已找到最近的${m.opts.k}位邻居，完成投票。`;
    const body=$('knNeighbors');body.replaceChildren();if(!shown.some(p=>p.id===neighborId))neighborId=shown[0]?.id??null;
    shown.forEach((p,i)=>{const tr=document.createElement('tr');tr.dataset.selected=String(p.id===neighborId);const td=document.createElement('td'),button=document.createElement('button');button.type='button';button.textContent=`${i+1} / ${p.id}`;button.dataset.knNeighbor=p.id;td.append(button);tr.append(td);for(const val of [names[p.label],fmt(p.distance),m.opts.weighted?fmt(p.weight):'1']){const cell=document.createElement('td');cell.textContent=val;tr.append(cell);}body.append(tr);});
    const p=shown.find(p=>p.id===neighborId);if(!p){$('knDistanceDetail').textContent='找到第一位邻居后，这里会拆开显示它的距离。';return;}
    const {dx,dy}=C.components(m,q,p),formula=m.opts.metric==='euclidean'?`√(${fmt(dx)}²＋${fmt(dy)}²)`:`${fmt(dx)}＋${fmt(dy)}`;
    $('knDistanceDetail').textContent=`${p.id}：甜度差 |${fmt(q.x*m.opts.sweetScale,2)}−${fmt(p.x*m.opts.sweetScale,2)}|${m.opts.normalize?' ÷ '+fmt(m.range.x*m.opts.sweetScale,2):''}＝${fmt(dx)}；酸度差 |${fmt(q.y,2)}−${fmt(p.y,2)}|${m.opts.normalize?' ÷ '+fmt(m.range.y,2):''}＝${fmt(dy)}。距离＝${formula}＝${fmt(p.distance)}。${m.opts.normalize?'分母只来自已知样本范围。':''}显示值四舍五入，排序和投票使用完整精度。`;
  }
  function render(){if(!base)return;root.dataset.stage=String(tab);root.querySelectorAll('[data-kn-tab]').forEach(e=>{const on=Number(e.dataset.knTab)===tab;e.setAttribute('aria-selected',String(on));e.tabIndex=on?0:-1;});for(let i=0;i<4;i++)$('knPanel'+i).hidden=i!==tab;
    $('knKControls').hidden=tab===0;$('knAdvanced').hidden=tab<2;$('knAnimate').textContent=findLabel();
    $('knGuideNumber').textContent=String(tab+1).padStart(2,'0');$('knGuideTitle').textContent=guides[tab][0];$('knGuideAction').textContent=guides[tab][1];$('knGuideProgress').textContent=tab===0?'K＝1 · 先猜，再找邻居':'先观察 → 找邻居 → 看投票';
    $('knTakeawayTitle').textContent=takeaways[tab][0];$('knTakeaway').textContent=takeaways[tab][1];
    $('knEditSelection').textContent=tab===3?`当前有${edit.train.length}个已知样本。${moveId?'已选中'+moveId+'，点击目标位置可移动。':'当前操作：'+$('knEditMode').selectedOptions[0].textContent+'。'}`:'点击邻居编号可查看距离；拖动紫色问号只改变待测特征，不会改变已知样本。';
    const m=model(),result=C.predict(m,probes[tab]),count=Math.min(revealed,m.opts.k);drawPlot(m,result,count);drawCalculation(m,result,count);controlState();
  }
  function go(n){if(!active||n<0||n>3)return;stop();tab=n;revealed=0;neighborId=null;moveId=null;regionCache=null;$('knShowRegions').checked=false;render();}
  root.querySelectorAll('[data-kn-tab]').forEach(e=>{e.addEventListener('click',()=>go(Number(e.dataset.knTab)));e.addEventListener('keydown',event=>{if(!['ArrowRight','ArrowLeft','Home','End'].includes(event.key))return;event.preventDefault();const n=event.key==='Home'?0:event.key==='End'?3:(Number(e.dataset.knTab)+(event.key==='ArrowRight'?1:3))%4;go(n);$('knTab'+n).focus();});});
  function moveProbe(p){probes[tab]={x:Math.max(0,Math.min(10,p.x)),y:Math.max(0,Math.min(10,p.y))};stop();revealed=0;neighborId=null;render();}
  for(const id of ['knProbeX','knProbeY'])$(id).addEventListener('input',()=>{if(active)moveProbe({x:Number($('knProbeX').value),y:Number($('knProbeY').value)});});
  $('knNextProbe').addEventListener('click',()=>{if(!active)return;const positions=[{x:3,y:4},{x:7,y:6},{x:5,y:5},{x:4.3,y:6.2}];moveProbe(positions[probeIndex++%positions.length]);});
  for(const id of ['knK','knMetric','knScale','knNormalize','knWeighted'])$(id).addEventListener('change',()=>{if(!active)return;invalidate();render();});
  $('knShowRegions').addEventListener('change',()=>{if(!active||revealed<config().k){$('knShowRegions').checked=false;return;}render();});
  $('knScaleDemo').addEventListener('click',()=>{if(!active)return;const e=C.scaleExample();distanceData=e.train;probes[2]={...e.probe};$('knK').value='1';$('knMetric').value='euclidean';$('knScale').value='1';$('knNormalize').checked=false;$('knWeighted').checked=false;$('knScaleHint').textContent='当前K＝1。先猜10分制时谁最近，再点击“逐个找邻居”；换成100分制后重新找一次。最后开启“统一特征尺度”，比较两种计分的邻居。';invalidate();render();});
  function snapshot(){undo.push({train:edit.train.map(p=>({...p})),probe:{...probes[3]}});if(undo.length>30)undo.shift();}
  function editPoint(id,p){const mode=$('knEditMode').value,index=edit.train.findIndex(row=>row.id===id);
    if(mode==='probe'){if(id){neighborId=id;render();}else moveProbe(p);return;}
    if(mode==='move'){if(id){moveId=id;render();return;}if(moveId){snapshot();Object.assign(edit.train.find(row=>row.id===moveId),p);moveId=null;invalidate();render();}return;}
    if(mode==='add0'||mode==='add1'){if(edit.train.length>=120){$('knEditHint').textContent='本课堂演示最多120个样本，请先删除一些样本。';return;}snapshot();edit.train.push({id:'自建'+(++revision),x:p.x,y:p.y,label:Number(mode==='add1')});}
    else if(index>=0&&mode==='flip'){snapshot();edit.train[index].label=1-edit.train[index].label;}
    else if(index>=0&&mode==='delete'){if(edit.train.length<=11){$('knEditHint').textContent='至少保留11个样本，才能比较所有K选项。';return;}snapshot();edit.train.splice(index,1);}else return;invalidate();render();
  }
  const plot=$('knPlot');plot.addEventListener('pointerdown',e=>{if(!active||e.button!==0)return;const p=layoutPoint(e);if(!p)return;const probe=e.target.closest('[data-kn-probe]'),point=e.target.closest('[data-kn-point]'),id=point?.dataset.knPoint;
    if(probe){e.preventDefault();drag={kind:'probe',pointer:e.pointerId};plot.setPointerCapture?.(e.pointerId);moveProbe(p);return;}
    if(tab===3&&$('knEditMode').value==='move'&&id){snapshot();moveId=id;drag={kind:'sample',id,pointer:e.pointerId};plot.setPointerCapture?.(e.pointerId);render();return;}
    if(tab===3)editPoint(id,p);else if(id){neighborId=id;render();}else moveProbe(p);
  });
  plot.addEventListener('pointermove',e=>{if(!active||!drag||drag.pointer!==e.pointerId)return;const p=layoutPoint(e);if(!p)return;if(drag.kind==='probe')moveProbe(p);else{Object.assign(edit.train.find(row=>row.id===drag.id),p);invalidate();render();}});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])plot.addEventListener(event,()=>{drag=null;});
  plot.addEventListener('keydown',e=>{if(!active)return;const point=e.target.closest('[data-kn-point]'),probe=e.target.closest('[data-kn-probe]');if(probe&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();const p={...probes[tab]},step=e.shiftKey?.5:.1;p.x+=(e.key==='ArrowRight'?step:e.key==='ArrowLeft'?-step:0);p.y+=(e.key==='ArrowUp'?step:e.key==='ArrowDown'?-step:0);moveProbe(p);plot.querySelector('[data-kn-probe]').focus();}else if(point&&(e.key==='Enter'||e.key===' ')){e.preventDefault();if(tab===3)editPoint(point.dataset.knPoint,edit.train.find(p=>p.id===point.dataset.knPoint));else{neighborId=point.dataset.knPoint;render();}}});
  $('knNeighbors').addEventListener('click',e=>{const b=e.target.closest('[data-kn-neighbor]');if(active&&b){neighborId=b.dataset.knNeighbor;render();}});
  $('knEditMode').addEventListener('change',()=>{moveId=null;render();});
  function loadEdit(kind){if(!active)return;edit=C.editExample(kind);probes[3]={...edit.probe};undo=[];moveId=null;$('knEditMode').value='probe';$('knK').value=kind==='minority'?'3':'1';$('knWeighted').checked=false;$('knEditHint').textContent=kind==='minority'?'问号周围只有5个A，外围有12个B。比较K＝3与11：更多邻居会不会淹没局部的小群体？':'错误标签紧挨着问号。比较K＝1与5：个别邻居会怎样带偏判断？';invalidate();render();}
  $('knErrorExample').addEventListener('click',()=>loadEdit('error'));$('knMinorityExample').addEventListener('click',()=>loadEdit('minority'));
  $('knUndo').addEventListener('click',()=>{if(!active||!undo.length)return;const last=undo.pop();edit.train=last.train;probes[3]=last.probe;moveId=null;invalidate();render();});
  function animate(){if(!active||document.hidden)return;stop();revealed=0;animating=true;render();const tick=()=>{timer=null;if(!active||document.hidden){stop();render();return;}revealed++;if(revealed>=model().opts.k){stop();render();return;}render();timer=setTimeout(tick,650);};timer=setTimeout(tick,350);}
  $('knAnimate').addEventListener('click',animate);
  window.KNNExperience={activate(){active=true;if(!base)initialize();render();},deactivate(){active=false;stop();drag=null;if(base)render();}};
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();drag=null;if(base)render();}});window.addEventListener('pagehide',()=>{stop();drag=null;});
})();
