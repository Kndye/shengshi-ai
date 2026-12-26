(function(){
  'use strict';
  const root=document.getElementById('neuralConnectionsWorkspace');
  if(!root)return;
  const $=id=>document.getElementById(id),C=window.ConnectionsCore;
  const fmt=n=>{const v=Math.abs(n)<.00005?0:n;return Number(v.toFixed(4)).toString().replace('-','−');};
  const goals={and:'两个开关都打开时才亮灯。先试着调偏置，让一个开关还推不动它。',or:'至少一个开关打开就亮灯。与 AND 比较：只改偏置，规则就能改变。',xor:'恰好一个开关打开才亮灯；都关和都开时都要熄灭。试试加入两个隐藏神经元。'};
  let state=null,x=[0,0],selected={kind:'w',l:0,j:0,i:0},active=false,playing=false,timer=null,step=0;
  function stages(){
    const list=[{kind:'input',label:'读入开关'}];
    for(let l=0;l<state.weights.length;l++){
      const prefix=state.hidden&&l===0?'隐藏层':'输出层';
      list.push({kind:'multiply',l,label:prefix+'乘权重'},{kind:'sum',l,label:prefix+'加偏置'},{kind:'activate',l,label:prefix+'激活'});
    }
    list.push({kind:'output',label:'判断亮灯'});return list;
  }
  const nodeName=(l,j)=>state.hidden&&l===0?'h'+(j+1):'y';
  const inputName=(l,i)=>l===0?'x'+(i+1):'h'+(i+1);
  const key=p=>`${p.kind}-${p.l}-${p.j}-${p.i??0}`;
  const parameterValue=p=>p.kind==='w'?state.weights[p.l][p.j][p.i]:state.biases[p.l][p.j];
  function parameterName(p){return p.kind==='w'?`${inputName(p.l,p.i)} → ${nodeName(p.l,p.j)} 的权重`:`${nodeName(p.l,p.j)} 的偏置` ;}
  function parameters(){
    const list=[];state.weights.forEach((layer,l)=>layer.forEach((weights,j)=>{
      weights.forEach((_,i)=>list.push({kind:'w',l,j,i}));list.push({kind:'b',l,j,i:0});
    }));return list;
  }
  function stop(message){
    clearTimeout(timer);timer=null;playing=false;
    $('ncPlay').textContent='播放计算';$('ncPlay').setAttribute('aria-pressed','false');
    if(message)$('ncStatus').textContent=message;
  }
  function full(message){stop();step=stages().length-1;render();if(message)$('ncStatus').textContent=message;}
  function select(p,focus=false){
    selected=p;render();
    if(focus)$('ncNetwork').querySelector(`[data-nc-select="${key(p)}"]`)?.focus?.();
  }
  function renderEditor(){
    const v=parameterValue(selected);
    $('ncParameterLabel').textContent=parameterName(selected);
    $('ncParameterSymbol').textContent=selected.kind==='w'?'权重 w':'偏置 b';
    $('ncParameterNumber').value=String(v);$('ncParameterRange').value=String(v);
    $('ncParameters').replaceChildren();
    for(const p of parameters()){
      const b=document.createElement('button');b.type='button';b.dataset.ncParameter=key(p);
      b.setAttribute('aria-pressed',String(key(p)===key(selected)));b.title=parameterName(p);
      b.setAttribute('aria-label',parameterName(p)+'，当前 '+fmt(parameterValue(p)));
      b.textContent=(p.kind==='w'?`${inputName(p.l,p.i)}→${nodeName(p.l,p.j)}`:'b('+nodeName(p.l,p.j)+')')+' '+fmt(parameterValue(p));
      b.addEventListener('click',()=>{select(p);$('ncParameterNumber').focus();});$('ncParameters').append(b);
    }
  }
  function svgElement(tag,attrs,text){
    const e=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [name,value]of Object.entries(attrs||{}))e.setAttribute(name,String(value));
    if(text!==undefined)e.textContent=text;return e;
  }
  function interactive(p){
    const g=svgElement('g',{'role':'button',tabindex:0,'aria-label':parameterName(p)+'，当前 '+fmt(parameterValue(p)),'aria-pressed':key(p)===key(selected),'data-nc-select':key(p)});
    g.addEventListener('click',()=>select(p,true));
    g.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();select(p,true);}});
    return g;
  }
  function renderNetwork(result){
    const svg=$('ncNetwork');svg.replaceChildren();
    const current=stages()[step],all=current.kind==='output';
    const positions=state.hidden?[[{x:75,y:92},{x:75,y:252}],[{x:335,y:92},{x:335,y:252}],[{x:600,y:172}]]:[[{x:90,y:92},{x:90,y:252}],[{x:565,y:172}]];
    const labels=svgElement('g');
    state.weights.forEach((layer,l)=>layer.forEach((weights,j)=>weights.forEach((w,i)=>{
      const a=positions[l][i],b=positions[l+1][j],p={kind:'w',l,j,i},chosen=key(p)===key(selected),lit=all||(current.l===l&&current.kind!=='input');
      const color=w>0?'#a078ba':w<0?'#7499bf':'#c6bdcc';
      const g=interactive(p);
      g.append(svgElement('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke:color,'stroke-width':Math.min(8,1.5+Math.abs(w)*1.1),opacity:lit?1:.3,'stroke-dasharray':w===0?'5 5':'none'}));
      g.append(svgElement('line',{class:'nc-hit',x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke:chosen?'#d8bfeb':'transparent','stroke-opacity':.35,'stroke-width':20}));svg.append(g);
      let t=state.hidden&&l===0&&i!==j?.36:.5;
      const cx=a.x+(b.x-a.x)*t,cy=a.y+(b.y-a.y)*t+(i===j&&state.hidden&&l===0?-17:0);
      const label=interactive(p);
      label.append(svgElement('rect',{x:cx-29,y:cy-12,width:58,height:24,rx:7,fill:chosen?'#eee0fa':'#fff','stroke':chosen?'#b392d0':'#eee6f4'}));
      label.append(svgElement('text',{x:cx,y:cy+4,'text-anchor':'middle','font-size':12,fill:color,'font-weight':600},'w '+fmt(w)));labels.append(label);
    })));
    svg.append(labels);
    positions.forEach((layer,level)=>layer.forEach((position,j)=>{
      const input=level===0,l=level-1,p={kind:'b',l,j,i:0};
      let shown=input||all;
      if(!input&&!shown){const activationIndex=stages().findIndex(s=>s.kind==='activate'&&s.l===l);shown=step>=activationIndex;}
      const v=input?x[j]:result.layers[l][j].value,name=input?'x'+(j+1):nodeName(l,j),chosen=!input&&key(p)===key(selected);
      const stageLit=input?current.kind==='input':current.l===l&&current.kind==='activate';
      const g=input?svgElement('g'):interactive(p),circle=svgElement('circle',{cx:position.x,cy:position.y,r:31,fill:shown&&v>=.5?'#eaddf6':'#faf7fd',stroke:stageLit?'#c3a168':chosen?'#9e77bf':'#d6c5e4','stroke-width':stageLit||chosen?3:1.5});
      g.append(circle,svgElement('text',{x:position.x,y:position.y+5,'text-anchor':'middle','font-size':shown&&String(fmt(v)).length>5?13:19,fill:'#816094','font-weight':500},shown?fmt(v):'…'));
      g.append(svgElement('text',{x:position.x,y:position.y-43,'text-anchor':'middle','font-size':12,fill:'#967da7'},name+(input?' · 输入':state.hidden&&l===0?' · 隐藏':' · 输出')));
      if(!input){
        const addingBias=current.l===l&&current.kind==='sum';
        g.append(svgElement('rect',{x:position.x-47,y:position.y+42,width:94,height:25,rx:7,fill:addingBias?'#fff1d8':chosen?'#eee0fa':'#f5f0fa',stroke:addingBias?'#c3a168':chosen?'#b392d0':'#e8dff0'}));
        g.append(svgElement('text',{x:position.x,y:position.y+59,'text-anchor':'middle','font-size':11,fill:'#9273a6'},'偏置 b '+fmt(state.biases[l][j])));
      }
      svg.append(g);
    }));
    const headings=state.hidden?[[75,'输入层'],[335,'隐藏层'],[600,'输出层']]:[[90,'输入层'],[565,'输出层']];
    headings.forEach(([cx,text])=>svg.append(svgElement('text',{x:cx,y:326,'text-anchor':'middle','font-size':11,fill:'#aa95b7'},text)));
  }
  const term=(n)=>n<0?'('+fmt(n)+')':fmt(n);
  function equation(node){return node.inputs.map((v,i)=>`${term(v)} × ${term(node.weights[i])}`).join(' + ')+` + ${term(node.bias)} = ${fmt(node.z)}`;}
  function activationText(node){
    if(node.activation==='step')return `阶跃：z = ${fmt(node.z)} ${node.z>=0?'≥':'<'} 0 → a = ${fmt(node.value)}`;
    if(node.activation==='linear')return `无非线性：a = z = ${fmt(node.value)}（原样传递）`;
    return `Sigmoid：a = 1 / (1 + e^(−z)) = ${fmt(node.value)}`;
  }
  function renderCalculation(result){
    const list=stages(),current=list[step];$('ncProgress').replaceChildren();
    list.forEach((s,i)=>{const li=document.createElement('li');li.textContent=s.label;if(i<step)li.className='nc-done';if(i===step)li.setAttribute('aria-current','step');$('ncProgress').append(li);});
    const box=$('ncCalculation');box.replaceChildren();
    const title=document.createElement('strong');title.textContent=(step+1)+' / '+list.length+' · '+current.label;box.append(title);
    const paragraph=text=>{const p=document.createElement('p');p.textContent=text;box.append(p);};
    if(current.kind==='input')paragraph(`开关 x1 = ${x[0]}，开关 x2 = ${x[1]}。它们是第一层神经元接收的数值。`);
    else if(current.kind==='output'){
      result.layers.forEach((layer,l)=>layer.forEach((node,j)=>paragraph(`${nodeName(l,j)}：${equation(node)}；${activationText(node)}`)));
      paragraph(`最终输出 ${fmt(result.value)} ${result.predicted?'≥':'<'} 0.5 → ${result.predicted?'亮灯':'熄灭'}。期望${result.expected?'亮灯':'熄灭'}，本组${result.predicted===result.expected?'符合':'不符合'}规则。`);
    }else{
      result.layers[current.l].forEach((node,j)=>{
        if(current.kind==='multiply')paragraph(`${nodeName(current.l,j)}：`+node.inputs.map((v,i)=>`${term(v)} × ${term(node.weights[i])} = ${fmt(node.products[i])}`).join('；'));
        if(current.kind==='sum')paragraph(`${nodeName(current.l,j)}：${equation(node)}（加权和 ${fmt(node.sum)}，偏置 ${fmt(node.bias)}）`);
        if(current.kind==='activate')paragraph(`${nodeName(current.l,j)}：${activationText(node)}`);
      });
      if(current.kind==='activate')paragraph(current.l===0&&state.hidden?'这两个激活结果，成为输出层的新输入。':'接下来用最终输出与 0.5 比较，决定灯的亮灭。');
    }
    $('ncStep').textContent=step===list.length-1?'重新单步计算':'下一步计算';
    const pending=current.kind!=='output';$('ncLamp').dataset.pending=String(pending);$('ncLamp').dataset.lit=String(!pending&&result.predicted===1);$('ncLampText').textContent=pending?'计算中…':result.predicted?'亮灯':'熄灭';
  }
  function renderTruth(){
    const rows=C.truthTable(state);$('ncTruthRows').replaceChildren();
    for(const row of rows){
      const tr=document.createElement('tr');tr.dataset.current=String(row.inputs.every((v,i)=>v===x[i]));
      const td=document.createElement('td'),button=document.createElement('button');button.type='button';button.textContent=row.inputs.join(' ');button.setAttribute('aria-label',`测试输入 ${row.inputs.join('、')}`);button.setAttribute('aria-pressed',tr.dataset.current);button.addEventListener('click',()=>{x=row.inputs.slice();full('已切换到输入 '+x.join('、')+'。');});td.append(button);tr.append(td);
      for(const text of [row.expected?'亮':'灭',(row.predicted?'亮':'灭')+' '+fmt(row.value),row.predicted===row.expected?'✓':'×']){const cell=document.createElement('td');cell.textContent=text;tr.append(cell);}
      tr.lastChild.className=row.predicted===row.expected?'nc-pass':'nc-fail';tr.lastChild.setAttribute('aria-label',row.predicted===row.expected?'符合规则':'不符合规则');$('ncTruthRows').append(tr);
    }
    const score=rows.filter(row=>row.expected===row.predicted).length;$('ncScore').textContent=score+' / 4';root.querySelector('.nc-results').dataset.success=String(score===4);
    $('ncOutputRule').textContent='实际列同时显示亮灭和输出数值；最终输出 ≥ 0.5 亮灯，否则熄灭。这里的数值是计算结果，不是识别置信度。';
    $('ncInsightTitle').textContent=score===4?'四组全部通过！':'还有 '+(4-score)+' 组需要调整';
    $('ncInsight').textContent=state.challenge==='xor'?(state.hidden?(state.nonlinear?'正确示例中 h1 判断“至少一个开”，h2 判断“两个都开”；输出层用负权重抑制“两个都开”。试着关闭隐藏层非线性，再检查四组。':'隐藏层原样传递加权和时，多层可合并为一次线性计算。即使保留输出层激活，也无法同时满足 XOR 的四个组合。'):'一个输出神经元的线性加权和无法分开 XOR 四组。增加两个隐藏神经元，再用非线性激活组合两个条件。'):(state.challenge==='and'?'先保持两个输入权重为 1，调整输出偏置。−1.5 让一个开关不够，两个开关一起才足够。':'与 AND 使用同样的两个权重 1；偏置从 −1.5 调到 −0.5，一个开关就足够亮灯。');
  }
  function render(){
    if(!state)return;
    $('ncGoal').textContent=goals[state.challenge];$('ncTopology').value=state.hidden?'hidden':'direct';$('ncActivation').value=state.activation;
    $('ncNonlinear').checked=state.nonlinear;$('ncNonlinear').disabled=!state.hidden;
    $('ncActivationNote').textContent=state.activation==='step'?'阶跃函数：z ≥ 0 输出 1，z < 0 输出 0。没有隐藏层时，下方选项不参与计算。':'Sigmoid：把 z 平滑映射到 0～1。0.5 是亮灯阈值；示例用较大隐藏权重避免输出挤在阈值附近。';
    root.querySelectorAll('[data-nc-challenge]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ncChallenge===state.challenge)));
    for(let i=0;i<2;i++){const b=$('ncSwitch'+(i+1));b.setAttribute('aria-pressed',String(x[i]===1));b.querySelector('strong').textContent=String(x[i]);}
    const result=C.evaluate(state,x);renderEditor();renderNetwork(result);renderCalculation(result);renderTruth();
  }
  function changeChallenge(challenge){state=C.create(challenge);x=[0,0];selected={kind:'w',l:0,j:0,i:0};full('已准备好。初始权重不是答案，请检查四组并动手调整。');}
  root.querySelectorAll('[data-nc-challenge]').forEach(b=>b.addEventListener('click',()=>changeChallenge(b.dataset.ncChallenge)));
  for(let i=0;i<2;i++)$('ncSwitch'+(i+1)).addEventListener('click',()=>{if(!state)return;x[i]=1-x[i];full('开关已切换。可以单步查看这一次计算。');});
  $('ncTopology').addEventListener('change',()=>{
    if(!state)return;const activation=state.activation;state=C.create(state.challenge,$('ncTopology').value==='hidden');state.activation=activation;selected={kind:'w',l:0,j:0,i:0};full('结构已更换，权重恢复为本结构的初始值。');
  });
  $('ncActivation').addEventListener('change',()=>{if(state){state.activation=$('ncActivation').value;full('激活函数已切换，权重和偏置保留，四组结果已重新计算。');}});
  $('ncNonlinear').addEventListener('change',()=>{if(state){state.nonlinear=$('ncNonlinear').checked;full(state.nonlinear?'隐藏层恢复非线性激活。':'隐藏层改为原样传递 z，参数保留。比较四组结果。');}});
  for(const id of ['ncParameterNumber','ncParameterRange']){
    const edit=()=>{
      if(!state)return;const raw=$(id).value;if(raw.trim()===''||!Number.isFinite(Number(raw)))return;
      const value=Math.round(Math.max(-8,Math.min(8,Number(raw)))*10)/10;
      if(selected.kind==='w')state.weights[selected.l][selected.j][selected.i]=value;else state.biases[selected.l][selected.j]=value;
      // Preserve the editable number while typing, including its decimal point.
      const draft=$('ncParameterNumber').value;full(parameterName(selected)+'已更新，四组结果已重新计算。');
      if(id==='ncParameterNumber'&&Number(raw)>=-8&&Number(raw)<=8)$('ncParameterNumber').value=draft;
    };
    $(id).addEventListener('input',edit);$(id).addEventListener('change',()=>{edit();renderEditor();});
  }
  $('ncExample').addEventListener('click',()=>{if(state){state=C.preset(state.challenge,state.activation);selected={kind:'w',l:0,j:0,i:0};full('已载入当前激活函数下的正确示例。逐步检查它为什么能满足规则。');}});
  $('ncReset').addEventListener('click',()=>{if(state)changeChallenge(state.challenge);});
  $('ncStep').addEventListener('click',()=>{if(!state)return;stop();step=step===stages().length-1?0:step+1;render();$('ncStatus').textContent='单步计算 · '+stages()[step].label;});
  $('ncShowAll').addEventListener('click',()=>{if(state)full('完整结果已显示；单步计算可以从输入重新走一遍。');});
  function schedule(){
    timer=setTimeout(()=>{timer=null;if(!active||!playing||document.hidden){stop();return;}step++;render();
      if(step>=stages().length-1)stop('计算完成。试着改变一个权重，再比较结果。');else schedule();
    },1100);
  }
  $('ncPlay').addEventListener('click',()=>{
    if(!state||!active||document.hidden)return;
    if(playing){stop('播放已暂停，点击播放继续。');return;}
    if(step===stages().length-1)step=0;
    playing=true;$('ncPlay').textContent='暂停播放';$('ncPlay').setAttribute('aria-pressed','true');$('ncStatus').textContent='正在逐步播放计算，可以随时暂停。';render();schedule();
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop('页面已隐藏，计算播放暂停。');});
  window.addEventListener('pagehide',()=>stop());
  window.NeuralConnections={activate(){active=true;if(!state)changeChallenge('and');else render();},deactivate(){active=false;stop('已暂停播放，参数保留。');}};
})();
