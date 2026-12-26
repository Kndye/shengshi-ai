/* Small binary C-SVC, solved by deterministic SMO on the true kernel dual. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SVMCore=api;})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const label=p=>p.label?1:-1,feature=p=>[(p.x-5)/5,(p.y-5)/5];
  function random(seed){let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
  function dataset(kind='blobs',seed=867){if(!['blobs','outlier','moons','rings','scale'].includes(kind))throw Error('数据类型无效。');const r=random(seed),used=new Set();
    function sample(n,prefix){const out=[];for(let i=0;i<n;i++){const cls=i%2;let x,y,key;do{const a=r()*2*Math.PI;
      if(kind==='rings'){const radius=(cls?3.6:1.35)+(r()-.5)*.6;x=5+radius*Math.cos(a);y=5+radius*Math.sin(a);}
      else if(kind==='moons'){const t=r()*Math.PI,rad=2.65+(r()-.5)*.45;x=(cls?6.2:3.7)+rad*Math.cos(t);y=cls?5.8-rad*Math.sin(t):4.2+rad*Math.sin(t);}
      else{x=(cls?7.1:2.9)+(r()-.5)*2.8;y=1.2+r()*7.6;}
      x=Math.round(Math.max(.2,Math.min(9.8,x))*1000)/1000;y=Math.round(Math.max(.2,Math.min(9.8,y))*1000)/1000;key=x+','+y;}while(used.has(key));used.add(key);out.push({id:prefix+(i+1),x,y,label:cls});}return out;}
    const train=sample(40,'练习'),validation=sample(32,'验证'),test=sample(32,'测试');
    if(kind==='outlier')Object.assign(train[1],{x:3.15,y:5.15});
    if(kind==='scale')for(const p of [...train,...validation,...test])p.x*=10;
    return {kind,seed,train,validation,test};
  }
  function lesson(){return [{id:'A近1',x:3.5,y:3,label:0},{id:'A近2',x:3.5,y:7,label:0},{id:'A远1',x:1.6,y:2,label:0},{id:'A远2',x:2,y:5,label:0},{id:'A远3',x:1.4,y:8,label:0},{id:'B近1',x:6.5,y:3,label:1},{id:'B近2',x:6.5,y:7,label:1},{id:'B远1',x:8.4,y:2,label:1},{id:'B远2',x:8,y:5,label:1},{id:'B远3',x:8.6,y:8,label:1}];}
  function create(rows,opts={}){const options={kernel:'linear',C:1,gamma:2,normalize:false,...opts};
    if(!['linear','rbf'].includes(options.kernel)||!Number.isFinite(options.C)||options.C<=0||options.C>100||!Number.isFinite(options.gamma)||options.gamma<=0||typeof options.normalize!=='boolean')throw Error('请选择有效的SVM参数。');
    if(rows.length<2||rows.length>120||!rows.some(p=>p.label===0)||!rows.some(p=>p.label===1)||rows.some(p=>![0,1].includes(p.label)||![p.x,p.y].every(Number.isFinite)))throw Error('需要两类有效样本。');
    const train=rows.map(p=>({...p})),xs=train.map(p=>p.x),ys=train.map(p=>p.y),range={x:Math.max(...xs)-Math.min(...xs)||1,y:Math.max(...ys)-Math.min(...ys)||1},min={x:Math.min(...xs),y:Math.min(...ys)};
    const model={train,options,range,min,alpha:train.map(()=>0),b:0,sweeps:0,converged:false};model.vectors=train.map(p=>features(model,p));model.K=model.vectors.map(a=>model.vectors.map(b=>kernel(a,b,options)));return model;
  }
  function features(m,p){return m.options.normalize?[(p.x-m.min.x)/m.range.x*2-1,(p.y-m.min.y)/m.range.y*2-1]:feature(p);}
  function kernel(a,b,o){return o.kernel==='linear'?a[0]*b[0]+a[1]*b[1]:Math.exp(-o.gamma*((a[0]-b[0])**2+(a[1]-b[1])**2));}
  function score(m,p){const f=features(m,p);let v=m.b;for(let i=0;i<m.train.length;i++)if(m.alpha[i]>1e-9)v+=m.alpha[i]*label(m.train[i])*kernel(m.vectors[i],f,m.options);return v;}
  function trainingScore(m,i){let s=m.b;for(let j=0;j<m.train.length;j++)s+=m.alpha[j]*label(m.train[j])*m.K[j][i];return s;}
  function supportInfo(m,i){const margin=label(m.train[i])*trainingScore(m,i);return {coefficient:m.alpha[i],margin,weighted:m.alpha[i]>1e-6,onMargin:m.converged&&Math.abs(margin-1)<.003};}
  function kkt(m){let residual=0;for(let i=0;i<m.train.length;i++){const margin=label(m.train[i])*trainingScore(m,i),a=m.alpha[i];if(a<m.options.C-1e-7)residual=Math.max(residual,1-margin);if(a>1e-7)residual=Math.max(residual,margin-1);}return Math.max(0,residual);}
  function pair(m,i,j,Ei,Ej){if(i===j)return false;const C=m.options.C,ai=m.alpha[i],aj=m.alpha[j],yi=label(m.train[i]),yj=label(m.train[j]);
    const L=yi!==yj?Math.max(0,aj-ai):Math.max(0,ai+aj-C),H=yi!==yj?Math.min(C,C+aj-ai):Math.min(C,ai+aj);if(H-L<1e-10)return false;
    const eta=m.K[i][i]+m.K[j][j]-2*m.K[i][j];let next;
    if(eta>1e-12)next=Math.max(L,Math.min(H,aj+yj*(Ei-Ej)/eta));
    else{const slope=yj*(Ei-Ej);next=slope>0?H:slope<0?L:aj;}
    if(Math.abs(next-aj)<1e-9*(next+aj+1))return false;
    const ni=ai+yi*yj*(aj-next),b1=m.b-Ei-yi*(ni-ai)*m.K[i][i]-yj*(next-aj)*m.K[i][j],b2=m.b-Ej-yi*(ni-ai)*m.K[i][j]-yj*(next-aj)*m.K[j][j];
    m.alpha[i]=ni;m.alpha[j]=next;m.b=ni>1e-8&&ni<C-1e-8?b1:next>1e-8&&next<C-1e-8?b2:(b1+b2)/2;return true;
  }
  function sweep(m){if(m.converged)return 0;let changed=0;const n=m.train.length;for(let i=0;i<n;i++){const yi=label(m.train[i]),Ei=trainingScore(m,i)-yi,a=m.alpha[i];if(!((yi*Ei<-.0005&&a<m.options.C-1e-8)||(yi*Ei>.0005&&a>1e-8)))continue;
      const candidates=[];for(let j=0;j<n;j++)if(j!==i){const E=trainingScore(m,j)-label(m.train[j]);candidates.push({j,E,delta:Math.abs(Ei-E),free:m.alpha[j]>1e-8&&m.alpha[j]<m.options.C-1e-8});}
      candidates.sort((a,b)=>Number(b.free)-Number(a.free)||b.delta-a.delta||a.j-b.j);for(const other of candidates)if(pair(m,i,other.j,Ei,other.E)){changed++;break;}
    }m.sweeps++;m.converged=kkt(m)<.002;return changed;}
  function fit(rows,opts={},limit=500){const m=create(rows,opts);while(!m.converged&&m.sweeps<limit)sweep(m);return m;}
  function weights(m){if(m.options.kernel!=='linear')return null;const w=[0,0];for(let i=0;i<m.train.length;i++)for(let j=0;j<2;j++)w[j]+=m.alpha[i]*label(m.train[i])*m.vectors[i][j];return w;}
  function stats(m,rows=m.train){let hinge=0,correct=0,violations=0,wrong=0;for(const p of rows){const f=score(m,p),h=Math.max(0,1-label(p)*f);hinge+=h;violations+=Number(h>1e-6);correct+=Number(Number(f>=0)===p.label);wrong+=Number(Number(f>=0)!==p.label);}
    let norm2=0;for(let i=0;i<m.train.length;i++)for(let j=0;j<m.train.length;j++)norm2+=m.alpha[i]*m.alpha[j]*label(m.train[i])*label(m.train[j])*m.K[i][j];norm2=Math.max(0,norm2);
    return {hinge,regularization:norm2/2,penalty:m.options.C*hinge,objective:norm2/2+m.options.C*hinge,norm2,featureWidth:norm2>1e-12?2/Math.sqrt(norm2):null,correct,wrong,n:rows.length,accuracy:correct/rows.length,violations,support:m.alpha.filter(a=>a>1e-6).length,residual:kkt(m)};
  }
  function manual(rows,angle=0,offset=0){const rad=angle*Math.PI/180,n=[Math.cos(rad),Math.sin(rad)],dist=p=>n[0]*(p.x-5)+n[1]*(p.y-5)-offset;let gap=Infinity,wrong=0;for(const p of rows){gap=Math.min(gap,label(p)*dist(p));wrong+=Number(Number(dist(p)>=0)!==p.label);}return {n,offset,gap,width:gap>0?2*gap:0,wrong,score:dist};}
  return {label,feature,features,kernel,random,dataset,lesson,create,score,trainingScore,supportInfo,kkt,sweep,fit,weights,stats,manual};
});
