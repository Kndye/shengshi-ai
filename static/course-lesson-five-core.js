/* The lesson runs entirely locally, using the same MSE and gradient as the linear experiment. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./linear-core.js'));else root.CourseFiveCore=factory(root.LinearCore);})(typeof window==='object'?window:globalThis,function(C){
  'use strict';
  const rates=[.001,.01,.03,.12,.05,.2,1.2],targets=[10,30,50,100,300];
  const train=[1.2,2.7,5.4,6.8,9.3,10.7].map((y,x)=>({x,y}));
  const test=[{x:.5,y:2.2},{x:1.5,y:3.7},{x:2.5,y:6.3},{x:3.5,y:7.8},{x:4.5,y:10.1},{x:6,y:12.8},{x:8,y:16.7}];
  const bounds={wMin:0,wMax:4,bMin:-2,bMax:4};
  const copy=v=>JSON.parse(JSON.stringify(v));
  const metrics=(model,points=train)=>C.metrics(model,points);
  const point=(model,round,rate=0)=>({...model,round,rate,loss:metrics(model).mse});
  const validModel=m=>m&&Number.isFinite(m.w)&&Number.isFinite(m.b)&&Math.abs(m.w)<1e6&&Math.abs(m.b)<1e6;
  const same=(a,b)=>Math.abs(a.w-b.w)<1e-10&&Math.abs(a.b-b.b)<1e-10;
  const repairSpecs={offset:{title:'开始位置猜错了',key:'b',model:{w:2,b:-1.5},answer:'b'},speed:{title:'每秒走多远猜错了',key:'w',model:{w:.8,b:1},answer:'w'}};
  const comparison={a:{w:1.6,b:1.2},b:{w:2,b:1}};
  const studies={b:{fixed:'w',fixedValue:2,start:{w:2,b:-1.5},rate:.2,rates:[.05,.2,1.2],delta:.4},w:{fixed:'b',fixedValue:1,start:{w:.8,b:1},rate:.05,rates:[.01,.05,.12],delta:.1}};
  const joint={start:{w:.8,b:-1.5},rate:.05,rates:[.01,.05,.12],target:100};
  const lesson=()=>({mission:{input:'',target:'',submitted:false},repairKey:'offset',repairs:{offset:{value:-1.5,diagnosis:'',unlocked:false,reason:'',submitted:false},speed:{value:.8,diagnosis:'',unlocked:false,reason:'',submitted:false}},
    lab:0,lossPick:'',lossRevealed:false,axis:'w',directionGuess:'',probes:{w:null,b:null},updateGuess:'',preview:null,evidence:null,quiz:null});
  function fresh(){return{schema:2,name:'',step:0,guess:'',guessReason:'',guessSaved:null,manual:{w:1,b:0},manualMoves:0,selected:2,
    start:{w:2,b:-1.5},model:{w:2,b:-1.5},trainAxis:'b',rate:.2,target:10,history:[point({w:2,b:-1.5},0)],attempts:[],lesson:lesson(),
    check:null,testSeen:false,predictionX:'6',prediction:null,notes:{pattern:'',loss:'',learning:'',limit:''}};}
  function step(model,rate,axis='both'){if(!validModel(model)||!rates.includes(rate)||!['both','w','b'].includes(axis))throw Error('请使用本课的有效参数。');
    const before={w:model.w,b:model.b},gradient=C.gradient(before,train),after={w:before.w-(axis==='b'?0:rate*gradient.w),b:before.b-(axis==='w'?0:rate*gradient.b)};
    return{before,after,gradient,rate,axis,lossBefore:metrics(before).mse,lossAfter:metrics(after).mse};}
  function reset(state,start=state.start){state.start={...start};state.model={...start};state.history=[point(start,0)];state.check=null;state.prediction=null;state.lesson.probes={w:null,b:null};state.lesson.preview=null;state.lesson.evidence=null;state.lesson.updateGuess='';}
  function advance(state){const result=step(state.model,state.rate,state.trainAxis);state.model=result.after;state.history.push({...point(state.model,state.history.length,state.rate),axis:state.trainAxis});state.check=null;state.prediction=null;return result;}
  function inspect(model){const all=metrics(model,test);return{...all,inside:metrics(model,test.filter(p=>p.x<=5)),outside:metrics(model,test.filter(p=>p.x>5))};}
  function surface(){return C.lossSurface(train,bounds,20);}
  function repairModel(key,value){const spec=repairSpecs[key];if(!spec||!Number.isFinite(value))throw Error('修正参数无效。');return{...spec.model,[spec.key]:value};}
  function neighborhood(model,key,delta=.1){if(!validModel(model)||!['w','b'].includes(key)||!Number.isFinite(delta)||delta<=0)throw Error('探测参数无效。');
    const low={...model,[key]:model[key]-delta},high={...model,[key]:model[key]+delta},gradient=C.gradient(model,train)[key];
    return{key,delta,low,high,model:{...model},lossLow:metrics(low).mse,loss:metrics(model).mse,lossHigh:metrics(high).mse,gradient,
      direction:Math.abs(gradient)<1e-8?'same':gradient<0?'up':'down'};}
  function lossCurve(model,axis='b'){
    if(!validModel(model)||!['w','b'].includes(axis))throw Error('曲线参数无效。');const min=axis==='b'?-3:-1,max=5;
    const vertices=Array.from({length:121},(_,i)=>{const value=min+(max-min)*i/120;return{value,loss:metrics({...model,[axis]:value}).mse};});
    const optimal=axis==='b'?train.reduce((s,p)=>s+p.y-model.w*p.x,0)/train.length:train.reduce((s,p)=>s+p.x*(p.y-model.b),0)/train.reduce((s,p)=>s+p.x*p.x,0);
    return{axis,min,max,vertices,optimal,maxLoss:Math.max(...vertices.map(p=>p.loss)),gradient:C.gradient(model,train)[axis]};
  }
  function quadratic(model,key){
    if(!validModel(model)||!['w','b'].includes(key))throw Error('研究参数无效。');
    const terms=train.map(p=>({q:key==='b'?1:p.x,r:(key==='b'?model.w*p.x:model.b)-p.y}));
    const a=terms.reduce((s,p)=>s+p.q*p.q,0)/train.length,b=terms.reduce((s,p)=>s+2*p.q*p.r,0)/train.length,c=terms.reduce((s,p)=>s+p.r*p.r,0)/train.length;
    return{a,b,c,terms,optimal:-b/(2*a),minimum:c-b*b/(4*a)};
  }
  function project(p,s,yaw=-.65,pitch=.6){const b=s.bounds,u=2*(p.w-b.wMin)/(b.wMax-b.wMin)-1,v=2*(p.b-b.bMin)/(b.bMax-b.bMin)-1,z=1.8*p.loss/s.maxLoss;
    const x=u*Math.cos(yaw)-v*Math.sin(yaw),depth=u*Math.sin(yaw)+v*Math.cos(yaw);
    return{x:280+145*x,y:270+100*(depth*Math.sin(pitch)-z*Math.cos(pitch)),depth:depth*Math.cos(pitch)+z*Math.sin(pitch)};}
  function restore(raw){
    const value=JSON.parse(raw);if(![1,2].includes(value.schema))throw Error('记录版本不适用。');const state=fresh();
    if(!validModel(value.start)||!validModel(value.model)||!validModel(value.manual)||!rates.includes(value.rate)||!targets.includes(value.target))throw Error('保存的模型参数无效。');
    if(!Array.isArray(value.history)||!value.history.length||value.history.length>301||!same(value.history[0],value.start))throw Error('保存的训练记录不完整。');
    let model={...value.start};const history=[point(model,0)];
    for(let i=1;i<value.history.length;i++){const p=value.history[i],axis=p.axis||'both';if(!rates.includes(p.rate))throw Error('保存的学习率无效。');model=step(model,p.rate,axis).after;if(!validModel(p)||!same(model,p)||p.round!==i)throw Error('训练过程与模型不一致。');history.push({...point(model,i,p.rate),axis});}
    if(!same(model,value.model)||value.manual.w< -1||value.manual.w>5||value.manual.b< -3||value.manual.b>5)throw Error('保存的模型不一致。');
    state.model=model;state.start={...value.start};state.manual={...value.manual};state.history=history;state.rate=value.rate;state.target=value.target;state.trainAxis=['w','b','both'].includes(value.trainAxis)?value.trainAxis:'both';
    const text=(v,n)=>typeof v==='string'?v.slice(0,n):'';
    state.name=text(value.name,60);state.guess=text(value.guess,30);state.guessReason=text(value.guessReason,1000);
    if(value.guessSaved&&Number.isFinite(value.guessSaved.value)&&value.guessSaved.value>=0&&value.guessSaved.value<=30)state.guessSaved={value:value.guessSaved.value,reason:text(value.guessSaved.reason,1000)};
    state.step=Number.isInteger(value.step)&&value.step>=0&&value.step<4?value.step:0;
    state.selected=Number.isInteger(value.selected)&&value.selected>=0&&value.selected<6?value.selected:2;
    state.manualMoves=Number.isInteger(value.manualMoves)?Math.max(0,value.manualMoves):0;
    for(const key of Object.keys(state.notes))state.notes[key]=text(value.notes?.[key],1000);
    state.testSeen=value.testSeen===true;state.predictionX=text(value.predictionX,10)||'6';
    if(value.check&&history.length>1&&same(value.check.model,model)&&value.check.round===history.length-1){state.check={model:{...model},round:history.length-1,trainLoss:metrics(model).mse,result:value.check.result?inspect(model):null};if(state.check.result)state.testSeen=true;}
    state.attempts=(Array.isArray(value.attempts)?value.attempts:[]).slice(-6).filter(a=>validModel(a.start)&&validModel(a.model)&&rates.includes(a.rate)&&Number.isInteger(a.round)&&a.round>0&&a.round<=300).map(a=>({axis:['w','b','both'].includes(a.axis)?a.axis:'both',start:{...a.start},model:{...a.model},rate:a.rate,round:a.round,loss:metrics(a.model).mse}));
    if(value.schema===2&&value.lesson){const x=value.lesson,l=state.lesson;
      l.mission={input:text(x.mission?.input,20),target:text(x.mission?.target,20),submitted:x.mission?.submitted===true&&x.mission.input==='time'&&x.mission.target==='position'};
      l.repairKey=x.repairKey==='speed'?'speed':'offset';
      for(const key of Object.keys(repairSpecs)){const r=x.repairs?.[key],spec=repairSpecs[key];if(!r)continue;const valid=Number.isFinite(r.value)&&r.value>=(spec.key==='w'?-1:-3)&&r.value<=5;
        l.repairs[key]={value:valid?r.value:spec.model[spec.key],diagnosis:text(r.diagnosis,10),unlocked:r.unlocked===true&&r.diagnosis===spec.answer,reason:text(r.reason,1000),submitted:false};
        const rr=l.repairs[key];rr.submitted=r.submitted===true&&rr.unlocked&&!!rr.reason.trim()&&metrics(repairModel(key,rr.value)).mse<metrics(spec.model).mse*.25;}
      l.lab=Number.isInteger(x.lab)&&x.lab>=0&&x.lab<4?x.lab:0;l.lossPick=['a','b'].includes(x.lossPick)?x.lossPick:'';l.lossRevealed=!!l.lossPick&&x.lossRevealed===true;
      l.axis=x.axis==='b'?'b':'w';l.directionGuess=['up','down','same'].includes(x.directionGuess)?x.directionGuess:'';l.updateGuess=['lower','higher','unsure'].includes(x.updateGuess)?x.updateGuess:'';
      for(const key of ['w','b']){const p=x.probes?.[key];if(p&&validModel(p.model)&&['up','down','same'].includes(p.guess))l.probes[key]={model:{...p.model},guess:p.guess};}
      if(x.preview&&same(x.preview.before||{},model)&&rates.includes(x.preview.rate)&&['lower','higher','unsure'].includes(x.preview.guess))l.preview={before:{...model},rate:x.preview.rate,guess:x.preview.guess};
      const e=x.evidence;if(e&&Number.isInteger(e.round)&&e.round>0&&history[e.round]&&rates.includes(history[e.round].rate))l.evidence={round:e.round,guess:['lower','higher','unsure'].includes(e.guess)?e.guess:'unsure'};
      if(Number.isInteger(x.quiz)&&x.quiz>=0&&x.quiz<3)l.quiz=x.quiz;
    }
    return state;
  }
  return{train:copy(train),test:copy(test),rates,targets,bounds,studies:copy(studies),joint:copy(joint),repairSpecs:copy(repairSpecs),comparison:copy(comparison),repairModel,quadratic,neighborhood,lossCurve,metrics,predict:C.predict,gradient:m=>C.gradient(m,train),step,point,same,fresh,reset,advance,inspect,surface,project,restore};
});
