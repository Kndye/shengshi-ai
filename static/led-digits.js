(function(){
  'use strict';
  const root=document.getElementById('ledDigitsWorkspace');if(!root)return;
  const $=id=>document.getElementById(id),C=window.LedCore;
  const fmt=n=>Number((Math.abs(n)<.00005?0:n).toFixed(4)).toString().replace('-','−'),pct=n=>(n*100).toFixed(1)+'%';
  let network=null,rows=null,runSettings=null,input=C.templates[0].slice(),baseDigit=0,inputSource='standard',selected={layer:0,index:0},active=false,running=false,timer=null,history=[],trainMetrics=null,testMetrics=null,comparisons=[],experiment=0,sampleIndex=0;
  const settings=()=>({hidden:Number($('ldHidden').value),activation:$('ldActivation').value,rate:Number($('ldRate').value),batch:Number($('ldBatch').value),mode:$('ldDataMode').value});
  function limit(){const value=Number($('ldEpochs').value);return Number.isInteger(value)&&value>=1&&value<=500?value:80;}
  function remember(){
    if(!network||!network.epoch)return;
    const summary={id:experiment,...runSettings,epoch:network.epoch,train:trainMetrics.accuracy,test:testMetrics.accuracy};
    comparisons=comparisons.filter(p=>p.id!==experiment);comparisons.unshift(summary);comparisons=comparisons.slice(0,3);
  }
  function controls(){
    for(const id of ['ldHidden','ldRate','ldEpochs','ldActivation','ldBatch','ldDataMode'])$(id).disabled=running;
    $('ldTrain').textContent=running?'暂停训练':network?.epoch>=limit()?'已达轮数上限':network?.epoch?'继续训练':'开始训练';
    $('ldTrain').disabled=!running&&network?.epoch>=limit();$('ldStep').disabled=running||network?.epoch>=limit();
    $('ldTrain').setAttribute('aria-pressed',String(running));$('ldEpochLabel').textContent=`第 ${network?.epoch||0} / ${limit()} 轮`;
  }
  function stop(message){clearTimeout(timer);timer=null;running=false;remember();controls();renderComparisons();if(message)$('ldStatus').textContent=message;}
  function measure(){trainMetrics=network.metrics(rows.train);testMetrics=network.metrics(rows.test);history.push({epoch:network.epoch,train:trainMetrics,test:testMetrics});}
  function reset(message='权重已重新初始化。每次使用相同随机起点，便于只改一个参数进行比较。'){
    stop();experiment++;const s=settings();runSettings=s;network=new C.Network(s);rows=C.data(s.mode);selected={layer:0,index:0};history=[];measure();render();$('ldStatus').textContent=message;
  }
  function miniPattern(values){const pattern=document.createElement('span');pattern.className='ld-mini-pattern';pattern.setAttribute('aria-hidden','true');values.forEach(v=>{const e=document.createElement('i');e.dataset.lit=String(v===1);pattern.append(e);});return pattern;}
  function setup(){
    for(let digit=0;digit<10;digit++){
      const b=document.createElement('button');b.type='button';b.textContent=String(digit);b.dataset.ldDigit=String(digit);b.setAttribute('aria-label','显示标准数字 '+digit);b.addEventListener('click',()=>loadInput(C.templates[digit],digit,'standard'));$('ldDigitButtons').append(b);
      const sample=document.createElement('div');sample.className='ld-sample';const label=document.createElement('span');label.textContent=String(digit);sample.append(miniPattern(C.templates[digit]),label);$('ldSampleGallery').append(sample);
    }
    for(let bit=0;bit<15;bit++){
      const b=document.createElement('button');b.type='button';b.dataset.ldBit=String(bit);b.addEventListener('click',()=>{input[bit]=1-input[bit];inputSource='edited';renderInput();renderPrediction();renderNetwork();});$('ldLeds').append(b);
    }
    for(let digit=0;digit<10;digit++){
      const row=document.createElement('div');row.className='ld-probability';row.dataset.ldProbability=String(digit);
      const label=document.createElement('span');label.textContent=String(digit);const track=document.createElement('div'),bar=document.createElement('i'),value=document.createElement('output');track.append(bar);row.append(label,track,value);$('ldProbabilities').append(row);
    }
  }
  function loadInput(values,label,source){input=values.slice();baseDigit=label;inputSource=source;renderInput();renderPrediction();renderNetwork();}
  function renderInput(){
    const exact=C.templates.findIndex(p=>p.every((v,i)=>v===input[i]));
    root.querySelectorAll('[data-ld-digit]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.ldDigit)===exact)));
    root.querySelectorAll('[data-ld-bit]').forEach((b,i)=>{b.setAttribute('aria-pressed',String(input[i]===1));b.setAttribute('aria-label',`第 ${Math.floor(i/3)+1} 行第 ${i%3+1} 列，输入 ${i+1}，${input[i]?'亮灯1':'灭灯0'}`);b.replaceChildren();const index=document.createElement('small'),value=document.createElement('b');index.textContent=String(i+1);value.textContent=String(input[i]);b.append(index,value);});
    $('ldInputLabel').textContent=exact>=0?'标准数字 '+exact:inputSource==='test'?'未参与训练的新图案':input.some(Boolean)?'你修改的图案':'空白点阵';
    $('ldInputNote').textContent=exact>=0?(inputSource==='edited'?'改灯后恰好成为标准数字 '+exact+'。修改后的含义也可能改变。':'点击灯格改变亮灭，每盏灯就是一个输入神经元。'):inputSource==='test'?`从数字 ${baseDigit} 改变一盏灯得到。它不在训练集中，标准模板中也没有同样近的其他数字。`:'你可以自由点灯。缺笔可能变成另一个数字，也可能看不出是什么。';
    $('ldInputVector').textContent='['+input.join(', ')+']';
  }
  function renderPrediction(){
    if(!network)return;const f=network.forward(input),valid=network.epoch>0&&input.some(Boolean),p=f.probabilities[f.predicted];
    $('ldPrediction').textContent=valid?String(f.predicted):'—';
    $('ldPredictionNote').textContent=!network.epoch?'网络还没学习，先点击“开始训练”。':!input.some(Boolean)?'空白点阵没有数字，请点亮一些灯。':`最高得分 ${pct(p)}。${p<.5?'几个数字得分接近，试着比较它们的笔画。':'改一盏灯，再看看判断是否改变。'}`;
    root.querySelectorAll('[data-ld-probability]').forEach((row,i)=>{row.dataset.top=String(valid&&i===f.predicted);row.querySelector('i').style.width=valid?pct(f.probabilities[i]):'0%';row.querySelector('output').textContent=valid?pct(f.probabilities[i]):'—';row.setAttribute('aria-label',`数字 ${i}，${valid?pct(f.probabilities[i]):'尚无有效预测'}`);});
  }
  function chart(id,metric){
    const canvas=$(id),ctx=canvas.getContext('2d');if(!ctx)return;const w=canvas.width,h=canvas.height,left=43,top=20,right=w-15,bottom=h-29;
    ctx.clearRect(0,0,w,h);const maximum=metric==='accuracy'?1:Math.max(.2,...history.flatMap(p=>[p.train.loss,p.test.loss]))*1.08;
    ctx.font='13px Segoe UI';ctx.lineWidth=1;
    for(let i=0;i<5;i++){
      const y=top+(bottom-top)*i/4;ctx.strokeStyle='#eee5f5';ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();ctx.fillStyle='#ad94ba';ctx.fillText(metric==='accuracy'?Math.round((1-i/4)*100)+'%':(maximum*(1-i/4)).toFixed(1),4,y+4);
    }
    const maxEpoch=Math.max(1,network.epoch);ctx.fillText('0',left,bottom+21);ctx.fillText(String(network.epoch),right-15,bottom+21);
    for(const [key,color,dashed]of [['train','#a27dbd',false],['test','#70a58f',true]]){
      ctx.strokeStyle=color;ctx.lineWidth=2;ctx.setLineDash(dashed?[6,4]:[]);ctx.beginPath();history.forEach((p,i)=>{const x=left+p.epoch/maxEpoch*(right-left),y=bottom-Math.min(maximum,p[key][metric])/maximum*(bottom-top);if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);});ctx.stroke();
    }ctx.setLineDash([]);
  }
  function renderMetrics(){
    $('ldTrainAccuracy').textContent=pct(trainMetrics.accuracy);$('ldTestAccuracy').textContent=pct(testMetrics.accuracy);$('ldTrainLoss').textContent=trainMetrics.loss.toFixed(3);$('ldTestLoss').textContent=testMetrics.loss.toFixed(3);
    $('ldDataNote').textContent=`训练 ${rows.train.length} 个图案；固定测试 ${rows.test.length} 个新图案（始终不参与训练）。标准样本每个数字1个。变化样本仅保留标准模板唯一最近、标签不冲突的单灯变化；这不保证学生自由点出的每个图案都能识别。`;
    chart('ldAccuracyChart','accuracy');chart('ldLossChart','loss');
    $('ldErrorSummary').textContent=`固定测试 ${testMetrics.count} 个，正确 ${testMetrics.count-testMetrics.errors.length} 个，错误 ${testMetrics.errors.length} 个。${network.epoch?'点击一个错例，把它放到左侧查看。':'目前是随机初始权重，还没有学习。'}最多展示前12个错例。`;
    $('ldErrors').replaceChildren();
    testMetrics.errors.slice(0,12).forEach(p=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',`测试错例：期望 ${p.label}，预测 ${p.predicted}`);const caption=document.createElement('span');caption.textContent=p.label+' → '+p.predicted;b.append(miniPattern(p.input),caption);b.addEventListener('click',()=>loadInput(p.input,p.label,'test'));$('ldErrors').append(b);});
    const table=document.createElement('table');table.className='ld-matrix';const caption=document.createElement('caption');caption.textContent='混淆矩阵：行＝期望数字，列＝预测数字；对角线表示认对。';table.append(caption);const head=document.createElement('thead'),hr=document.createElement('tr');
    for(const text of ['真 / 预测',...Array.from({length:10},(_,i)=>String(i))]){const th=document.createElement('th');th.scope='col';th.textContent=text;hr.append(th);}head.append(hr);table.append(head);const body=document.createElement('tbody');
    testMetrics.matrix.forEach((row,i)=>{const tr=document.createElement('tr'),th=document.createElement('th');th.scope='row';th.textContent=String(i);tr.append(th);row.forEach((v,j)=>{const td=document.createElement('td');td.textContent=String(v);td.dataset.nonzero=String(v>0);td.setAttribute('aria-label',`期望 ${i}，预测 ${j}：${v} 个`);tr.append(td);});body.append(tr);});table.append(body);$('ldMatrix').replaceChildren(table);
  }
  function renderComparisons(){
    $('ldComparisons').replaceChildren();
    if(!comparisons.length){const p=document.createElement('p');p.className='ld-note';p.textContent='完成或暂停一次训练后，实验结果会出现在这里。';$('ldComparisons').append(p);}
    comparisons.forEach(p=>{const row=document.createElement('div');row.className='ld-comparison';const title=document.createElement('strong');title.textContent=`实验 ${p.id} · ${p.epoch} 轮`;const text=document.createElement('span');text.textContent=`${p.hidden} 个隐藏 · ${p.activation} · 学习率 ${p.rate} · 批次 ${p.batch} · ${p.mode==='standard'?'标准样本':'含变化样本'}；训练 ${pct(p.train)} / 新图案 ${pct(p.test)}`;row.append(title,text);$('ldComparisons').append(row);});
  }
  const svg=(tag,attrs,text)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);Object.entries(attrs||{}).forEach(([k,v])=>e.setAttribute(k,String(v)));if(text!==undefined)e.textContent=text;return e;};
  function renderNetwork(){
    if(!network)return;const f=network.forward(input),picture=$('ldNetwork');picture.replaceChildren();const h=network.hidden;
    const ins=input.map((v,i)=>({x:65+(i%3)*46,y:99+Math.floor(i/3)*51})),hs=Array.from({length:h},(_,i)=>({x:374,y:50+i*310/Math.max(1,h-1)})),outs=Array.from({length:10},(_,i)=>({x:682,y:48+i*34}));
    function line(a,b,w){picture.append(svg('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke:w>=0?'#a17abc':'#739bbf','stroke-width':Math.min(5,.6+Math.abs(w)*.9),opacity:.55}));}
    if(selected.layer===0)ins.forEach((p,i)=>line(p,hs[selected.index],network.weights[0][selected.index][i]));else hs.forEach((p,i)=>line(p,outs[selected.index],network.weights[1][selected.index][i]));
    ins.forEach((p,i)=>{picture.append(svg('rect',{x:p.x-16,y:p.y-16,width:32,height:32,rx:6,fill:input[i]?'#c3a2df':'#f0e9f7',stroke:'#d9c9e6'}),svg('text',{x:p.x,y:p.y+4,'text-anchor':'middle','font-size':12,fill:input[i]?'#fff':'#b39fc0'},String(i+1)));});
    const clickable=(layer,index,p,r,value,label)=>{
      const chosen=selected.layer===layer&&selected.index===index,g=svg('g',{role:'button',tabindex:0,'aria-label':label+'，当前值 '+fmt(value),'aria-pressed':String(chosen),'data-ld-node':layer+'-'+index});
      const select=()=>{selected={layer,index};renderNetwork();picture.querySelector(`[data-ld-node="${layer}-${index}"]`)?.focus?.();};g.addEventListener('click',select);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select();}});
      const nodeValue=layer===0?value.toFixed(h>8?1:2):Math.round(value*100)+'%';
      g.append(svg('circle',{cx:p.x,cy:p.y,r,fill:chosen?'#e6d5f4':'#faf5fe',stroke:chosen?'#aa81c6':'#d9c5e8','stroke-width':chosen?2.5:1}));g.append(svg('text',{x:p.x,y:p.y+3.5,'text-anchor':'middle','font-size':layer===0&&h>12?7.5:10,fill:'#9875ab'},nodeValue));
      g.append(svg('text',{x:p.x+(layer===0?28:-38),y:p.y+4,'font-size':11,'text-anchor':layer===0?'start':'end',fill:'#a589b4'},layer===0?'h'+(index+1):String(index)));picture.append(g);
    };
    hs.forEach((p,i)=>clickable(0,i,p,h>12?9:h>8?12:17,f.hidden[i],'隐藏神经元 h'+(i+1)));
    outs.forEach((p,i)=>clickable(1,i,p,15,f.probabilities[i],'输出数字 '+i));
    for(const [x,text]of [[110,'15 个输入 · 灯格编号'],[374,h+' 个隐藏神经元'],[675,'10 个输出 · 数字0～9']])picture.append(svg('text',{x,y:399,'text-anchor':'middle','font-size':11,fill:'#a98eb9'},text));
    renderNeuron(f);
  }
  function renderNeuron(f){
    const l=selected.layer,j=selected.index,values=l===0?input:f.hidden,w=network.weights[l][j],bias=network.biases[l][j],z=l===0?f.z[j]:f.logits[j],value=l===0?f.hidden[j]:f.probabilities[j],name=l===0?'隐藏神经元 h'+(j+1):'输出数字 '+j;
    const summary=$('ldNeuronSummary');summary.replaceChildren();const title=document.createElement('strong');title.textContent=name+' · '+(network.epoch?'已经过 '+network.epoch+' 轮学习':'尚未训练的随机初始权重');const p=document.createElement('p');
    p.textContent=`z = 输入与权重的乘积之和 + 偏置 ${fmt(bias)} = ${fmt(z)}。`+(l===0?`${network.activation} 激活后为 ${fmt(value)}，传给10个输出神经元。`:`它的原始得分为 ${fmt(z)}，与其他9个原始得分一起经过 Softmax，得到 ${pct(value)}。`);summary.append(title,p);
    const detail=$('ldNeuronDetails');detail.replaceChildren();
    if(l===0){const map=document.createElement('div');map.className='ld-weight-map';w.forEach((v,i)=>{const cell=document.createElement('span');cell.style.backgroundColor=v>=0?`rgba(161,122,188,${Math.min(.55,.1+Math.abs(v)*.18)})`:`rgba(115,155,191,${Math.min(.55,.1+Math.abs(v)*.18)})`;const label=document.createElement('small');label.textContent='输入 '+(i+1);cell.append(label,document.createTextNode(fmt(v)));map.append(cell);});detail.append(map);}
    const equation=document.createElement('p');equation.className='ld-note';equation.textContent=l===0?'权重图与左侧灯格一一对应。正权重推动 z 增大，负权重压低 z；亮灯才产生输入×权重的贡献。':`Softmax 会比较全部10个输出：P(${j}) = exp(z${j} − 最大z) / Σ exp(z数字 − 最大z)。输出原始得分经过此计算才变成条形图中的比例。`;detail.append(equation);
    const table=document.createElement('table');table.className='ld-contributions';const head=document.createElement('thead'),tr=document.createElement('tr');['来自哪里','输入值','学到的权重','相乘的贡献'].forEach(text=>{const th=document.createElement('th');th.scope='col';th.textContent=text;tr.append(th);});head.append(tr);table.append(head);const body=document.createElement('tbody');
    values.forEach((v,i)=>{const row=document.createElement('tr');[l===0?'灯 '+(i+1):'h'+(i+1),fmt(v),fmt(w[i]),fmt(v*w[i])].forEach(text=>{const cell=document.createElement('td');cell.textContent=text;row.append(cell);});body.append(row);});table.append(body);detail.append(table);
    const result=document.createElement('p');result.className='ld-note';result.textContent=`乘积相加 ${fmt(z-bias)} + 偏置 ${fmt(bias)} = z ${fmt(z)}。`+(l===0?(network.activation==='relu'?'ReLU：max(0, z)。负数归零，正数原样传递。':network.activation==='sigmoid'?'Sigmoid：1 / (1 + exp(−z))，压到0～1。':'Tanh：把 z 平滑映射到−1～1。'):'Softmax 将10个原始得分一起转换成总和为1的输出。');detail.append(result);
  }
  function render(){if(!network)return;$('ldStructure').textContent=`15 → ${network.hidden} → 10`;renderInput();renderPrediction();renderMetrics();renderNetwork();renderComparisons();controls();}
  function advance(){network.train(rows.train,Number($('ldRate').value),Number($('ldBatch').value));measure();render();}
  function schedule(){timer=setTimeout(()=>{timer=null;if(!active||document.hidden||!running){stop();return;}advance();if(network.epoch>=limit())stop('本次训练完成。先看新图案表现，再改一盏灯考考它。增加轮数后可以继续训练。');else schedule();},55);}
  $('ldTrain').addEventListener('click',()=>{
    if(!active||!network||document.hidden)return;if(running){stop('训练已暂停，保留当前权重。可以继续，也可以比较参数后重新训练。');return;}
    if(network.epoch>=limit())return;running=true;controls();$('ldStatus').textContent='正在学习，曲线来自网络的实际计算。你可以继续在左侧改灯测试。';schedule();
  });
  $('ldStep').addEventListener('click',()=>{if(active&&network&&!running&&network.epoch<limit()){advance();remember();renderComparisons();$('ldStatus').textContent='已完成一轮：样本经过前向计算、损失、反向传播和权重更新。';}});
  $('ldReset').addEventListener('click',()=>{if(network)reset();});
  for(const id of ['ldHidden','ldRate','ldActivation','ldBatch','ldDataMode'])$(id).addEventListener('change',()=>{if(network)reset('参数或样本已改变，从同一个随机起点重新开始。上次结果保留在“比较最近的实验”。');});
  $('ldEpochs').addEventListener('change',()=>{if(network){$('ldEpochs').value=String(limit());controls();$('ldStatus').textContent='轮数上限已更新；保留现有权重，可继续训练。';}});
  $('ldRestore').addEventListener('click',()=>loadInput(C.templates[baseDigit],baseDigit,'standard'));
  $('ldClear').addEventListener('click',()=>loadInput(Array(15).fill(0),baseDigit,'edited'));
  $('ldNewSample').addEventListener('click',()=>{if(!rows)return;const candidates=rows.test.filter(p=>p.label===baseDigit),p=candidates[(sampleIndex++)%candidates.length];if(p)loadInput(p.input,p.label,'test');});
  $('ldChallenge').addEventListener('change',()=>renderChallenge());
  function renderChallenge(){
    const hints={start:'先用默认设置训练，再逐个点击0～9。观察：损失下降时，输出条形图是否变得集中？',small:'只改“隐藏神经元”为4，再训练相同轮数。展开“比较最近的实验”，比较训练与新图案表现；更多神经元不保证更好。',noise:'点击“测试新样本”，或自己改一盏灯。再将进阶设置的训练样本切换为“标准图案 + 无歧义的单灯变化”，比较同一固定测试集；改善并非必然。'};
    $('ldChallengeHint').textContent=hints[$('ldChallenge').value]||hints.start;
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&network)stop('页面已隐藏，训练暂停，权重保留。');});window.addEventListener('pagehide',()=>{if(network)stop();});
  window.LedDigits={activate(){active=true;if(!network){setup();reset('准备好了。先训练标准数字，再试着改变一盏灯。');renderChallenge();}else render();},deactivate(){active=false;if(network)stop('已暂停训练，返回后可以继续。');}};
})();
