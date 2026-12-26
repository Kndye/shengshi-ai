'use strict';
(() => {
 const K=window.NNConvolutionCore,f=v=>String(Number(v.toFixed(4)));
 const btn=(a,t,primary=false)=>`<button type="button" class="course-button ${primary?'primary':'secondary'}" data-nnc10-visual="${a}">${t}</button>`;
 function grid(values,{kind='image',selected=[],term=-1,click=false}={}){
  const h=values.length,w=values[0].length;
  return `<div class="nnc10-grid ${kind}" style="--cols:${w+1}" role="group"><span class="nnc10-index" aria-hidden="true"></span>${values[0].map((_,c)=>`<span class="nnc10-index">${c+1}</span>`).join('')}${values.map((row,r)=>`<span class="nnc10-index">${r+1}</span>`+row.map((v,c)=>{
   const index=r*w+c,classes=['nnc10-pixel',selected.includes(index)?'selected':'',index===term?'term':'',kind==='image'&&v===1?'light':'',kind==='image'&&v===0?'dark':'',kind==='output'&&v!==null?(v>0?'positive':v<0?'negative':'zero'):''].join(' '),extra=click?`data-nnc10-output="${index}" type="button" aria-pressed="${selected.includes(index)}"`:'';
   return `<${click?'button':'span'} class="${classes}" ${extra} title="第${r+1}行第${c+1}列：${v===null?'尚未计算':f(v)}" aria-label="第${r+1}行第${c+1}列，${v===null?'尚未计算':f(v)}">${v===null?'·':f(v)}</${click?'button':'span'}>`;
  }).join('')).join('')}</div>`;
 }
 window.NNConvolutionVisual=function(){
  const state={image:'vertical',kernel:'line',index:0,computed:{},term:-1,manualTerm:1,scenario:'base'};let root=null,timer=null,playing=false,bound=new WeakSet();
  const n=id=>root?.querySelector('#nnc10'+id),input=()=>K.image(state.image),weights=()=>K.kernels[state.kernel].weights,current=()=>K.patch(input(),weights(),Math.floor(state.index/6),state.index%6),has=()=>Object.hasOwn(state.computed,state.index);
  function pause(){clearTimeout(timer);timer=null;playing=false;if(n('Progress'))n('Progress').textContent=n('Progress').textContent.replace('正在演示','已暂停');controls();}
  function controls(){if(!root)return;const last=state.index===35;for(const a of ['calculate','move','play','pause']){const el=root.querySelector('[data-nnc10-visual="'+a+'"]');if(el)el.disabled=a==='calculate'?playing||has():a==='move'?playing||!has()||last:a==='play'?playing||(last&&has()):!playing;}n('Position').disabled=playing;for(const id of ['Pattern','Kernel'])n(id).disabled=playing;}
  function manual(){const p=K.patch(K.image(),K.kernels.line.weights,1,2),selected=p.terms.map(t=>t.r*8+t.c),t=p.terms[state.manualTerm];
   n('ManualVisual').innerHTML=`<div class="nnc10-manual"><div><h3>原图的第2～4行、第3～5列</h3>${grid(K.image(),{selected,term:t.r*8+t.c})}<p class="nnc10-caption">紫框是当前窗口；橙框是选中的乘法。</p></div><div><h3>9个位置，一一对应相乘</h3><p>点击表格任意一行，对照它来自哪个像素。</p><table class="ml-table nnc10-products"><thead><tr><th>核内位置</th><th>像素</th><th>权重</th><th>乘积</th></tr></thead><tbody>${p.terms.map((t,i)=>`<tr class="${i===state.manualTerm?'current':''}" data-nnc10-manual="${i}"><th scope="row"><button type="button" data-nnc10-manual="${i}" aria-pressed="${i===state.manualTerm}">第${t.i+1}行${t.j+1}列</button></th><td>${t.pixel}</td><td>${t.weight}</td><td>${t.product}</td></tr>`).join('')}</tbody></table><p class="nnc10-equation">当前项：原图第${t.r+1}行第${t.c+1}列，${t.pixel} × (${t.weight}) = ${t.product}<br>9个乘积之和 ${p.sum} ＋ 偏置 ${p.bias} ＝ <b>${p.value}</b></p></div></div>`;
  }
  function paint(){if(!root)return;const p=current(),known=has(),selected=p.terms.map(t=>t.r*8+t.c),t=p.terms[state.term];
   n('Position').value=state.index;n('PositionValue').textContent=`第${p.row+1}行第${p.col+1}列（${state.index+1}/36）`;
   n('InputGrid').innerHTML=grid(input(),{selected,term:t?t.r*8+t.c:-1});n('KernelGrid').innerHTML=grid(weights(),{kind:'weights',term:state.term});
   n('Products').innerHTML=p.terms.map((t,i)=>`<button class="nnc10-product ${state.term===i?'active':''}" type="button" data-nnc10-term="${i}" aria-pressed="${state.term===i}" aria-label="原图第${t.r+1}行第${t.c+1}列：${t.pixel}乘${t.weight}等于${t.product}">${t.pixel} × (${t.weight})<br><b>${t.product}</b></button>`).join('');
   const values=Array.from({length:6},(_,r)=>Array.from({length:6},(_,c)=>state.computed[r*6+c]??null));n('OutputGrid').innerHTML=grid(values,{kind:'output',selected:[state.index],click:true});
   n('Calculation').textContent=known?`9项相加 ${p.terms.map(t=>t.product<0?'('+t.product+')':t.product).join(' + ')}，再加偏置0 = ${f(p.value)}`:'把对应位置相乘后，点击“计算这一格”核对总和。';
   n('Current').textContent=`窗口取原图第${p.row+1}～${p.row+3}行、第${p.col+1}～${p.col+3}列 → 输出第${p.row+1}行第${p.col+1}列。`;
   n('Progress').textContent=`已计算 ${Object.keys(state.computed).length} / 36 格 · ${playing?'正在演示':known?'当前格已计算，可移动或回看其他格':'当前格尚未计算'}`;
   n('TermInfo').textContent=t?`当前对应：原图第${t.r+1}行第${t.c+1}列 × 核内第${t.i+1}行第${t.j+1}列。`:'点击任意乘法，可对照左边的像素与卷积核权重。';controls();
  }
  function calculate(){state.computed[state.index]=current().value;paint();}
  function tick(){if(!root||!playing)return;if(has()){if(state.index===35){pause();paint();return;}state.index++;}calculate();if(state.index===35){pause();paint();return;}timer=setTimeout(tick,650);}
  function play(){if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){for(let i=state.index;i<36;i++){state.index=i;state.computed[i]=current().value;}paint();return;}playing=true;tick();}
  function size(){const s=state.scenario==='stride'?2:1,p=state.scenario==='padding'?1:0,[h,w]=K.shape(8,8,3,s,p),starts=Array.from({length:w},(_,i)=>i*s),original=K.image(),padded=Array.from({length:8+2*p},(_,r)=>Array.from({length:8+2*p},(_,c)=>r<p||c<p||r>=8+p||c>=8+p?0:original[r-p][c-p])),selected=[0,1,2,padded.length,padded.length+1,padded.length+2,2*padded.length,2*padded.length+1,2*padded.length+2];
   n('SizeResult').innerHTML=`<div><h4>${p?'四周各补1圈0，共10×10':'原图8×8'} · 标出第一个窗口</h4>${grid(padded,{selected})}<p class="nnc10-caption">这里的行列号从补零后的左上角开始；补零只是人为添0。</p></div><div><h4>从左到右，合法起点怎么数？</h4><p>补零后按0起编号，窗口左边索引可取：<b>${starts.join('、')}</b>，共${w}个。纵向同理。</p><p class="nnc10-equation">⌊(8 + 2×${p} − 3) ÷ ${s}⌋ + 1 = <b>${w}</b><br>输出：<b>${h}×${w}</b>，共${h*w}个值<br>参数仍是：<b>9个权重 + 1个偏置 = 10</b></p><p>本配图只数窗口位置；第3节动画与第5节代码始终使用步长1、不补零。</p></div>`;
  }
  function reset(){pause();state.index=0;state.computed={};state.term=-1;paint();}
  function mount(el){root=el;
   n('ImageVisual').innerHTML=`<div class="nnc10-visual"><h3>同一张图：白线与数字位置一一对应</h3><div class="nnc10-two"><div><h4>8×8像素图</h4><div class="nnc10-picture">${K.image().flat().map(v=>`<span class="${v?'white':'black'}"></span>`).join('')}</div></div><div><h4>对应的8×8数值矩阵</h4>${grid(K.image(),{kind:'numbers'})}</div></div><p class="nnc10-caption">左图白线：第2～7行、第4列。右图同一位置为1，其余位置为0。</p></div>`;
   n('ManualVisual').className='nnc10-visual';manual();
   n('SlideVisual').innerHTML=`<section class="nnc10-visual" aria-label="滑动卷积演示"><h3>同一组权重，依次检查36个位置</h3><div class="nnc10-two"><label class="course-field">选择图案<select id="nnc10Pattern"><option value="vertical">竖线</option><option value="horizontal">横线</option><option value="cross">十字</option></select></label><label class="course-field">选择人为示例卷积核<select id="nnc10Kernel">${Object.entries(K.kernels).map(([k,v])=>`<option value="${k}">${v.name}</option>`).join('')}</select></label></div><div class="course-actions">${btn('calculate','计算这一格',true)}${btn('move','移动一步')}${btn('play','自动演示',true)}${btn('pause','暂停')}${btn('reset','从头演示')}</div><label class="nnc10-position">查看输出位置 <output id="nnc10PositionValue"></output><input id="nnc10Position" type="range" min="0" max="35" value="0" aria-label="当前输出格子"></label><p id="nnc10Current"></p><div class="nnc10-three"><div><h4>① 原图与当前3×3窗口</h4><div id="nnc10InputGrid"></div><p class="nnc10-caption">黑=0，白=1；紫框是当前窗口。</p></div><div><h4>② 同一张卷积核</h4><div id="nnc10KernelGrid"></div><h4>对应乘法 · 点击可追踪</h4><div id="nnc10Products" class="nnc10-product-grid"></div></div><div><h4>③ 输出原始特征图</h4><div id="nnc10OutputGrid"></div><p class="nnc10-caption">紫框是当前输出；·表示未算；紫色正值、橙色负值、灰色为0。</p></div></div><p id="nnc10TermInfo" class="nnc10-caption"></p><p id="nnc10Calculation" class="nnc10-equation" role="status"></p><p id="nnc10Progress" role="status"></p></section>`;
   for(const [id,value] of [['Pattern',state.image],['Kernel',state.kernel]])for(const option of n(id).options){if(option.value===value)option.setAttribute('selected','');else option.removeAttribute('selected');}paint();
   n('SizeVisual').innerHTML=`<section class="nnc10-visual"><h3>只换一个条件，看看尺寸</h3><label class="course-field">窗口怎样移动？<select id="nnc10Scenario"><option value="base">每次移1格，不补零</option><option value="stride">每次移2格，不补零</option><option value="padding">每次移1格，四周各补1圈0</option></select></label><div id="nnc10SizeResult" class="nnc10-two"></div></section>`;for(const option of n('Scenario').options){if(option.value===state.scenario)option.setAttribute('selected','');else option.removeAttribute('selected');}size();
   if(bound.has(root))return;bound.add(root);
   root.addEventListener('click',e=>{if(!root)return;const target=e.target.closest('[data-nnc10-visual],[data-nnc10-output],[data-nnc10-term],[data-nnc10-manual]');if(!target||target.disabled)return;
    if(target.dataset.nnc10Manual!==undefined){state.manualTerm=Number(target.dataset.nnc10Manual);manual();return;}
    if(target.dataset.nnc10Output!==undefined){pause();state.index=Number(target.dataset.nnc10Output);state.term=-1;paint();return;}
    if(target.dataset.nnc10Term!==undefined){state.term=Number(target.dataset.nnc10Term);paint();return;}
    const action=target.dataset.nnc10Visual;if(action==='calculate')calculate();if(action==='move'&&has()&&state.index<35){state.index++;state.term=-1;paint();}if(action==='play')play();if(action==='pause'){pause();paint();}if(action==='reset')reset();
   });
   root.addEventListener('input',e=>{if(root&&e.target.id==='nnc10Position'){pause();state.index=Number(e.target.value);state.term=-1;paint();}});
   root.addEventListener('change',e=>{if(!root)return;if(e.target.id==='nnc10Pattern'){state.image=e.target.value;reset();}if(e.target.id==='nnc10Kernel'){state.kernel=e.target.value;reset();}if(e.target.id==='nnc10Scenario'){state.scenario=e.target.value;size();}});
  }
  return {mount,pause,deactivate(){pause();root=null;},evidence(){return K.snapshot({...state,playing:false,current:current(),image_values:input(),kernel_values:weights(),output_shape:[6,6],convention:'未翻转；原始响应；无激活；输出未算为缺失'})}};
 };
})();
