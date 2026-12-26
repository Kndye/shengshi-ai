'use strict';
(() => {
 const K=window.NNNeuronCore,fmt=v=>String(Number(v.toFixed(6))),term=v=>v<0?'('+fmt(v)+')':fmt(v),pct=p=>(100*p).toFixed(1)+'%';
 window.NNNeuronVisual=function(){
  const state={step:0,values:{...K.defaults},playing:false,explored:false,changed:''};let host=null,timer=null;
  const node=id=>host?.querySelector('#nnn1'+id);
  function pause(){clearTimeout(timer);timer=null;state.playing=false;paintControls();}
  function paintControls(){if(!host)return;for(const a of ['step','play'])host.querySelector('[data-nnn1-visual="'+a+'"]').disabled=state.playing||state.step===5;host.querySelector('[data-nnn1-visual="pause"]').disabled=!state.playing;node('VisualProgress').textContent='第'+state.step+' / 5步 · '+K.stages[state.step]+(state.playing?' · 正在播放':'');}
  function equation(r){return term(r.w1)+' × '+fmt(r.x1)+' ＋ '+term(r.w2)+' × '+fmt(r.x2)+' ＋ '+term(r.b)+' ＝ '+fmt(r.z);}
  function description(r){return [
   '先看路线。点击“下一步”：先读入本次输入，再计算各项贡献。权重和偏置由人指定，参数保持不变。',
   '① 读入干燥程度 '+fmt(r.x1)+'、炎热程度 '+fmt(r.x2)+'。这两个数是输入数据；线上w₁、w₂和偏置b是人为指定参数。',
   '② 每个输入乘各自权重：'+fmt(r.x1)+' × '+term(r.w1)+' ＝ '+fmt(r.contribution1)+'；'+fmt(r.x2)+' × '+term(r.w2)+' ＝ '+fmt(r.contribution2)+'。这两项叫加权贡献。',
   '③ 先把两项加起来得到 '+fmt(r.sum)+'，再加偏置 '+term(r.b)+'，得到分数z＝'+fmt(r.z)+'。分数尚未经过Sigmoid。',
   '④ p＝1 / (1＋e^(−z))；代入z＝'+fmt(r.z)+'，得到p≈'+fmt(r.p)+'，也就是约'+pct(r.p)+'。曲线横轴是分数，纵轴是模型概率。',
   '⑤ p≈'+pct(r.p)+(r.decision?'，达到50%门槛，判断“需要浇水”。':'，低于50%门槛，判断“暂不浇水”。')+'这是本条输入的预测；没有真实答案，不能计算准确率。'
  ][state.step];}
  function graph(r){const visible=state.step>=4;const px=z=>44+(z+10)/20*460,py=p=>195-p*165;let d='';for(let i=0;i<=160;i++){const z=-10+i/8;d+=(i?'L':'M')+px(z).toFixed(2)+','+py(K.sigmoid(z)).toFixed(2);}
   const outside=r.z< -10||r.z>10,point=visible&&!outside?`<path d="M${px(r.z)} 195V${py(r.p)}H44" fill="none" stroke="#b67a42" stroke-dasharray="5 4"/><circle data-nnn1-curve-point cx="${px(r.z)}" cy="${py(r.p)}" r="6" fill="#9258bb"/><text x="${Math.min(430,Math.max(65,px(r.z)+10))}" y="${Math.max(43,py(r.p)-12)}">当前点</text>`:'';
   return `<svg class="nnn1-curve" viewBox="0 0 550 246" role="img" aria-label="Sigmoid曲线，分数从负10到10，模型概率从0到1"><path d="M44 30V195H510" fill="none" stroke="#aa9ab5"/><path d="M44 ${py(.5)}H504M${px(0)} 30V195" stroke="#d9d0e1" stroke-dasharray="4 4"/><path d="${d}" fill="none" stroke="#9671ba" stroke-width="3"/>${[-10,-5,0,5,10].map(z=>`<text x="${px(z)}" y="216" text-anchor="middle">${z}</text>`).join('')}${[0,.5,1].map(p=>`<text x="33" y="${py(p)+5}" text-anchor="end">${p}</text>`).join('')}<text x="470" y="238">分数 z</text><text x="12" y="16">模型概率 p</text>${point}</svg><p class="nnn1-caption">${visible?(outside?'当前z＝'+fmt(r.z)+'超出曲线展示范围[−10,10]；概率仍按真实分数计算，没有裁剪。':'当前点：z＝'+fmt(r.z)+'，p≈'+pct(r.p)+'。虚线交点(0,0.5)对应50%门槛。'):'曲线是函数本身；运行到第4步，才标出本次输入对应的位置。'}</p>`;
  }
  function paint(){if(!host)return;const r=K.evaluate(state.values),s=state.step;
   node('Inputs').innerHTML=`<div class="nnn1-input"><small>干燥程度 x₁</small><strong>${s>=1?fmt(r.x1):'等待读入'}</strong><span>0～10分</span></div><div class="nnn1-input"><small>炎热程度 x₂</small><strong>${s>=1?fmt(r.x2):'等待读入'}</strong><span>0～10分</span></div>`;
   node('Weights').innerHTML=`<div class="nnn1-wire"><span>w₁＝${fmt(r.w1)}</span><b aria-hidden="true">→</b><small>${s>=2?'贡献 '+fmt(r.contribution1):'x₁ × w₁'}</small></div><div class="nnn1-wire"><span>w₂＝${fmt(r.w2)}</span><b aria-hidden="true">→</b><small>${s>=2?'贡献 '+fmt(r.contribution2):'x₂ × w₂'}</small></div>`;
   node('Sum').innerHTML=`<small>偏置 b＝${fmt(r.b)} ↓</small><div class="nnn1-sum"><b>Σ</b><span>${s>=3?'z＝'+fmt(r.z):'加权求和'}</span></div><small>${s>=3?fmt(r.contribution1)+' ＋ '+term(r.contribution2)+' ＋ '+term(r.b):'两项相加，再加偏置'}</small>`;
   node('Activation').innerHTML=`<b>Sigmoid</b><span>p＝1 / (1＋e<sup>−z</sup>)</span><strong>${s>=4?'p≈'+pct(r.p):'等待分数'}</strong>`;
   node('Decision').innerHTML=`<small>判断门槛固定50%</small><strong>${s>=5?(r.decision?'需要浇水':'暂不浇水'):'等待判断'}</strong><span>${s>=5?(r.decision?'p ≥ 0.5':'p < 0.5'):'先算概率，再作选择'}</span>`;
   for(const [i,id] of ['Inputs','Weights','Sum','Activation','Decision'].entries())node(id).classList.toggle('current',s===i+1);
   node('VisualEquation').textContent=s>=3?equation(r):'完整算式将在第3步出现。';node('VisualExplanation').textContent=(state.changed&&s===5?'你改了'+state.changed+'，下面显示更新后的完整计算。':'')+description(r);
   node('Curve').innerHTML=graph(r);node('Adjust').hidden=!state.explored;paintControls();
   for(const f of K.fields){const n=host.querySelector('[data-nnn1-value="'+f.key+'"]');n.value=String(state.values[f.key]);host.querySelector('[data-nnn1-value-output="'+f.key+'"]').textContent=fmt(state.values[f.key]);}
  }
  function next(){state.step=Math.min(5,state.step+1);if(state.step===5)state.explored=true;paint();}
  function schedule(){timer=setTimeout(()=>{if(!state.playing||!host)return;next();if(state.step<5)schedule();else pause();},1100);}
  function bind(){host.addEventListener('click',e=>{const b=e.target.closest('[data-nnn1-visual]');if(!b||b.disabled)return;const a=b.dataset.nnn1Visual;if(a==='step'){pause();next();}if(a==='play'){if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){state.step=5;state.explored=true;paint();return;}state.playing=true;paintControls();schedule();}if(a==='pause')pause();if(a==='restart'){pause();state.step=0;state.changed='';paint();}if(a==='defaults'){pause();state.values={...K.defaults};state.step=0;state.explored=false;state.changed='';paint();}});
   host.addEventListener('input',e=>{const key=e.target.dataset.nnn1Value;if(!key)return;const field=K.fields.find(f=>f.key===key),v=Number(e.target.value);if(!field||!Number.isFinite(v)||v<field.min||v>field.max)return;pause();state.values[key]=v;state.changed=field.label;state.step=5;state.explored=true;paint();});
  }
  return{
   mount(element){pause();host=element;host.innerHTML=`<section class="nnn1-visual" aria-labelledby="nnn1VisualTitle"><h3 id="nnn1VisualTitle">同一个神经元，一步一步算</h3><p>固定50%判断门槛 · 人为指定参数 · 不进行训练</p><div class="course-actions"><button type="button" class="course-button primary" data-nnn1-visual="step">下一步</button><button type="button" class="course-button primary" data-nnn1-visual="play">播放计算</button><button type="button" class="course-button secondary" data-nnn1-visual="pause">暂停</button><button type="button" class="course-button secondary" data-nnn1-visual="restart">用当前数值重新分步</button><button type="button" class="course-button secondary" data-nnn1-visual="defaults">恢复本课示例</button></div><p id="nnn1VisualProgress" role="status"></p><div class="nnn1-network" aria-label="两个输入沿各自权重连接到求和，再经过Sigmoid和判断门槛"><div id="nnn1Inputs"></div><div id="nnn1Weights"></div><div id="nnn1Sum"></div><div class="nnn1-next" aria-hidden="true">→</div><div id="nnn1Activation"></div><div class="nnn1-next" aria-hidden="true">→</div><div id="nnn1Decision"></div></div><div class="nnn1-observe"><div><p id="nnn1VisualEquation" class="nnn1-equation"></p><p id="nnn1VisualExplanation" role="status"></p><p class="nnn1-caption">分数z → 模型概率p → 预测类别。计算本身不能证明模型可靠。</p></div><figure id="nnn1Curve"></figure></div><section id="nnn1Adjust" hidden><h4>算完后，改一个数再看</h4><p>先只改干燥程度，观察分数与概率；再试偏置。拖动会显示完整的新计算，想逐步检查可点“用当前数值重新分步”。</p><div class="nnn1-adjust-groups"><fieldset><legend>这次输入的读数</legend>${K.fields.slice(0,2).map(field=>slider(field)).join('')}</fieldset><fieldset><legend>人为指定的三个参数</legend>${K.fields.slice(2).map(field=>slider(field)).join('')}</fieldset></div><p class="nnn1-caption">权重可以试正数、0、负数；参数变化不会自动保存成“训练模型”。Python代码仍使用代码格中的数值。</p></section></section>`;bind();paint();},
   pause,
   deactivate(){pause();host=null;},
   evidence(){return{step:state.step,stage:K.stages[state.step],values:{...state.values},calculation:K.evaluate(state.values),note:'手动参数的前向计算；计算值完整导出，页面按步骤揭示；不进行训练'}}
  };
  function slider(field){return `<label class="nnn1-slider" for="nnn1Value-${field.key}">${field.label}<output data-nnn1-value-output="${field.key}" for="nnn1Value-${field.key}"></output><input type="range" id="nnn1Value-${field.key}" data-nnn1-value="${field.key}" min="${field.min}" max="${field.max}" step="${field.step}"></label>`;}
 };
})();
