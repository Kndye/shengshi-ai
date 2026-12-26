/* Browser-local epsilon-prediction diffusion. No clean target enters sampling. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DiffusionCore=api;})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
  const random=seed=>{let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};};
  const normal=rng=>Math.sqrt(-2*Math.log(Math.max(rng(),1e-12)))*Math.cos(2*Math.PI*rng());
  const noise=(seed=2026)=>{const r=random(seed);return Array.from({length:25},()=>normal(r));};
  const mse=(a,b)=>mean(a.map((x,i)=>(x-b[i])**2));
  function dataset(kind='single'){
    if(!['single','bars','shapes'].includes(kind))throw Error('样本库无效');
    const result=[],add=(name,fn)=>result.push({name,pixels:Array.from({length:25},(_,i)=>fn(i%5,Math.floor(i/5))?1:-1)});
    if(kind!=='bars')add('十字',(x,y)=>x===2||y===2);
    if(kind!=='single'){add('横线',(_,y)=>y===2);add('竖线',x=>x===2);}
    return result;
  }
  class Schedule{
    constructor(steps=32){
      if(!Number.isInteger(steps)||steps<4||steps>100)throw Error('步数无效');
      this.steps=steps;const f=t=>Math.cos((t+.008)/1.008*Math.PI/2)**2;
      this.alpha=[1];for(let t=1;t<=steps;t++)this.alpha.push(Math.max(f(t/steps)/f(0),1e-5));
    }
    check(t){if(!Number.isInteger(t)||t<0||t>this.steps)throw Error('噪声阶段无效');}
    corrupt(clean,t,eps){this.check(t);return clean.map((x,i)=>Math.sqrt(this.alpha[t])*x+Math.sqrt(1-this.alpha[t])*eps[i]);}
  }
  const zeros=n=>({weights:n.weights.map(l=>l.map(row=>row.map(()=>0))),biases:n.biases.map(l=>l.map(()=>0))});
  class Network{
    constructor(seed=42,hidden=64){
      this.sizes=[30,hidden,25];this.schedule=new Schedule();const r=random(seed);
      this.weights=this.sizes.slice(1).map((n,l)=>Array.from({length:n},()=>Array.from({length:this.sizes[l]},()=>normal(r)*Math.sqrt(2/(this.sizes[l]+n)))));
      this.biases=this.sizes.slice(1).map(n=>Array(n).fill(0));this.updates=0;this.m=zeros(this);this.v=zeros(this);
    }
    forward(x,t,steps=32){
      if(x.length!==25||!x.every(Number.isFinite)||!Number.isInteger(t)||t<1||t>steps||steps!==this.schedule.steps)throw Error('去噪网络输入无效');
      const u=t/steps,input=[...x,u,Math.sin(Math.PI*u),Math.cos(Math.PI*u),Math.sin(2*Math.PI*u),Math.cos(2*Math.PI*u)];
      const hidden=this.weights[0].map((row,j)=>Math.tanh(row.reduce((s,w,i)=>s+w*input[i],this.biases[0][j])));
      // Variance-preserving fixed skip/scale stabilizes epsilon prediction at high noise.
      const a=this.schedule.alpha[t],scale=Math.sqrt(a);
      const output=this.weights[1].map((row,j)=>Math.sqrt(1-a)*x[j]+scale*row.reduce((s,w,i)=>s+w*hidden[i],this.biases[1][j]));
      return {input,hidden,output,scale};
    }
    backward(f,delta,g){
      delta=delta.map(x=>x*f.scale);
      const dh=f.hidden.map((a,i)=>this.weights[1].reduce((s,row,j)=>s+row[i]*delta[j],0)*(1-a*a));
      for(let j=0;j<25;j++){g.biases[1][j]+=delta[j];for(let i=0;i<f.hidden.length;i++)g.weights[1][j][i]+=delta[j]*f.hidden[i];}
      for(let j=0;j<dh.length;j++){g.biases[0][j]+=dh[j];for(let i=0;i<30;i++)g.weights[0][j][i]+=dh[j]*f.input[i];}
    }
    apply(g,rate){
      this.updates++;const b1=1-.9**this.updates,b2=1-.999**this.updates;
      for(const key of ['weights','biases']){
        const visit=(v,d,m,s)=>{for(let i=0;i<v.length;i++)if(Array.isArray(v[i]))visit(v[i],d[i],m[i],s[i]);else{const z=clamp(d[i],-5,5);m[i]=.9*m[i]+.1*z;s[i]=.999*s[i]+.001*z*z;v[i]-=rate*(m[i]/b1)/(Math.sqrt(s[i]/b2)+1e-8);}};
        visit(this[key],g[key],this.m[key],this.v[key]);
      }
    }
    parameters(){return this.weights.flat(2).length+this.biases.flat().length;}
  }
  class Diffusion{
    constructor({kind='single',seed=42}={}){this.kind=kind;this.data=dataset(kind);this.schedule=new Schedule();this.net=new Network(seed);this.rng=random(seed+701);this.round=0;}
    question(seed=827,t=16,index=0){this.schedule.check(t);const p=this.data[index%this.data.length],eps=noise(seed);return {name:p.name,clean:p.pixels.slice(),eps,t,x:this.schedule.corrupt(p.pixels,t,eps)};}
    predict(x,t){return this.net.forward(x,t,this.schedule.steps).output;}
    loss(questions,weighted=false){return mean(questions.map(q=>mse(this.predict(q.x,q.t),q.eps)/(weighted?this.schedule.alpha[q.t]:1)));}
    gradients(questions){const g=zeros(this.net);for(const q of questions){const f=this.net.forward(q.x,q.t,this.schedule.steps);this.net.backward(f,f.output.map((x,i)=>2*(x-q.eps[i])/(25*questions.length*this.schedule.alpha[q.t])),g);}return g;}
    trainRound(rate=.003,batch=32){
      if(!Number.isFinite(rate)||rate<=0||rate>.03||!Number.isInteger(batch)||batch<1||batch>64)throw Error('训练参数无效');
      const qs=Array.from({length:batch},()=>{const p=this.data[Math.floor(this.rng()*this.data.length)],t=1+Math.floor(this.rng()*this.schedule.steps),eps=Array.from({length:25},()=>normal(this.rng));return {x:this.schedule.corrupt(p.pixels,t,eps),eps,t};});
      const loss=this.loss(qs,true);this.net.apply(this.gradients(qs),rate);this.round++;return loss;
    }
    // DDIM eta=0, predicted x0 clipped to the training range; deterministic given weights/initial noise.
    reverse(x,t){
      this.schedule.check(t);if(t===0)throw Error('已到生成终点');
      const a=this.schedule.alpha[t],prev=this.schedule.alpha[t-1],eps=this.predict(x,t);
      const rawClean=x.map((v,i)=>(v-Math.sqrt(1-a)*eps[i])/Math.sqrt(a)),clean=rawClean.map(v=>clamp(v,-1,1));
      const next=clean.map((v,i)=>Math.sqrt(prev)*v+Math.sqrt(1-prev)*eps[i]);
      return {t,x:x.slice(),eps,rawClean,clean,next,clipped:rawClean.filter(v=>v < -1||v > 1).length};
    }
    sample(seed=2026){let x=noise(seed);for(let t=this.schedule.steps;t>0;t--)x=this.reverse(x,t).next;return x;}
    probes(){return Array.from({length:64},(_,i)=>this.question(7001+i*31,1+i%32,i%this.data.length));}
  }
  return {random,normal,noise,mse,mean,clamp,dataset,Schedule,Network,Diffusion};
});
