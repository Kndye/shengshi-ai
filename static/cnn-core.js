/* Project-authored 8x8 teaching patterns and a genuinely trainable convolutional network. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CNNCore=api;})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  const labels=['横线','竖线','十字'],kernels={vertical:[-1,0,1,-1,0,1,-1,0,1],horizontal:[-1,-1,-1,0,0,0,1,1,1],line:[-1,2,-1,-1,2,-1,-1,2,-1]};
  const random=seed=>{let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return(n+.5)/4294967296;};};
  function image(input){if(!Array.isArray(input)||input.length!==64||input.some(v=>!Number.isFinite(v)||v<0||v>1))throw Error('请输入8×8的0～1图案。');}
  function pattern(label=0,dx=0,dy=0){
    if(![0,1,2].includes(label))throw Error('请选择横线、竖线或十字。');const out=Array(64).fill(0);
    const set=(x,y)=>{if(x>=0&&x<8&&y>=0&&y<8)out[y*8+x]=1;};
    if(label===0)for(let x=1;x<=5;x++)set(x+dx,3+dy);
    if(label===1)for(let y=1;y<=5;y++)set(3+dx,y+dy);
    if(label===2){for(let x=1;x<=5;x++)set(x+dx,3+dy);for(let y=1;y<=5;y++)set(3+dx,y+dy);}
    return out;
  }
  function shift(input,dx,dy){image(input);const out=Array(64).fill(0);for(let y=0;y<8;y++)for(let x=0;x<8;x++){const nx=x+dx,ny=y+dy;if(nx>=0&&nx<8&&ny>=0&&ny<8)out[ny*8+nx]=input[y*8+x];}return out;}
  function convolution(input,kernel,bias=0){
    image(input);if(!Array.isArray(kernel)||kernel.length!==9||kernel.some(v=>!Number.isFinite(v))||!Number.isFinite(bias))throw Error('卷积核需要9个有限权重和偏置。');
    const out=Array(36).fill(bias);for(let y=0;y<6;y++)for(let x=0;x<6;x++)for(let ky=0;ky<3;ky++)for(let kx=0;kx<3;kx++)out[y*6+x]+=input[(y+ky)*8+x+kx]*kernel[ky*3+kx];return out;
  }
  function patch(input,kernel,bias,index){if(!Number.isInteger(index)||index<0||index>=36)throw Error('输出位置无效。');const y=Math.floor(index/6),x=index%6,terms=kernel.map((weight,i)=>({index:(y+Math.floor(i/3))*8+x+i%3,input:input[(y+Math.floor(i/3))*8+x+i%3],weight,product:input[(y+Math.floor(i/3))*8+x+i%3]*weight}));return{x,y,terms,sum:terms.reduce((s,t)=>s+t.product,0),bias,value:convolution(input,kernel,bias)[index]};}
  function maxPool(values){if(values.length!==36||values.some(v=>!Number.isFinite(v)))throw Error('池化输入需要6×6数值。');const output=[],indices=[];for(let y=0;y<3;y++)for(let x=0;x<3;x++){const ids=[y*12+x*2,y*12+x*2+1,y*12+x*2+6,y*12+x*2+7];let best=ids[0];for(const i of ids)if(values[i]>values[best])best=i;output.push(values[best]);indices.push(best);}return{output,indices};}
  const softmax=values=>{const m=Math.max(...values),exp=values.map(v=>Math.exp(v-m)),sum=exp.reduce((s,v)=>s+v,0);return exp.map(v=>v/sum);};
  const key=input=>input.join('');
  function data(mode='center'){
    if(!['center','varied'].includes(mode))throw Error('训练样本方案无效。');
    const all=[[],[],[]],used=new Set();
    for(let label=0;label<3;label++)for(let dy=-3;dy<=4;dy++)for(let dx=-3;dx<=4;dx++){const input=pattern(label,dx,dy);if(input.reduce((s,v)=>s+v,0)!==(label===2?9:5)||used.has(key(input)))continue;used.add(key(input));all[label].push({input,label,source:'完整图案'});}
    const center=[],varied=[],test=[],randomize=random(109);
    for(let label=0;label<3;label++){
      const chosen=[];for(const [dx,dy]of [[0,0],[1,0],[0,1],[1,1]])chosen.push(all[label].find(p=>key(p.input)===key(pattern(label,dx,dy))));
      center.push(...chosen);const others=all[label].filter(p=>!chosen.includes(p));for(let i=others.length-1;i>0;i--){const j=Math.floor(randomize()*(i+1));[others[i],others[j]]=[others[j],others[i]];}
      const training=chosen.concat(others.slice(0,6));varied.push(...training);test.push(...others.slice(6,12).map(p=>({...p,source:'未参与训练的位置'})));
    }
    const blocked=new Set([...varied,...test].map(p=>key(p.input))),clean=all.flat();
    function altered(row,source){for(let offset=0;offset<64;offset++){const bit=(offset*13+row.label*7)%64,input=row.input.slice();input[bit]=1-input[bit];const distances=[0,1,2].map(label=>Math.min(...all[label].map(p=>p.input.reduce((s,v,i)=>s+Number(v!==input[i]),0)))),minimum=Math.min(...distances);if(blocked.has(key(input))||distances.filter(v=>v===minimum).length!==1||distances[row.label]!==minimum)continue;blocked.add(key(input));return{input,label:row.label,source};}throw Error('无法生成无歧义新图案。');}
    const variedNoise=varied.map(p=>altered(p,'不同位置与一格干扰')),testNoise=test.map(p=>altered(p,'未训练位置的一格变化'));
    return{mode,train:(mode==='varied'?varied.concat(variedNoise):center).map(p=>({...p,input:p.input.slice()})),test:test.concat(testNoise).map(p=>({...p,input:p.input.slice()})),clean:clean.map(p=>({...p,input:p.input.slice()}))};
  }
  class Network{
    constructor({filters=4,seed=37}={}){
      if(![2,4].includes(filters))throw Error('请选择2个或4个卷积核。');this.filters=filters;this.epoch=0;this.updates=0;this.rng=random(seed+917);const rng=random(seed),normal=()=>Math.sqrt(-2*Math.log(rng()))*Math.cos(2*Math.PI*rng());
      this.weights=Array.from({length:filters*9+filters+3*filters*9+3},(_,i)=>i<filters*9?normal()*Math.sqrt(2/9):i<filters*10?0:i<filters*37?normal()*Math.sqrt(2/(filters*9+3)):0);
      this.m=this.weights.map(()=>0);this.v=this.weights.map(()=>0);
    }
    get parameterCount(){return this.weights.length;}
    kernel(f){return this.weights.slice(f*9,f*9+9);}
    bias(f){return this.weights[this.filters*9+f];}
    forward(input){
      image(input);const conv=[],relu=[],pooled=[],switches=[],flat=[];
      for(let f=0;f<this.filters;f++){const c=convolution(input,this.kernel(f),this.bias(f)),r=c.map(v=>Math.max(0,v)),pool=maxPool(r);conv.push(c);relu.push(r);pooled.push(pool.output);switches.push(pool.indices);flat.push(...pool.output);}
      const dense=this.filters*10,outputBias=dense+3*flat.length,logits=Array.from({length:3},(_,j)=>flat.reduce((sum,value,i)=>sum+this.weights[dense+j*flat.length+i]*value,this.weights[outputBias+j])),probabilities=softmax(logits);
      return{conv,relu,pooled,switches,flat,logits,probabilities,predicted:probabilities.indexOf(Math.max(...probabilities))};
    }
    gradients(rows){
      if(!rows.length)throw Error('缺少训练样本。');const grads=this.weights.map(()=>0),dense=this.filters*10,n=this.filters*9,outputBias=dense+n*3;
      for(const row of rows){if(![0,1,2].includes(row.label))throw Error('样本类别无效。');const f=this.forward(row.input),delta=f.probabilities.map((v,i)=>v-Number(row.label===i)),back=Array(n).fill(0);
        for(let j=0;j<3;j++){grads[outputBias+j]+=delta[j]/rows.length;for(let i=0;i<n;i++){grads[dense+j*n+i]+=delta[j]*f.flat[i]/rows.length;back[i]+=delta[j]*this.weights[dense+j*n+i];}}
        for(let k=0;k<this.filters;k++)for(let p=0;p<9;p++){const selected=f.switches[k][p];if(f.conv[k][selected]<=0)continue;const d=back[k*9+p]/rows.length,y=Math.floor(selected/6),x=selected%6;grads[this.filters*9+k]+=d;for(let ky=0;ky<3;ky++)for(let kx=0;kx<3;kx++)grads[k*9+ky*3+kx]+=d*row.input[(y+ky)*8+x+kx];}
      }return grads;
    }
    train(rows,rate=.015,batch=6){
      if(!rows.length||!Number.isFinite(rate)||rate<=0||rate>.1||!Number.isInteger(batch)||batch<1)throw Error('训练参数无效。');const order=rows.slice();for(let i=order.length-1;i>0;i--){const j=Math.floor(this.rng()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
      for(let start=0;start<order.length;start+=batch){const g=this.gradients(order.slice(start,start+batch));this.updates++;const b1=1-.9**this.updates,b2=1-.999**this.updates;for(let i=0;i<g.length;i++){const d=Math.max(-5,Math.min(5,g[i]));this.m[i]=.9*this.m[i]+.1*d;this.v[i]=.999*this.v[i]+.001*d*d;this.weights[i]-=rate*(this.m[i]/b1)/(Math.sqrt(this.v[i]/b2)+1e-8);}}
      this.epoch++;
    }
    metrics(rows){let loss=0,correct=0;const matrix=Array.from({length:3},()=>Array(3).fill(0));for(const row of rows){const f=this.forward(row.input),m=Math.max(...f.logits);loss+=m+Math.log(f.logits.reduce((s,z)=>s+Math.exp(z-m),0))-f.logits[row.label];correct+=Number(row.label===f.predicted);matrix[row.label][f.predicted]++;}return{count:rows.length,loss:rows.length?loss/rows.length:0,accuracy:rows.length?correct/rows.length:0,matrix};}
    snapshot(){return{filters:this.filters,epoch:this.epoch,weights:this.weights.slice()};}
    static restore(saved){const n=new Network({filters:saved.filters});if(saved.weights.length!==n.weights.length||saved.weights.some(v=>!Number.isFinite(v)))throw Error('模型记录无效。');n.weights=saved.weights.slice();n.epoch=saved.epoch;return n;}
  }
  return{labels,kernels,pattern,shift,convolution,patch,maxPool,data,Network,random};
});
