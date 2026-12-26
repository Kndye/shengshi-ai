(function(){
  'use strict';
  const $=id=>document.getElementById(id),root=$('pcaWorkspace'),C=window.PCACore;if(!root||!C)return;
  const names={stripe:'斜长条',circle:'接近圆形',outlier:'带离群点'},guide=[
    ['先用眼睛找方向','拖动中间的方向线，看看影子有没有散开；选好后点击“看看这个方向”。'],
    ['比较你选的方向和电脑的方向','先猜方差曲线的最高点，再揭晓。继续拖动，观察数值怎样变。'],
    ['从影子还原，检查丢失的信息','点击一个点，沿虚线找到它的影子；转动方向，看还原距离怎样变化。'],
    ['换一个图案再试','长条、圆形、离群点各试一次；先选方向，再揭晓。'],
    ['转动视角，看三维压成二维','拖动点云，显示PCA平面，再点“只看二维结果”。旋转视角不会重新计算PCA。']
  ],takeaways=[
    ['投影就是给点拍影子','每个点投到线上的位置可以只用一个数表示。影子挤在一起时，这个方向丢掉的区别更多。'],
    ['PCA选择影子最分散的方向','电脑只根据点的位置计算方差最大的方向，没有使用类别标签。同一个方向正着看、反着看是等价的。'],
    ['压缩会丢信息','原点到还原点的距离反映被丢掉的变化。对二维压一维，影子方差越大，平均平方还原误差越小。'],
    ['并非所有数据都有明显的主方向','近圆形的点在各方向同样分散；离群点会拉动均值与方向。PCA保留变化多的方向，不保证最适合分类。'],
    ['三维压成二维：保留一张平面','三维点沿垂线落到PCA平面，留下两个坐标；第三个方向的信息丢失。转动屏幕只是换个视角，计算结果不变。']
  ];
  let active=false,tab=0,angle=0,revealed=false,challenge='stripe',challengeRevealed=false,selected=0,yaw=.65,pitch=.35,plane=false,flatten=false,drag=null;
  const cloud3=C.dataset3(),model3=C.reduce3(cloud3,2);
  const fmt=(v,n=2)=>Number(v).toFixed(n),S=(tag,attrs={},value)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,String(v));if(value!==undefined)e.textContent=value;return e;},E=(tag,cls,value)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=value;return e;};
  const data=()=>C.dataset(tab===3?challenge:'stripe'),result=()=>C.project2(data(),angle),best=()=>C.pca2(data());
  const px=x=>135+x*29,py=y=>342-y*29;
  function feedback(value){$('pcFeedback').textContent=value;}
  function grid(box){
    for(let i=0;i<=5;i++){const x=135+i*58,y=52+i*58;box.append(S('line',{x1:x,y1:52,x2:x,y2:342,stroke:'#e8e0ed'}),S('line',{x1:135,y1:y,x2:425,y2:y,stroke:'#e8e0ed'}));if(i%2===0)box.append(S('text',{x,y:361,'text-anchor':'middle','font-size':10,fill:'#8e779c'},String(i*2)),S('text',{x:125,y:y+4,'text-anchor':'end','font-size':10,fill:'#8e779c'},String(10-i*2)));}
    box.append(S('text',{x:425,y:378,'text-anchor':'end','font-size':11,fill:'#806e8e'},'横向位置'),S('text',{x:135,y:35,'font-size':11,fill:'#806e8e'},'纵向位置'));
  }
  function draw2(){
    const box=$('pcPlot');box.replaceChildren();grid(box);
    const points=data(),r=result(),c=r.mean,axis=r.axis,center=[px(c[0]),py(c[1])],length=4.2,dx=axis[0]*length*29,dy=axis[1]*length*29;
    box.append(S('line',{x1:center[0]-dx,y1:center[1]+dy,x2:center[0]+dx,y2:center[1]-dy,stroke:'#9e7cbb','stroke-width':3,'data-pc-axis':'true'}));
    box.append(S('circle',{cx:center[0]+dx*.86,cy:center[1]-dy*.86,r:12,fill:'#fff',stroke:'#8d68ac','stroke-width':3,'data-pc-handle':'true',role:'slider',tabindex:active?0:-1,'aria-label':'拖动旋转投影线','aria-valuemin':'0','aria-valuemax':'179','aria-valuenow':String(angle)}));
    points.forEach((p,i)=>{const q=r.reconstructions[i],x=px(p[0]),y=py(p[1]),qx=px(q[0]),qy=py(q[1]),chosen=selected===i;
      box.append(S('line',{x1:x,y1:y,x2:qx,y2:qy,stroke:chosen?'#bd8e59':'#cfc0dd','stroke-width':chosen?2.3:1,'stroke-dasharray':chosen?'5 3':'3 4'}),S('circle',{cx:qx,cy:qy,r:chosen?6:3.8,fill:'#e7bd78',stroke:'#fff','stroke-width':1}));
      const g=S('g',{'data-pc-point':i,role:'button',tabindex:active?0:-1,'aria-label':'第'+(i+1)+'个点，原坐标'+fmt(p[0])+'、'+fmt(p[1])+'，投影值'+fmt(r.coordinates[i])});g.append(S('circle',{cx:x,cy:y,r:chosen?8:5.5,fill:chosen?'#a77abe':'#78a991',stroke:chosen?'#65427f':'#fff','stroke-width':chosen?2:1.4}));if(chosen)g.append(S('text',{x:x+10,y:y-10,'font-size':11,fill:'#7b5a91'},'点'+(i+1)));box.append(g);
    });
    box.append(S('circle',{cx:center[0],cy:center[1],r:5,fill:'#bd9468',stroke:'#fff','stroke-width':1.5}),S('text',{x:center[0]+9,y:center[1]+17,'font-size':11,fill:'#9a735e'},'平均位置'));
    $('pcMainNote').textContent=tab===2?'点与橙色影子之间的虚线表示还原时丢掉的距离。点击其他点继续比较。':'紫线经过平均位置。拖动线末端的圆环，或使用左侧滑块；黄色小点是投影后的影子。';
  }
  function drawShadow(){
    const box=$('pcShadowPlot');box.replaceChildren();const r=result(),values=r.coordinates,limit=Math.max(1,...values.map(Math.abs))*1.15,x=t=>32+(t+limit)/(2*limit)*276;
    box.append(S('line',{x1:32,y1:115,x2:308,y2:115,stroke:'#aa8bc2','stroke-width':3}),S('text',{x:32,y:148,'font-size':10,fill:'#917c9e'},fmt(-limit,1)),S('text',{x:x(0),y:148,'text-anchor':'middle','font-size':10,fill:'#917c9e'},'0 · 平均位置'),S('text',{x:308,y:148,'text-anchor':'end','font-size':10,fill:'#917c9e'},fmt(limit,1)));
    values.forEach((v,i)=>box.append(S('circle',{'data-pc-shadow':i,cx:x(v),cy:102-(i%3)*14,r:selected===i?6:4,fill:selected===i?'#bd935d':'#83aa93',stroke:'#fff','stroke-width':1})));box.append(S('text',{x:170,y:194,'text-anchor':'middle','font-size':11,fill:'#806a91'},'每个影子只用线上一个位置表示'));
    $('pcSideTitle').textContent=tab===2?'选中点 · 原点与影子':'一维影子 · 每个点只剩一个数';const p=data()[selected],q=r.reconstructions[selected],loss=(p[0]-q[0])**2+(p[1]-q[1])**2,detail=$('pcSideBody');detail.replaceChildren();const card=E('div','pc-formula');card.append(E('b','','点'+(selected+1)+'：('+fmt(p[0])+', '+fmt(p[1])+')'),E('p','','投影数值：'+fmt(r.coordinates[selected],3)+'；还原位置：('+fmt(q[0])+', '+fmt(q[1])+')。'));if(tab===2)card.append(E('p','','这个点丢掉的平方距离：'+fmt(loss,3)+'。转动方向线，看看怎样变化。'));detail.append(card);
    $('pcSideNote').textContent='影子越分散，说明这个方向保留的变化越多。影子轴上的0对应原数据的平均位置。';
  }
  function varianceChart(){const box=$('pcVarianceChart');box.replaceChildren();const pts=data(),max=Math.max(...Array.from({length:180},(_,a)=>C.project2(pts,a).variance))*1.08,xx=a=>45+a/180*620,yy=v=>192-v/max*155;
    for(let i=0;i<=3;i++){const y=192-i*155/3;box.append(S('line',{x1:45,y1:y,x2:665,y2:y,stroke:'#e8e0ed'}),S('text',{x:37,y:y+4,'text-anchor':'end','font-size':10,fill:'#8e799a'},fmt(i*max/3,1)));}
    box.append(S('polyline',{points:Array.from({length:181},(_,a)=>xx(a)+','+yy(C.project2(pts,a).variance)).join(' '),fill:'none',stroke:'#9775b0','stroke-width':2}),S('line',{x1:xx(angle),y1:25,x2:xx(angle),y2:193,stroke:'#c08a5f','stroke-dasharray':'5 4'}),S('circle',{cx:xx(angle),cy:yy(result().variance),r:6,fill:'#c08a5f'}));
    if((tab===1&&revealed)||(tab===3&&challengeRevealed)){const b=best();box.append(S('circle',{cx:xx(b.angle),cy:yy(b.variance),r:6,fill:'#75a88c'}),S('text',{x:Math.min(590,xx(b.angle)+8),y:Math.max(23,yy(b.variance)-9),'font-size':11,fill:'#5b8970'},b.ambiguous?'各方向一样':'电脑选择'));}
    for(const a of [0,45,90,135,180])box.append(S('text',{x:xx(a),y:216,'text-anchor':'middle','font-size':10,fill:'#8e799a'},a+'°'));box.append(S('text',{x:47,y:19,'font-size':11,fill:'#846e95'},'影子方差 ↑'));
  }
  function projectScreen(point){
    const [x,y,z]=point.map((value,i)=>value-model3.mean[i]),cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),xr=x*cy+y*sy,back=-x*sy+y*cy,yr=z*cp-back*sp,depth=z*sp+back*cp;
    const perspective=11/(11-depth);
    return{x:280+xr*42*perspective,y:204-yr*42*perspective,depth,scale:perspective};
  }
  function draw3(){
    const box=$('pcScene3');box.replaceChildren();const pts=cloud3,r=model3,center=r.mean,axes=r.axes;
    const world=(x,y,z)=>center.map((m,i)=>m+[x,y,z][i]);
    const floorZ=-2.6,cloudShiftZ=-1.1;
    const lower=point=>[point[0],point[1],point[2]+cloudShiftZ];
    const planeAt=(u,v)=>lower(center.map((m,i)=>m+axes[0][i]*u+axes[1][i]*v));
    const segment=(a,b,attrs={})=>{const p=projectScreen(a),q=projectScreen(b);return S('line',{x1:p.x,y1:p.y,x2:q.x,y2:q.y,...attrs});};
    box.append(S('rect',{x:0,y:0,width:560,height:400,fill:'#f8f7fc'}));
    // The reference grid is the XY plane; Z rises from its center.
    for(let n=-4;n<=4;n++){
      const major=n===0;
      box.append(segment(world(-4.5,n,floorZ),world(4.5,n,floorZ),{stroke:major?'#c0adce':'#dfd5e6','stroke-width':major?1.7:1,...(major?{'data-pc-grid-axis':'x'}:{})}));
      box.append(segment(world(n,-4.5,floorZ),world(n,4.5,floorZ),{stroke:major?'#c0adce':'#dfd5e6','stroke-width':major?1.7:1,...(major?{'data-pc-grid-axis':'y'}:{})}));
    }
    if(plane){
      const corners=[[-3.3,-2.5],[3.3,-2.5],[3.3,2.5],[-3.3,2.5]].map(([u,v])=>projectScreen(planeAt(u,v)));
      box.append(S('polygon',{'data-pc-plane':'true',points:corners.map(p=>p.x+','+p.y).join(' '),fill:'#cdb5dc','fill-opacity':.26,stroke:'#9677b1','stroke-width':2}));
    }
    const floorOrigin=projectScreen(world(0,0,floorZ)),origin=projectScreen(lower(center));
    box.append(S('circle',{'data-pc-xyz-origin':'true',cx:floorOrigin.x,cy:floorOrigin.y,r:4,fill:'#967ba9'}));
    for(const [vec,color,label]of [[[3.1,0,0],'#b580b0','X'],[[0,3.1,0],'#75a991','Y'],[[0,0,3.1],'#c99765','Z']]){
      const end=projectScreen(world(vec[0],vec[1],floorZ+vec[2]));
      box.append(S('line',{'data-pc-xyz-axis':label,x1:floorOrigin.x,y1:floorOrigin.y,x2:end.x,y2:end.y,stroke:color,'stroke-width':2.4}),S('circle',{cx:end.x,cy:end.y,r:4,fill:color}),S('text',{x:end.x+7,y:end.y-7,'font-size':13,'font-weight':600,fill:color},label));
    }
    for(const [axisIndex,color,label]of [[0,'#d37882','PC1'],[1,'#5aab86','PC2'],[2,'#6b9fcc','PC3']]){
      const length=[3,2,1.1][axisIndex],v=axes[axisIndex],end=projectScreen(lower(center.map((m,i)=>m+v[i]*length)));
      box.append(S('line',{'data-pc-axis3':label,x1:origin.x,y1:origin.y,x2:end.x,y2:end.y,stroke:color,'stroke-width':axisIndex===2?2.4:3.5,'stroke-linecap':'round'}),S('circle',{cx:end.x,cy:end.y,r:axisIndex===2?5:6,fill:color}),S('text',{x:end.x+8,y:end.y-8,'font-size':12,'font-weight':600,fill:color},label));
    }
    const draw=pts.map((p,i)=>({i,height:p[2]-center[2]+cloudShiftZ-floorZ,original:projectScreen(lower(p)),projected:projectScreen(lower(r.reconstructions[i]))})).sort((a,b)=>a.original.depth-b.original.depth);
    if(plane)for(const p of draw)box.append(S('line',{x1:p.original.x,y1:p.original.y,x2:p.projected.x,y2:p.projected.y,stroke:'#b69cc7','stroke-opacity':.42,'stroke-dasharray':'3 4'}),S('circle',{cx:p.projected.x,cy:p.projected.y,r:Math.max(1.8,2.6*p.projected.scale),fill:'#d6a46e','fill-opacity':.7}));
    for(const p of draw){
      const t=Math.max(0,Math.min(1,(p.original.depth+4)/8)),radius=Math.max(2.2,3.8*p.original.scale),opacity=.36+t*.6;
      box.append(S('circle',{'data-pc-3d-point':p.i,'data-pc-world-height':p.height,cx:p.original.x,cy:p.original.y,r:radius,fill:t>.5?'#4f9cba':'#85bbcc','fill-opacity':opacity,stroke:'#fff','stroke-opacity':.65,'stroke-width':.6}));
    }
    box.append(S('text',{x:18,y:25,'font-size':12,fill:'#775d8d'},plane?'淡紫色：PCA平面 · 橙点：投影位置':'拖动旋转视角 · 近处点更大、更亮'));
    $('pcMainNote').textContent='点云下缘靠近底部XY网格，X、Y轴贴着网格，Z轴向上。紫色PCA投影平面穿过点云中心，与底部网格不同；旋转视角不会改变PCA结果。';
  }
  function drawPlane2(){const box=$('pcPlanePlot');box.replaceChildren();const points=model3.coordinates,extent=Math.max(1,...points.flat().map(Math.abs))*1.18,x=t=>240+t/extent*180,y=t=>155-t/extent*115;
    box.append(S('line',{x1:42,y1:155,x2:438,y2:155,stroke:'#d9cce4'}),S('line',{x1:240,y1:23,x2:240,y2:287,stroke:'#d9cce4'}),S('text',{x:436,y:176,'text-anchor':'end','font-size':11,fill:'#8c769a'},'主方向1'),S('text',{x:246,y:28,'font-size':11,fill:'#8c769a'},'主方向2'));
    points.forEach((p,i)=>box.append(S('circle',{'data-pc-flat':i,cx:x(p[0]),cy:y(p[1]),r:5.5,fill:'#83aa92',stroke:'#fff','stroke-width':1.2})));
  }
  function numbers(){const box=$('pcNumbers');box.replaceChildren();const entries=tab===4?(()=>{const r=model3;return[['原来维度','3','X、Y、Z三个坐标'],['保留维度','2','压到一张平面'],['保留变化',fmt(r.ratio*100,1)+'%','丢掉第3方向']];})():(()=>{const r=result();return[['影子方差',fmt(r.variance,2),'越大，影子越分散'],['保留变化',fmt(r.ratio*100,1)+'%','相对于原始二维总变化'],['平均还原误差',fmt(r.error,2),'越小，丢掉得越少']];})();
    for(const [label,value,note]of entries){const e=E('div');e.append(E('span','',label),E('strong','',value),E('small','',note));box.append(e);}
  }
  function render(){root.dataset.stage=String(tab);for(let i=0;i<5;i++){$('pcPanel'+i).hidden=i!==tab;$('pcTab'+i).setAttribute('aria-selected',String(i===tab));$('pcTab'+i).tabIndex=i===tab?0:-1;}
    $('pcGuideNumber').textContent=String(tab+1).padStart(2,'0');$('pcGuideTitle').textContent=guide[tab][0];$('pcGuideAction').textContent=guide[tab][1];$('pcProgress').textContent=tab===4?'三维 → 二维':tab===3?names[challenge]:angle+'° · 二维 → 一维';
    // SVGElement.hidden is not reflected by every browser. Toggle the real attribute
    // so the shared [hidden] CSS rule switches between the 2D and 3D scenes.
    for(const [id,hide] of [['pcPlot',tab===4],['pcScene3',tab!==4],['pcShadowPlot',tab===4],['pcVarianceChart',![1,3].includes(tab)]])$(id).toggleAttribute('hidden',hide);
    $('pcSceneActions').hidden=tab!==4;$('pcAngleField').hidden=tab===4;$('pcTryAngle').hidden=tab!==0;$('pcResult2D').hidden=tab!==4||!flatten;
    $('pcAngle').value=String(angle);$('pcAngleValue').textContent=angle+'°';$('pcDatasetTag').textContent=tab===4?'三维空间':names[tab===3?challenge:'stripe'];$('pcMainTitle').textContent=tab===4?'三维点云 · 拖动改变观察视角':'原始二维点 · 拖动方向线';$('pcBottomTitle').textContent=tab===4?'三维压成二维，保留多少变化？':tab===1||tab===3?'角度改变，影子方差怎样变？':'现在的方向，保留了多少变化？';
    $('pcTakeawayTitle').textContent=takeaways[tab][0];$('pcTakeaway').textContent=takeaways[tab][1];$('pcPlane').textContent=plane?'隐藏PCA平面':'显示PCA平面';$('pcFlatten').textContent=flatten?'收起二维结果':'只看二维结果';
    root.querySelectorAll('button,input,select').forEach(e=>{e.disabled=!active;});for(let i=0;i<5;i++)$('pcPanel'+i).querySelectorAll('button,input,select').forEach(e=>{e.disabled=!active||tab!==i;});$('pcFlatten').disabled=!active||tab!==4||!plane;$('pcTryAngle').disabled=!active||tab!==0;$('pcAngle').disabled=!active||tab===4;
    $('pcSideBody').replaceChildren();$('pcFormula').replaceChildren();
    if(tab===4){draw3();drawPlane2();$('pcSideTitle').textContent='三维坐标怎样变成两个数？';const r=model3,card=E('div','pc-formula');card.append(E('b','','沿第三个方向压到平面'),E('p','','前两个方向保留'+fmt(r.ratio*100,1)+'%的总变化；第3方向保留'+fmt((1-r.ratio)*100,1)+'%，压平时丢失。'),E('p','','平均平方还原误差＝'+fmt(r.error,3)+'；旋转视角时这个数字不变。'));$('pcSideBody').append(card);$('pcSideNote').textContent=plane?'橙色点是落在平面上的位置；虚线连接原点和投影点。':'点击“显示PCA平面”，再观察每个点投到哪里。';$('pcBottomNote').textContent=flatten?'下方是每个三维点压平后的两个新坐标。坐标轴叫主方向1和主方向2。':'点“只看二维结果”后，观察原来三维点在平面上的排列。';$('pcFormula').append(E('p','','前两个方向的变化量＝'+fmt(r.eigenvalues[0],3)+'＋'+fmt(r.eigenvalues[1],3)+'；总变化量＝'+fmt(r.total,3)+'；保留比例＝'+fmt(r.ratio*100,1)+'%。'));}
    else{draw2();drawShadow();if(tab===1||tab===3)varianceChart();const r=result(),b=best();$('pcBottomNote').textContent=tab===1?revealed?'电脑选择'+fmt(b.angle,1)+'°，当前'+angle+'°。绿色点是最佳方向，橙色线是当前方向。':'先拖动线，猜方差曲线哪里最高；点击左侧按钮后揭晓。':tab===3?challengeRevealed?b.ambiguous?'这份圆形数据的各方向方差相同，没有唯一最佳方向。':'这份图案的PCA方向约'+fmt(b.angle,1)+'°。与斜长条比较。':'先自己选方向，再揭晓。':tab===2?'平均还原误差＝各点到影子平方距离的平均值。':'转动线，观察影子分散程度和还原误差。';$('pcFormula').append(E('p','','当前影子方差＝'+fmt(r.variance,3)+'；原始总方差＝'+fmt(r.total,3)+'；保留比例＝'+fmt(r.ratio*100,1)+'%。'),E('p','','平均重建误差＝'+fmt(r.error,3)+'；两者相加约为'+fmt(r.total,3)+'。'));}
    numbers();$('pcScene3').setAttribute('aria-disabled',String(!active));$('pcPlot').setAttribute('aria-disabled',String(!active));root.querySelectorAll('[data-pc-point]').forEach(e=>e.setAttribute('tabindex',active?0:-1));
  }
  function go(n){if(!active)return;tab=n;feedback(['先旋转线看影子，再点击“看看这个方向”。','猜曲线最高点，点击“揭晓电脑的方向”。','点一个点，观察它到还原点的距离。','换图案、选方向，再揭晓。','拖动三维图改变视角，然后显示PCA平面。'][n]);render();}
  root.querySelectorAll('[data-pc-tab]').forEach(b=>{b.addEventListener('click',()=>go(Number(b.dataset.pcTab)));b.addEventListener('keydown',e=>{if(!active||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const n=e.key==='Home'?0:e.key==='End'?4:(tab+(e.key==='ArrowRight'?1:4))%5;go(n);$('pcTab'+n).focus();});});
  $('pcAngle').addEventListener('input',()=>{if(!active||tab===4)return;angle=Number($('pcAngle').value);render();});$('pcTryAngle').addEventListener('click',()=>{if(!active||tab!==0)return;feedback('已选'+angle+'°。影子保留'+fmt(result().ratio*100,1)+'%的变化；再拖动试试，哪种方向更分散？');render();});
  $('pcReveal').addEventListener('click',()=>{if(!active||tab!==1)return;revealed=true;const b=best();feedback('电脑选约'+fmt(b.angle,1)+'°。你可以把线转到附近，也可以转开，比较方差和误差。');render();});$('pcUseBest').addEventListener('click',()=>{if(!active||tab!==2)return;angle=Math.round(best().angle);feedback('已转到电脑选择的方向。现在看虚线是否整体变短。');render();});
  $('pcDataset').addEventListener('change',()=>{if(!active||tab!==3)return;challenge=$('pcDataset').value;challengeRevealed=false;angle=0;selected=0;feedback('已换数据。先旋转方向线，猜最佳方向，再揭晓。');render();});$('pcChallengeReveal').addEventListener('click',()=>{if(!active||tab!==3)return;challengeRevealed=true;const b=best();feedback(b.ambiguous?'各方向同样分散，没有唯一最好方向。':'电脑选择约'+fmt(b.angle,1)+'°。绿色点标出曲线最高处；离群点可能改变这个方向。');render();});
  $('pcPlot').addEventListener('click',e=>{if(!active||tab===4)return;const p=e.target.closest('[data-pc-point]');if(p){selected=Number(p.dataset.pcPoint);render();}});$('pcPlot').addEventListener('keydown',e=>{if(!active)return;const p=e.target.closest('[data-pc-point]');if(p&&['Enter',' '].includes(e.key)){e.preventDefault();selected=Number(p.dataset.pcPoint);render();$('pcPlot').querySelector('[data-pc-point="'+selected+'"]')?.focus();}if(e.target.closest('[data-pc-handle]')&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();angle=C.normalizeAngle(angle+(e.key==='ArrowRight'?1:-1));render();$('pcPlot').querySelector('[data-pc-handle]')?.focus();}});
  function angleAt(e){const rect=$('pcPlot').getBoundingClientRect(),scale=Math.min(rect.width/560,rect.height/400),ox=(rect.width-560*scale)/2,oy=(rect.height-400*scale)/2,x=(e.clientX-rect.left-ox)/scale,y=(e.clientY-rect.top-oy)/scale,mean=C.center(data(),2),dx=(x-px(mean[0]))/29,dy=(py(mean[1])-y)/29;return C.normalizeAngle(Math.atan2(dy,dx)*180/Math.PI);}
  $('pcPlot').addEventListener('pointerdown',e=>{if(!active||tab===4||!e.target.closest('[data-pc-handle],[data-pc-axis]'))return;drag={kind:'angle',id:e.pointerId};$('pcPlot').setPointerCapture?.(e.pointerId);});$('pcPlot').addEventListener('pointermove',e=>{if(!active||drag?.kind!=='angle'||e.pointerId!==drag.id)return;angle=Math.round(angleAt(e))%180;render();});$('pcPlot').addEventListener('pointerup',e=>{if(drag?.kind==='angle'&&e.pointerId===drag.id)drag=null;});$('pcPlot').addEventListener('pointercancel',()=>{drag=null;});
  $('pcScene3').addEventListener('pointerdown',e=>{if(!active||tab!==4)return;drag={kind:'view',x:e.clientX,y:e.clientY,id:e.pointerId};$('pcScene3').setPointerCapture?.(e.pointerId);});$('pcScene3').addEventListener('pointermove',e=>{if(!active||drag?.kind!=='view'||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;yaw+=dx*.009;pitch=Math.max(-1.35,Math.min(1.35,pitch+dy*.009));drag.x=e.clientX;drag.y=e.clientY;draw3();});$('pcScene3').addEventListener('pointerup',e=>{if(drag?.kind==='view'&&e.pointerId===drag.id)drag=null;});$('pcScene3').addEventListener('pointercancel',()=>{drag=null;});
  for(const[id,dy,dp]of [['pcYawLeft',-.2,0],['pcYawRight',.2,0],['pcPitchUp',0,-.2],['pcPitchDown',0,.2]])$(id).addEventListener('click',()=>{if(!active||tab!==4)return;yaw+=dy;pitch=Math.max(-1.35,Math.min(1.35,pitch+dp));draw3();});
  $('pcPlane').addEventListener('click',()=>{if(!active||tab!==4)return;plane=!plane;if(!plane)flatten=false;feedback(plane?'平面已显示。橙色点是投影后的二维位置，再点“只看二维结果”。':'平面已隐藏，可以换个角度继续观察。');render();});$('pcFlatten').addEventListener('click',()=>{if(!active||tab!==4||!plane)return;flatten=!flatten;feedback(flatten?'下方展示压平后的两个新坐标。再转动三维视角，结果不会改变。':'二维结果已收起。');render();});$('pcResetView').addEventListener('click',()=>{if(!active||tab!==4)return;yaw=.65;pitch=.35;feedback('视角已回到初始角度；PCA结果保持相同。');render();});
  window.PCAExperience={activate(){active=true;if(!$('pcFeedback').textContent)feedback('先拖动方向线或滑块，再看看影子怎样散开。');render();},deactivate(){active=false;drag=null;render();}};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)window.PCAExperience.deactivate();else if(!root.hidden&&!$('experiencePage').hidden&&!$('helpDialog').open)window.PCAExperience.activate();});window.addEventListener('pagehide',()=>window.PCAExperience.deactivate());
})();
