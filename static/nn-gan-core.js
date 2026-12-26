'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.NNGANCore=c;})(typeof window==='undefined'?globalThis:window,()=>{
 const snapshot=x=>JSON.parse(JSON.stringify(x)),mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
 const noise=Array.from({length:16},(_,i)=>-1+2*i/15),real=noise.map(v=>2+.7*v),sigmoid=v=>v>=0?1/(1+Math.exp(-v)):Math.exp(v)/(1+Math.exp(v)),softplus=v=>Math.max(v,0)+Math.log1p(Math.exp(-Math.abs(v)));
 const init=()=>({a:.4,b:-1,w:.2,c:0,round:0});
 const generate=(m,z=noise)=>z.map(v=>m.a*v+m.b),probability=(m,x)=>sigmoid(m.w*x+m.c),std=a=>Math.sqrt(mean(a.map(v=>(v-mean(a))**2)));
 function metrics(m){const fake=generate(m),rs=real.map(v=>m.w*v+m.c),fs=fake.map(v=>m.w*v+m.c);return{fake,realMean:mean(real),fakeMean:mean(fake),realStd:std(real),fakeStd:std(fake),pReal:mean(rs.map(sigmoid)),pFake:mean(fs.map(sigmoid)),lossD:(mean(rs.map(v=>softplus(-v)))+mean(fs.map(softplus)))/2,lossG:mean(fs.map(v=>softplus(-v)))};}
 function dGradient(m){const fake=generate(m),pr=real.map(x=>probability(m,x)),pf=fake.map(x=>probability(m,x));return {dw:mean(real.map((x,i)=>(pr[i]-1)*x+pf[i]*fake[i]))/2,dc:mean(pr.map((p,i)=>p-1+pf[i]))/2,pr,pf,fake};}
 function gGradient(m){const fake=generate(m),pf=fake.map(x=>probability(m,x)),dx=pf.map(p=>(p-1)*m.w);return{da:mean(dx.map((v,i)=>v*noise[i])),db:mean(dx),pf,dx,fake};}
 function updateD(m,alpha=.05){const g=dGradient(m);m.w-=alpha*g.dw;m.c-=alpha*g.dc;return g;}
 function updateG(m,alpha=.05){const g=gGradient(m);m.a-=alpha*g.da;m.b-=alpha*g.db;return g;}
 function advance(m,count=30){if(!Number.isInteger(count)||count<0)throw Error('轮数必须是非负整数');for(let i=0;i<count&&m.round<600;i++){updateD(m);updateG(m);m.round++;}return m;}
 function firstRound(){const old=init(),afterD=snapshot(old),d=dGradient(old);updateD(afterD);const g=gGradient(afterD),afterG=snapshot(afterD);updateG(afterG);afterG.round=1;return{old,d,afterD,g,afterG,before:metrics(old),middle:metrics(afterD),after:metrics(afterG)};}
 function lossExample(p=.2,r=.8){if(!(p>0&&p<1&&r>0&&r<1))throw Error('概率须介于0和1');return{p,r,dReal:-Math.log(r),dFake:-Math.log1p(-p),dTotal:(-Math.log(r)-Math.log1p(-p))/2,g:-Math.log(p)};}
 function sample(seed=17,count=16){let current=seed>>>0;const z=Array.from({length:count},()=>{current=(Math.imul(current,1664525)+1013904223)>>>0;return current/4294967296*2-1;});return {z,nextSeed:current};}
 return{snapshot,mean,noise,real,sigmoid,softplus,init,generate,probability,std,metrics,dGradient,gGradient,updateD,updateG,advance,firstRound,lossExample,sample};
});
