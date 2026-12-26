'use strict';
(()=>{
  const $=id=>document.getElementById(id),C=window.LinearDataCore;if(!$('lrDataView')||!C)return;
  const NS='http://www.w3.org/2000/svg',fmt=(v,n=3)=>Math.abs(v)>=1e6||Math.abs(v)>0&&Math.abs(v)<.0001?v.toExponential(3):v.toFixed(n);
  const svg=(tag,attrs={},text)=>{const e=document.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;return e;};
  let active=false,data=null,model=null,round=0,history=[],snapshot=null,timer=null,running=false,seed=2027,features=1,importId=0;
  const currentLoss=()=>C.metrics(model,data).mse;
  function limit(){const n=Number($('lrDataRounds').value);if(!Number.isInteger(n)||n<1||n>2000)throw Error('训练轮数上限需要是1～2000的整数。');return n;}
  function controls(){let valid=true;try{limit();}catch{valid=false;}
    $('lrDataTrain').textContent=running?'暂停训练':round?'继续训练':'开始训练';$('lrDataTrain').setAttribute('aria-pressed',String(running));$('lrDataTrain').disabled=!active||!data||!valid||!running&&round>=Number($('lrDataRounds').value);
    for(const id of ['lrData2D','lrData3D','lrDataGenerate','lrDataCount','lrDataNoise','lrDataUpload','lrDataImport','lrDataExample','lrDataText','lrDataRate','lrDataRounds','lrDataReset','lrDataEvaluate'])$(id).disabled=!active||running;
    $('lrDataStep').disabled=!active||running||!data||!valid||round>=Number($('lrDataRounds').value);
    $('lrData2D').setAttribute('aria-pressed',String(features===1));$('lrData3D').setAttribute('aria-pressed',String(features===2));
  }
  function pause(message){if(timer!==null)clearTimeout(timer);timer=null;running=false;importId++;if(message)$('lrDataTrainStatus').textContent=message;controls();}
  function reset(){model=C.initial(data.features);round=0;snapshot=null;history=[{round,loss:currentLoss()}];$('lrDataTrainStatus').textContent='还没有训练：当前是训练目标的平均值，一条水平直线或水平面。点击“开始训练”，观察它如何靠近数据。';}
  function load(input,source){
    const prepared=C.prepare(input);pause();data=prepared;features=data.features;reset();
    $('lrDataStatus').textContent=`已使用${source}：${data.rows.length}行、${features+1}列。${features===1?'前1列为输入，最后1列为预测目标。':'前2列为输入，最后1列为预测目标。'}${data.warning?' '+data.warning:''}`;
    $('lrDataHead').replaceChildren();const tr=document.createElement('tr');for(let i=0;i<=features;i++){const th=document.createElement('th');th.scope='col';th.textContent=columnName(i)+(i===features?' · 预测目标':' · 输入');tr.append(th);}$('lrDataHead').append(tr);
    $('lrDataRows').replaceChildren(...data.rows.slice(0,8).map(row=>{const tr=document.createElement('tr');row.forEach(v=>{const td=document.createElement('td');td.textContent=fmt(v);tr.append(td);});return tr;}));
    $('lrDataPreviewTitle').textContent=`查看当前数据预览 · ${data.rows.length}行`;$('lrDataPreviewNote').textContent=`这里预览前${Math.min(8,data.rows.length)}行；全部数据共${data.rows.length}行。列按文件顺序解释，最后一列为目标。`;
    render();
  }
  function columnName(i){return String(data.names[i]||(i===features?'y':features===1?'x':'x'+(i+1))).slice(0,40);}
  function generate(){try{const count=Number($('lrDataCount').value),input=C.generate({features,count,noise:Number($('lrDataNoise').value),seed:++seed});load(input,'随机数据');}catch(e){$('lrDataStatus').textContent=e.message;features=data?.features||1;controls();}}
  function formula(){const raw=C.coefficients(model,data),terms=raw.weights.map((w,i)=>`${i&&w>=0?'+ ':''}${fmt(w,4)} × ${columnName(i)}`).join(' ');return `${columnName(features)} ≈ ${terms} ${raw.bias>=0?'+':'−'} ${fmt(Math.abs(raw.bias),4)}`;}
  function render(){if(!data)return;
    $('lrTab3').dataset.done=String(round>0);
    $('lrDataPlotTitle').textContent=features===1?'数据点与拟合直线':'三维数据点与拟合平面';$('lrDataSplit').textContent=`训练 ${data.train.length}点 · 留出 ${data.test.length}点`;$('lrDataFormula').textContent=formula();
    $('lrDataAxes').textContent=features===1?`横轴：${columnName(0)}；纵轴：${columnName(1)}。${round?'紫色直线使用本轮实际学到的参数。':'还没训练，紫线从训练目标的平均值开始。'}`:`地面两轴：${columnName(0)}、${columnName(1)}；高度：${columnName(2)}。这是数据的拟合平面，高度表示目标值。${round?'':'还没训练，从水平面开始。'}`;
    $('lrDataCamera').hidden=features!==2;$('lrDataLoss').textContent=fmt(currentLoss());$('lrDataRound').textContent=String(round);$('lrDataTestLoss').textContent=snapshot?fmt(snapshot.metrics.mse):'待检查';
    $('lrDataTestStatus').textContent=snapshot?`${snapshot.round===round?'本次检查：':'模型已继续训练；以下保留上次检查，请重新检查。'}第${snapshot.round}轮的${data.test.length}个留出点，MSE ${fmt(snapshot.metrics.mse)}，平均绝对误差 ${fmt(snapshot.metrics.mae)}。留出点没有用于参数更新。`:'已固定留出约20%的数据，训练时不使用。先训练，再点击上方按钮揭晓；MSE越小表示预测偏差越小，不是准确率。';
    if(features===1)draw2();else draw3();chart();controls();
  }
  function draw2(){
    const s=$('lrDataPlot');s.replaceChildren();const l=65,r=690,t=25,b=410,[xr,yr]=data.bounds,xp=x=>l+(x-xr[0])/(xr[1]-xr[0])*(r-l),yp=y=>b-(y-yr[0])/(yr[1]-yr[0])*(b-t);
    const defs=svg('defs'),clip=svg('clipPath',{id:'lrData2Clip'});clip.append(svg('rect',{x:l,y:t,width:r-l,height:b-t}));defs.append(clip);s.append(defs);
    for(let i=0;i<=5;i++){const x=l+(r-l)*i/5,y=b-(b-t)*i/5;s.append(svg('line',{x1:x,y1:t,x2:x,y2:b,stroke:'#eee7f4'}),svg('line',{x1:l,y1:y,x2:r,y2:y,stroke:'#eee7f4'}),svg('text',{x,y:b+22,'text-anchor':'middle',fill:'#8b769c','font-size':12},fmt(xr[0]+(xr[1]-xr[0])*i/5,2)),svg('text',{x:l-10,y:y+4,'text-anchor':'end',fill:'#8b769c','font-size':12},fmt(yr[0]+(yr[1]-yr[0])*i/5,2)));}
    const g=svg('g',{'clip-path':'url(#lrData2Clip)'}),raw=C.coefficients(model,data),a=C.predict(raw,[xr[0]]),bhat=C.predict(raw,[xr[1]]);
    g.append(svg('line',{x1:xp(xr[0]),y1:yp(a),x2:xp(xr[1]),y2:yp(bhat),stroke:'#9873b9','stroke-width':3,'data-fit-line':'true'}));
    for(const row of data.train){const dot=svg('circle',{cx:xp(row[0]),cy:yp(row[1]),r:4.5,fill:'#6aa58c',stroke:'#fff','stroke-width':1,'data-train-dot':'true'});dot.append(svg('title',{},row.map(v=>fmt(v)).join(', ')));g.append(dot);}
    if(snapshot)for(const row of data.test){const x=xp(row[0]),y=yp(row[1]);g.append(svg('path',{d:`M${x} ${y-6}l6 6-6 6-6-6Z`,fill:'#dbaa65',stroke:'#fff','stroke-width':1,'data-test-dot':'true'}));}
    s.append(g,svg('text',{x:r,y:459,'text-anchor':'end',fill:'#8b769c','font-size':13},columnName(0)),svg('text',{x:l,y:16,fill:'#8b769c','font-size':13},columnName(1)));
    $('lrDataViewNote').textContent='拖动参数的基础原理与前面相同：训练会同时更新斜率和截距。图中紫线来自当前参数；超出数据坐标范围的线段会被裁剪。';s.setAttribute('aria-label',`二维拟合图，${data.train.length}个训练点，${snapshot?data.test.length:0}个已揭晓留出点；${formula()}；训练损失${fmt(currentLoss())}`);
  }
  function draw3(){
    const s=$('lrDataPlot');s.replaceChildren();const yaw=Number($('lrDataYaw').value)*Math.PI/180,tilt=Number($('lrDataTilt').value)*Math.PI/180,project=p=>C.project3(p,data.bounds,yaw,tilt),bounds=data.bounds,raw=C.coefficients(model,data),items=[];
    const origin=bounds.map(b=>b[0]),o=project(origin);
    const floor=[[bounds[0][0],bounds[1][0],bounds[2][0]],[bounds[0][1],bounds[1][0],bounds[2][0]],[bounds[0][1],bounds[1][1],bounds[2][0]],[bounds[0][0],bounds[1][1],bounds[2][0]]];s.append(svg('polygon',{points:floor.map(project).map(p=>`${p.x},${p.y}`).join(' '),fill:'#f7f3fa',stroke:'#e3d8ee'}));
    function clip(poly,bound,above){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ain=above?a[2]>=bound:a[2]<=bound,bin=above?b[2]>=bound:b[2]<=bound;if(ain)out.push(a);if(ain!==bin){const t=(bound-a[2])/(b[2]-a[2]);out.push(a.map((v,j)=>v+(b[j]-v)*t));}}return out;}
    const n=12;
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      let poly=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([u,v])=>{const x=bounds[0][0]+u/n*(bounds[0][1]-bounds[0][0]),z=bounds[1][0]+v/n*(bounds[1][1]-bounds[1][0]);return [x,z,C.predict(raw,[x,z])];});poly=clip(clip(poly,bounds[2][0],true),bounds[2][1],false);if(poly.length<3)continue;
      const pts=poly.map(project);items.push({depth:pts.reduce((s,p)=>s+p.depth,0)/pts.length,e:svg('polygon',{points:pts.map(p=>`${p.x},${p.y}`).join(' '),fill:'#d9caed',stroke:'#ae93cc','stroke-width':.65,'fill-opacity':.7,'data-fit-plane':'true'})});
    }
    function addPoint(row,test){const p=project(row),e=test?svg('path',{d:`M${p.x} ${p.y-6}l6 6-6 6-6-6Z`,fill:'#dcaa61',stroke:'#fff','stroke-width':1,'data-test-dot':'true'}):svg('circle',{cx:p.x,cy:p.y,r:4.5,fill:'#60a184',stroke:'#fff','stroke-width':1,'data-train-dot':'true'});e.append(svg('title',{},row.map((v,i)=>columnName(i)+'='+fmt(v)).join('；')));items.push({depth:p.depth,e});}
    data.train.forEach(row=>addPoint(row,false));if(snapshot)data.test.forEach(row=>addPoint(row,true));items.sort((a,b)=>a.depth-b.depth).forEach(p=>s.append(p.e));
    for(let j=0;j<3;j++){const end=origin.map((v,i)=>i===j?bounds[i][1]:v),q=project(end);s.append(svg('line',{x1:o.x,y1:o.y,x2:q.x,y2:q.y,stroke:'#8d75a0','stroke-width':1.5}));for(const t of [0,.5,1]){const v=origin.map((v,i)=>i===j?v+t*(bounds[i][1]-v):v),p=project(v);s.append(svg('text',{x:p.x+(j===2?-7:0),y:p.y+(j===2?0:17),'text-anchor':j===2?'end':'middle',fill:'#8e799f','font-size':11},fmt(v[j],2)));}s.append(svg('text',{x:Math.min(660,Math.max(60,q.x)),y:Math.max(19,Math.min(455,q.y+(j===2?-13:37))),'text-anchor':'middle',fill:'#76538e','font-size':13},columnName(j)+(j===2?' · 目标':' · 输入')));}
    $('lrDataViewNote').textContent='用“左右转动”和“俯仰”滑块从不同角度看。绿色点越贴近平面，训练误差通常越小。平面仅绘制在当前数据坐标范围内；转动视角不改变模型。';s.setAttribute('aria-label',`三维数据拟合平面，轴为${data.names.join('、')}；${data.train.length}个训练点，${snapshot?data.test.length:0}个已揭晓留出点；${formula()}；训练损失${fmt(currentLoss())}`);
  }
  function chart(){const s=$('lrDataChart');s.replaceChildren();const l=65,r=695,t=15,b=176,max=Math.max(1e-12,...history.map(p=>p.loss))*1.05;
    for(let i=0;i<=4;i++){const y=b-(b-t)*i/4;s.append(svg('line',{x1:l,y1:y,x2:r,y2:y,stroke:'#eee6f4'}),svg('text',{x:l-9,y:y+4,'text-anchor':'end',fill:'#8d779f','font-size':11},fmt(max*i/4,2)),svg('text',{x:l+(r-l)*i/4,y:199,'text-anchor':'middle',fill:'#8d779f','font-size':11},String(Math.round(round*i/4))));}
    s.append(svg('path',{d:history.map((p,i)=>`${i?'L':'M'}${l+(r-l)*p.round/Math.max(1,round)} ${b-p.loss/max*(b-t)}`).join(' '),fill:'none',stroke:'#9873b9','stroke-width':2}));s.setAttribute('aria-label',`真实训练损失MSE，第0轮${fmt(history[0].loss)}，第${round}轮${fmt(history.at(-1).loss)}，曲线仅使用训练数据。`);
  }
  function advance(){model=C.step(model,data,Number($('lrDataRate').value)).model;round++;history.push({round,loss:currentLoss()});}
  function tick(){timer=setTimeout(()=>{timer=null;if(!active||document.hidden||!running){pause();return;}try{advance();render();if(round>=limit()){pause('已到轮数上限。看拟合效果，再点击“检查留出数据”；提高上限可以继续训练。');}else tick();}catch(e){pause(e.message);}},65);}
  $('lrDataTrain').addEventListener('click',()=>{if(!active||document.hidden)return;if(running){pause('训练已暂停，参数与数据保留，点击继续。');return;}try{if(round>=limit())return;importId++;running=true;$('lrDataTrainStatus').textContent='正在训练：每轮只根据训练部分的误差，更新直线或平面的全部参数。';controls();tick();}catch(e){pause(e.message);}});
  $('lrDataStep').addEventListener('click',()=>{if(!active||running||document.hidden)return;try{if(round>=limit())return;importId++;advance();$('lrDataTrainStatus').textContent=`已完成第${round}轮真实梯度下降。可以再走一步，也可以开始连续训练。`;render();}catch(e){pause(e.message);}});
  $('lrDataReset').addEventListener('click',()=>{if(active&&!running){importId++;reset();render();}});
  $('lrDataGenerate').addEventListener('click',()=>{if(active&&!running)generate();});
  for(const [id,n]of [['lrData2D',1],['lrData3D',2]])$(id).addEventListener('click',()=>{if(active&&!running){features=n;generate();}});
  $('lrDataImport').addEventListener('click',()=>{if(!active||running)return;importId++;try{load(C.parse($('lrDataText').value),'导入数据');}catch(e){$('lrDataStatus').textContent='未替换当前数据：'+e.message;}});
  $('lrDataUpload').addEventListener('click',()=>{if(active&&!running)$('lrDataFile').click();});
  $('lrDataFile').addEventListener('change',async()=>{if(!active||running)return;const file=$('lrDataFile').files?.[0];if(!file)return;const request=++importId;try{if(file.size>512*1024)throw Error('文件不能超过512KB。');const text=await file.text();if(request!==importId||!active)return;const parsed=C.parse(text);$('lrDataText').value=text;load(parsed,'文件“'+file.name+'”');}catch(e){if(request===importId&&active)$('lrDataStatus').textContent='未替换当前数据：'+e.message;}finally{$('lrDataFile').value='';}});
  $('lrDataExample').addEventListener('click',()=>{if(active&&!running){$('lrDataText').value=features===1?'x,y\n0,2\n1,5\n2,8\n3,11\n4,14\n5,17\n6,20\n7,23':'x1,x2,y\n0,0,1\n1,0,3\n0,1,4\n1,1,6\n2,0,5\n0,2,7\n2,2,11\n3,1,10';$('lrDataStatus').textContent='格式示例已填入编辑框。点击“检查并使用这份数据”，才会替换当前数据。';}});
  $('lrDataEvaluate').addEventListener('click',()=>{if(active&&!running){snapshot={round,metrics:C.metrics(model,data,data.test)};render();}});
  for(const id of ['lrDataRate','lrDataRounds'])$(id).addEventListener('change',()=>{try{limit();$('lrDataTrainStatus').textContent='参数与进度保留；改变学习率会影响接下来的更新，提高轮数上限可继续。';}catch(e){$('lrDataTrainStatus').textContent=e.message;}controls();});
  for(const id of ['lrDataYaw','lrDataTilt'])$(id).addEventListener('input',()=>{if(active&&data?.features===2)draw3();});$('lrDataViewReset').addEventListener('click',()=>{$('lrDataYaw').value='-37';$('lrDataTilt').value='30';if(data?.features===2)draw3();});
  window.LinearDataExperience={activate(){active=true;if(!data)generate();else render();},deactivate(){active=false;pause('已暂停，数据与当前模型保留。返回后手动继续。');}};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause('页面已隐藏，训练暂停；返回后手动继续。');});window.addEventListener('pagehide',()=>{active=false;pause();});
})();
