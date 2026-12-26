'use strict';
((root,factory)=>{const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NNBackpropCore=api;})(typeof window==='undefined'?globalThis:window,()=>{
 const snapshot=value=>JSON.parse(JSON.stringify(value));
 const initial={W:[[.5,.25],[-.5,.5],[.25,-.5]],b:[-3,2,0],v:[1,1,-1],c:-1};
 const input=[6,4],target=1;
 const specs=[];for(let i=0;i<3;i++){for(let j=0;j<2;j++)specs.push({key:'w'+(i+1)+(j+1),label:'w'+(i+1)+(j+1)+' · x'+(j+1)+'→隐藏'+(i+1),type:'W',i,j,ready:5});specs.push({key:'b'+(i+1),label:'b'+(i+1)+' · 隐藏'+(i+1)+'偏置',type:'b',i,ready:5});}
 for(let i=0;i<3;i++)specs.push({key:'v'+(i+1),label:'v'+(i+1)+' · 隐藏'+(i+1)+'→输出',type:'v',i,ready:2});specs.push({key:'c',label:'c · 输出偏置',type:'c',ready:2});
 const read=(p,s)=>s.type==='W'?p.W[s.i][s.j]:s.type==='c'?p.c:p[s.type][s.i];
 function write(p,s,value){if(s.type==='W')p.W[s.i][s.j]=value;else if(s.type==='c')p.c=value;else p[s.type][s.i]=value;}
 function validate(p,x,y){if(!p||!Array.isArray(p.W)||p.W.length!==3||p.W.some(r=>!Array.isArray(r)||r.length!==2||!r.every(Number.isFinite))||!Array.isArray(p.b)||p.b.length!==3||!p.b.every(Number.isFinite)||!Array.isArray(p.v)||p.v.length!==3||!p.v.every(Number.isFinite)||!Number.isFinite(p.c)||!Array.isArray(x)||x.length!==2||!x.every(Number.isFinite)||![0,1].includes(y))throw Error('需要2→3→1网络的有限参数、两个输入和0/1答案。');}
 function forward(p=initial,x=input,y=target){validate(p,x,y);const z=p.W.map((row,i)=>row.reduce((sum,w,j)=>sum+w*x[j],p.b[i])),h=z.map(z=>Math.max(0,z)),s=p.v.reduce((sum,v,i)=>sum+v*h[i],p.c);if(![...z,...h,s].every(Number.isFinite))throw Error('数值过大，请减小参数或步幅。');const probability=s>=0?1/(1+Math.exp(-s)):Math.exp(s)/(1+Math.exp(s)),loss=Math.max(s,0)-y*s+Math.log1p(Math.exp(-Math.abs(s)));return{x:[...x],y,z,h,s,p:probability,loss,prediction:s>=0?1:0};}
 function backward(p=initial,x=input,y=target){const f=forward(p,x,y),ds=f.p-y,dh=p.v.map(v=>ds*v),gate=f.z.map(z=>z>0?1:0),dz=dh.map((v,i)=>v*gate[i]),grad={W:dz.map(d=>x.map(value=>d*value)),b:[...dz],v:f.h.map(h=>ds*h),c:ds};return{forward:f,ds,dh,gate,dz,grad,records:specs.map(spec=>({...spec,value:read(p,spec),gradient:read(grad,spec)}))};}
 function step(alpha=.01,p=initial,x=input,y=target){if(!Number.isFinite(alpha)||alpha<=0)throw Error('学习率需要是大于0的有限数。');const back=backward(p,x,y),next=snapshot(p);for(const spec of specs)write(next,spec,read(p,spec)-alpha*read(back.grad,spec));const after=forward(next,x,y);return{alpha,before:back.forward,back,next,after,records:back.records.map(r=>({...r,delta:-alpha*r.gradient,next:read(next,r)}))};}
 function perturb(key='w11',offset=0){const spec=specs.find(s=>s.key===key);if(!spec||!Number.isFinite(offset))throw Error('请选择有效参数与有限变化量。');const p=snapshot(initial);write(p,spec,read(p,spec)+offset);return{key,value:read(p,spec),offset,...forward(p)};}
 return{initial,input,target,specs,snapshot,read,forward,backward,step,perturb};
});
