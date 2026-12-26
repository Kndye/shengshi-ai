/* Project-authored, tiny sigmoid autoencoder for the 3-by-5 LED lesson. */
((root)=>{
  'use strict';
  const fallback=[
    ['111','101','101','101','111'],['010','010','010','010','010'],
    ['111','001','111','100','111'],['111','001','111','001','111'],
    ['101','101','111','001','001'],['111','100','111','001','111'],
    ['111','100','111','101','111'],['111','001','001','001','001'],
    ['111','101','111','101','111'],['111','101','111','001','111']
  ].map(rows=>rows.join('').split('').map(Number));
  const templates=root.LedCore?.templates||fallback;
  const sigmoid=z=>z>=0?1/(1+Math.exp(-z)):Math.exp(z)/(1+Math.exp(z));
  const random=seed=>{let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};};
  const matrix=(rows,cols,fn)=>Array.from({length:rows},()=>Array.from({length:cols},fn));
  function cloneRows(){return templates.map((input,label)=>({input:input.slice(),label}));}
  const distance=(a,b)=>a.reduce((n,v,i)=>n+Number(v!==b[i]),0);
  function ambiguity(input,label){
    const ds=templates.map(t=>distance(t,input)),minimum=Math.min(...ds),nearest=ds.flatMap((d,i)=>d===minimum?[i]:[]);
    return minimum===0&&nearest[0]!==label?`这个图案已经与标准数字${nearest[0]}相同。网络无法知道你原本想画${label}。`:nearest.length>1?`这个图案与${nearest.join('、')}同样接近，原意并不唯一。`:nearest[0]!==label?`这个图案更接近标准数字${nearest[0]}，不能保证还原成${label}。`:'';
  }
  function data(mode='clean'){
    if(!['clean','denoise'].includes(mode))throw Error('样本方案无效');
    const clean=cloneRows().map(p=>({...p,target:p.input.slice()})),train=clean.slice(),test=[],seen=new Set(clean.map(p=>p.input.join('')));
    for(let label=0;label<10;label++){
      const variants=[];
      for(let bit=0;bit<15;bit++){
        const input=templates[label].slice();input[bit]=1-input[bit];const key=input.join('');
        if(ambiguity(input,label)||seen.has(key))continue;
        seen.add(key);variants.push({input,target:templates[label].slice(),label,bit});
      }
      variants.forEach((p,i)=>{if(i%3===0)test.push(p);else if(mode==='denoise')train.push(p);});
    }
    return {train,test,clean,mode};
  }
  const targetOf=p=>p.target||p.input;
  function repairStats(input,target,output){
    const predicted=output.map(v=>Number(v>=.5));let before=0,after=0,fixed=0,introduced=0;
    for(let i=0;i<target.length;i++){
      const wasWrong=input[i]!==target[i],isWrong=predicted[i]!==target[i];
      before+=Number(wasWrong);after+=Number(isWrong);fixed+=Number(wasWrong&&!isWrong);introduced+=Number(!wasWrong&&isWrong);
    }
    return {before,after,fixed,introduced,change:after<before?'improved':after>before?'worsened':'unchanged'};
  }
  function interpolate(a,b,t){if(a.length!==b.length||!Number.isFinite(t)||t<0||t>1)throw Error('插值参数无效');return a.map((v,i)=>(1-t)*v+t*b[i]);}
  function mse(a,b){return a.reduce((sum,v,i)=>sum+(v-b[i])**2,0)/a.length;}
  class Network{
    constructor({hidden=8,latent=2,seed=42}={}){
      if(!Number.isInteger(hidden)||hidden<2||hidden>16||![1,2,4,8].includes(latent))throw Error('自编码器结构无效');
      this.input=15;this.hidden=hidden;this.latent=latent;this.epoch=0;this.updates=0;this.rng=random(seed+731);
      const rng=random(seed),normal=()=>Math.sqrt(-2*Math.log(Math.max(rng(),1e-9)))*Math.cos(2*Math.PI*rng());
      const sizes=[15,hidden,latent,hidden,15];
      this.weights=sizes.slice(1).map((size,l)=>matrix(size,sizes[l],()=>normal()*Math.sqrt(2/(size+sizes[l]))));
      this.biases=[Array(hidden).fill(0),Array(latent).fill(0),Array(hidden).fill(0),Array(15).fill(0)];
      this.mw=this.weights.map(l=>l.map(row=>row.map(()=>0)));this.vw=this.weights.map(l=>l.map(row=>row.map(()=>0)));
      this.mb=this.biases.map(row=>row.map(()=>0));this.vb=this.biases.map(row=>row.map(()=>0));
    }
    forward(input,target=input){
      if(!Array.isArray(input)||input.length!==15||!input.every(v=>v===0||v===1))throw Error('输入应为15个0或1');
      if(!Array.isArray(target)||target.length!==15||!target.every(v=>v===0||v===1))throw Error('目标应为15个0或1');
      const values=[input.slice()],zs=[];let a=input;
      for(let l=0;l<this.weights.length;l++){
        const z=this.weights[l].map((row,j)=>row.reduce((s,w,i)=>s+w*a[i],this.biases[l][j]));
        zs.push(z);a=z.map(sigmoid);values.push(a);
      }
      return {values,zs,latent:values[2].slice(),output:a.slice(),loss:mse(a,target)};
    }
    decode(latent){
      if(!Array.isArray(latent)||latent.length!==this.latent||!latent.every(v=>Number.isFinite(v)&&v>=0&&v<=1))throw Error('瓶颈数值无效');
      let a=latent.slice();for(let l=2;l<4;l++)a=this.weights[l].map((row,j)=>sigmoid(row.reduce((s,w,i)=>s+w*a[i],this.biases[l][j])));return a;
    }
    parameters(){return this.weights.reduce((n,l)=>n+l.reduce((s,r)=>s+r.length,0),0)+this.biases.reduce((n,r)=>n+r.length,0);}
    gradients(rows){
      if(!rows.length)throw Error('缺少训练样本');
      const weights=this.weights.map(layer=>layer.map(row=>row.map(()=>0))),biases=this.biases.map(row=>row.map(()=>0));
      for(const sample of rows){
        const target=targetOf(sample),f=this.forward(sample.input,target);let delta=f.values[4].map((a,i)=>2*(a-target[i])/15*a*(1-a));
        for(let l=3;l>=0;l--){
          const source=f.values[l];
          for(let j=0;j<delta.length;j++){biases[l][j]+=delta[j]/rows.length;for(let i=0;i<source.length;i++)weights[l][j][i]+=delta[j]*source[i]/rows.length;}
          if(l>0){const next=Array(f.values[l].length).fill(0);for(let i=0;i<next.length;i++)for(let j=0;j<delta.length;j++)next[i]+=this.weights[l][j][i]*delta[j];delta=next.map((d,i)=>d*f.values[l][i]*(1-f.values[l][i]));}
        }
      }return {weights,biases};
    }
    train(rows,rate=.08,batch=10){
      if(!rows.length||!Number.isFinite(rate)||rate<=0||rate>1||!Number.isInteger(batch)||batch<1)throw Error('训练参数无效');
      const shuffled=rows.slice();for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(this.rng()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}
      for(let start=0;start<shuffled.length;start+=batch){
        const g=this.gradients(shuffled.slice(start,start+batch));this.updates++;const b1=1-Math.pow(.9,this.updates),b2=1-Math.pow(.999,this.updates);
        const update=(v,d,m,s)=>{d=Math.max(-5,Math.min(5,d));const nm=.9*m+.1*d,ns=.999*s+.001*d*d;return[v-rate*(nm/b1)/(Math.sqrt(ns/b2)+1e-8),nm,ns];};
        for(let l=0;l<4;l++)for(let j=0;j<this.weights[l].length;j++){
          [this.biases[l][j],this.mb[l][j],this.vb[l][j]]=update(this.biases[l][j],g.biases[l][j],this.mb[l][j],this.vb[l][j]);
          for(let i=0;i<this.weights[l][j].length;i++)[this.weights[l][j][i],this.mw[l][j][i],this.vw[l][j][i]]=update(this.weights[l][j][i],g.weights[l][j][i],this.mw[l][j][i],this.vw[l][j][i]);
        }
      }this.epoch++;
    }
    metrics(rows){
      let loss=0,correct=0,exact=0,improved=0,unchanged=0,worsened=0,fixed=0,introduced=0;const wrong=[];
      for(const p of rows){
        const target=targetOf(p),f=this.forward(p.input,target),r=repairStats(p.input,target,f.output),matches=15-r.after;
        loss+=f.loss;correct+=matches;exact+=Number(matches===15);improved+=Number(r.change==='improved');unchanged+=Number(r.change==='unchanged');worsened+=Number(r.change==='worsened');fixed+=r.fixed;introduced+=r.introduced;
        if(matches<15)wrong.push({label:p.label,input:p.input.slice(),target:target.slice(),output:f.output.slice(),matches});
      }
      return {loss:rows.length?loss/rows.length:0,accuracy:rows.length?correct/(rows.length*15):0,exact,count:rows.length,wrong,improved,unchanged,worsened,fixed,introduced};
    }
  }
  const api={templates,cloneRows,data,distance,ambiguity,repairStats,interpolate,Network,mse,sigmoid,random};if(typeof module==='object'&&module.exports)module.exports=api;else root.AutoencoderCore=api;
})(typeof window==='object'?window:globalThis);
