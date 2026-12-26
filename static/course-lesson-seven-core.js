/* Classroom Lloyd K-Means: assignments and means are separate, exact operations. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CourseSevenCore=api;})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const copy=x=>JSON.parse(JSON.stringify(x));
  const points=[[2,2],[2,4],[5,3],[3,1],[2,5.5],[8,1],[10,1.5],[8.5,3],[10.5,3.8],[7,4.5],[2,8],[4,7],[5.5,9],[7.5,7.5],[9.5,8.8]].map(([x,y],i)=>({id:'P'+String(i+1).padStart(2,'0'),x,y}));
  const starts=[[[2,.5],[5,.5],[9,.5]],[[1,1],[10,1],[6,9]],[[2,8],[4,8],[6,8]],[[3,3],[9,3],[6,8]]];
  const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
  const squared=(p,c)=>(p.x-c.x)**2+(p.y-c.y)**2;
  function validate(ps,cs){if(!Array.isArray(ps)||!ps.length||ps.some(p=>!valid(p))||!Array.isArray(cs)||!cs.length||cs.some(c=>!valid(c)))throw Error('请使用有效的位置和服务点坐标。');}
  function centers(k=3,index=0){if(![2,3,4].includes(k)||!Number.isInteger(index)||index<0)throw Error('请使用2、3或4个服务点。');const raw=starts[index%starts.length],extra=[9,8];return [...raw,extra].slice(0,k).map(([x,y],i)=>({id:String.fromCharCode(65+i),x,y}));}
  function distances(p,cs){if(!valid(p))throw Error('位置坐标无效。');return cs.map((c,i)=>({index:i,id:c.id,dx:p.x-c.x,dy:p.y-c.y,squared:squared(p,c),distance:Math.sqrt(squared(p,c))})).sort((a,b)=>a.squared-b.squared||a.index-b.index);}
  function assign(ps,cs){validate(ps,cs);return ps.map(p=>distances(p,cs)[0].index);}
  function metrics(ps,cs,groups){validate(ps,cs);if(!Array.isArray(groups)||groups.length!==ps.length||groups.some(g=>!Number.isInteger(g)||g<0||g>=cs.length))throw Error('分组记录无效。');const rows=ps.map((p,i)=>({...p,group:groups[i],squared:squared(p,cs[groups[i]])})),loss=rows.reduce((s,p)=>s+p.squared,0);return{loss,meanDistance:rows.reduce((s,p)=>s+Math.sqrt(p.squared),0)/rows.length,maxDistance:Math.max(...rows.map(p=>Math.sqrt(p.squared))),rows};}
  function groupStats(ps,cs,groups,index){metrics(ps,cs,groups);if(!cs[index])throw Error('服务点不存在。');const rows=ps.filter((p,i)=>groups[i]===index),n=rows.length,sumX=rows.reduce((s,p)=>s+p.x,0),sumY=rows.reduce((s,p)=>s+p.y,0),mean=n?{x:sumX/n,y:sumY/n}:null,minLoss=n?rows.reduce((s,p)=>s+squared(p,mean),0):0;return{rows:copy(rows),n,sumX,sumY,mean,minLoss};}
  function deriveGroup(ps,cs,groups,index){
    const g=groupStats(ps,cs,groups,index),sumX2=g.rows.reduce((s,p)=>s+p.x*p.x,0),sumY2=g.rows.reduce((s,p)=>s+p.y*p.y,0);
    return{...g,sumX2,sumY2,sumSquares:sumX2+sumY2,
      correctionX:g.n?g.sumX*g.sumX/g.n:null,correctionY:g.n?g.sumY*g.sumY/g.n:null,
      residuals:g.mean?g.rows.map(p=>({...p,dx:p.x-g.mean.x,dy:p.y-g.mean.y,xSquared:(p.x-g.mean.x)**2,ySquared:(p.y-g.mean.y)**2,squared:squared(p,g.mean)})):[]};
  }
  function move(ps,cs,groups){return cs.map((c,i)=>{const g=groupStats(ps,cs,groups,i);return g.n?{...c,...g.mean}:{...c};});}
  function create(cs=centers(),ps=points){validate(ps,cs);return{points:copy(ps),initial:copy(cs),centers:copy(cs),groups:null,phase:'assign',round:0,events:[],trail:[copy(cs)],done:false,last:null};}
  function advance(s){
    if(s.done)return null;
    if(s.phase==='assign'){
      const old=s.groups,groups=assign(s.points,s.centers),changed=old?groups.filter((g,i)=>g!==old[i]).length:groups.length,before=old?metrics(s.points,s.centers,old).loss:null;
      s.groups=groups;s.done=!!old&&changed===0;s.phase=s.done?'done':'move';
      const event={kind:'assign',round:s.round,changed,before,loss:metrics(s.points,s.centers,groups).loss,centers:copy(s.centers),groups:copy(groups),movedCenters:[]};
      s.events.push(event);s.last=event;return copy(event);
    }
    const before=metrics(s.points,s.centers,s.groups).loss,from=copy(s.centers),empty=s.centers.map((_,i)=>groupStats(s.points,s.centers,s.groups,i).n?null:i).filter(i=>i!==null);
    s.centers=move(s.points,s.centers,s.groups);s.round++;s.trail.push(copy(s.centers));s.phase='assign';
    const movedCenters=s.centers.map((c,i)=>c.x!==from[i].x||c.y!==from[i].y?(c.id??String.fromCharCode(65+i)):null).filter(id=>id!==null);
    const event={kind:'move',round:s.round,before,loss:metrics(s.points,s.centers,s.groups).loss,from,centers:copy(s.centers),groups:copy(s.groups),empty,movedCenters};s.events.push(event);s.last=event;
    if(s.round>=100){s.done=true;s.phase='limit';}return copy(event);
  }
  function finish(cs=centers(),ps=points){const s=create(cs,ps);while(!s.done)advance(s);return s;}
  function fresh(){return{step:0,name:'',opening:{centers:centers(),selected:0,reason:'',submitted:false,snapshot:null},allocation:{selected:'P03',guess:'',revealed:false,all:false},mean:{group:0,guess:'',reason:'',revealed:false,trial:null,derivationOpen:false},learning:null,compare:{mode:'k',k:2,start:0,run:null,records:[],view:'',chosen:'',reason:'',submitted:false},notes:{assignment:'',mean:'',limit:''}};}
  return{points:copy(points),centers,squared,distances,assign,metrics,groupStats,deriveGroup,move,create,advance,finish,fresh,copy};
});
