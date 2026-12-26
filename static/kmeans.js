(function(){
  'use strict';
  const $=id=>document.getElementById(id),root=$('kmeansWorkspace'),C=window.KMeansCore;
  if(!root||!C)return;
  const colors=['#8c6eb0','#4f967d','#cb9550','#5d91bc','#c16f91','#879942'],names=['A','B','C','D','E','F'];
  const guides=[
    ['先选一个地址，猜猜它离谁最近','选择地址和站点，再点“找最近的站点”，核对坐标与平方距离。'],
    ['跟着多轮变化，看站点逐渐稳定','先分组，再移动中心，两步合为一轮。自动演示会标出换组的地址，也可暂停后逐步观察。'],
    ['用同一份地址，比较不同K值','选择K → 自动演示到稳定 → 保存方案。再换K，比较下方同一张图的结果。'],
    ['同一份地址，只换站点起点','点击“自动演示”到稳定 → 保存到对照表 → 换一组站点初始位置 → 再运行并保存，比较结果。']
  ];
  const lessons=[
    ['聚类与分类的区别','没有人事先告诉电脑每个地址属于哪一类。K-Means只根据位置的相似程度分组；换一套组名不会改变结果。'],
    ['先找最近，再取平均','分组时站点不动；移动时分组不变。两步都让平方距离总和不增加。最后稳定，只表示这一轮不再变化，并不证明它是所有摆法里最好的。'],
    ['距离更小，不代表K一定更好','更多中心通常能降低组内平方距离，但需要更多站点。不能只挑目标值最小的K，也不能把它当作准确率。观察改善幅度，并结合分组是否有用。'],
    ['不同起点，可能走到不同结果','K-Means可能停在局部最优。保持同图、同K，多试几次起点再比较；有时结果一样，有时不同。内外两圈还会展示它偏好紧凑分组的局限。']
  ];
  let active=false,initialized=false,tab=0,timer=null,playing=false,selected={type:'point',index:0},revealed=false;
  const sessions=[],records=[[],[],[],[]];
  const num=(v,d=2)=>Number(v).toFixed(d),el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
  function svg(tag,attrs={},text){const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;return e;}
  function fixedCenters(cy=2){return[{x:1,y:2},{x:5,y:8.8},{x:9,y:cy}];}
  function iterationCenters(){return[{x:.5,y:2},{x:8.5,y:8.5},{x:9,y:6}];}
  function make(points,k,seed,method,centers){const state=C.create(points,k,seed,method,centers);return{state,start:C.create(points,k,seed,method,state.centers),manual:Boolean(centers),map:'town'};}
  const current=()=>sessions[tab],state=()=>current().state;
  function init(){const p=C.dataset();sessions[0]=make(p,3,1,'random',fixedCenters());sessions[1]=make(p,3,1,'random',iterationCenters());sessions[2]=make(p,3,7,'plus');sessions[3]=make(C.dataset('islands'),3,1,'random');sessions[3].map='islands';initialized=true;}
  function stop(){if(timer!==null)clearTimeout(timer);timer=null;playing=false;}
  function feedback(text){$('kmFeedback').textContent=text;}
  function prepareSelection(){const s=state();if(selected.type==='point'&&selected.index>=s.points.length||selected.type==='center'&&selected.index>=s.k)selected={type:'point',index:0};}
  function syncPointChoices(){const box=$('kmPointChoice');box.replaceChildren();state().points.forEach((p,i)=>{const o=el('option','',`${p.id} · (${num(p.x)}, ${num(p.y)})`);o.value=String(i);box.append(o);});box.value=String(selected.index);}
  function choose(type,index){selected={type,index};if(tab===0){revealed=false;$('kmGuess').value='';syncPointChoices();feedback('已换地址。先猜它离哪个站点最近，再点击按钮核对。');}render();}
  function phaseFeedback(s){
    const loss=s.history.length?num(s.history.at(-1).loss):'—';
    let text=s.limited?'已达到50轮演示上限，尚未稳定。可以重新选择起点。':s.done?`分组不再变化，已稳定。共完成${s.round}轮移动，J＝${loss}。稳定不等于保证全局最优。`:s.phase==='update'?`已按当前站点完成分组${s.round?`，${s.changed}个地址换组`:''}，J＝${loss}。下一步：只移动站点到各组平均位置。`:`已完成第${s.round}轮移动，J＝${loss}。地址暂时保留刚才分组，下一步再找最近站点。`;
    if(s.empty.length)text+=` ${s.empty.map(j=>'站点'+names[j]).join('、')}暂时没有地址，保持原位；可换起点。`;
    return text;
  }
  function advance(){if(!active||state().done)return;const before=state().centers.map(p=>({...p})),labels=state().labels;current().state=C.step(state());if(state().history.at(-1)?.phase==='update')state().startPrevious=before;else state().changedPoints=labels?state().labels.flatMap((v,i)=>v!==labels[i]?[i]:[]):[];feedback(phaseFeedback(state()));render(state().history.at(-1)?.phase==='update');}
  function schedule(){timer=setTimeout(()=>{timer=null;if(!active||!playing)return;advance();if(state().done){stop();render();}else schedule();},tab===1?1100:650);}
  function reset(){stop();current().state=JSON.parse(JSON.stringify(current().start));feedback('已回到本次初始站点。先分配到最近站点，再把中心移到平均位置。');render();}
  function controls(){
    root.querySelectorAll('button,input,select').forEach(e=>{e.disabled=!active;});
    for(let i=0;i<4;i++)$('kmPanel'+i).querySelectorAll('button,input,select').forEach(e=>{e.disabled=!active||i!==tab||playing;});
    $('kmReveal').disabled=!active||tab!==0||$('kmGuess').value==='';
    $('kmStep').disabled=!active||tab===0||playing||state().done;
    $('kmAuto').disabled=!active||tab===0||state().done;$('kmAuto').textContent=playing?'暂停演示':'自动演示';
    $('kmReset').disabled=!active||tab===0;
    $('kmSave').disabled=!active||tab<2||playing||!state().done||state().limited;
    $('kmRegions').disabled=!active||tab===0||!state().labels||state().phase==='assign';
    $('kmLinks').disabled=!active||tab===0||!state().labels;
    $('kmClearRecords').disabled=!active||tab<2||playing||records[tab].length===0;
    $('kmMap').setAttribute('aria-disabled',String(!active||playing));
    root.querySelectorAll('[data-km-point],[data-km-center]').forEach(e=>e.setAttribute('tabindex',active&&!playing?'0':'-1'));
    $('kmRecords').querySelectorAll('button').forEach(e=>{e.disabled=!active||playing;});
  }
  const xp=x=>48+x*50,yp=y=>420-y*38;
  function drawMap(animate=false){
    const s=state(),box=$('kmMap');box.replaceChildren();
    if(tab>0&&s.labels&&s.phase!=='assign'&&$('kmRegions').checked){
      for(let x=0;x<10;x+=.4)for(let y=0;y<10;y+=.4){const j=C.nearest({x:x+.2,y:y+.2},s.centers).cluster;box.append(svg('rect',{x:xp(x),y:yp(y+.4),width:20.2,height:15.4,fill:colors[j],opacity:.11}));}
    }
    for(let i=0;i<=10;i++){
      box.append(svg('line',{x1:xp(i),y1:yp(0),x2:xp(i),y2:yp(10),stroke:'#e8e1ed','stroke-dasharray':'3 5'}),svg('line',{x1:xp(0),y1:yp(i),x2:xp(10),y2:yp(i),stroke:'#e8e1ed','stroke-dasharray':'3 5'}));
      if(i%2===0)box.append(svg('text',{x:xp(i),y:440,'text-anchor':'middle','font-size':11,fill:'#8d779c'},i),svg('text',{x:32,y:yp(i)+4,'text-anchor':'end','font-size':11,fill:'#8d779c'},i));
    }
    box.append(svg('text',{x:548,y:462,'text-anchor':'end','font-size':11,fill:'#8d779c'},'横向位置 X'),svg('text',{x:48,y:23,'font-size':11,fill:'#8d779c'},'纵向位置 Y'));
    if(tab>0&&s.labels&&$('kmLinks').checked)s.points.forEach((p,i)=>{const c=s.centers[s.labels[i]];box.append(svg('line',{x1:xp(p.x),y1:yp(p.y),x2:xp(c.x),y2:yp(c.y),stroke:colors[s.labels[i]],opacity:.35,'stroke-width':1.3}));});
    if(tab===0&&revealed){const p=s.points[selected.index],nearest=C.nearest(p,s.centers).cluster;s.centers.forEach((c,j)=>box.append(svg('line',{x1:xp(p.x),y1:yp(p.y),x2:xp(c.x),y2:yp(c.y),stroke:colors[j],'stroke-width':j===nearest?3:1.5,'stroke-dasharray':j===nearest?'':'5 5',opacity:j===nearest?1:.5})));}
    if(tab>0&&s.history.at(-1)?.phase==='update')s.startPrevious?.forEach((c,j)=>{const now=s.centers[j];box.append(svg('line',{x1:xp(c.x),y1:yp(c.y),x2:xp(now.x),y2:yp(now.y),stroke:colors[j],'stroke-width':3,'stroke-dasharray':'5 4'}),svg('circle',{cx:xp(c.x),cy:yp(c.y),r:7,fill:'none',stroke:colors[j],opacity:.55}));});
    s.points.forEach((p,i)=>{
      const chosen=selected.type==='point'&&selected.index===i,fill=s.labels?colors[s.labels[i]]:'#a4aab6',changed=tab===1&&s.history.at(-1)?.phase==='assign'&&s.changedPoints?.includes(i);
      const g=svg('g',{'data-km-point':i,role:'button','aria-label':`${p.id}，坐标${num(p.x)}，${num(p.y)}${s.labels?'，组'+names[s.labels[i]]:''}${changed?'，本次换组':''}`});
      if(changed)g.append(svg('circle',{'data-km-changed':i,cx:xp(p.x),cy:yp(p.y),r:11,fill:'none',stroke:'#bc8641','stroke-width':2,'stroke-dasharray':'3 2'}));
      g.append(svg('circle',{cx:xp(p.x),cy:yp(p.y),r:chosen?8:6,fill,stroke:chosen?'#533969':'#fff','stroke-width':chosen?2.5:1.5}),svg('title',{},p.id));
      if(chosen)g.append(svg('text',{x:xp(p.x)+11,y:yp(p.y)-10,'font-size':12,fill:'#6c4d83','font-weight':600},p.id));box.append(g);
    });
    s.centers.forEach((c,j)=>{const x=xp(c.x),y=yp(c.y),chosen=selected.type==='center'&&selected.index===j,g=svg('g',{'data-km-center':j,role:'button','aria-label':`站点${names[j]}，坐标${num(c.x)}，${num(c.y)}`});
      if(animate&&s.startPrevious){const old=s.startPrevious[j];g.setAttribute('class','km-center-moving');g.style.setProperty('--km-dx',(xp(old.x)-x)+'px');g.style.setProperty('--km-dy',(yp(old.y)-y)+'px');}
      g.append(svg('path',{d:`M ${x} ${y-12} L ${x+12} ${y} L ${x} ${y+12} L ${x-12} ${y} Z`,fill:colors[j],stroke:chosen?'#4d325f':'#fff','stroke-width':chosen?3:2}),svg('text',{x:x+14,y:y-12,'font-size':14,fill:colors[j],'font-weight':600},names[j]),svg('title',{},`站点${names[j]}`));box.append(g);});
    const legend=$('kmLegend');legend.replaceChildren();const neutral=el('span');neutral.append(el('i'));neutral.firstChild.style.background='#a4aab6';neutral.append(document.createTextNode('未分组地址'));if(!s.labels)legend.append(neutral);
    s.centers.forEach((_,j)=>{const item=el('span'),i=el('i');i.style.background=colors[j];item.append(i,document.createTextNode(`${names[j]}${s.labels?' · '+s.labels.filter(v=>v===j).length+'个地址':' · 站点'}`));legend.append(item);});
  }
  function detail(){
    const s=state(),box=$('kmDetail');box.replaceChildren();
    if(tab===0&&!revealed){$('kmDetailTitle').textContent='先猜，再看距离';box.textContent=`${s.points[selected.index].id}的坐标是（${num(s.points[selected.index].x)}, ${num(s.points[selected.index].y)}）。先在左侧猜一个站点，点击按钮后才揭晓最近站点。`;return;}
    if(selected.type==='center'){
      const j=selected.index,c=s.centers[j];$('kmDetailTitle').textContent=`站点${names[j]}怎样取平均？`;
      if(!s.labels){box.textContent=`当前坐标（${num(c.x)}, ${num(c.y)}）。先完成一次分组，才能计算组内平均坐标。`;return;}
      const group=s.points.filter((_,i)=>s.labels[i]===j);if(!group.length){box.textContent='这一组暂时没有地址，无法计算平均。本实验让中心保持原位，可换起点重新尝试。';return;}
      const sx=group.reduce((a,p)=>a+p.x,0),sy=group.reduce((a,p)=>a+p.y,0);
      box.append(el('b','',`${group.length}个地址：${group.map(p=>p.id).join('、')}`),el('p','',`平均 X＝${num(sx)} ÷ ${group.length}＝${num(sx/group.length,3)}`),el('p','',`平均 Y＝${num(sy)} ÷ ${group.length}＝${num(sy/group.length,3)}`),el('p','',`当前中心（${num(c.x,3)}, ${num(c.y,3)}）。${s.phase==='update'?'下一步将移动到上方平均位置。':s.done?'分组已经稳定，中心正是当前组的均值。':'刚才移动得到的均值，地址重新分组后平均位置可能改变。'}`));
      return;
    }
    const p=s.points[selected.index],r=C.nearest(p,s.centers);$('kmDetailTitle').textContent=`${p.id} · 拆开距离计算`;
    box.append(el('b','',`地址（${num(p.x)}, ${num(p.y)}）`));
    if(tab===0||s.labels){
      const table=el('table','km-table'),caption=el('caption','',s.phase==='assign'&&s.labels?'中心刚移动，下面是到当前站点的距离；分组颜色仍保留上一轮。':'平方距离越小，站点越近。相同距离归较小编号。');table.append(caption);const head=el('tr');for(const t of ['站点','坐标','平方距离'])head.append(el('th','',t));table.append(head);
      s.centers.forEach((c,j)=>{const tr=el('tr');tr.dataset.nearest=String(j===r.cluster);for(const t of [names[j],`${num(c.x)}, ${num(c.y)}`,num(r.distances[j],3)])tr.append(el('td','',t));table.append(tr);});box.append(table);
      const j=r.cluster,c=s.centers[j];box.append(el('p','',`到最近的${names[j]}：(${num(p.x)} − ${num(c.x)})² ＋ (${num(p.y)} − ${num(c.y)})² ≈ ${num(r.distances[j],3)}`));
      if(tab===0)box.append(el('b','',`最近的是站点${names[j]}。`));else box.append(el('p','',`当前所属：${names[s.labels[selected.index]]}。${s.phase==='assign'?'先保持颜色，下一次分组才更新。':'每个地址都按同样方式找到最近站点。'}`));
    }else box.append(el('p','',`当前还没有分组。点击“分配到最近站点”，再检查距离与所属组。`));
  }
  function chart(box,points,{xmax=1,ymax=1,xlabel='',ylabel='',ticks=false}={}){
    box.replaceChildren();const w=box.id==='kmKChart'?700:320,h=box.id==='kmKChart'?210:170,left=48,right=w-20,top=20,bottom=h-38,x=v=>left+v/Math.max(1,xmax)*(right-left),y=v=>bottom-v/Math.max(1,ymax)*(bottom-top);
    for(let i=0;i<=3;i++){const v=Math.max(1,ymax)*i/3;box.append(svg('line',{x1:left,y1:y(v),x2:right,y2:y(v),stroke:'#e5ddeb'}),svg('text',{x:left-6,y:y(v)+4,'text-anchor':'end','font-size':10,fill:'#8c7799'},num(v,0)));}
    box.append(svg('text',{x:left,y:12,'font-size':10,fill:'#8c7799'},ylabel),svg('text',{x:right,y:h-7,'text-anchor':'end','font-size':10,fill:'#8c7799'},xlabel));
    if(!points.length){box.append(svg('text',{x:w/2,y:h/2,'text-anchor':'middle','font-size':11,fill:'#9c87a8'},'运行后显示'));return;}
    box.append(svg('polyline',{points:points.map(p=>`${x(p.x)},${y(p.y)}`).join(' '),fill:'none',stroke:'#9b7bb4','stroke-width':2}));
    points.forEach(p=>{const dot=svg('circle',{cx:x(p.x),cy:y(p.y),r:3.4,fill:p.phase==='update'?'#5e9c83':'#9b7bb4'});dot.append(svg('title',{},`${p.label} · J=${num(p.y,3)}`));box.append(dot);if(ticks)box.append(svg('text',{x:x(p.x),y:bottom+17,'text-anchor':'middle','font-size':11,fill:'#8c7799'},p.x));});
  }
  function drawRecords(){
    const box=$('kmRecords');box.replaceChildren();if(tab<2)return;
    const rows=records[tab];if(rows.length){const table=el('table','km-table'),head=el('tr');for(const t of ['方案','K','站点起点','平方距离 J','轮数','操作'])head.append(el('th','',t));table.append(head);
      rows.forEach((r,i)=>{const tr=el('tr');for(const t of [i+1,r.k,tab===2?'固定起点':`第${r.seed}组`,num(r.loss,3),r.round])tr.append(el('td','',String(t)));const td=el('td'),b=el('button','secondary-button','回看分组');b.type='button';b.dataset.kmRecord=String(i);td.append(b);tr.append(td);table.append(tr);});box.append(table);
    }
    const best=new Map();for(const r of rows)if(!best.has(r.k)||best.get(r.k)>r.loss)best.set(r.k,r.loss);
    const pts=[...best].sort((a,b)=>a[0]-b[0]).map(([k,l])=>({x:k,y:l,label:'K='+k}));chart($('kmKChart'),pts,{xmax:6,ymax:Math.max(1,...pts.map(p=>p.y))*1.1,xlabel:'K · 组数',ylabel:'平方距离总和 J',ticks:true});
  }
  function render(animate=false){
    if(!initialized)return;prepareSelection();const s=state();root.dataset.stage=String(tab);
    for(let i=0;i<4;i++){$('kmPanel'+i).hidden=i!==tab;$('kmTab'+i).setAttribute('aria-selected',String(i===tab));$('kmTab'+i).tabIndex=i===tab?0:-1;}
    $('kmGuideNumber').textContent=String(tab+1).padStart(2,'0');$('kmGuideTitle').textContent=guides[tab][0];$('kmGuideAction').textContent=guides[tab][1];$('kmProgress').textContent=tab===0?'没有标签 · K＝3':s.limited?'达到上限 · 尚未稳定':s.done?'分组已稳定':playing?'逐步自动演示中':s.phase==='update'?'下一步：移动中心':'下一步：按距离分组';
    $('kmIterationNote').textContent=s.done?`已完成${s.round}轮 · 分组不再变化，停止迭代。`:`第${s.round+1}轮 · ${s.phase==='update'?'② 把中心移到组内平均位置':'① '+(s.labels?'重新':'先')+'分配到最近站点'}`;
    if(tab===1)$('kmProgress').textContent=s.done?`分组已稳定 · ${s.round}轮`:`第${s.round+1}轮 · ${s.phase==='update'?'准备移动中心':'准备分组'}`;
    $('kmRunControls').hidden=tab===0;$('kmSave').hidden=tab<2;$('kmCompare').hidden=tab<2;$('kmKChartArea').hidden=tab!==2;
    $('kmStep').textContent=s.phase==='update'?'② 移动到组内平均位置':s.limited?'演示已停止 · 请换起点':s.done?'分组已稳定':'① 分配到最近站点';
    $('kmPhaseAssign').dataset.current=String(s.phase==='assign');$('kmPhaseUpdate').dataset.current=String(s.phase==='update');
    $('kmMapTitle').textContent=`${s.points.length}个地址 · ${s.k}个站点`;$('kmMapSummary').textContent=s.labels?'颜色表示当前所属组':'灰色表示尚未分组';$('kmStartNote').textContent=`当前为第${s.seed}组站点起点。更换起点只改变站点位置，地址与K保持不变。`;
    $('kmMapNote').textContent=tab===0?'先猜再揭晓；各组颜色与站点名称不代表现实类别。':s.phase==='assign'&&s.labels?'虚线段表示站点刚才的移动。地址保留上一轮分组；下一次分组才更新颜色，最近区域暂不显示。':tab===3&&current().map==='rings'?'内外两圈看起来像两类，但K-Means通常会切成两块；基于到中心的距离，并不适合所有形状。':'点击地址查看距离，点击菱形查看平均坐标。区域颜色只表示当前最近站点，不是实际道路覆盖范围。';
    $('kmMapOptions').hidden=tab===0;$('kmResultTitle').textContent=tab===0?'先猜，再拆开距离':'观察分组与目标值';$('kmRounds').textContent=String(s.round);$('kmLoss').textContent=s.history.length?num(s.history.at(-1).loss):'—';$('kmLossArea').hidden=tab===0;
    $('kmTakeawayTitle').textContent=lessons[tab][0];$('kmTakeaway').textContent=lessons[tab][1];$('kmCompareNote').textContent=tab===2?'只比较这一份固定地址。增加K会增加模型容量与站点数量，J不能直接当作准确率。':'保持同一地图、同一K，比较不同站点起点的J；J较小表示组内更紧凑。切换地图会清空旧对照，有时不同起点也会得到相同结果。';
    drawMap(animate);detail();const pts=s.history.map((h,i)=>({x:i,y:h.loss,phase:h.phase,label:`第${i+1}步 · ${h.phase==='update'?'移动中心':'按距离分组'}`}));chart($('kmLossChart'),pts,{xmax:Math.max(1,pts.length-1),ymax:Math.max(1,...pts.map(p=>p.y))*1.1,xlabel:'步数 → 紫：分组 / 绿：移动',ylabel:'J'});drawRecords();controls();
  }
  function go(n){if(!active)return;stop();tab=n;selected={type:'point',index:0};if(tab===0){revealed=false;$('kmGuess').value='';syncPointChoices();}feedback(tab===0?'先选地址、猜站点，再点击“找最近的站点”。':state().history.length?phaseFeedback(state()):'初始站点已就位，还没有分组。先点击“分配到最近站点”。');render();}
  function rebuild(stage,points,k,seed,method,centers){stop();const map=sessions[stage].map;sessions[stage]=make(points,k,seed,method,centers);sessions[stage].map=map;selected={type:'point',index:0};}
  function updateConfig(){
    if(!active||playing||tab<2)return;const s=state(),k=Number($(tab===2?'kmK2':'kmK3').value),seed=tab===2?7:s.seed,method=tab===2?'plus':'random';
    rebuild(tab,s.points,k,seed,method);feedback('参数已改变，回到新的初始站点；旧方案仍在下方，运行稳定后再保存比较。');render();
  }
  function objectAt(e){const p=e.target.closest('[data-km-point]'),c=e.target.closest('[data-km-center]');return p?{type:'point',index:Number(p.dataset.kmPoint)}:c?{type:'center',index:Number(c.dataset.kmCenter)}:null;}
  root.querySelectorAll('[data-km-tab]').forEach(b=>{b.addEventListener('click',()=>go(Number(b.dataset.kmTab)));b.addEventListener('keydown',e=>{if(!active||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const n=e.key==='Home'?0:e.key==='End'?3:(tab+(e.key==='ArrowRight'?1:3))%4;go(n);$('kmTab'+n).focus();});});
  $('kmPointChoice').addEventListener('change',()=>{if(active&&tab===0)choose('point',Number($('kmPointChoice').value));});$('kmGuess').addEventListener('change',()=>{if(active)controls();});
  $('kmReveal').addEventListener('click',()=>{if(!active||tab!==0||$('kmGuess').value==='')return;revealed=true;const r=C.nearest(state().points[selected.index],state().centers),correct=Number($('kmGuess').value)===r.cluster;feedback(`${correct?'猜对了！':'这一次最近的是'+names[r.cluster]+'。'} 比较右侧平方距离，再点击其他地址继续猜。`);render();});
  $('kmStep').addEventListener('click',()=>{if(active&&tab>0&&!playing)advance();});
  $('kmAuto').addEventListener('click',()=>{if(!active||tab===0||state().done)return;if(playing){stop();feedback('已暂停，可以检查当前分组和距离，再继续演示。');render();}else{playing=true;feedback('自动演示：每次只完成分组或移动中的一步，可以随时暂停。');render();schedule();}});
  $('kmReset').addEventListener('click',()=>{if(active&&tab>0)reset();});
  $('kmSave').addEventListener('click',()=>{if(!active||tab<2||playing||!state().done||state().limited)return;const r=C.summary(state());r.manual=current().manual;r.start=JSON.parse(JSON.stringify(current().start));
    if(records[tab].some(v=>JSON.stringify(v.start.centers)===JSON.stringify(r.start.centers)&&v.k===r.k)){feedback('这组初始站点已经保存。换K或起点，再运行一次。');return;}
    if(records[tab].length>=12){feedback('最多保存12个方案，可以清空后重新比较。');return;}
    records[tab].push(r);feedback(`已保存方案${records[tab].length}：K＝${r.k}，J＝${num(r.loss,3)}。${r.active<r.k?'其中有空组，实际非空组为'+r.active+'。':''}`);render();
  });
  $('kmRecords').addEventListener('click',e=>{if(!active||playing||tab<2)return;const b=e.target.closest('[data-km-record]');if(!b)return;const r=records[tab][Number(b.dataset.kmRecord)];if(!r||r.signature!==C.signature(state().points))return;stop();current().state=JSON.parse(JSON.stringify(r.state));current().start=JSON.parse(JSON.stringify(r.start));current().manual=r.manual;selected={type:'point',index:0};$(tab===2?'kmK2':'kmK3').value=String(r.k);feedback(`正在回看方案${Number(b.dataset.kmRecord)+1}。也可以回到本次起点，重新观察过程。`);render();});
  $('kmClearRecords').addEventListener('click',()=>{if(active&&tab>=2&&!playing){records[tab]=[];render();}});
  for(const id of ['kmK2','kmK3'])$(id).addEventListener('change',updateConfig);
  $('kmNewStart').addEventListener('click',()=>{if(!active||tab!==3||playing)return;const s=state(),seed=s.seed>=9999?1:s.seed+1;rebuild(3,s.points,s.k,seed,'random');feedback('已换一组站点初始位置，地址和K保持不变。点击“自动演示”，稳定后保存，与上一组比较。');render();});
  $('kmDataset').addEventListener('change',()=>{if(!active||tab!==3||playing)return;const kind=$('kmDataset').value,k=kind==='rings'?2:3;records[3]=[];rebuild(3,C.dataset(kind),k,1,'random');current().map=kind;$('kmK3').value=String(k);feedback('已切换地图并清空旧对照。先点击“自动演示”，稳定后保存第一份方案，再换站点起点。');render();});
  for(const id of ['kmLinks','kmRegions'])$(id).addEventListener('change',()=>{if(active)render();});
  $('kmMap').addEventListener('click',e=>{if(!active||playing)return;const obj=objectAt(e);if(!obj||tab===0&&obj.type==='center')return;choose(obj.type,obj.index);});
  $('kmMap').addEventListener('keydown',e=>{if(!active||playing)return;const obj=objectAt(e);if(!obj)return;if(['Enter',' '].includes(e.key)){e.preventDefault();if(tab===0&&obj.type==='center')return;choose(obj.type,obj.index);$('kmMap').querySelector(`[data-km-${obj.type}="${obj.index}"]`)?.focus();return;}
  });
  window.KMeansExperience={activate(){active=true;if(!initialized){init();syncPointChoices();feedback('先选地址、猜站点，再点击“找最近的站点”。');}render();},deactivate(){active=false;stop();if(initialized)render();}};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)window.KMeansExperience.deactivate();else if(!root.hidden&&!$('experiencePage').hidden&&!$('helpDialog').open)window.KMeansExperience.activate();});window.addEventListener('pagehide',()=>window.KMeansExperience.deactivate());
})();
