'use strict';
// Small, deterministic two-class MLP. No remote runtime or pretrained weights.
((root) => {
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  function random(seed){let s=Number(seed)>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
  const sigmoid=z=>z>=0?1/(1+Math.exp(-z)):Math.exp(z)/(1+Math.exp(z));
  const activations={tanh:{fn:Math.tanh,der:(z,a)=>1-a*a},relu:{fn:z=>Math.max(0,z),der:z=>z>0?1:0},sigmoid:{fn:sigmoid,der:(z,a)=>a*(1-a)}};
  function dataset(kind,seed=42,noise=0){
    if(!['xor','circle','spiral','clusters'].includes(kind))throw new Error('请选择有效的数据集。');
    if(!Number.isFinite(noise)||noise<0||noise>.3)throw new Error('噪声比例无效。');
    const rng=random(seed),normal=()=>Math.sqrt(-2*Math.log(Math.max(rng(),1e-9)))*Math.cos(2*Math.PI*rng()),groups=[[],[]];
    for(let label=0;label<2;label++)for(let i=0;i<100;i++){
      let x,y;
      if(kind==='xor'){x=(i%2?1:-1)*(.12+rng()*.78);y=(i%2?1:-1)*(label?1:-1)*(.12+rng()*.78);}
      else if(kind==='circle'){const radius=label?(.08+Math.sqrt(rng())*.32):(.64+rng()*.27),angle=rng()*Math.PI*2;x=radius*Math.cos(angle);y=radius*Math.sin(angle);}
      else if(kind==='clusters'){x=(label?.48:-.48)+normal()*.15;y=(label?.4:-.4)+normal()*.15;}
      else{const radius=.1+i/100*.78,angle=radius*7+label*Math.PI;x=radius*Math.cos(angle);y=radius*Math.sin(angle);}
      groups[label].push({x:clamp(x+normal()*noise,-1,1),y:clamp(y+normal()*noise,-1,1),label});
    }
    const shuffle=list=>{for(let i=list.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[list[i],list[j]]=[list[j],list[i]];}return list;};
    for(const group of groups)shuffle(group);
    return {train:shuffle(groups.flatMap(g=>g.slice(0,70))),test:shuffle(groups.flatMap(g=>g.slice(70))),all:groups.flat()};
  }
  class Network{
    constructor({hidden=[4,4],activation='tanh',seed=42}={}){
      if(!Array.isArray(hidden)||hidden.length>3||hidden.some(n=>!Number.isInteger(n)||n<1||n>8)||!activations[activation])throw new Error('网络结构无效。');
      this.layers=[2,...hidden,1];this.activation=activation;this.epoch=0;this.updates=0;this.rng=random(seed+217);
      const rng=random(seed),normal=()=>Math.sqrt(-2*Math.log(Math.max(rng(),1e-9)))*Math.cos(2*Math.PI*rng());
      this.weights=this.layers.slice(1).map((size,l)=>Array.from({length:size},()=>Array.from({length:this.layers[l]},()=>normal()*Math.sqrt(2/(this.layers[l]+size)))));
      this.biases=this.layers.slice(1).map(size=>Array(size).fill(0));
      const zeros=()=>this.weights.map(layer=>layer.map(row=>row.map(()=>0)));
      this.mw=zeros();this.vw=zeros();this.mb=this.biases.map(row=>row.map(()=>0));this.vb=this.biases.map(row=>row.map(()=>0));
    }
    forward(input){
      const values=[input.slice()],zs=[];let a=input;
      for(let l=0;l<this.weights.length;l++){
        const z=this.weights[l].map((row,j)=>row.reduce((sum,w,i)=>sum+w*a[i],this.biases[l][j]));
        zs.push(z);a=z.map(l===this.weights.length-1?sigmoid:activations[this.activation].fn);values.push(a);
      }return {values,zs,probability:a[0]};
    }
    predict(x,y){return this.forward([x,y]).probability;}
    metrics(rows){
      let loss=0,correct=0;
      for(const p of rows){const {probability, zs}=this.forward([p.x,p.y]),z=zs.at(-1)[0];loss+=Math.max(z,0)-z*p.label+Math.log1p(Math.exp(-Math.abs(z)));if((probability>=.5?1:0)===p.label)correct++;}
      return {loss:loss/rows.length,accuracy:correct/rows.length};
    }
    gradients(rows){
      const weights=this.weights.map(layer=>layer.map(row=>row.map(()=>0))),biases=this.biases.map(row=>row.map(()=>0));
      for(const p of rows){
        const {values,zs,probability}=this.forward([p.x,p.y]);let delta=[probability-p.label];
        for(let l=this.weights.length-1;l>=0;l--){
          for(let j=0;j<this.weights[l].length;j++){biases[l][j]+=delta[j]/rows.length;for(let i=0;i<this.weights[l][j].length;i++)weights[l][j][i]+=delta[j]*values[l][i]/rows.length;}
          if(l>0)delta=values[l].map((a,i)=>this.weights[l].reduce((sum,row,j)=>sum+row[i]*delta[j],0)*activations[this.activation].der(zs[l-1][i],a));
        }
      }return {weights,biases};
    }
    train(rows,learningRate=.03,batchSize=16){
      if(!rows.length||!Number.isFinite(learningRate)||learningRate<=0||learningRate>1||!Number.isInteger(batchSize)||batchSize<1)throw new Error('训练参数无效。');
      const shuffled=rows.slice();for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(this.rng()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}
      for(let start=0;start<shuffled.length;start+=batchSize){
        const g=this.gradients(shuffled.slice(start,start+batchSize));this.updates++;
        const b1=1-Math.pow(.9,this.updates),b2=1-Math.pow(.999,this.updates);
        const update=(value,gradient,m,v)=>{const d=clamp(gradient,-5,5),nextM=.9*m+.1*d,nextV=.999*v+.001*d*d;return [value-learningRate*(nextM/b1)/(Math.sqrt(nextV/b2)+1e-8),nextM,nextV];};
        for(let l=0;l<this.weights.length;l++)for(let j=0;j<this.weights[l].length;j++){
          [this.biases[l][j],this.mb[l][j],this.vb[l][j]]=update(this.biases[l][j],g.biases[l][j],this.mb[l][j],this.vb[l][j]);
          for(let i=0;i<this.weights[l][j].length;i++)[this.weights[l][j][i],this.mw[l][j][i],this.vw[l][j][i]]=update(this.weights[l][j][i],g.weights[l][j][i],this.mw[l][j][i],this.vw[l][j][i]);
        }
      }this.epoch++;
    }
  }
  const api={Network,dataset,random};if(typeof module==='object'&&module.exports)module.exports=api;else root.NeuralCore=api;
})(typeof window==='object'?window:this);
