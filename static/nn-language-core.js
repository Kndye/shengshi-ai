'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.NNLanguageCore=c;})(typeof window==='undefined'?globalThis:window,()=>{
 const words=['学校','举行','运动会','读书会','〈结束〉'],end=4;
 const W=[[2,0,1,0,-2],[0,2,2,1,-2]],b=[-4,-4,0,.5,3];
 const sentences=[['今天','学校','举行','运动会'],['今天','学校','举行','读书会']];
 const snapshot=x=>JSON.parse(JSON.stringify(x));
 function encode(prefix){const text=prefix.join(' ');return text==='今天'?[5,0]:text==='今天 学校'?[-8,6]:text==='今天 学校 举行'?[1,.5]:text==='今天 学校 举行 读书会'?[-.5,-1]:[-1,-1];}
 function softmax(z,T=1){if(!Number.isFinite(T)||T<=0)throw Error('温度必须大于0');if(!z.length||z.some(v=>!Number.isFinite(v)))throw Error('分数必须有限');const m=Math.max(...z),e=z.map(v=>Math.exp((v-m)/T)),s=e.reduce((a,b)=>a+b,0);return e.map(v=>v/s);}
 function forward(h=[1,.5],weights=W,bias=b,T=1){const z=words.map((_,j)=>h.reduce((s,v,i)=>s+v*weights[i][j],bias[j]));return {h:[...h],W:snapshot(weights),b:[...bias],z,p:softmax(z,T),T};}
 function rows(sentence=0){if(![0,1].includes(sentence))throw Error('未知句子');return sentences[sentence].map((_,i)=>{const prefix=sentences[sentence].slice(0,i+1),target=i===3?end:words.indexOf(sentences[sentence][i+1]);return {prefix,h:encode(prefix),target,word:words[target],...forward(encode(prefix))};});}
 function train(row=2,alpha=.5){if(!Number.isFinite(alpha)||alpha<0||alpha>1)throw Error('学习率须在0到1之间');const sample=rows()[row];if(!sample)throw Error('未知训练行');const {h,target}=sample,old=forward(h),g=old.p.map((v,j)=>v-(j===target?1:0)),dW=h.map(v=>g.map(x=>v*x)),db=[...g],newW=W.map((r,i)=>r.map((v,j)=>v-alpha*dW[i][j])),newB=b.map((v,j)=>v-alpha*db[j]),next=forward(h,newW,newB);return {row,alpha,target,old,g,dW,db,newW,newB,next,loss:-Math.log(old.p[target]),nextLoss:-Math.log(next.p[target])};}
 function choose(p,mode='greedy',u=.5){if(!['greedy','sample'].includes(mode))throw Error('未知选择方式');if(mode==='greedy')return p.indexOf(Math.max(...p));if(u<0||u>=1||!Number.isFinite(u))throw Error('随机数须在[0,1)');let s=0;for(let i=0;i<p.length;i++){s+=p[i];if(u<s)return i;}return p.length-1;}
 function random(seed){return (Math.imul(seed>>>0,1664525)+1013904223)>>>0;}
 function generateStep(prefix,mode='greedy',T=1,seed=17){if(prefix.at(-1)===words[end])throw Error('已生成结束标记');const h=encode(prefix),r=forward(h,W,b,T),nextSeed=random(seed),u=nextSeed/4294967296,index=choose(r.p,mode,u);return {...r,prefix:[...prefix],mode,seed,nextSeed,u:mode==='sample'?u:null,index,word:words[index],done:index===end};}
 return {words,end,W,b,sentences,encode,softmax,forward,rows,train,choose,random,generateStep,snapshot};
});
