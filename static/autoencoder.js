(function(){
  'use strict';
  const root=document.getElementById('autoencoderWorkspace');if(!root)return;
  const $=id=>document.getElementById(id),C=window.AutoencoderCore;
  const fmt=n=>Number((Math.abs(n)<.00005?0:n).toFixed(4)).toString().replace('-','−'),pct=n=>(n*100).toFixed(1)+'%';
  const lessons={
    rebuild:['01 · 压缩与还原','目标不是判断“这是几”，而是让输出尽量像输入。瓶颈限制信息的维度，输入本身就是还原目标。','① 选一个数字看随机输出　② 单步或开始训练　③ 切换数字，查看瓶颈值和节点计算。每轮训练全部10个标准图案。'],
    bottleneck:['02 · 瓶颈有多窄','如果只能留下1、2、4或8个数，哪些信息会丢失？四个网络使用相同的训练条件，一起观察实际结果。','① 先预测哪个网络更容易还原　② 点击开始训练　③ 查看表格，再切换“查看哪个网络”比较同一个数字。'],
    denoise:['03 · 修复受损数字','去噪的目标是还原干净图案，而不是复制受损输入。选择2、4、8个瓶颈，比较哪一种更适合这组图案。','① 选择瓶颈、训练两个网络　② 用“测试新样本”或自己改灯　③ 看错误格数有没有减少，再比较完整还原数；不保证都能修复。'],
    latent:['04 · 数字之间的旅行','编码器学到的是一组表示。将两个数字的编码逐渐混合，再交给解码器，会得到什么？','① 先在上方训练网络（与实验1共用）　② 选择出发/到达数字　③ 拖旅程进度、点击二维地图，或直接调两个瓶颈值。']
  };
  let network=null,rows=null,input=C.templates[0].slice(),digit=0,selected={layer:1,index:0},active=false,running=false,timer=null,history=[],metrics=null,stage=4,lesson='rebuild';
  const groups=new Map(),testOffsets=Array(10).fill(0);let noiseInput=C.templates[0].slice(),preview={kind:'mix',x:.5,y:.5},denoiseWidth=4;
  const groupKey=()=>lesson==='bottleneck'?'compare':lesson==='denoise'?'noise-'+denoiseWidth:'main';
  const group=()=>groups.get(groupKey());
  const rate=()=>group().rate,limit=()=>group().limit;
  const layerSizes=()=>[15,network.hidden,network.latent,network.hidden,15];
  function metricEntry(latent,train,test,name){const n=new C.Network({latent});return {network:n,rows:train,test,name,history:[{epoch:0,loss:n.metrics(train).loss,testLoss:test?n.metrics(test).loss:null}]};}
  function makeGroup(key){
    const clean=C.data(),denoise=C.data('denoise');let entries;
    if(key==='compare')entries=[1,2,4,8].map(k=>metricEntry(k,clean.train,null,`${k}个数`));
    else if(key.startsWith('noise-')){const width=Number(key.slice(6));entries=[metricEntry(width,clean.train,denoise.test,'普通自编码器'),metricEntry(width,denoise.train,denoise.test,'去噪自编码器')];}
    else entries=[metricEntry(2,clean.train,null,'2维自编码器')];
    return {entries,rate:key.startsWith('noise-')?.03:.08,limit:300};
  }
  function sync(){
    const g=group(),e=g.entries[lesson==='bottleneck'?[1,2,4,8].indexOf(Number($('aeBottleneck').value)):lesson==='denoise'?1:0];
    network=e.network;rows=e.rows;history=e.history;metrics=network.metrics(rows);input=lesson==='denoise'?noiseInput.slice():C.templates[digit].slice();
    if(selected.index>=layerSizes()[selected.layer])selected={layer:1,index:0};
  }
  function stop(message){clearTimeout(timer);timer=null;running=false;if(network)controls();if(message)$('aeStatus').textContent=message;}
  function controls(){
    $('aeRate').disabled=running;$('aeEpochs').disabled=running;$('aeDenoiseWidth').disabled=running;
    $('aeTrain').disabled=!running&&network.epoch>=limit();$('aeStep').disabled=running||network.epoch>=limit();
    $('aeTrain').textContent=running?'暂停训练':network.epoch>=limit()?'已达轮数上限':network.epoch?'继续训练':'开始训练';
    $('aeTrain').setAttribute('aria-pressed',String(running));$('aeEpochLabel').textContent=`第 ${network.epoch} / ${limit()} 轮`;
  }
  function reset(message='当前实验的网络已重新初始化。先看随机输出，再单步训练。'){
    const g=group(),key=groupKey();stop();const next=makeGroup(key);next.rate=g.rate;next.limit=g.limit;groups.set(key,next);selected={layer:1,index:0};stage=4;preview.kind='mix';sync();render();$('aeStatus').textContent=message;
  }
  function makeLeds(containerId,editable=false,handler){
    const holder=$(containerId);holder.replaceChildren();for(let i=0;i<15;i++){const e=document.createElement(editable?'button':'i');if(editable){e.type='button';e.addEventListener('click',()=>handler(i));}e.dataset.aeBit=String(i);holder.append(e);}return holder;
  }
  function mini(holderId,values,target){
    const holder=typeof holderId==='string'?$(holderId):holderId;
    values.forEach((v,i)=>{const e=holder.children[i];if(!e)return;e.dataset.lit=String(v>=.5);if(target){e.dataset.wrong=String(Number(v>=.5)!==target[i]);e.title=`第${i+1}格：目标 ${target[i]}，输出 ${fmt(v)}`;}e.setAttribute('aria-label',`第${i+1}格，${fmt(v)}`);if(holder.classList.contains('ae-output-leds')||holder.classList.contains('ae-soft-leds'))e.style.backgroundColor=`rgba(162,123,191,${.08+v*.8})`;});
  }
  function chooseDigit(i){digit=i;noiseInput=C.templates[i].slice();sync();render();}
  function setup(){
    for(let i=0;i<10;i++){const b=document.createElement('button');b.type='button';b.dataset.aeDigit=String(i);b.textContent=String(i);b.setAttribute('aria-label','选择输入数字 '+i);b.addEventListener('click',()=>chooseDigit(i));$('aeDigitButtons').append(b);
      for(const id of ['aeFrom','aeTo']){const o=document.createElement('option');o.value=String(i);o.textContent=String(i);$(id).append(o);}}
    $('aeFrom').value='0';$('aeTo').value='8';
    makeLeds('aeInputLeds',true,i=>{if(lesson!=='denoise')return;noiseInput[i]=1-noiseInput[i];sync();render();});
    for(const id of ['aeOutputLeds','aeFlowInput','aeFlowOutput','aeTargetLeds','aeBaselineLeds','aeLatentOutput'])makeLeds(id);
  }
  function renderInput(){
    root.querySelectorAll('[data-ae-digit]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.aeDigit)===digit)));
    [...$('aeInputLeds').children].forEach((e,i)=>{e.dataset.lit=String(input[i]===1);e.setAttribute('aria-pressed',String(input[i]===1));e.disabled=lesson!=='denoise';e.setAttribute('aria-label',`输入第${i+1}格，${input[i]?'亮':'灭'}${lesson==='denoise'?'，点击切换':''}`);});
    $('aeSampleLabel').textContent=lesson==='denoise'?`原本想还原数字 ${digit} · 当前改动 ${C.distance(input,C.templates[digit])} 格`:`输入数字 ${digit} · 15个灯格`;
  }
  function renderOutput(f,target){
    mini('aeOutputLeds',f.output,target);mini('aeFlowInput',input);mini('aeFlowOutput',f.output);
    const holder=$('aeBottleneckValues');if(holder.children.length!==network.latent){holder.replaceChildren();for(let i=0;i<network.latent;i++){const e=document.createElement('strong');e.id='aeLatent'+(i+1);holder.append(e);}}
    f.latent.forEach((v,i)=>{$('aeLatent'+(i+1)).textContent=fmt(v);});$('aeBottleneckLabel').textContent=`瓶颈 ${network.latent} 个数`;
    $('aeInputLabel').textContent=lesson==='denoise'?'受损输入（可点灯修改）':'原始输入';$('aeOutputLabel').textContent=lesson==='denoise'?'去噪网络输出':'重建输出';$('aeFlowOutputHint').textContent=lesson==='denoise'?'尽量还原干净目标':'尽量还原输入';
  }
  const colors=['#8f71b6','#598faa','#bc895b','#79a28b'];
  function chart(){
    const canvas=$('aeLossChart'),ctx=canvas.getContext('2d');if(!ctx)return;
    const series=lesson==='bottleneck'?group().entries.map((e,i)=>({points:e.history,key:'loss',color:colors[i]})):lesson==='denoise'?group().entries.map((e,i)=>({points:e.history,key:'testLoss',color:colors[i]})):[{points:history,key:'loss',color:colors[0]}];
    const w=canvas.width,h=canvas.height,left=42,top=18,right=w-14,bottom=h-27,max=Math.max(.1,...series.flatMap(s=>s.points.map(p=>p[s.key])))*1.08;
    ctx.clearRect(0,0,w,h);ctx.font='12px Segoe UI';for(let i=0;i<5;i++){const y=top+(bottom-top)*i/4;ctx.strokeStyle='#eee5f5';ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();ctx.fillStyle='#ad94ba';ctx.fillText((max*(1-i/4)).toFixed(2),3,y+4);}ctx.fillText('0',left,bottom+18);ctx.fillText(String(network.epoch),right-20,bottom+18);
    for(const s of series){ctx.strokeStyle=s.color;ctx.lineWidth=2;ctx.beginPath();const end=Math.max(1,network.epoch);s.points.forEach((p,i)=>{const x=left+p.epoch/end*(right-left),y=bottom-p[s.key]/max*(bottom-top);if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);});ctx.stroke();}
  }
  function svg(tag,attrs,text){const e=document.createElementNS('http://www.w3.org/2000/svg',tag);Object.entries(attrs||{}).forEach(([k,v])=>e.setAttribute(k,String(v)));if(text!==undefined)e.textContent=text;return e;}
  function drawNetwork(f){
    const picture=$('aeNetwork');picture.replaceChildren();const sizes=layerSizes(),xs=[55,218,380,542,705],pos=sizes.map((size,l)=>Array.from({length:size},(_,i)=>({x:xs[l],y:size===1?132:35+i*195/(size-1)})));
    const layer=selected.layer,idx=selected.index;
    if(layer>0){const source=layer-1;for(let i=0;i<sizes[source];i++){const weight=network.weights[source][idx][i];picture.append(svg('line',{x1:pos[source][i].x,y1:pos[source][i].y,x2:pos[layer][idx].x,y2:pos[layer][idx].y,stroke:weight>=0?'#a17abc':'#739bbf','stroke-width':Math.min(4,.5+Math.abs(weight)*.7),opacity:.65}));}}
    const names=['输入 15','编码隐藏 8','瓶颈 '+network.latent,'解码隐藏 8','输出 15'];
    for(let l=0;l<sizes.length;l++)for(let i=0;i<sizes[l];i++){
      const p=pos[l][i],chosen=l===layer&&i===idx,shown=f.values[l][i],label=fmt(shown),select=()=>{selected={layer:l,index:i};render();picture.querySelector(`[data-ae-node="${l}-${i}"]`)?.focus?.();};
      const g=svg('g',{role:'button',tabindex:0,'data-ae-node':`${l}-${i}`,'aria-label':`${names[l]}第${i+1}个，当前 ${label}`,'aria-pressed':String(chosen)});g.addEventListener('click',select);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select();}});
      const radius=l===2?(sizes[l]<=4?19:11):l===0||l===4?5.5:10;
      g.append(svg('circle',{cx:p.x,cy:p.y,r:radius,fill:`rgba(177,137,204,${.08+shown*.55})`,stroke:chosen?'#a77bc4':stage===l?'#bd9d67':'#d8c4e7','stroke-width':chosen?3:1}));
      if(l===0||l===4)g.append(svg('text',{x:p.x+(l===0?-16:16),y:p.y+3,'text-anchor':l===0?'end':'start','font-size':9,fill:'#80628e'},String(i+1)));else g.append(svg('text',{x:p.x,y:p.y+3,'text-anchor':'middle','font-size':radius>11?10:7,fill:'#80628e'},shown.toFixed(radius>11?3:1)));picture.append(g);
    }
    for(const [x,name] of [[55,'输入'],[218,'编码器'],[380,'瓶颈 '+network.latent],[542,'解码器'],[705,'输出']])picture.append(svg('text',{x,y:253,'text-anchor':'middle','font-size':10,fill:'#a78db2'},name));
  }
  function details(f){
    const l=selected.layer,i=selected.index,box=$('aeNodeDetails');box.replaceChildren();
    if(l===0){const p=document.createElement('p');p.className='ae-node-copy';p.textContent=`这是第 ${i+1} 个输入灯，当前值为 ${input[i]}。它把一个0/1信号送入编码器；点击隐藏层节点可以查看它如何与15个输入连接。`;box.append(p);return;}
    const weightLayer=l-1,source=f.values[weightLayer],w=network.weights[weightLayer][i],bias=network.biases[weightLayer][i],z=f.zs[weightLayer][i],value=f.values[weightLayer+1][i];
    const p=document.createElement('p');p.className='ae-node-copy';p.textContent=`第 ${l+1} 层第 ${i+1} 个节点：z = 输入×权重之和 + 偏置 ${fmt(bias)} = ${fmt(z)}；Sigmoid 激活后为 ${fmt(value)}。${l===2?`瓶颈中的${network.latent}个数会被解码器继续使用。`:''}`;box.append(p);
    const table=document.createElement('table'),head=document.createElement('thead'),tr=document.createElement('tr');['来源','输入值','权重','贡献'].forEach(t=>{const th=document.createElement('th');th.scope='col';th.textContent=t;tr.append(th);});head.append(tr);table.append(head);const body=document.createElement('tbody');source.forEach((v,j)=>{const row=document.createElement('tr');[l===1?'灯 '+(j+1):`${l===2?'编码':l===3?'瓶颈':'解码'}节点 ${j+1}`,fmt(v),fmt(w[j]),fmt(v*w[j])].forEach(t=>{const td=document.createElement('td');td.textContent=t;row.append(td);});body.append(row);});table.append(body);box.append(table);
  }
  function resultRow(holder,values,color){const tr=document.createElement('tr');values.forEach((v,i)=>{const td=document.createElement(i===0?'th':'td');if(i===0){td.scope='row';td.style.color=color;}td.textContent=v;tr.append(td);});holder.append(tr);}
  function experiments(target){
    if(lesson==='bottleneck'){
      const holder=$('aeComparisonRows');holder.replaceChildren();group().entries.forEach((e,i)=>{const m=e.network.metrics(e.rows);resultRow(holder,[e.name,e.network.parameters(),e.network.epoch,m.loss.toFixed(4),pct(m.accuracy),`${m.exact}/${m.count}`],colors[i]);});
    }
    if(lesson==='denoise'){
      const holder=$('aeDenoiseRows'),test=group().entries[1].test;holder.replaceChildren();
      const originalLoss=test.reduce((n,p)=>n+C.mse(p.input,p.target),0)/test.length,originalMatches=test.reduce((n,p)=>n+15-C.distance(p.input,p.target),0);
      resultRow(holder,['受损输入（不处理）',originalLoss.toFixed(4),pct(originalMatches/(test.length*15)),`0/${test.length}`,0,test.length,0],'#9b8aab');
      group().entries.forEach((e,i)=>{const m=e.network.metrics(e.test);resultRow(holder,[e.name,m.loss.toFixed(4),pct(m.accuracy),`${m.exact}/${m.count}`,m.improved,m.unchanged,m.worsened],colors[i]);});
      const base=group().entries[0].network.forward(input,target),f=network.forward(input,target),baseline=C.repairStats(input,target,base.output),repair=C.repairStats(input,target,f.output);
      mini('aeTargetLeds',target);mini('aeBaselineLeds',base.output,target);
      $('aeNoiseStats').textContent=`与干净目标比较：输入错 ${repair.before} 格 → 普通网络错 ${baseline.after} 格 / 去噪网络错 ${repair.after} 格。`;
      const outcome=repair.change==='improved'?'错误减少了':repair.change==='worsened'?'错误反而增加了':'错误格数相同';
      $('aeRepairOutcome').textContent=network.epoch?`${outcome}：修正 ${repair.fixed} 格，新增 ${repair.introduced} 格错误。${repair.after===0?(repair.before?'本次完整还原。':'本次保持干净图案。'):'还没有完整还原。'}`:'尚未训练，当前是随机输出。先训练再判断修复效果。';
      $('aeRepairOutcome').dataset.outcome=network.epoch?repair.change:'untrained';
      $('aeDenoiseWidthLabel').textContent=`15 → 8 → ${network.latent} → 8 → 15 · 两个网络同结构`;
      const records=$('aeDenoiseComparisons');records.replaceChildren();
      for(const width of [2,4,8]){const g=groups.get('noise-'+width);if(!g||g.entries[1].network.epoch===0)continue;const e=g.entries[1],m=e.network.metrics(e.test);resultRow(records,[`${width}个`,g.rate,e.network.epoch,`${m.exact}/${m.count}`,m.improved,m.unchanged,m.worsened],colors[[2,4,8].indexOf(width)]);}
      $('aeDenoiseCompareEmpty').hidden=records.children.length>0;
      const warning=C.ambiguity(input,digit);$('aeAmbiguity').hidden=!warning;$('aeAmbiguity').textContent=warning;
    }
  }
  function renderLatent(){
    if(lesson!=='latent')return;
    const a=Number($('aeFrom').value),b=Number($('aeTo').value),t=Number($('aeMix').value)/100,za=network.forward(C.templates[a]).latent,zb=network.forward(C.templates[b]).latent;
    const z=preview.kind==='mix'?C.interpolate(za,zb,t):[preview.x,preview.y],out=network.decode(z);
    mini('aeLatentOutput',out);$('aeMixValue').textContent=`${Math.round(t*100)}%`;$('aeLatentX').value=String(z[0]);$('aeLatentY').value=String(z[1]);$('aeLatentXValue').textContent=fmt(z[0]);$('aeLatentYValue').textContent=fmt(z[1]);
    $('aeLatentStatus').textContent=network.epoch?`网络已训练 ${network.epoch} 轮。下面是这组真实权重的解码结果。`:'网络尚未训练；当前是随机网络的输出。先训练再观察，不能把随机输出理解成学会生成。';
    $('aeMixFormula').textContent=`沿线瓶颈 = (1 − t) × 数字${a}的编码 + t × 数字${b}的编码；t = ${t.toFixed(2)}。`;
    $('aeLatentDescription').textContent=preview.kind==='mix'?`插值解码 · [${z.map(fmt).join(', ')}]`:`手动解码 · [${z.map(fmt).join(', ')}]`;
    $('aeMix').setAttribute('aria-valuetext',`${Math.round(t*100)}%，${preview.kind==='mix'?'当前沿两数字编码插值':'当前为手动位置，调整后回到插值'}`);
    const map=$('aeLatentMap');map.replaceChildren();const px=v=>36+v*280,py=v=>235-v*210;
    map.append(svg('rect',{x:36,y:25,width:280,height:210,fill:'#fcf9ff',stroke:'#dfd2e9'}));
    for(const v of [0,.5,1]){map.append(svg('text',{x:px(v),y:252,'text-anchor':'middle','font-size':10,fill:'#8b739b'},String(v)));map.append(svg('text',{x:27,y:py(v)+3,'text-anchor':'end','font-size':10,fill:'#8b739b'},String(v)));}
    map.append(svg('text',{x:175,y:271,'text-anchor':'middle','font-size':10,fill:'#8b739b'},'瓶颈第1个数 →'));map.append(svg('text',{x:8,y:15,'font-size':10,fill:'#8b739b'},'↑ 第2个数'));
    map.append(svg('line',{x1:px(za[0]),y1:py(za[1]),x2:px(zb[0]),y2:py(zb[1]),stroke:'#b69acb','stroke-dasharray':'4 3'}));
    C.templates.forEach((x,i)=>{const v=network.forward(x).latent,g=svg('g',{role:'button',tabindex:0,'aria-label':`数字${i}编码 ${v.map(fmt).join(', ')}`,'data-ae-map-digit':i}),select=()=>{preview={kind:'manual',x:v[0],y:v[1]};renderLatent();};g.append(svg('circle',{cx:px(v[0]),cy:py(v[1]),r:9,fill:'#e9dcf4',stroke:'#ad8cc6'}));g.append(svg('text',{x:px(v[0]),y:py(v[1])+3,'text-anchor':'middle','font-size':10,fill:'#6d507e'},String(i)));g.addEventListener('click',e=>{e.stopPropagation();select();});g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select();map.querySelector(`[data-ae-map-digit="${i}"]`)?.focus?.();}});map.append(g);});
    map.append(svg('circle',{cx:px(z[0]),cy:py(z[1]),r:12,fill:'none',stroke:'#cf8b9f','stroke-width':2,'pointer-events':'none'}));
    const strip=$('aeFilmstrip');strip.replaceChildren();for(const value of [0,.25,.5,.75,1]){const button=document.createElement('button');button.type='button';button.setAttribute('aria-label',`查看旅程${value*100}%的解码`);button.setAttribute('aria-pressed',String(preview.kind==='mix'&&t===value));const grid=document.createElement('div');grid.className='ae-flow-leds ae-soft-leds';for(let j=0;j<15;j++)grid.append(document.createElement('i'));mini(grid,network.decode(C.interpolate(za,zb,value)));const label=document.createElement('span');label.textContent=`${value*100}%`;button.append(grid,label);button.addEventListener('click',()=>{$('aeMix').value=String(value*100);preview.kind='mix';renderLatent();});strip.append(button);}
  }
  function render(){
    if(!network)return;const target=lesson==='denoise'?C.templates[digit]:input,f=network.forward(input,target);renderInput();renderOutput(f,target);
    $('aeLoss').textContent=f.loss.toFixed(4);$('aeAccuracy').textContent=pct(f.output.filter((v,i)=>Number(v>=.5)===target[i]).length/15);$('aeAverageLoss').textContent=metrics.loss.toFixed(4);$('aeStructure').textContent=`15 → 8 → ${network.latent} → 8 → 15`;
    $('aeChartTitle').textContent=lesson==='denoise'?'去噪网络 · 训练平均损失':'全部训练图案 · 平均重建损失';
    $('aeChartNote').textContent=lesson==='bottleneck'?'曲线为四个网络的训练损失，颜色与表格对应。横轴轮数，纵轴均方误差。':lesson==='denoise'?'曲线为固定43图案的测试损失：紫色普通网络，蓝色去噪网络。测试仅观察、不更新权重；上方数值是去噪训练损失。':'横轴：训练轮数 · 纵轴：全部10图案的平均均方误差。并非每轮都下降，切换数字不会改变曲线。';
    chart();drawNetwork(f);details(f);experiments(target);renderLatent();controls();
    const titles=['读入15盏灯','编码：先组合特征',`瓶颈：保留${network.latent}个数`,'解码：重新展开','输出：与目标逐格比较'];
    const explanations=[`当前输入按行展开为 [${input.join(', ')}]。${lesson==='denoise'?'这里是受损输入，目标是所选数字的干净图案。':'这些值也是训练要还原的目标。'}`,'编码隐藏层的8个神经元各自接收15个输入，计算加权和、加偏置，再经过Sigmoid。',`编码得到 [${f.latent.map(fmt).join(', ')}]。它们不是数字编号或类别概率，而是网络自己学到的表示。`,`解码器只接收${network.latent}个瓶颈值，经8个神经元组合为15个输出；不能直接读取原始点阵。`,`每格≥0.5表示亮灯。当前对${lesson==='denoise'?'干净目标':'输入'}的均方误差为 ${f.loss.toFixed(4)}；粉色边框是亮灭不一致的格子。`];
    $('aeStepTitle').textContent=titles[stage];$('aeStepText').textContent=explanations[stage];root.querySelectorAll('[data-ae-stage]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.aeStage)===stage)));
  }
  function setLesson(next){
    if(!lessons[next])return;stop();lesson=next;if(!groups.has(groupKey()))groups.set(groupKey(),makeGroup(groupKey()));selected={layer:1,index:0};stage=4;sync();
    $('aeRate').value=String(group().rate);$('aeEpochs').value=String(group().limit);$('aeDenoiseWidth').value=String(denoiseWidth);
    root.querySelectorAll('[data-ae-lesson]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.aeLesson===lesson)));
    $('aeComparisonPanel').hidden=lesson!=='bottleneck';$('aeDenoisePanel').hidden=lesson!=='denoise';$('aeNoiseTools').hidden=lesson!=='denoise';$('aeLatentPanel').hidden=lesson!=='latent';
    [$('aeLessonTitle'),$('aeLessonIntro'),$('aeLessonSteps')].forEach((e,i)=>e.textContent=lessons[lesson][i]);render();$('aeStatus').textContent=network.epoch?`已保留第${network.epoch}轮权重，点击继续训练。`:'尚未训练。先观察输出，再点击单步或开始训练。';
  }
  function advance(){
    for(const e of group().entries){e.network.train(e.rows,rate(),e.rows.length);e.history.push({epoch:e.network.epoch,loss:e.network.metrics(e.rows).loss,testLoss:e.test?e.network.metrics(e.test).loss:null});}sync();render();
  }
  function schedule(){timer=setTimeout(()=>{timer=null;if(!active||document.hidden||!running){stop();return;}advance();if(network.epoch>=limit())stop('训练到达轮数上限。比较结果、切换数字，或增加轮数继续观察。');else schedule();},60);}
  $('aeTrain').addEventListener('click',()=>{if(!active||!network||document.hidden)return;if(running){stop('训练已暂停，当前实验的权重保留。');return;}if(network.epoch>=limit())return;running=true;controls();$('aeStatus').textContent=group().entries.length>1?'正在训练本实验的多个网络；各自从实际误差更新权重。':'正在训练：按全部10个图案的误差调整权重。';schedule();});
  $('aeStep').addEventListener('click',()=>{if(active&&!document.hidden&&network&&!running&&network.epoch<limit()){advance();$('aeStatus').textContent='完成一轮：本实验各网络都更新了编码器和解码器的权重。';}});
  $('aeReset').addEventListener('click',()=>{if(network)reset();});$('aeRate').addEventListener('change',()=>{if(!network||running)return;const value=Number($('aeRate').value);if(![.03,.08,.15].includes(value))return;group().rate=value;reset('学习率已改变，本实验所有网络从相同随机起点重新开始。');});
  $('aeEpochs').addEventListener('change',()=>{if(!network||running)return;const n=Number($('aeEpochs').value);group().limit=Number.isInteger(n)&&n>=1&&n<=1000?n:300;$('aeEpochs').value=String(limit());controls();});
  $('aeBottleneck').addEventListener('change',()=>{if(!network||lesson!=='bottleneck')return;sync();render();});
  $('aeDenoiseWidth').addEventListener('change',()=>{
    if(!network||lesson!=='denoise'||running)return;const width=Number($('aeDenoiseWidth').value);if(![2,4,8].includes(width))return;
    const previous=group();denoiseWidth=width;
    if(!groups.has(groupKey())){const next=makeGroup(groupKey());next.rate=previous.rate;next.limit=previous.limit;groups.set(groupKey(),next);}
    setLesson('denoise');$('aeStatus').textContent=`已切换为${width}个瓶颈，${network.epoch?'恢复本配置第'+network.epoch+'轮权重':'本配置尚未训练'}。当前受损输入与固定测试集保持一致。`;
  });
  root.querySelectorAll('[data-ae-lesson]').forEach(b=>b.addEventListener('click',()=>{if(active&&network)setLesson(b.dataset.aeLesson);}));
  root.querySelectorAll('[data-ae-stage]').forEach(b=>b.addEventListener('click',()=>{if(network){stage=Number(b.dataset.aeStage);render();}}));
  function perturb(kind){if(!active||lesson!=='denoise')return;const bit=noiseInput.findIndex(v=>v===(kind==='remove'?1:0));if(bit>=0){noiseInput[bit]=1-noiseInput[bit];sync();render();}}
  $('aeRemoveLamp').addEventListener('click',()=>perturb('remove'));$('aeAddLamp').addEventListener('click',()=>perturb('add'));
  $('aeRestoreInput').addEventListener('click',()=>{if(lesson==='denoise')chooseDigit(digit);});
  $('aeTestSample').addEventListener('click',()=>{if(!active||lesson!=='denoise')return;const choices=group().entries[1].test.filter(p=>p.label===digit),p=choices[testOffsets[digit]++%choices.length];noiseInput=p.input.slice();sync();render();$('aeStatus').textContent=`载入固定测试图案：不参与训练。它的干净目标是数字${digit}。`;});
  for(const id of ['aeFrom','aeTo','aeMix'])$(id).addEventListener(id==='aeMix'?'input':'change',()=>{preview.kind='mix';if(network)renderLatent();});
  for(const id of ['aeLatentX','aeLatentY'])$(id).addEventListener('input',()=>{preview={kind:'manual',x:Math.max(0,Math.min(1,Number($('aeLatentX').value))),y:Math.max(0,Math.min(1,Number($('aeLatentY').value)))};if(network)renderLatent();});
  $('aeLatentMap').addEventListener('click',e=>{if(!active||lesson!=='latent')return;const rect=$('aeLatentMap').getBoundingClientRect();if(!rect.width||!rect.height)return;const x=(e.clientX-rect.left)*340/rect.width,y=(e.clientY-rect.top)*275/rect.height;if(x<36||x>316||y<25||y>235)return;preview={kind:'manual',x:(x-36)/280,y:(235-y)/210};renderLatent();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&network)stop('页面已隐藏，训练暂停，权重保留。');});window.addEventListener('pagehide',()=>{if(network)stop();});
  window.Autoencoder={activate(){active=true;if(!network){setup();setLesson('rebuild');}else render();},deactivate(){active=false;if(network)stop('已暂停训练，返回后可以继续。');}};
})();
