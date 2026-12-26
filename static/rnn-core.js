/* Project-authored command sequences and a vanilla tanh RNN with full BPTT. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RNNCore=api;})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  const commands=['送到左站','送到右站','等待新消息'],labels=['左边','右边'];
  function random(seed){let state=seed>>>0;const next=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return(state+.5)/4294967296;};next.getState=()=>state;next.setState=n=>{state=n>>>0;};return next;}
  function sequence(tokens){if(!Array.isArray(tokens)||tokens.length<1||tokens.length>32||tokens.some(t=>![0,1,2].includes(t)))throw Error('指令需要1～32步，只能使用送到左站、送到右站、等待新消息。');}
  function targets(tokens){sequence(tokens);let direction=null;return tokens.map(t=>{if(t!==2)direction=t;return direction;});}
  const trailing=tokens=>{let count=0;for(let i=tokens.length-1;i>=0&&tokens[i]===2;i--)count++;return count;};
  function data(){
    const rng=random(2819),seen=new Set(),train=[],check=[],long=[];
    function pairs(out,count,extended){while(out.length<count){const len=extended?4+Math.floor(rng()*4):3+Math.floor(rng()*6),tokens=[Math.floor(rng()*2)];for(let i=1;i<len;i++)tokens.push(rng()<.5?2:Math.floor(rng()*2));if(extended){if(tokens.at(-1)===2)tokens[tokens.length-1]=tokens[0];tokens.push(...Array(6+Math.floor(rng()*9)).fill(2));}else if(trailing(tokens)>3)continue;const flipped=tokens.map(t=>t===2?2:1-t),key=tokens.join(''),other=flipped.join('');if(seen.has(key)||seen.has(other))continue;seen.add(key);seen.add(other);for(const s of [tokens,flipped])out.push({tokens:s,targets:targets(s)});}}
    pairs(train,128,false);pairs(check,48,false);pairs(long,48,true);return{train,check,long};
  }
  const softmax=z=>{const max=Math.max(...z),values=z.map(x=>Math.exp(x-max)),sum=values.reduce((a,b)=>a+b,0);return values.map(v=>v/sum);};
  class Network{
    constructor({hidden=4,seed=73}={}){
      if(![2,4,8].includes(hidden))throw Error('隐藏神经元请选择2、4或8个。');this.hidden=hidden;this.epoch=0;this.updates=0;this.rng=random(seed+19);
      const r=random(seed),normal=()=>Math.sqrt(-2*Math.log(r()))*Math.cos(2*Math.PI*r());
      this.weights=Array.from({length:hidden*(hidden+6)+2},(_,i)=>i<hidden*3?normal()*.5:i<hidden*(hidden+3)?normal()*.35:i<hidden*(hidden+4)?0:i<hidden*(hidden+6)?normal()*.45:0);
      this.m=this.weights.map(()=>0);this.v=this.weights.map(()=>0);
    }
    get parameterCount(){return this.weights.length;}
    get offsets(){const n=this.hidden;return{input:0,recurrent:n*3,bias:n*(3+n),output:n*(4+n),outBias:n*(6+n)};}
    step(token,previous=Array(this.hidden).fill(0)){
      if(![0,1,2].includes(token)||previous.length!==this.hidden||previous.some(v=>!Number.isFinite(v)))throw Error('当前指令或记忆状态无效。');
      const n=this.hidden,o=this.offsets,x=[0,0,0];x[token]=1;
      const input=Array.from({length:n},(_,j)=>this.weights[j*3+token]),memory=Array.from({length:n},(_,j)=>previous.reduce((s,v,i)=>s+this.weights[o.recurrent+j*n+i]*v,0)),bias=this.weights.slice(o.bias,o.bias+n),z=input.map((v,j)=>v+memory[j]+bias[j]),h=z.map(v=>Math.tanh(v)),logits=Array.from({length:2},(_,k)=>h.reduce((s,v,j)=>s+this.weights[o.output+k*n+j]*v,this.weights[o.outBias+k])),probabilities=softmax(logits);
      return{token,x,previous:previous.slice(),input,memory,bias,z,h,logits,probabilities,predicted:probabilities[0]>=probabilities[1]?0:1};
    }
    forward(tokens,{resetEach=false}={}){sequence(tokens);let h=Array(this.hidden).fill(0);return tokens.map(token=>{const f=this.step(token,resetEach?Array(this.hidden).fill(0):h);h=f.h;return f;});}
    metrics(rows){let loss=0,steps=0,correct=0,stepCorrect=0;for(const row of rows){const output=this.forward(row.tokens),truth=targets(row.tokens);for(let t=0;t<output.length;t++){if(truth[t]===null)continue;const z=output[t].logits,max=Math.max(...z);loss+=max+Math.log(z.reduce((s,v)=>s+Math.exp(v-max),0))-z[truth[t]];steps++;stepCorrect+=Number(output[t].predicted===truth[t]);}correct+=Number(output.at(-1).predicted===truth.at(-1));}return{count:rows.length,steps,loss:steps?loss/steps:0,accuracy:rows.length?correct/rows.length:0,stepAccuracy:steps?stepCorrect/steps:0};}
    gradients(rows){
      if(!rows.length)throw Error('缺少训练序列。');const n=this.hidden,o=this.offsets,g=this.weights.map(()=>0),total=rows.reduce((s,row)=>s+targets(row.tokens).filter(v=>v!==null).length,0);if(!total)throw Error('训练序列需要方向指令。');
      for(const row of rows){const f=this.forward(row.tokens),truth=targets(row.tokens);let back=Array(n).fill(0);for(let t=f.length-1;t>=0;t--){const s=f[t],dy=s.probabilities.map((p,k)=>truth[t]===null?0:(p-Number(k===truth[t]))/total),dh=back.slice();for(let k=0;k<2;k++){g[o.outBias+k]+=dy[k];for(let j=0;j<n;j++){g[o.output+k*n+j]+=dy[k]*s.h[j];dh[j]+=this.weights[o.output+k*n+j]*dy[k];}}const dz=dh.map((v,j)=>v*(1-s.h[j]*s.h[j]));back=Array(n).fill(0);for(let j=0;j<n;j++){g[j*3+s.token]+=dz[j];g[o.bias+j]+=dz[j];for(let i=0;i<n;i++){g[o.recurrent+j*n+i]+=dz[j]*s.previous[i];back[i]+=this.weights[o.recurrent+j*n+i]*dz[j];}}}}
      return g;
    }
    train(rows,rate=.015,batch=8){
      if(!Number.isFinite(rate)||rate<=0||rate>.1||!Number.isInteger(batch)||batch<1)throw Error('训练参数无效。');const order=rows.slice();if(!order.length)throw Error('缺少训练序列。');for(let i=order.length-1;i>0;i--){const j=Math.floor(this.rng()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
      for(let start=0;start<order.length;start+=batch){const gradient=this.gradients(order.slice(start,start+batch)),norm=Math.sqrt(gradient.reduce((s,v)=>s+v*v,0)),scale=norm>5?5/norm:1;this.updates++;const b1=1-.9**this.updates,b2=1-.999**this.updates;for(let i=0;i<gradient.length;i++){const d=gradient[i]*scale;this.m[i]=.9*this.m[i]+.1*d;this.v[i]=.999*this.v[i]+.001*d*d;this.weights[i]-=rate*(this.m[i]/b1)/(Math.sqrt(this.v[i]/b2)+1e-8);}}this.epoch++;
    }
    snapshot(){return{hidden:this.hidden,epoch:this.epoch,updates:this.updates,weights:this.weights.slice(),m:this.m.slice(),v:this.v.slice(),randomState:this.rng.getState()};}
    static restore(saved){const n=new Network({hidden:saved.hidden});if(!Array.isArray(saved.weights)||saved.weights.length!==n.parameterCount||saved.weights.some(v=>!Number.isFinite(v))||!Number.isInteger(saved.epoch)||saved.epoch<0)throw Error('模型记录无效。');n.weights=saved.weights.slice();n.epoch=saved.epoch;if(saved.m&&saved.v){n.m=saved.m.slice();n.v=saved.v.slice();n.updates=saved.updates;n.rng.setState(saved.randomState);}return n;}
  }
  function teachingModel(){const n=new Network();n.weights=[2.7965793148040317,-2.007066727731366,.3647496010816109,-2.0627405691767655,1.8294844847216132,-.122983694362613,-1.0490322444722335,.7114166191274753,-.23958849393229106,.39369611353495476,-1.019367240856654,-.40425398859918465,.8678895517859632,-1.0287429682730065,.555179575604633,-.2394317921779665,-.9746249750329051,.18962870102980622,-.07546144643997217,.030213945974409857,-.3772075344184443,.029122053913984765,-.0727314743264783,-.3622275403727469,.3759040756644484,-.233293538365608,-.1795838224990728,-.4856665158021997,-.38062174505944624,.12509194434899037,.09387475571788541,.11049708984899403,1.6555865852165166,-3.124363042968413,-.986164580197343,.4166268306248495,-2.134207628049726,1.9067691320565727,.8892527472957986,-1.3066579032055623,.09623448769100768,-.09623448769100797];n.epoch=100;return n;}
  return{commands,labels,random,targets,trailing,data,Network,teachingModel};
});
