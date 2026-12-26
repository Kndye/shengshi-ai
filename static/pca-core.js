/* Deterministic two- and three-dimensional PCA for classroom-sized data. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PCACore=api;})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
  const norm=a=>Math.sqrt(dot(a,a));
  const sub=(a,b)=>a.map((x,i)=>x-b[i]);
  const add=(a,b)=>a.map((x,i)=>x+b[i]);
  const mul=(a,t)=>a.map(x=>x*t);
  function validate(points,dim){
    if(!Array.isArray(points)||points.length<2||points.length>200||points.some(p=>!Array.isArray(p)||p.length!==dim||p.some(x=>!Number.isFinite(x))))throw Error('需要2～200个完整的数值点。');
  }
  function center(points,dim){validate(points,dim);return Array.from({length:dim},(_,i)=>points.reduce((sum,p)=>sum+p[i],0)/points.length);}
  function covariance(points,dim){const mean=center(points,dim),out=Array.from({length:dim},()=>Array(dim).fill(0));for(const p of points){const d=sub(p,mean);for(let i=0;i<dim;i++)for(let j=0;j<dim;j++)out[i][j]+=d[i]*d[j]/points.length;}return{mean,matrix:out,total:out.reduce((sum,row,i)=>sum+row[i],0)};}
  function normalizeAngle(angle){if(!Number.isFinite(angle))throw Error('方向角必须是数值');return((angle%180)+180)%180;}
  function direction(angle){const t=normalizeAngle(angle)*Math.PI/180;return[Math.cos(t),Math.sin(t)];}
  function project2(points,angle){const {mean,total}=covariance(points,2),axis=direction(angle),perp=[-axis[1],axis[0]],coordinates=points.map(p=>dot(sub(p,mean),axis)),reconstructions=coordinates.map(t=>add(mean,mul(axis,t))),variance=coordinates.reduce((s,t)=>s+t*t,0)/points.length,error=points.reduce((s,p,i)=>s+dot(sub(p,reconstructions[i]),sub(p,reconstructions[i])),0)/points.length;
    return{mean,total,angle:normalizeAngle(angle),axis,perp,coordinates,reconstructions,variance,error,ratio:total>1e-12?variance/total:1};
  }
  function pca2(points){const {matrix,total}=covariance(points,2),a=matrix[0][0],b=matrix[0][1],c=matrix[1][1],gap=Math.sqrt((a-c)**2+4*b*b),lambda=(a+c+gap)/2;
    let angle=gap<1e-12?0:Math.atan2(2*b,a-c)*90/Math.PI;angle=normalizeAngle(angle);
    const result=project2(points,angle);return{...result,eigenvalue:lambda,secondEigenvalue:(total-gap)/2,ambiguous:gap<1e-8};
  }
  function dataset(name){
    if(name==='stripe')return Array.from({length:19},(_,i)=>{const t=(i-9)*.4,w=[-.55,.22,.42,-.18,.08][i%5];return[5+1.06*t-.58*w,5+.65*t+.94*w];});
    if(name==='circle')return Array.from({length:20},(_,i)=>{const a=i*2*Math.PI/20;return[5+3*Math.cos(a),5+3*Math.sin(a)];});
    if(name==='outlier'){const pts=Array.from({length:17},(_,i)=>{const t=(i-8)*.3,w=[-.22,.14,.27,-.15][i%4];return[5+t+.8*w,4.6+1.5*t-.5*w];});pts.push([9.8,1]);return pts;}
    throw Error('未知数据图案');
  }
  function dataset3(){
    // A fixed, reproducible ellipsoid. Its thickness is visible before PCA removes it.
    let seed=20261105;
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    const normal=()=>Math.sqrt(-2*Math.log(random()))*Math.cos(2*Math.PI*random());
    const az=.57,ay=.38,ax=.3,cz=Math.cos(az),sz=Math.sin(az),cy=Math.cos(ay),sy=Math.sin(ay),cx=Math.cos(ax),sx=Math.sin(ax);
    return Array.from({length:180},()=>{
      const u=normal()*1.85,v=normal()*.86,w=normal()*.3;
      const x1=u*cz-v*sz,y1=u*sz+v*cz,z1=w;
      const x2=x1*cy+z1*sy,z2=-x1*sy+z1*cy;
      return[5+x2,5+y1*cx-z2*sx,5+y1*sx+z2*cx];
    });
  }
  function pca3(points){
    const {mean,matrix,total}=covariance(points,3),a=matrix.map(row=>row.slice()),v=[[1,0,0],[0,1,0],[0,0,1]];
    for(let iter=0;iter<100;iter++){
      let p=0,q=1,max=Math.abs(a[0][1]);for(const[i,j]of [[0,2],[1,2]])if(Math.abs(a[i][j])>max){p=i;q=j;max=Math.abs(a[i][j]);}
      if(max<1e-13)break;
      const phi=.5*Math.atan2(2*a[p][q],a[q][q]-a[p][p]),c=Math.cos(phi),s=Math.sin(phi);
      for(let k=0;k<3;k++){const x=a[k][p],y=a[k][q];a[k][p]=c*x-s*y;a[k][q]=s*x+c*y;}
      for(let k=0;k<3;k++){const x=a[p][k],y=a[q][k];a[p][k]=c*x-s*y;a[q][k]=s*x+c*y;}
      for(let k=0;k<3;k++){const x=v[k][p],y=v[k][q];v[k][p]=c*x-s*y;v[k][q]=s*x+c*y;}
    }
    const components=[0,1,2].map(i=>({value:Math.max(0,a[i][i]),axis:v.map(row=>row[i])})).sort((x,y)=>y.value-x.value);
    for(const item of components){const k=item.axis.reduce((best,x,i)=>Math.abs(x)>Math.abs(item.axis[best])?i:best,0);if(item.axis[k]<0)item.axis=item.axis.map(x=>-x);}
    return{mean,total,eigenvalues:components.map(x=>x.value),axes:components.map(x=>x.axis),ratio2:total>1e-12?(components[0].value+components[1].value)/total:1};
  }
  function reduce3(points,count=2){if(![1,2].includes(count))throw Error('只能保留1或2个方向');const model=pca3(points),coordinates=points.map(p=>model.axes.slice(0,count).map(axis=>dot(sub(p,model.mean),axis))),reconstructions=coordinates.map(values=>values.reduce((p,t,i)=>add(p,mul(model.axes[i],t)),model.mean.slice())),error=points.reduce((sum,p,i)=>sum+dot(sub(p,reconstructions[i]),sub(p,reconstructions[i])),0)/points.length,retained=model.eigenvalues.slice(0,count).reduce((s,v)=>s+v,0);
    return{...model,count,coordinates,reconstructions,error,retained,ratio:model.total>1e-12?retained/model.total:1};
  }
  return{dot,norm,center,covariance,normalizeAngle,direction,project2,pca2,dataset,dataset3,pca3,reduce3};
});
