'use strict';
(() => {
  const $=id=>document.getElementById(id),root=$('neuralPlaygroundWorkspace');if(!root)return;
  const {Network,dataset}=window.NeuralCore;
  let active=false,running=false,timer=null,network=null,points=null,history=[],seed=42,ready=false;
  const clamp=(value,a,b)=>Math.max(a,Math.min(b,value));
  const fields=['npDataset','npHiddenLayers','npNeurons','npActivation','npLearningRate','npBatch','npNoise','npEpochs'];
  function settings(){
    const epochs=Number($('npEpochs').value);
    if(!Number.isInteger(epochs)||epochs<10||epochs>1000)throw new Error('训练轮数请填写 10–1000 的整数。');
    return {hidden:Array(Number($('npHiddenLayers').value)).fill(Number($('npNeurons').value)),activation:$('npActivation').value,epochs,
      rate:Number($('npLearningRate').value),batch:Number($('npBatch').value),noise:Number($('npNoise').value),dataset:$('npDataset').value};
  }
  function controls(){
    $('npTrain').textContent=running?'暂停训练':network?.epoch>0?'继续训练':'开始训练';
    $('npTrain').disabled=!ready;
    $('npStep').disabled=running||!ready||network?.epoch>=Number($('npEpochs').value);
    fields.forEach(id=>$(id).disabled=running);$('npResample').disabled=running;
    $('npNeurons').disabled=running||$('npHiddenLayers').value==='0';
    $('npStatus').parentElement.dataset.running=String(running);
  }
  function stop(message){running=false;if(timer!==null)clearTimeout(timer);timer=null;if(message)$('npStatus').textContent=message;controls();}
  function measure(){const train=network.metrics(points.train),test=network.metrics(points.test);return {epoch:network.epoch,loss:train.loss,testLoss:test.loss,accuracy:train.accuracy,testAccuracy:test.accuracy};}
  function reset(){
    stop();
    try{const config=settings();network=new Network({hidden:config.hidden,activation:config.activation,seed});points=dataset(config.dataset,seed,config.noise);history=[measure()];ready=true;
      $('npStatus').textContent='准备好了';$('npPlotNote').textContent='实心点用于训练，空心点仅用于测试。移动鼠标到图上，可查看网络在该位置的预测。';render();
    }catch(error){ready=false;$('npStatus').textContent=error.message;}
    controls();
  }
  function plot(){
    const canvas=$('npPlot'),ctx=canvas.getContext('2d');if(!ctx)return;
    const width=canvas.width,height=canvas.height,cols=48,rows=32;
    ctx.clearRect(0,0,width,height);
    // Screen y runs downward; data y runs upward. Samples and boundary share this transform.
    for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
      const p=network.predict(-1+(col+.5)*2/cols,1-(row+.5)*2/rows),a=[217,130,167],b=[127,155,206];
      const rgb=a.map((v,i)=>Math.round(v*p+b[i]*(1-p)));ctx.fillStyle=`rgba(${rgb.join(',')},0.33)`;ctx.fillRect(col*width/cols,row*height/rows,width/cols+1,height/rows+1);
    }
    ctx.strokeStyle='#ffffff90';ctx.lineWidth=1;
    for(const value of [.25,.5,.75]){ctx.beginPath();ctx.moveTo(width*value,0);ctx.lineTo(width*value,height);ctx.moveTo(0,height*value);ctx.lineTo(width,height*value);ctx.stroke();}
    for(const [samples,test] of [[points.train,false],[points.test,true]])for(const p of samples){
      ctx.beginPath();ctx.arc((p.x+1)*width/2,(1-p.y)*height/2,4.4,0,Math.PI*2);ctx.fillStyle=test?'#fff':p.label?'#bd507d':'#537ab5';ctx.fill();ctx.strokeStyle=test?(p.label?'#bd507d':'#537ab5'):'#ffffff';ctx.lineWidth=test?1.8:1;ctx.stroke();
    }
  }
  function chart(){
    const canvas=$('npChart'),ctx=canvas.getContext('2d');if(!ctx)return;
    const width=canvas.width,height=canvas.height,left=42,top=12,bottom=height-27,right=width-12,maxLoss=Math.max(1,...history.map(row=>Math.max(row.loss,row.testLoss)));
    ctx.clearRect(0,0,width,height);ctx.font='11px "Microsoft YaHei",sans-serif';ctx.fillStyle='#9c8ba8';
    for(let i=0;i<=4;i++){const y=top+(bottom-top)*i/4;ctx.strokeStyle='#eee8f3';ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();ctx.fillText((maxLoss*(1-i/4)).toFixed(2),1,y+4);}
    const limit=Math.max(10,network.epoch);
    for(let i=0;i<=4;i++)ctx.fillText(String(Math.round(limit*i/4)),left+(right-left)*i/4-4,height-7);
    for(const [key,color,dashed] of [['loss','#9874bf',false],['testLoss','#71a99b',true]]){
      ctx.strokeStyle=color;ctx.lineWidth=2;ctx.setLineDash(dashed?[5,4]:[]);ctx.beginPath();history.forEach((row,i)=>{const x=left+row.epoch/limit*(right-left),y=bottom-clamp(row[key]/maxLoss,0,1)*(bottom-top);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();
    }ctx.setLineDash([]);
  }
  function svg(tag,attributes,parent,text){const node=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [key,value] of Object.entries(attributes))node.setAttribute(key,String(value));if(text!==undefined)node.textContent=text;parent.append(node);return node;}
  function networkView(){
    const root=$('npNetwork');root.replaceChildren();const layers=network.layers,positions=layers.map((count,l)=>Array.from({length:count},(_,i)=>({x:55+l*650/(layers.length-1),y:32+(i+.5)*148/count})));
    for(let l=1;l<layers.length;l++)for(let j=0;j<layers[l];j++)for(let i=0;i<layers[l-1];i++){
      const a=positions[l-1][i],b=positions[l][j],weight=network.weights[l-1][j][i];
      const line=svg('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke:weight>=0?'#9d82bd':'#7f9bce','stroke-width':.5+Math.min(3,Math.abs(weight)),opacity:.5},root);
      svg('title',{},line,`权重 ${weight.toFixed(3)}`);
    }
    positions.forEach((layer,l)=>{
      layer.forEach((pos,i)=>{const circle=svg('circle',{cx:pos.x,cy:pos.y,r:layers[l]>6?9:12,fill:l===0?'#eef0fa':l===layers.length-1?'#f5e8f0':'#f2eafa',stroke:l===0?'#8497ca':l===layers.length-1?'#ca8da8':'#a783be','stroke-width':2},root);svg('title',{},circle,l===0?`输入 ${i+1}`:`偏置 ${network.biases[l-1][i].toFixed(3)}`);});
      svg('text',{x:layer[0].x,y:211,'text-anchor':'middle',fill:'#947ca3','font-size':12},root,l===0?'输入层':l===layers.length-1?'输出层':`隐藏层 ${l}`);
    });
    $('npStructure').textContent=layers.join('–');
  }
  function render(){
    const last=history.at(-1);$('npLoss').textContent=last.loss.toFixed(4);$('npAccuracy').textContent=(last.accuracy*100).toFixed(1)+'%';$('npTestLoss').textContent=last.testLoss.toFixed(4);$('npTestAccuracy').textContent=(last.testAccuracy*100).toFixed(1)+'%';
    $('npEpochLabel').textContent=`第 ${network.epoch} / ${$('npEpochs').value} 轮`;
    $('npDataCount').textContent=`训练 ${points.train.length} 点 · 测试 ${points.test.length} 点`;
    $('npPlot').setAttribute('aria-label',`分类边界，第 ${network.epoch} 轮，测试准确率 ${(last.testAccuracy*100).toFixed(1)}%`);
    plot();chart();networkView();
  }
  function step(){const config=settings();network.train(points.train,config.rate,config.batch);const row=measure();if(!Number.isFinite(row.loss)||!Number.isFinite(row.testLoss))throw new Error('训练数值不稳定，请降低学习率后重新开始。');history.push(row);}
  function loop(){
    if(!running||!active)return;
    try{const limit=settings().epochs;for(let i=0;i<3&&network.epoch<limit;i++)step();render();if(network.epoch>=limit)stop('训练完成，可增加轮数后继续');else timer=setTimeout(loop,24);}
    catch(error){stop(error.message);}
  }
  function start(){
    if(!active||!ready)return;if(running){stop('已暂停，可继续训练');return;}
    if(network.epoch>=settings().epochs){$('npStatus').textContent='已完成设定轮数，可增加轮数继续或重新开始。';return;}
    running=true;$('npStatus').textContent='正在学习';controls();loop();
  }
  fields.filter(id=>id!=='npEpochs').forEach(id=>$(id).addEventListener('change',reset));
  $('npEpochs').addEventListener('change',()=>{stop();try{settings();if(!ready)reset();else{$('npStatus').textContent='轮数已更新，保留当前训练状态';render();controls();}}catch(error){ready=false;controls();$('npStatus').textContent=error.message;}});
  $('npTrain').addEventListener('click',start);
  $('npStep').addEventListener('click',()=>{if(!active||!ready||running)return;try{if(network.epoch<settings().epochs){step();render();$('npStatus').textContent='已训练一轮';controls();}}catch(error){stop(error.message);}});
  $('npReset').addEventListener('click',reset);$('npResample').addEventListener('click',()=>{seed++;reset();});
  $('npPlot').addEventListener('pointermove',event=>{if(!network)return;const rect=$('npPlot').getBoundingClientRect();if(!rect.width||!rect.height)return;const x=clamp((event.clientX-rect.left)/rect.width*2-1,-1,1),y=clamp(1-(event.clientY-rect.top)/rect.height*2,-1,1),p=network.predict(x,y);$('npPlotNote').textContent=`坐标 (${x.toFixed(2)}, ${y.toFixed(2)})：预测类别 ${p>=.5?'A':'B'}，类别 A 概率 ${(p*100).toFixed(1)}%（模型概率，未经校准）。`;});
  $('npPlot').addEventListener('pointerleave',()=>{$('npPlotNote').textContent='实心点用于训练，空心点仅用于测试。测试数据不参与权重更新。';});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop('页面已隐藏，训练暂停');});
  window.addEventListener('pagehide',()=>{active=false;stop();});
  window.NeuralPlayground={activate(){active=true;if(!network)reset();else controls();},deactivate(){active=false;stop('已暂停，返回后可继续');}};
})();
