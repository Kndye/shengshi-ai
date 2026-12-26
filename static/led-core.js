/* Project-authored 3-by-5 digits and a small trainable multiclass MLP. */
((root)=>{
  'use strict';
  const templates=[
    ['111','101','101','101','111'],['010','010','010','010','010'],
    ['111','001','111','100','111'],['111','001','111','001','111'],
    ['101','101','111','001','001'],['111','100','111','001','111'],
    ['111','100','111','101','111'],['111','001','001','001','001'],
    ['111','101','111','101','111'],['111','101','111','001','111']
  ].map(rows=>rows.join('').split('').map(Number));
  const patternKey=x=>x.join('');
  const distance=(a,b)=>a.reduce((sum,v,i)=>sum+Number(v!==b[i]),0);
  const random=seed=>{let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};};
  function data(mode='standard'){
    if(!['standard','varied'].includes(mode))throw Error('请选择有效样本方案');
    const clean=templates.map((input,label)=>({input:input.slice(),label,source:'standard'})),train=clean.slice(),test=[],variants=[];
    const seen=new Set(clean.map(p=>patternKey(p.input)));
    // Hold out distinct bit patterns, never duplicate rows or label collisions.
    for(let label=0;label<10;label++){
      const candidates=[];
      for(let bit=0;bit<15;bit++){
        const input=templates[label].slice();input[bit]=1-input[bit];
        const ds=templates.map(t=>distance(t,input)),minimum=Math.min(...ds),nearest=ds.flatMap((d,i)=>d===minimum?[i]:[]),key=patternKey(input);
        if(minimum!==1||nearest.length!==1||nearest[0]!==label||seen.has(key))continue;
        seen.add(key);candidates.push({input,label,source:'variant',bit});
      }
      candidates.forEach((p,i)=>{if(i%3===0)test.push(p);else variants.push(p);});
    }
    if(mode==='varied')train.push(...variants);
    return {train,test,clean,variants,mode};
  }
  const sigmoid=z=>z>=0?1/(1+Math.exp(-z)):Math.exp(z)/(1+Math.exp(z));
  const acts={relu:{fn:z=>Math.max(0,z),der:(z)=>z>0?1:0},tanh:{fn:Math.tanh,der:(z,a)=>1-a*a},sigmoid:{fn:sigmoid,der:(z,a)=>a*(1-a)}};
  function softmax(logits){const max=Math.max(...logits),exps=logits.map(z=>Math.exp(z-max)),total=exps.reduce((a,b)=>a+b,0);return exps.map(v=>v/total);}
  class Network{
    constructor({hidden=8,activation='relu',seed=42}={}){
      if(!Number.isInteger(hidden)||hidden<1||hidden>16||!acts[activation])throw Error('网络设置无效');
      this.hidden=hidden;this.activation=activation;this.seed=seed;this.epoch=0;this.updates=0;this.rng=random(seed+101);
      const rng=random(seed),normal=()=>Math.sqrt(-2*Math.log(Math.max(rng(),1e-9)))*Math.cos(2*Math.PI*rng());
      this.weights=[Array.from({length:hidden},()=>Array.from({length:15},()=>normal()*Math.sqrt(2/(15+hidden)))),Array.from({length:10},()=>Array.from({length:hidden},()=>normal()*Math.sqrt(2/(hidden+10))))];
      this.biases=[Array(hidden).fill(0),Array(10).fill(0)];
      this.mw=this.weights.map(l=>l.map(row=>row.map(()=>0)));this.vw=this.weights.map(l=>l.map(row=>row.map(()=>0)));this.mb=this.biases.map(row=>row.map(()=>0));this.vb=this.biases.map(row=>row.map(()=>0));
    }
    forward(input){
      if(input.length!==15||!input.every(v=>v===0||v===1))throw Error('输入应为15个0或1');
      const z=this.weights[0].map((w,j)=>w.reduce((s,v,i)=>s+v*input[i],this.biases[0][j])),hidden=z.map(acts[this.activation].fn),logits=this.weights[1].map((w,j)=>w.reduce((s,v,i)=>s+v*hidden[i],this.biases[1][j])),probabilities=softmax(logits);
      return {z,hidden,logits,probabilities,predicted:probabilities.indexOf(Math.max(...probabilities))};
    }
    gradients(rows){
      if(!rows.length)throw Error('缺少训练样本');
      const weights=this.weights.map(l=>l.map(row=>row.map(()=>0))),biases=this.biases.map(row=>row.map(()=>0));
      for(const p of rows){
        const f=this.forward(p.input),d=f.probabilities.map((v,i)=>v-Number(i===p.label)),dh=f.hidden.map((a,i)=>this.weights[1].reduce((s,w,j)=>s+w[i]*d[j],0)*acts[this.activation].der(f.z[i],a));
        for(let l=0;l<2;l++){
          const delta=l===0?dh:d,input=l===0?p.input:f.hidden;
          for(let j=0;j<delta.length;j++){biases[l][j]+=delta[j]/rows.length;for(let i=0;i<input.length;i++)weights[l][j][i]+=delta[j]*input[i]/rows.length;}
        }
      }return {weights,biases};
    }
    train(rows,rate=.03,batch=8){
      if(!rows.length||!Number.isFinite(rate)||rate<=0||rate>1||!Number.isInteger(batch)||batch<1)throw Error('训练参数无效');
      const shuffled=rows.slice();for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(this.rng()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}
      for(let start=0;start<shuffled.length;start+=batch){
        const g=this.gradients(shuffled.slice(start,start+batch));this.updates++;
        const b1=1-Math.pow(.9,this.updates),b2=1-Math.pow(.999,this.updates);
        const update=(v,d,m,s)=>{d=Math.max(-5,Math.min(5,d));const nm=.9*m+.1*d,ns=.999*s+.001*d*d;return[v-rate*(nm/b1)/(Math.sqrt(ns/b2)+1e-8),nm,ns];};
        for(let l=0;l<2;l++)for(let j=0;j<this.weights[l].length;j++){
          [this.biases[l][j],this.mb[l][j],this.vb[l][j]]=update(this.biases[l][j],g.biases[l][j],this.mb[l][j],this.vb[l][j]);
          for(let i=0;i<this.weights[l][j].length;i++)[this.weights[l][j][i],this.mw[l][j][i],this.vw[l][j][i]]=update(this.weights[l][j][i],g.weights[l][j][i],this.mw[l][j][i],this.vw[l][j][i]);
        }
      }this.epoch++;
    }
    metrics(rows){
      let loss=0,correct=0;const matrix=Array.from({length:10},()=>Array(10).fill(0)),errors=[];
      for(const p of rows){const f=this.forward(p.input),max=Math.max(...f.logits);loss+=max+Math.log(f.logits.reduce((s,z)=>s+Math.exp(z-max),0))-f.logits[p.label];matrix[p.label][f.predicted]++;if(f.predicted===p.label)correct++;else errors.push({input:p.input.slice(),label:p.label,predicted:f.predicted,score:f.probabilities[f.predicted]});}
      return {loss:rows.length?loss/rows.length:0,accuracy:rows.length?correct/rows.length:0,count:rows.length,matrix,errors};
    }
  }
  const api={templates,data,Network,distance,softmax,random};if(typeof module==='object'&&module.exports)module.exports=api;else root.LedCore=api;
})(typeof window==='object'?window:globalThis);
