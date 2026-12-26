'use strict';
((root,factory)=>{const value=factory();if(typeof module==='object'&&module.exports)module.exports=value;else root.MLKnnCore=value;})(typeof window==='undefined'?globalThis:window,()=>{
 const freeze=rows=>Object.freeze(rows.map((r,i)=>Object.freeze({id:i+1,x:r[0],y:r[1],label:r[2]})));
 const train=freeze([[1,1,0],[1.4,3.2,0],[2.6,1.8,0],[2.3,4.4,0],[4.2,2.4,0],[5.8,1.6,0],[1.7,6.5,0],[3.1,5.1,0],[4.8,5.6,1],[4.4,6.4,1],[5.5,4.7,1],[7,6.2,1],[6.8,8.4,1],[8.3,5.6,1],[8.5,8.2,1],[5.2,8.8,1]]);
 const valid=freeze([[1.2,2.2,0],[2.1,3.4,0],[3.3,2.8,0],[5.3,2.1,0],[2,6.3,0],[3.7,4.6,1],[4.1,5.5,1],[4.9,6.1,1],[6.4,5.1,1],[7.2,7.1,1],[8.4,6.3,1],[5.9,8.1,1]]);
 const ks=Object.freeze([1,3,5,7]),query=Object.freeze({x:4,y:5});
 const bounds=Object.freeze({minX:Math.min(...train.map(p=>p.x)),maxX:Math.max(...train.map(p=>p.x)),minY:Math.min(...train.map(p=>p.y)),maxY:Math.max(...train.map(p=>p.y))});
 const names=['暂不浇水','需要浇水'];
 function transform(p,mode='raw'){if(!Number.isFinite(p.x)||!Number.isFinite(p.y))throw Error('请输入有效坐标。');if(mode==='raw')return [p.x,p.y];if(mode==='tens')return [p.x*10,p.y];if(mode==='scaled')return [(p.x-bounds.minX)/(bounds.maxX-bounds.minX),(p.y-bounds.minY)/(bounds.maxY-bounds.minY)];throw Error('距离模式无效。');}
 function rank(q=query,mode='raw'){const a=transform(q,mode);return train.map(p=>{const b=transform(p,mode),dx=a[0]-b[0],dy=a[1]-b[1];return {...p,dx,dy,distance:Math.hypot(dx,dy)};}).sort((a,b)=>a.distance-b.distance||a.id-b.id);}
 function vote(q=query,k=3,mode='raw'){if(!ks.includes(k))throw Error('K请选择1、3、5或7。');const neighbors=rank(q,mode).slice(0,k),votes=[0,0];neighbors.forEach(p=>votes[p.label]++);return {k,mode,neighbors,votes,label:votes[1]>votes[0]?1:0};}
 function validate(k=3,mode='scaled'){const rows=valid.map(p=>({...p,prediction:vote(p,k,mode).label})),correct=rows.filter(p=>p.label===p.prediction).length;return {k,mode,correct,total:rows.length,accuracy:correct/rows.length,rows};}
 const snapshot=value=>JSON.parse(JSON.stringify(value));
 return {train,valid,ks,query,bounds,names,transform,rank,vote,validate,snapshot};
});
