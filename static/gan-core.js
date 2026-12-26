/* Tiny non-saturating GAN: independent neural networks, analytic gradients and Adam. */
(function(root,factory){
  'use strict';
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.GANCore=api;
})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const sigmoid=z=>z>=0?1/(1+Math.exp(-z)):Math.exp(z)/(1+Math.exp(z));
  const random=seed=>{let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};};
  const softplus=z=>Math.max(z,0)+Math.log1p(Math.exp(-Math.abs(z)));
  const average=a=>a.reduce((s,x)=>s+x,0)/a.length;
  function noise(count=12,seed=2026){
    if(!Number.isInteger(count)||count<1||count>128)throw Error('随机输入数量无效');
    const rng=random(seed);return Array.from({length:count},()=>[rng()*2-1,rng()*2-1]);
  }
  function dataset(kind='single'){
    if(!['single','bars','mixed','cross'].includes(kind))throw Error('样本库无效');
    const rows=[],add=(name,fn)=>rows.push({name,pixels:Array.from({length:25},(_,i)=>Number(fn(i%5,Math.floor(i/5))))});
    if(kind==='single')add('十字',(x,y)=>x===2||y===2);
    if(kind==='bars'){
      add('横线',(_,y)=>y===2);add('竖线',x=>x===2);
    }
    if(kind==='mixed')for(let p=1;p<=3;p++){
      add('横线 · 第'+(p+1)+'行',(_,y)=>y===p);add('竖线 · 第'+(p+1)+'列',x=>x===p);
    }
    if(kind==='cross'||kind==='mixed'){
      for(let p=1;p<=3;p++)add('十字 · 位置'+p,(x,y)=>x===p||y===2);
      add('空心框',(x,y)=>x===0||x===4||y===0||y===4);
    }
    return rows;
  }
  function zeros(net){return {weights:net.weights.map(l=>l.map(row=>row.map(()=>0))),biases:net.biases.map(l=>l.map(()=>0))};}
  class Network{
    constructor(input,hidden,output,seed=42){
      this.sizes=[input,hidden,output];const rng=random(seed),normal=()=>Math.sqrt(-2*Math.log(Math.max(rng(),1e-9)))*Math.cos(2*Math.PI*rng());
      this.weights=this.sizes.slice(1).map((size,l)=>Array.from({length:size},()=>Array.from({length:this.sizes[l]},()=>normal()*Math.sqrt(2/(this.sizes[l]+size)))));
      this.biases=this.sizes.slice(1).map(size=>Array(size).fill(0));this.updates=0;this.m=zeros(this);this.v=zeros(this);
    }
    forward(input){
      if(input.length!==this.sizes[0]||!input.every(Number.isFinite))throw Error('网络输入无效');
      const hiddenZ=this.weights[0].map((row,j)=>row.reduce((s,w,i)=>s+w*input[i],this.biases[0][j])),hidden=hiddenZ.map(Math.tanh);
      const z=this.weights[1].map((row,j)=>row.reduce((s,w,i)=>s+w*hidden[i],this.biases[1][j])),output=z.map(sigmoid);
      return {input:input.slice(),hidden,z,output};
    }
    // delta is d(loss)/d(output logits); propagate without changing any parameter.
    backward(f,delta,gradient){
      const dh=f.hidden.map((a,i)=>this.weights[1].reduce((s,row,j)=>s+row[i]*delta[j],0)*(1-a*a));
      if(gradient){
        for(let j=0;j<delta.length;j++){gradient.biases[1][j]+=delta[j];for(let i=0;i<f.hidden.length;i++)gradient.weights[1][j][i]+=delta[j]*f.hidden[i];}
        for(let j=0;j<dh.length;j++){gradient.biases[0][j]+=dh[j];for(let i=0;i<f.input.length;i++)gradient.weights[0][j][i]+=dh[j]*f.input[i];}
      }
      return f.input.map((_,i)=>this.weights[0].reduce((s,row,j)=>s+row[i]*dh[j],0));
    }
    apply(gradient,rate){
      this.updates++;const b1=1-.9**this.updates,b2=1-.999**this.updates;
      for(const key of ['weights','biases']){
        const visit=(values,grads,m,v)=>{
          for(let i=0;i<values.length;i++)if(Array.isArray(values[i]))visit(values[i],grads[i],m[i],v[i]);else{
            const d=clamp(grads[i],-5,5);m[i]=.9*m[i]+.1*d;v[i]=.999*v[i]+.001*d*d;values[i]-=rate*(m[i]/b1)/(Math.sqrt(v[i]/b2)+1e-8);
          }
        };visit(this[key],gradient[key],this.m[key],this.v[key]);
      }
    }
    parameters(){return this.weights.flat(2).length+this.biases.flat().length;}
  }
  class GAN{
    constructor({kind='single',seed=42}={}){
      this.kind=kind;this.seed=seed;this.data=dataset(kind);this.generator=new Network(2,16,25,seed);this.discriminator=new Network(25,16,1,seed+103);
      this.rng=random(seed+701);this.round=0;this.dUpdates=0;this.gUpdates=0;
    }
    generate(z){return this.generator.forward(z).output;}
    judge(x){return this.discriminator.forward(x).output[0];}
    freshNoise(count=24){return Array.from({length:count},()=>[this.rng()*2-1,this.rng()*2-1]);}
    discriminatorLoss(real,zs){
      return average(real.map(x=>softplus(-this.discriminator.forward(x).z[0]))) / 2 + average(zs.map(z=>softplus(this.discriminator.forward(this.generate(z)).z[0]))) / 2;
    }
    generatorLoss(zs){return average(zs.map(z=>softplus(-this.discriminator.forward(this.generate(z)).z[0])));}
    discriminatorGradients(real,zs){
      const g=zeros(this.discriminator);
      for(const x of real){const f=this.discriminator.forward(x);this.discriminator.backward(f,[(f.output[0]-1)/(2*real.length)],g);}
      for(const z of zs){const f=this.discriminator.forward(this.generate(z));this.discriminator.backward(f,[f.output[0]/(2*zs.length)],g);}
      return g;
    }
    generatorGradients(zs){
      const g=zeros(this.generator);
      for(const z of zs){
        const f=this.generator.forward(z),d=this.discriminator.forward(f.output);
        const dx=this.discriminator.backward(d,[(d.output[0]-1)/zs.length]);
        this.generator.backward(f,dx.map((v,i)=>v*f.output[i]*(1-f.output[i])),g);
      }return g;
    }
    trainD(rate=.01,batch=24){
      if(!Number.isFinite(rate)||rate<=0||rate>.1||!Number.isInteger(batch)||batch<1||batch>64)throw Error('训练参数无效');
      const real=Array.from({length:batch},()=>this.data[Math.floor(this.rng()*this.data.length)].pixels),zs=this.freshNoise(batch);
      this.discriminator.apply(this.discriminatorGradients(real,zs),rate);this.dUpdates++;
    }
    trainG(rate=.01,batch=24){
      if(!Number.isFinite(rate)||rate<=0||rate>.1||!Number.isInteger(batch)||batch<1||batch>64)throw Error('训练参数无效');
      const zs=this.freshNoise(batch);this.generator.apply(this.generatorGradients(zs),rate);this.gUpdates++;
    }
    trainRound({mode='both',dSteps=1,gSteps=2,dRate=.003,gRate=.003}={}){
      if(!['both','judge','generator'].includes(mode)||![dSteps,gSteps].every(n=>Number.isInteger(n)&&n>=1&&n<=5))throw Error('训练方式无效');
      if(mode!=='generator')for(let i=0;i<dSteps;i++)this.trainD(dRate);
      if(mode!=='judge')for(let i=0;i<gSteps;i++)this.trainG(gRate);
      this.round++;
    }
    metrics(zs=noise(24,827)){
      const real=this.data.map(p=>p.pixels),fake=zs.map(z=>this.generate(z));let pairDifference=0,pairs=0;
      for(let i=0;i<fake.length;i++)for(let j=i+1;j<fake.length;j++){pairDifference+=average(fake[i].map((v,k)=>Math.abs(v-fake[j][k])));pairs++;}
      const matches=fake.map(x=>{
        const distances=real.map(p=>average(x.map((v,i)=>Math.abs(v-p[i])))),distance=Math.min(...distances);return {index:distances.indexOf(distance),distance};
      });
      return {round:this.round,dLoss:this.discriminatorLoss(real,zs),gLoss:this.generatorLoss(zs),
        accuracy:(real.filter(x=>this.judge(x)>=.5).length/real.length+fake.filter(x=>this.judge(x)<.5).length/fake.length)/2,
        difference:pairDifference/Math.max(1,pairs),nearestError:average(matches.map(p=>p.distance)),
        coverage:new Set(matches.filter(p=>p.distance<.15).map(p=>p.index)).size,total:real.length};
    }
  }
  return {GAN,Network,dataset,noise,sigmoid};
});
