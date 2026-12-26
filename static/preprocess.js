(function(){
  'use strict';
  const $=id=>document.getElementById(id),root=$('preprocessWorkspace'),C=window.PreprocessCore;if(!root||!C)return;
  const missingNames={mean:'平均数填补',median:'中位数填补',drop:'删除缺失行'},outlierNames={correct:'按记录纠正',drop:'删除错误行',keep:'暂不处理'};
  const guides=[
    ['先选数据，再判断问题','在原始表格里找出一个空白、一个可疑高度、一个较大但有效的光照值；选择判断并检查。'],
    ['选办法 → 处理并训练 → 换办法比较','先运行平均数填补，再试中位数或删除缺失行。右边看直线，下方比较同一批验证数据的误差。'],
    ['加入错误 → 核对记录 → 决定处理','依次点击①②③。观察一条录入错误如何改变直线；原始记录为纠正提供证据。'],
    ['先用米运行，再换厘米比较','点击“比较缩放前后”，再将横向单位换成厘米重新运行。对照近邻编号，看看投票是否改变。']
  ];
  const lessons=[
    ['先弄清记录是什么意思','空白表示不知道，不能自动当成0；超过记录范围的值应核查；在允许范围内的较大值可能完全有效。找问题不等于把不一样的数据全部删掉。'],
    ['填补有假设，删除有代价','平均数会受较大值影响，中位数更看重排序中间的位置；删除则少了一条可用样本。选择依据是数据含义与验证效果，并不是某一种办法永远最好。'],
    ['异常不等于错误，核查之后再决定','这条102有原始记录证明是10.2的录入错误，所以可以纠正。若它是实际测得的特殊情况，就不能只因直线不好看而删除。'],
    ['换单位不该让某个特征无意中占上风','厘米的数值是米的100倍，未经缩放时，该特征的平方差会放大10000倍。按各特征的训练范围缩放后，本例的近邻与投票恢复一致；缩放也会改变特征权重，仍需结合任务。']
  ];
  let active=false,initialized=false,tab=0,selection=null,checked=new Set(),found=new Set(),missingResult=null,missingRecords=[],injected=false,audited=false,outlierResult=null,outlierRecords=[],unitResult=null,unitRecords=[];
  const num=(v,d=2)=>Number(v).toFixed(d),el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
  const svg=(tag,attrs={},text)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;return e;};
  const feedback=text=>{$('dpFeedback').textContent=text;};
  function table(headers,rows,caption){const t=el('table','dp-table');if(caption)t.append(el('caption','',caption));const h=el('tr');for(const v of headers)h.append(el('th','',v));t.append(h);for(const values of rows){const tr=el('tr');for(const v of values)tr.append(el('td','',String(v)));t.append(tr);}return t;}
  const placeholder=text=>el('div','dp-placeholder',text);
  function statusCard(title,value,note,good=false){const e=el('div','dp-stat');e.dataset.good=String(good);e.append(el('span','',title),el('strong','',value),el('small','',note));return e;}
  function formula(model){return `预测高度＝${num(model.slope,3)} × 光照 ＋ ${num(model.intercept,3)}`;}
  function validationEvidence(r){const details=el('details','lr-details');details.append(el('summary','','核对固定验证样本：MSE怎样算出来？'));const values=r.validation.map(v=>[v.id,num(v.x,1),num(v.y,2),num(C.predict(r.model,v.x),3),num((C.predict(r.model,v.x)-v.y)**2,4)]);const wrap=el('div','dp-table-wrap');wrap.append(table(['编号','光照','真实高度','预测高度','平方误差'],values,'验证样本只用于比较，不参与填补和直线训练。'));details.append(wrap,el('p','',`把这${values.length}项平方误差相加，再除以${values.length}，得到验证MSE＝${num(r.validationMSE,4)}。界面数字经过四舍五入，实际计算使用完整精度。`));return details;}
  function legend(box,route=false){const e=el('div','dp-key');for(const [label,cls]of route?[['A组训练位置',''],['B组训练位置','dp-b'],['新位置 Q','dp-val']]:[['训练样本',''],['固定验证样本','dp-val'],['拟合直线','dp-model']]){const s=el('span'),i=el('i',cls);if(cls==='dp-b')i.style.background='#b690ce';s.append(i,document.createTextNode(label));e.append(s);}box.append(e);}
  function plot(box,rows,{model=null,valid=[],ymax=22,selected=null,audit=false}={}){
    const view=svg('svg',{class:'dp-plot',viewBox:'0 0 420 310',role:'group','aria-label':`光照与高度数据图，横轴0到17小时，纵轴0到${ymax}厘米`}),xp=x=>48+x/17*340,yp=y=>258-y/ymax*220;
    const defs=svg('defs'),clip=svg('clipPath',{id:box.id+'Clip'});clip.append(svg('rect',{x:48,y:38,width:340,height:220}));defs.append(clip);view.append(defs);
    for(let i=0;i<=4;i++){const x=48+i*85,y=258-i*55;view.append(svg('line',{x1:x,y1:38,x2:x,y2:258,stroke:'#e7dfed'}),svg('line',{x1:48,y1:y,x2:388,y2:y,stroke:'#e7dfed'}),svg('text',{x,y:278,'text-anchor':'middle','font-size':10,fill:'#8b7699'},num(i*17/4,1)),svg('text',{x:40,y:y+4,'text-anchor':'end','font-size':10,fill:'#8b7699'},num(i*ymax/4,0)));}
    view.append(svg('text',{x:48,y:20,'font-size':11,fill:'#846b94'},'幼苗高度（厘米）'),svg('text',{x:388,y:299,'text-anchor':'end','font-size':11,fill:'#846b94'},'每日光照（小时）'));
    if(model){const g=svg('g',{'clip-path':`url(#${box.id}Clip)`});g.append(svg('line',{x1:xp(0),y1:yp(C.predict(model,0)),x2:xp(17),y2:yp(C.predict(model,17)),stroke:'#9875b2','stroke-width':2.5}));for(const v of valid)g.append(svg('line',{x1:xp(v.x),y1:yp(v.y),x2:xp(v.x),y2:yp(C.predict(model,v.x)),stroke:'#c9a16c','stroke-dasharray':'3 3',opacity:.7}));view.append(g);}
    for(const v of valid){const x=xp(v.x),y=yp(v.y);view.append(svg('path',{d:`M${x} ${y-4}l4 4l-4 4l-4-4z`,fill:'#fff',stroke:'#c69a5b','stroke-width':1.5}));}
    for(const r of rows){if(r.x===null)continue;const chosen=selected===r.id,g=svg('g',{'data-dp-sample':r.id,role:tab===0?'button':'img',tabindex:active&&tab===0?0:-1,'aria-label':`${r.id}，光照${r.x}小时，高度${r.y}厘米`});g.append(svg('circle',{cx:xp(r.x),cy:yp(r.y),r:chosen?6.5:4.7,fill:r.y>25?'#c77c83':r.filled?'#b38bce':'#7da68f',stroke:chosen?'#69477f':'#fff','stroke-width':chosen?2.3:1}),svg('title',{},`${r.id}：${r.x}小时，${r.y}厘米`));if(chosen||r.y>25)view.append(svg('text',{x:Math.min(354,xp(r.x)+8),y:yp(r.y)-10,'font-size':11,fill:'#8d648f'},`${r.id}${r.y>25?' · 102':''}`));view.append(g);}
    if(audit&&rows.some(r=>r.x===null))view.append(svg('text',{x:57,y:247,'font-size':10,fill:'#a17b43'},'T4光照缺失：横坐标未知，无法放点'));
    box.append(view);legend(box);
  }
  function auditView(){
    const before=$('dpBefore'),after=$('dpAfter');before.replaceChildren();after.replaceChildren();
    const t=el('table','dp-table'),cap=el('caption','','固定9条训练记录，点击光照或高度检查。');t.append(cap);const h=el('tr');for(const v of ['编号','光照 / 小时','高度 / 厘米'])h.append(el('th','',v));t.append(h);
    for(const r of C.raw()){const tr=el('tr');tr.dataset.selected=String(selection?.id===r.id);tr.append(el('td','',r.id));for(const key of ['x','y']){const td=el('td'),b=el('button','dp-cell',r[key]===null?'未记录':String(r[key]));b.type='button';b.dataset.dpRow=r.id;b.dataset.dpKey=key;b.dataset.selected=String(selection?.id===r.id&&selection.key===key);b.dataset.missing=String(r[key]===null);b.dataset.suspect=String(checked.has(r.id+key)&&C.issue(r,key)==='suspect');b.dataset.checked=String(checked.has(r.id+key));b.setAttribute('aria-label',`${r.id}的${key==='x'?'光照':'高度'}：${r[key]===null?'未记录':r[key]}`);td.append(b);tr.append(td);}t.append(tr);}before.append(t);
    plot(after,C.raw(),{ymax:110,selected:selection?.id,audit:true});$('dpBeforeNote').textContent=selection?`已选择 ${selection.id} 的${selection.key==='x'?'光照时长':'幼苗高度'}。在左侧判断，再点击检查。`:'先找“未记录”、102，以及16小时这三个位置。';$('dpAfterNote').textContent='高度102把纵轴拉到110。T4因横坐标缺失没有绘制；“未记录”不等于0。';
    const result=$('dpResults');result.replaceChildren();const cards=el('div','dp-audit');for(const[k,title,note]of [['missing','① 缺失值','T4光照未记录'],['suspect','② 待核查的异常值','T8高度102超过记录范围'],['large','③ 较大但有效的值','T9光照16小时仍在允许范围']]){const e=el('div');e.dataset.found=String(found.has(k));e.append(el('b','',`${found.has(k)?'✓':'○'} ${title}`),el('p','',note));cards.append(e);}result.append(cards);$('dpEvidenceNote').textContent=found.size===3?'三项都检查完成！现在可以进入02，比较缺失值的处理办法。':'按三张卡片找到对应记录并检查判断。选中图上的点，也会同步到表格。';
  }
  function missingView(){
    const before=$('dpBefore'),after=$('dpAfter'),rows=$('dpRows'),result=$('dpResults');before.replaceChildren();after.replaceChildren();rows.replaceChildren();result.replaceChildren();const original=C.plants();original[3].x=null;
    plot(before,original,{audit:true,valid:C.validation()});$('dpBeforeNote').textContent='T4缺少光照输入，不能直接训练这9行；空白不当作0。橙色菱形是固定验证样本。';
    if(!missingResult){after.append(placeholder('① 在左边选择处理办法\n② 点击“处理、训练并比较”\n③ 再换一种办法比较'));$('dpAfterNote').textContent='处理后的样本、直线和结果会在这里出现。';result.append(placeholder('先运行一次处理，再查看使用了多少样本、填补值与验证误差。'));return;}
    const r=missingResult,f=r.fitted;plot(after,r.after,{model:r.model,valid:r.validation,selected:'T4'});$('dpAfterNote').textContent=`${missingNames[r.method]}：${r.after.length}条训练样本。紫色点表示填补的T4，细虚线表示验证样本的预测误差。`;
    const vals=original.map((p,i)=>[p.id,p.x===null?'未记录':p.x,r.after.find(v=>v.id===p.id)?.x??'整行删除',p.id==='T4'?r.method==='drop'?'不参与训练':'填补后参与训练':'保留']);const t=table(['编号','处理前光照','处理后光照','状态'],vals,'光照单位为小时。T4处理后的输入是假设值，不是找回了真实测量。');[...t.querySelectorAll('tr')].slice(1).forEach((tr,i)=>tr.dataset.changed=String(i===3));rows.append(t);
    const layout=el('div','dp-results'),stats=el('div','dp-stat-grid');stats.append(statusCard('训练样本数',String(r.after.length),'删除会减少可用记录'),statusCard('固定验证 MSE',num(r.validationMSE,3),'越小：这批验证样本误差越小',true));const fbox=el('div','dp-formula');
    if(r.method==='drop')fbox.append(el('b','','缺失整行不参与拟合'),el('p','','从9条训练记录中删除T4，剩8条。验证数据保持原样。'));
    else if(r.method==='mean')fbox.append(el('b','',`填补值＝训练已知光照的平均数＝${num(f.value,3)}`),el('p','',`(${f.known.join(' + ')}) ÷ ${f.known.length}＝${num(f.value,3)}`));
    else{const sorted=[...f.known].sort((a,b)=>a-b);fbox.append(el('b','',`填补值＝训练已知光照的中位数＝${num(f.value,3)}`),el('p','',`排序：${sorted.join('、')}。共8个值，取中间的5和6，(5+6)÷2＝5.5。`));}
    fbox.append(el('p','',formula(r.model)),el('p','',`训练MSE＝${num(r.trainMSE,3)}；固定验证MSE＝${num(r.validationMSE,3)}。验证数据不用于计算填补值。`));layout.append(stats,fbox);result.append(layout,validationEvidence(r));$('dpEvidenceNote').textContent='改变下拉框后，需重新点击处理按钮；旧结果会清除，已运行方案留在下表。删除方案与填补方案的训练样本数不同，训练MSE不宜直接当作选优依据；比较的是同一批验证样本。';
  }
  function outlierView(){
    const before=$('dpBefore'),after=$('dpAfter'),rows=$('dpRows'),result=$('dpResults');before.replaceChildren();after.replaceChildren();rows.replaceChildren();result.replaceChildren();$('dpLog').hidden=!audited;
    if(audited)$('dpLog').textContent='原始记录 T8：光照8小时，高度10.2厘米；录入表却写成102厘米。核查确认小数点漏录。T9的16小时、18.2厘米是本实验允许范围内的有效记录。';
    if(!injected){const p=C.plants(),m=C.fitLine(p);plot(before,p,{model:m,valid:C.validation()});after.append(placeholder('先点击左侧①\n“加入一条录入错误”\n观察同一份数据怎样变化'));$('dpBeforeNote').textContent='这是已核对的干净数据与拟合直线。下一步只把T8高度10.2误录为102。';$('dpAfterNote').textContent='未加入错误，暂时不显示处理结果。';result.append(placeholder('按①加入错误，再按②核对原始记录；核查后才能执行③处理。'));return;}
    const base=C.outlierExperiment('keep');plot(before,base.before,{model:base.beforeModel,valid:base.validation,ymax:110,selected:'T8'});$('dpBeforeNote').textContent=`错误记录T8＝102，均值变为${num(base.beforeMean)}厘米；为了容纳异常点，左右两图都采用0～110厘米刻度。`;
    if(!outlierResult){after.append(placeholder(audited?'已核对原始记录。\n选择处理办法，再点击③\n看看直线是否改变。':'记录很可疑，但先别急着删除。\n点击②核对原始记录，\n确认真实情况。'));$('dpAfterNote').textContent='先核查，再决定保留、纠正或删除。';result.append(placeholder('左侧显示被错误记录拉偏的直线。完成核查和处理后，这里会显示前后对比。'));return;}
    const r=outlierResult;plot(after,r.after,{model:r.model,valid:r.validation,ymax:110,selected:'T8'});$('dpAfterNote').textContent=`${outlierNames[r.method]}。左右刻度相同，便于看直线变化；只有纠正和删除使用了核查结论。`;
    rows.append(table(['记录','原始测量','录入表','处理后'],[['T8高度','10.2厘米','102厘米',r.method==='drop'?'整行删除':r.method==='keep'?'102厘米（保留错误）':'10.2厘米（纠正）'],['T9光照','16小时','16小时','16小时（有效，保留）']],'核查依据来自原始记录，不能凭图上“看起来特殊”判断错误。'));
    const layout=el('div','dp-results'),stats=el('div','dp-stat-grid');stats.append(statusCard('处理前 · 验证MSE',num(r.beforeValidationMSE,3),'同一批固定验证样本'),statusCard('处理后 · 验证MSE',num(r.validationMSE,3),'更小表示本次预测误差更小',r.validationMSE<r.beforeValidationMSE));const fbox=el('div','dp-formula');fbox.append(el('b','',`高度均值：${num(r.beforeMean)} → ${num(r.afterMean)}厘米`),el('p','',`处理前：${formula(r.beforeModel)}`),el('p','',`处理后：${formula(r.model)}`),el('p','',`处理后使用${r.after.length}个训练样本；训练MSE＝${num(r.trainMSE,3)}。所有验证样本保持不变。`));layout.append(stats,fbox);result.append(layout,validationEvidence(r));$('dpEvidenceNote').textContent='这次有证据确认录入错误，因此可以纠正；若原始记录也缺失，就不能臆造10.2。不同任务的异常值可能是有效的特殊样本。';
  }
  function routePlot(box,r,scaled){
    const xMax=scaled?1:r.unit==='cm'?1000:10,yMax=scaled?1:10;
    const view=svg('svg',{class:'dp-plot',viewBox:'0 0 420 370',role:'img','aria-label':scaled?'训练范围缩放后，横纵坐标均为0到1，近邻与投票':'未经缩放的坐标距离与近邻'}),xp=x=>60+x/xMax*300,yp=y=>320-y/yMax*300,unit=r.unit==='cm'?'厘米':'米',rank=scaled?r.after:r.before;
    const steps=scaled?4:5;
    for(let i=0;i<=steps;i++){const vx=i/steps*xMax,vy=i/steps*yMax,x=xp(vx),y=yp(vy);view.append(svg('line',{x1:x,y1:20,x2:x,y2:320,stroke:'#e7dfed'}),svg('line',{x1:60,y1:y,x2:360,y2:y,stroke:'#e7dfed'}),svg('text',{'data-dp-axis':'x',x,y:340,'text-anchor':'middle','font-size':10,fill:'#8b7699'},String(vx)),svg('text',{'data-dp-axis':'y',x:52,y:y+4,'text-anchor':'end','font-size':10,fill:'#8b7699'},String(vy)));}
    view.append(svg('text',{x:60,y:13,'font-size':10,fill:'#846b94'},scaled?'纵向位置 · 按训练范围缩放':'纵向位置（米）'),svg('text',{x:360,y:362,'text-anchor':'end','font-size':10,fill:'#846b94'},scaled?'横向位置 · 按训练范围缩放':`横向位置（${unit}）`));
    const points=scaled?r.scaled:r.train,q=scaled?r.scaledQuery:r.query,neighbors=new Set(rank.neighbors.map(v=>v.id));
    for(const p of points){const x=xp(p.x),y=yp(p.y);if(neighbors.has(p.id))view.append(svg('line',{x1:xp(q.x),y1:yp(q.y),x2:x,y2:y,stroke:'#a07bbc','stroke-width':1.7,'stroke-dasharray':'4 4'}));view.append(svg('circle',{'data-dp-route-point':p.id,cx:x,cy:y,r:neighbors.has(p.id)?8:5.5,fill:p.label==='A'?'#7fa592':'#b690ce',stroke:neighbors.has(p.id)?'#76518f':'#fff','stroke-width':neighbors.has(p.id)?2:1}),svg('text',{'data-dp-route-label':p.id,x:x>=350?x-9:x+8,y:y<=32?y+17:y-8,'text-anchor':x>=350?'end':'start','font-size':10,fill:'#846c95'},p.id));}
    const x=xp(q.x),y=yp(q.y);view.append(svg('path',{'data-dp-query':'Q',d:`M${x} ${y-7}l7 7l-7 7l-7-7z`,fill:'#fff2cf',stroke:'#b99556','stroke-width':2}),svg('text',{x:x+10,y:y+18,'font-size':12,fill:'#aa8240'},'Q'));box.append(view);legend(box,true);
    box.append(table(['最近3个位置','平方距离','所属组'],rank.neighbors.map(v=>[v.id,num(v.d2,scaled?4:2),v.label]),scaled?'按训练范围缩放后的欧氏距离；近邻以编号打破同距。':'按当前数值计算欧氏距离；图中位置没有移动，判断以距离表为准。'));
  }
  function unitView(){
    const before=$('dpBefore'),after=$('dpAfter'),result=$('dpResults');before.replaceChildren();after.replaceChildren();result.replaceChildren();
    if(!unitResult){before.append(placeholder('① 保持“米”，点击比较\n② 再换“厘米”，重新比较\n位置始终不动，只改数字单位'));after.append(placeholder('运行后，在这里查看\n按训练范围缩放后的近邻\n以及A/B两组投票'));$('dpBeforeNote').textContent='每次换单位后都要点击比较。固定K＝3，不增加模型参数。';$('dpAfterNote').textContent='缩放范围只从8个训练位置计算，新位置Q不参与。';result.append(placeholder('先运行一次，下面会显示两种距离计算及近邻投票。'));return;}
    const r=unitResult;routePlot(before,r,false);routePlot(after,r,true);$('dpBeforeNote').textContent=`Q＝(${num(r.query.x)}, 5)，横向单位为${r.unit==='cm'?'厘米':'米'}。图形保留相同位置，轴刻度随单位变化；紫圈和虚线标出实际近邻。`;$('dpAfterNote').textContent='横纵坐标均为0～1：训练最小值变为0，最大值变为1。Q＝(0.5, 0.5)，米和厘米下的缩放距离相同。';
    const layout=el('div','dp-results'),stats=el('div','dp-stat-grid');stats.append(statusCard('未经缩放 · 预测',r.before.label+'组',`A：${r.before.votes.A}票 / B：${r.before.votes.B}票`),statusCard('按训练范围缩放 · 预测',r.after.label+'组',`A：${r.after.votes.A}票 / B：${r.after.votes.B}票`));const fbox=el('div','dp-formula'),f=r.fitted,one=r.before.neighbors[0];
    fbox.append(el('b','',`缩放前，到${one.id}的平方距离`),el('p','',`(${num(one.x)} − ${num(r.query.x)})² ＋ (${num(one.y)} − 5)²＝${num(one.d2,4)}`),el('b','','缩放规则只由训练位置确定'),el('p','',`横向：最小${f.minX}，最大${f.maxX}；纵向：最小${f.minY}，最大${f.maxY}。`),el('p','',`新Q横向＝(${r.query.x} − ${f.minX}) ÷ (${f.maxX} − ${f.minX})＝0.5；纵向＝(5 − 1) ÷ (9 − 1)＝0.5。`));layout.append(stats,fbox);result.append(layout);$('dpEvidenceNote').textContent='这一步没有给Q真实标签，不能把A/B投票称为准确率；它用来观察单位和缩放对距离的影响。缩放前后的距离数值含义不同，不直接比较大小。';
  }
  function drawComparisons(){
    const box=$('dpComparisons');box.replaceChildren();let t;
    if(tab===1&&missingRecords.length)t=table(['已运行办法','训练样本数','填补值 / 小时','训练MSE','固定验证MSE'],missingRecords.map(r=>[missingNames[r.method],r.after.length,r.method==='drop'?'未填补':num(r.fitted.value,3),num(r.trainMSE,3),num(r.validationMSE,3)]),'换一个办法并运行，自动加入同一份数据的对照；重复办法更新原行。');
    if(tab===2&&outlierRecords.length)t=table(['核查后办法','训练样本数','高度均值','训练MSE','固定验证MSE'],outlierRecords.map(r=>[outlierNames[r.method],r.after.length,num(r.afterMean,2),num(r.trainMSE,3),num(r.validationMSE,3)]),'同一条错误、同一批验证样本，对照不同处理决定。');
    if(tab===3&&unitRecords.length)t=table(['横向单位','未经缩放的近邻','未经缩放预测','缩放后的近邻','缩放后预测'],unitRecords.map(r=>[r.unit==='cm'?'厘米':'米',r.before.neighbors.map(v=>v.id).join('、'),r.before.label+'组',r.after.neighbors.map(v=>v.id).join('、'),r.after.label+'组']),'先运行米，再运行厘米。位置与K保持相同，比较近邻编号。');
    if(t)box.append(t);
  }
  function controls(){
    root.querySelectorAll('button,input,select').forEach(e=>{e.disabled=!active;});for(let i=0;i<4;i++)$('dpPanel'+i).querySelectorAll('button,input,select').forEach(e=>{e.disabled=!active||tab!==i;});
    $('dpCheckIssue').disabled=!active||tab!==0||!selection||$('dpIssueGuess').value==='';$('dpInjectError').disabled=!active||tab!==2||injected;$('dpAuditLog').disabled=!active||tab!==2||!injected;$('dpApplyOutlier').disabled=!active||tab!==2||!injected||!audited;$('dpOutlierMethod').disabled=!active||tab!==2||!injected||!audited;
    root.querySelectorAll('[data-dp-sample]').forEach(e=>e.setAttribute('tabindex',active&&tab===0?'0':'-1'));
  }
  function render(){
    if(!initialized)return;root.dataset.stage=String(tab);for(let i=0;i<4;i++){$('dpPanel'+i).hidden=i!==tab;$('dpTab'+i).setAttribute('aria-selected',String(i===tab));$('dpTab'+i).tabIndex=i===tab?0:-1;}
    $('dpGuideNumber').textContent=String(tab+1).padStart(2,'0');$('dpGuideTitle').textContent=guides[tab][0];$('dpGuideAction').textContent=guides[tab][1];$('dpProgress').textContent=tab===0?`已完成${found.size}/3项检查`:tab===1?`已比较${missingRecords.length}/3种办法`:tab===2?audited?'已核查原始记录':injected?'下一步：核对原始记录':'下一步：加入录入错误':`已比较${unitRecords.length}/2种单位`;
    $('dpBeforeTitle').textContent=['原始记录 · 点击检查','处理前 · 缺失不等于0',injected?'处理前 · 一条录入错误':'已核对的干净数据','未经缩放 · 数值直接算距离'][tab];$('dpAfterTitle').textContent=['数据在图上是什么样？','处理后 · 用新数据比较','核查并处理后的直线','按训练范围缩放 · 再找近邻'][tab];$('dpEvidenceTitle').textContent=['完成三项数据检查','把处理依据和结果放在一起看','核查后再决定，比较同一批验证样本','单位改变了什么？近邻还是位置？'][tab];
    $('dpRowsCard').hidden=!(tab===1&&missingResult||tab===2&&outlierResult);$('dpRowsTitle').textContent=tab===1?'同一条记录，处理前后有什么变化？':'核查原始记录，保留有依据的数据';$('dpTakeawayTitle').textContent=lessons[tab][0];$('dpTakeaway').textContent=lessons[tab][1];$('dpEvidenceNote').textContent='';$('dpSplitNote').hidden=tab===0;$('dpSplitNote').innerHTML='';
    const split=$('dpSplitNote');split.append(el('strong','','先分数据，再做处理'),el('span','',tab===3?'训练位置R：确定缩放范围':'训练数据T：计算处理规则、学习直线'),el('span','',tab===3?'新位置Q：只套用训练规则':'固定验证V：只比较预测效果'),document.createTextNode(tab===3?'Q不参与计算最小值和最大值。':'填补值与处理规则不从验证数据计算。'));
    if(tab===0)auditView();else if(tab===1)missingView();else if(tab===2)outlierView();else unitView();drawComparisons();controls();
  }
  function go(n){if(!active)return;tab=n;feedback(['先点击T4的光照空白、T8的高度102、T9的光照16，分别检查。','选择一个办法，再点击“处理、训练并比较”。先运行平均数，再换一种比较。',injected?audited?'原始记录已核对，选择处理办法再点击③。':'已加入错误，现在点击②核对T8原始记录。':'从①开始，加入一条录入错误，观察直线变化。','先保持米，点击比较；再换成厘米，重新比较。'][tab]);render();}
  function choose(id,key='y'){if(!active||tab!==0)return;selection={id,key};$('dpIssueGuess').value='';feedback(`已选择${id}的${key==='x'?'光照时长':'幼苗高度'}。先判断数据类型，再点击检查。`);render();}
  function upsert(records,r,key){const i=records.findIndex(v=>v[key]===r[key]);if(i<0)records.push(r);else records[i]=r;}
  root.querySelectorAll('[data-dp-tab]').forEach(b=>{b.addEventListener('click',()=>go(Number(b.dataset.dpTab)));b.addEventListener('keydown',e=>{if(!active||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const n=e.key==='Home'?0:e.key==='End'?3:(tab+(e.key==='ArrowRight'?1:3))%4;go(n);$('dpTab'+n).focus();});});
  $('dpBefore').addEventListener('click',e=>{const b=e.target.closest('[data-dp-row]');if(b)choose(b.dataset.dpRow,b.dataset.dpKey);});$('dpAfter').addEventListener('click',e=>{const b=e.target.closest('[data-dp-sample]');if(b)choose(b.dataset.dpSample,b.dataset.dpSample==='T9'?'x':'y');});$('dpAfter').addEventListener('keydown',e=>{if(!['Enter',' '].includes(e.key))return;const b=e.target.closest('[data-dp-sample]');if(b){e.preventDefault();choose(b.dataset.dpSample,b.dataset.dpSample==='T9'?'x':'y');$('dpAfter').querySelector(`[data-dp-sample="${b.dataset.dpSample}"]`)?.focus();}});
  $('dpIssueGuess').addEventListener('change',()=>{if(active)controls();});$('dpCheckIssue').addEventListener('click',()=>{if(!active||tab!==0||!selection||!$('dpIssueGuess').value)return;const row=C.raw().find(r=>r.id===selection.id),answer=C.issue(row,selection.key),guess=$('dpIssueGuess').value;if(answer!==guess){feedback(answer==='missing'?'这个格子没有记录，不能把它当作0；再选一次判断。':answer==='suspect'?'102超过本实验的高度记录范围，需要核查，暂不能认定为有效。':'这条记录仍在本实验允许范围内，较大并不自动说明出错。');return;}checked.add(selection.id+selection.key);if(answer==='missing')found.add('missing');if(answer==='suspect')found.add('suspect');if(selection.id==='T9'&&selection.key==='x')found.add('large');feedback(answer==='missing'?'判断正确：T4光照缺失，横坐标未知。下一步会比较怎样处理它。':answer==='suspect'?'判断正确：T8高度102需要核查；03会查看原始记录，不能只凭数值特殊就删除。':selection.id==='T9'&&selection.key==='x'?'判断正确：16小时较大，但仍在0～16小时的允许范围内，应保留。':'这条记录有效。再检查T9光照16小时，找出“较大但有效”的例子。');render();});
  $('dpRestartAudit').addEventListener('click',()=>{if(!active||tab!==0)return;selection=null;checked.clear();found.clear();$('dpIssueGuess').value='';feedback('已重新开始三项检查。点击一个数据，再选择判断。');render();});
  $('dpMissingMethod').addEventListener('change',()=>{if(!active||tab!==1)return;missingResult=null;feedback('处理办法已改变。点击“处理、训练并比较”，生成这次结果。');render();});$('dpApplyMissing').addEventListener('click',()=>{if(!active||tab!==1)return;missingResult=C.missingExperiment($('dpMissingMethod').value);upsert(missingRecords,missingResult,'method');feedback(`已完成${missingNames[missingResult.method]}，并用固定验证样本计算MSE。再换一个办法运行，比较下方成绩表。`);render();$('dpAfter').classList.remove('dp-flash');void $('dpAfter').offsetWidth;$('dpAfter').classList.add('dp-flash');});
  $('dpInjectError').addEventListener('click',()=>{if(!active||tab!==2||injected)return;injected=true;feedback('T8的10.2被误录为102，只有这一条变了。看左侧直线和纵轴变化，再点击②核查原始记录。');render();});$('dpAuditLog').addEventListener('click',()=>{if(!active||tab!==2||!injected)return;audited=true;feedback('已确认T8小数点漏录，真实记录为10.2厘米。现在选择处理办法，再点击③比较。');render();});
  $('dpOutlierMethod').addEventListener('change',()=>{if(!active||tab!==2||!audited)return;outlierResult=null;feedback('处理办法已改变。点击③重新处理和训练，旧方案仍留在下方对照表。');render();});$('dpApplyOutlier').addEventListener('click',()=>{if(!active||tab!==2||!injected||!audited)return;outlierResult=C.outlierExperiment($('dpOutlierMethod').value);upsert(outlierRecords,outlierResult,'method');feedback(`已${outlierNames[outlierResult.method]}。对照前后直线、均值和固定验证MSE；还可以换一个办法比较。`);render();});
  $('dpUnit').addEventListener('change',()=>{if(!active||tab!==3)return;unitResult=null;feedback('单位已改变，位置不变。点击“比较缩放前后”，重新计算距离与近邻投票。');render();});$('dpCompareUnits').addEventListener('click',()=>{if(!active||tab!==3)return;unitResult=C.unitsExperiment($('dpUnit').value);upsert(unitRecords,unitResult,'unit');feedback(unitRecords.length===1?'已完成本次距离比较。再换一种单位运行，观察下方对照表里的近邻编号和投票。':'两种单位都已运行：未经缩放的邻居可能改变，按训练范围缩放后的邻居保持一致。看看距离公式，解释原因。');render();});
  window.PreprocessExperience={activate(){active=true;if(!initialized){initialized=true;feedback('从表格开始：选一个数值或空白，再判断它属于哪种情况。');}render();},deactivate(){active=false;if(initialized)controls();}};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)window.PreprocessExperience.deactivate();else if(!root.hidden&&!$('experiencePage').hidden&&!$('helpDialog').open)window.PreprocessExperience.activate();});window.addEventListener('pagehide',()=>window.PreprocessExperience.deactivate());
})();
