(function(root){
  'use strict';
  const STICKERS = new Set(['cat','glasses','crown','blush','party','icecream','mustache','hearts','tears','bunny','none']);
  const FRESH_MS = 1000;
  function validAnchors(face){
    const point=p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=1);
    return face?.visible===true&&point(face.left_eye)&&point(face.right_eye)&&point(face.mouth)&&
      Array.isArray(face.box)&&face.box.length===4&&face.box.every(n=>Number.isFinite(n)&&n>=0&&n<=1)&&
      face.box[2]>face.box[0]&&face.box[3]>face.box[1]&&face.right_eye[0]>face.left_eye[0];
  }
  function faceGeometry(face,width,height){
    const left=[face.left_eye[0]*width,face.left_eye[1]*height],right=[face.right_eye[0]*width,face.right_eye[1]*height];
    const x=(left[0]+right[0])/2,y=(left[1]+right[1])/2,angle=Math.atan2(right[1]-left[1],right[0]-left[0]);
    return {x,y,angle,unit:Math.hypot(right[0]-left[0],right[1]-left[1])};
  }
  function polygon(ctx,points,fill,stroke){
    ctx.beginPath();ctx.moveTo(...points[0]);points.slice(1).forEach(p=>ctx.lineTo(...p));ctx.closePath();
    if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}
  }
  function ellipse(ctx,x,y,rx,ry,fill,stroke){
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}
  }
  function strokeLine(ctx,points,color,width){ctx.beginPath();ctx.moveTo(...points[0]);points.slice(1).forEach(p=>ctx.lineTo(...p));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
  function drawSticker(ctx,face,width,height,sticker){
    if(sticker==='none')return;
    const g=faceGeometry(face,width,height);if(g.unit<3)return;
    ctx.save();ctx.translate(g.x,g.y);ctx.rotate(g.angle);ctx.scale(g.unit,g.unit);ctx.lineWidth=.045;ctx.lineJoin='round';ctx.lineCap='round';
    // All artwork uses the eye distance as its unit; the same anchors drive position, scale and tilt.
    const mx=face.mouth[0]*width-g.x,my=face.mouth[1]*height-g.y;
    const mouth={x:(mx*Math.cos(g.angle)+my*Math.sin(g.angle))/g.unit,y:(my*Math.cos(g.angle)-mx*Math.sin(g.angle))/g.unit};
    const cheek=mouth.y*.6;
    if(sticker==='cat'){
      polygon(ctx,[[-1.05,-.6],[-1.1,-1.72],[-.33,-.85]],'#bda2df','#f4eafa');
      polygon(ctx,[[1.05,-.6],[1.1,-1.72],[.33,-.85]],'#bda2df','#f4eafa');
      polygon(ctx,[[-.94,-.84],[-.99,-1.42],[-.58,-.94]],'#efb3c8');
      polygon(ctx,[[.94,-.84],[.99,-1.42],[.58,-.94]],'#efb3c8');
      ellipse(ctx,-.82,cheek,.24,.12,'#f1a7bd99');ellipse(ctx,.82,cheek,.24,.12,'#f1a7bd99');
      for(const side of [-1,1]){
        for(let i=-1;i<=1;i++)strokeLine(ctx,[[side*.86,cheek+i*.11],[side*1.44,cheek+i*.19]],'#f5eafa',.035);
      }
    }else if(sticker==='glasses'){
      polygon(ctx,[[-1.02,-.22],[-.12,-.22],[-.19,.22],[-.36,.36],[-.77,.34],[-.94,.19]],'#29273e','#b3a3cf');
      polygon(ctx,[[.12,-.22],[1.02,-.22],[.94,.19],[.77,.34],[.36,.36],[.19,.22]],'#29273e','#b3a3cf');
      strokeLine(ctx,[[-.13,-.03],[0,-.09],[.13,-.03]],'#b3a3cf',.075);
      strokeLine(ctx,[[-1.19,-.13],[-1,-.05]],'#b3a3cf',.07);strokeLine(ctx,[[1,-.05],[1.19,-.13]],'#b3a3cf',.07);
      strokeLine(ctx,[[-.83,-.11],[-.6,.15]],'#ffffff55',.09);strokeLine(ctx,[[.38,-.11],[.61,.15]],'#ffffff55',.09);
    }else if(sticker==='crown'){
      polygon(ctx,[[-.91,-.94],[-1.04,-1.82],[-.48,-1.44],[0,-2.04],[.48,-1.44],[1.04,-1.82],[.91,-.94]],'#f3ce70','#fff1b8');
      strokeLine(ctx,[[-.88,-1.05],[.88,-1.05]],'#d99f46',.08);
      ellipse(ctx,0,-1.33,.12,.17,'#bc8bb9','#fff5d0');
      for(const p of [[-1.04,-1.82],[0,-2.04],[1.04,-1.82]])ellipse(ctx,...p,.075,.075,'#fff0b4');
    }else if(sticker==='blush'){
      ellipse(ctx,-.81,cheek,.33,.15,'#ef98b19c');ellipse(ctx,.81,cheek,.33,.15,'#ef98b19c');
      for(const side of [-1,1])for(let i=0;i<3;i++)strokeLine(ctx,[[side*(.65+i*.14),cheek-.09],[side*(.69+i*.14),cheek+.07]],'#d96d9577',.024);
      for(const side of [-1,1]){
        ctx.save();ctx.translate(side*1.13,-.44);for(let i=0;i<5;i++){ctx.rotate(Math.PI*2/5);ellipse(ctx,0,-.1,.08,.12,'#eac3ef');}ellipse(ctx,0,0,.055,.055,'#f8da8f');ctx.restore();
      }
    }else if(sticker==='party'){
      polygon(ctx,[[-.83,-.83],[.1,-2.24],[.82,-.84]],'#ab8ed2','#eeddfa');
      polygon(ctx,[[-.55,-1.25],[.63,-1.12],[.47,-1.42],[-.36,-1.54]],'#f3c685');
      ellipse(ctx,.1,-2.24,.15,.15,'#f5bdd1');ellipse(ctx,0,-.84,.88,.12,'#dec9ef','#f5eafa');
      const confetti=[[-1.4,-.9,'#e8abbe'],[1.4,-1.3,'#edcf81'],[-1.3,.4,'#a8d8cd'],[1.36,.22,'#c3b2eb']];
      for(const [x,y,color] of confetti){ctx.save();ctx.translate(x,y);ctx.rotate(x);polygon(ctx,[[-.05,-.13],[.05,-.13],[.05,.13],[-.05,.13]],color);ctx.restore();}
    }else if(sticker==='icecream'){
      ctx.save();ctx.translate(mouth.x+.63,mouth.y+.08);ctx.rotate(.3);
      polygon(ctx,[[-.37,.12],[.37,.12],[0,1.05]],'#e7b77e','#fff0d6');
      for(let i=0;i<3;i++){
        const y=.28+i*.18,w=.28-i*.06;strokeLine(ctx,[[-w,y],[w,y+.14]],'#ca955f',.025);strokeLine(ctx,[[w,y],[-w,y+.14]],'#ca955f',.025);
      }
      ellipse(ctx,0,-.06,.44,.4,'#f6bdd4','#fff0f6');ellipse(ctx,-.19,.18,.16,.11,'#f6bdd4');ellipse(ctx,.16,.18,.18,.11,'#f6bdd4');
      ellipse(ctx,-.08,-.45,.28,.24,'#fff0d1','#fff7e8');ellipse(ctx,.06,-.68,.1,.1,'#e787a9');
      for(const [x,y,c] of [[-.22,-.1,'#a89cdb'],[.1,-.14,'#ffffff'],[.22,.01,'#d78f9e']])strokeLine(ctx,[[x,y],[x+.08,y-.04]],c,.035);
      ctx.restore();
    }else if(sticker==='mustache'){
      ctx.save();ctx.translate(mouth.x,mouth.y-.18);ctx.fillStyle='#584252';
      for(const side of [-1,1]){
        ctx.save();ctx.scale(side,1);ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(.22,-.36,.47,-.07,.59,-.08);ctx.bezierCurveTo(.72,-.09,.78,-.2,.77,-.28);ctx.bezierCurveTo(.99,.22,.4,.43,0,.14);ctx.closePath();ctx.fill();ctx.restore();
      }
      ctx.restore();
    }else if(sticker==='hearts'){
      for(const x of [-.52,.52]){
        ctx.save();ctx.translate(x,-.02);ctx.beginPath();ctx.moveTo(0,.3);ctx.bezierCurveTo(-.85,-.15,-.2,-.62,0,-.25);ctx.bezierCurveTo(.2,-.62,.85,-.15,0,.3);ctx.closePath();ctx.fillStyle='#ec7fa2';ctx.fill();ctx.strokeStyle='#ffe2ed';ctx.stroke();ellipse(ctx,-.13,-.17,.06,.09,'#ffffffa0');ctx.restore();
      }
    }else if(sticker==='tears'){
      for(const x of [-.59,.59]){
        ctx.save();ctx.translate(x,.14);ctx.beginPath();ctx.moveTo(-.13,0);ctx.bezierCurveTo(-.1,.4,-.27,.8,-.13,1.02);ctx.bezierCurveTo(.05,1.19,.24,1.02,.15,.78);ctx.lineTo(.14,0);ctx.closePath();ctx.fillStyle='#80cbeaaf';ctx.fill();ctx.strokeStyle='#d8f5ff';ctx.stroke();strokeLine(ctx,[[-.04,.3],[-.06,.79]],'#f1fbff99',.045);ctx.restore();
      }
    }else if(sticker==='bunny'){
      for(const side of [-1,1]){
        ctx.save();ctx.translate(side*.72,-.91);ctx.rotate(side*.18);ellipse(ctx,0,-.65,.26,.87,'#fff1f4','#ded0ec');ellipse(ctx,0,-.65,.12,.63,'#f0b6d0');ctx.restore();
      }
      ellipse(ctx,-.87,cheek,.22,.13,'#eea5c5aa');ellipse(ctx,.87,cheek,.22,.13,'#eea5c5aa');
    }
    ctx.restore();
  }
  function drawCaption(ctx,text,width,height){
    text=Array.from(String(text).trim()).slice(0,24).join('');if(!text)return;
    ctx.save();const size=Math.round(width*.05);ctx.font=`700 ${size}px "Microsoft YaHei", sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.lineJoin='round';ctx.lineWidth=Math.max(3,size*.17);ctx.strokeStyle='#292335';ctx.fillStyle='#fffaf4';
    const lines=[''];for(const char of text){const last=lines.length-1;if(ctx.measureText(lines[last]+char).width>width*.87&&lines[last]&&last===0)lines.push(char);else lines[lines.length-1]+=char;}
    lines.forEach((line,i)=>{const y=height-size*.95-(lines.length-1-i)*size*1.3;ctx.strokeText(line,width/2,y);ctx.fillText(line,width/2,y);});ctx.restore();
  }

  class MemeController{
    constructor(){
      this.$=id=>root.document.getElementById(id);this.canvas=this.$('memeCanvas');this.ctx=this.canvas.getContext('2d');
      this.frame=root.document.createElement('canvas');this.frameCtx=this.frame.getContext('2d');
      this.active=false;this.ready=true;this.stream=null;this.starting=false;this.epoch=0;this.raf=null;this.timer=null;this.request=null;
      this.face=null;this.lastFace=0;this.sticker='cat';this.photoUrl=null;this.captureId=0;
      this.$('memeCameraButton').addEventListener('click',()=>this.stream||this.starting?this.stopCamera('摄像头已关闭，可随时重新开启'):this.startCamera());
      this.$('memeCaptureButton').addEventListener('click',()=>this.capture());
      root.document.querySelectorAll('[data-sticker]').forEach(button=>button.addEventListener('click',()=>{
        if(!STICKERS.has(button.dataset.sticker))return;this.sticker=button.dataset.sticker;
        root.document.querySelectorAll('[data-sticker]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
      }));
      root.document.querySelectorAll('[data-caption]').forEach(button=>button.addEventListener('click',()=>{this.$('memeCaption').value=button.dataset.caption;}));
      root.document.addEventListener('visibilitychange',()=>{if(root.document.hidden)this.stopCamera('页面已隐藏，摄像头已关闭。回来后重新开启即可。');});
      root.addEventListener('pagehide',()=>this.deactivate());
    }
    status(text,kind=''){this.$('memeStatus').textContent=text;this.$('memeStatus').dataset.kind=kind;}
    activate(ready=true){this.active=true;this.ready=ready;this.$('memeCameraButton').disabled=!ready;if(!ready)this.status('人脸模型尚未就绪，请检查程序文件是否完整。','error');}
    deactivate(){this.active=false;this.stopCamera();this.clearPhoto();}
    isFresh(){return !!this.stream&&!!this.face&&performance.now()-this.lastFace<FRESH_MS;}
    clearFace(){this.face=null;this.$('memeCaptureButton').disabled=true;}
    async startCamera(){
      if(!this.active||!this.ready||this.starting||this.stream||root.document.hidden)return;
      if(!root.navigator.mediaDevices?.getUserMedia){this.status('请使用 Chrome 或 Edge，通过本机 localhost 打开后再试。','error');return;}
      const epoch=++this.epoch;this.starting=true;let opened=null;
      this.$('memeCameraLabel').textContent='取消开启';this.status('请允许摄像头权限，让一张脸清晰入镜。');
      try{
        opened=await root.navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false});
        if(epoch!==this.epoch||!this.active||root.document.hidden){opened.getTracks().forEach(t=>t.stop());return;}
        this.stream=opened;const video=this.$('memeVideo');video.srcObject=opened;await video.play();
        if(epoch!==this.epoch||!this.active)return;
        if(!video.videoWidth||!video.videoHeight)throw new Error('VideoNotReady');
        this.canvas.width=Math.min(960,video.videoWidth);this.canvas.height=Math.round(this.canvas.width*video.videoHeight/video.videoWidth);
        this.$('memeStage').style.aspectRatio=`${this.canvas.width}/${this.canvas.height}`;
        this.$('memePlaceholder').hidden=true;this.$('memeCameraLabel').textContent='关闭摄像头';
        opened.getVideoTracks().forEach(track=>track.addEventListener('ended',()=>{if(epoch===this.epoch)this.stopCamera('摄像头连接已断开，请重新开启。');}));
        this.status('正在寻找人脸，首次使用正在准备模型…');this.renderLoop();this.track(epoch);
      }catch(error){
        if(epoch!==this.epoch)return;
        this.stopCamera();
        const messages={NotAllowedError:'摄像头权限未允许，请在地址栏授权后重试。',NotFoundError:'没有找到摄像头，请连接设备后重试。',NotReadableError:'摄像头被其他程序占用，请关闭占用程序后重试。'};
        this.status(messages[error.name]||'摄像头启动失败，请重新开启。','error');
      }finally{if(epoch===this.epoch)this.starting=false;}
    }
    stopCamera(message='先选一款贴纸，再开启摄像头'){
      this.epoch++;this.captureId++;clearTimeout(this.timer);this.timer=null;this.request?.abort();this.request=null;
      root.cancelAnimationFrame(this.raf);this.raf=null;const stream=this.stream;this.stream=null;stream?.getTracks().forEach(t=>t.stop());
      this.starting=false;this.clearFace();this.lastFace=0;this.$('memeVideo').srcObject=null;
      this.$('memePlaceholder').hidden=false;this.$('memeCameraLabel').textContent='开启摄像头';this.$('memeCameraButton').disabled=!this.ready;
      this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height);this.frame.width=1;this.frame.height=1;this.status(message);
    }
    renderLoop(){
      if(!this.active||!this.stream)return;
      this.draw(true);this.$('memeCaptureButton').disabled=!this.isFresh();
      if(this.face&&!this.isFresh()){this.clearFace();this.status('正在重新定位，请面向镜头并保持光线充足。');}
      this.raf=root.requestAnimationFrame(()=>this.renderLoop());
    }
    draw(guides){
      const ctx=this.ctx,w=this.canvas.width,h=this.canvas.height;
      ctx.save();ctx.translate(w,0);ctx.scale(-1,1);ctx.drawImage(this.$('memeVideo'),0,0,w,h);ctx.restore();
      if(this.isFresh()){
        drawSticker(ctx,this.face,w,h,this.sticker);
        if(guides&&this.$('memeShowAnchors').checked){
          for(const key of ['left_eye','right_eye','mouth']){const p=this.face[key];ellipse(ctx,p[0]*w,p[1]*h,3.5,3.5,'#9fe8d4','#ffffff');}
        }
      }
      drawCaption(ctx,this.$('memeCaption').value,w,h);
    }
    async track(epoch){
      if(epoch!==this.epoch||!this.active||!this.stream)return;
      const started=performance.now();let timeout;
      try{
        const video=this.$('memeVideo'),ratio=Math.min(1,480/video.videoWidth,360/video.videoHeight);
        this.frame.width=Math.max(1,Math.round(video.videoWidth*ratio));this.frame.height=Math.max(1,Math.round(video.videoHeight*ratio));
        this.frameCtx.save();this.frameCtx.translate(this.frame.width,0);this.frameCtx.scale(-1,1);this.frameCtx.drawImage(video,0,0,this.frame.width,this.frame.height);this.frameCtx.restore();
        const blob=await new Promise(resolve=>this.frame.toBlob(resolve,'image/jpeg',.8));if(epoch!==this.epoch)return;if(!blob)throw new Error('EmptyFrame');
        const form=new FormData();form.append('image',blob,'frame.jpg');const controller=new AbortController();this.request=controller;
        timeout=setTimeout(()=>controller.abort(),5000);
        const response=await root.fetch('/api/meme/track',{method:'POST',body:form,signal:controller.signal});if(epoch!==this.epoch)return;
        if(response.status===429){this.clearFace();this.status('本机正在处理其他画面，稍后继续定位。');return;}
        const result=await response.json();if(epoch!==this.epoch)return;
        if(!response.ok){const message=typeof result.detail==='string'?result.detail:'人脸定位暂不可用，请稍后重试。';if(response.status===503){this.stopCamera();this.status(message,'error');return;}throw new Error(message);}
        if(performance.now()-started>=FRESH_MS){this.clearFace();this.status('正在准备人脸定位，请稍等并保持入镜。');return;}
        if(validAnchors(result)){
          const old=this.isFresh()?this.face:null;
          // Light smoothing reduces landmark jitter; large motion immediately resets the anchor.
          const smooth=old&&Math.abs(old.left_eye[0]-result.left_eye[0])<.16;
          this.face={...result};if(smooth)for(const key of ['left_eye','right_eye','mouth'])this.face[key]=result[key].map((v,i)=>old[key][i]*.25+v*.75);
          this.lastFace=started;this.status(result.face_count>1?'发现多张脸，贴纸跟随画面中最大的一张脸；建议单人体验。':'贴纸已就位！移动或轻轻歪头试试看。','tracked');
          this.$('memeCaptureButton').disabled=false;
        }else{this.clearFace();this.status('没有找到清晰的正面人脸，请靠近镜头、调整光线。');}
      }catch(error){
        if(epoch!==this.epoch)return;this.clearFace();
        this.status(error.name==='AbortError'?'定位响应较慢，正在重试。':error.message==='Failed to fetch'?'本机服务连接中断，请检查启动窗口。':error.message==='EmptyFrame'?'摄像头还未准备好，正在重试。':error.message,'error');
      }finally{
        clearTimeout(timeout);if(epoch===this.epoch&&this.active&&this.stream){this.request=null;this.timer=setTimeout(()=>this.track(epoch),Math.max(100,250-(performance.now()-started)));}
      }
    }
    capture(){
      if(!this.active||!this.isFresh())return;
      const epoch=this.epoch,id=++this.captureId;this.draw(false);
      this.canvas.toBlob(blob=>{
        if(!blob||epoch!==this.epoch||id!==this.captureId||!this.active)return;
        this.clearPhoto();this.photoUrl=root.URL.createObjectURL(blob);this.$('memePhotoPreview').src=this.photoUrl;
        const link=this.$('memeDownload');link.href=this.photoUrl;link.download=`我的表情包-${Date.now()}.png`;this.$('memePhoto').hidden=false;
        this.status('表情已拍下，点击“保存 PNG 图片”下载。','tracked');
      },'image/png');
    }
    clearPhoto(){if(this.photoUrl)root.URL.revokeObjectURL(this.photoUrl);this.photoUrl=null;this.$('memePhoto').hidden=true;this.$('memePhotoPreview').removeAttribute('src');this.$('memeDownload').removeAttribute('href');}
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={validAnchors,faceGeometry,drawSticker,drawCaption,MemeController,STICKERS};
  if(root.document){let instance;root.MemeExperience={activate(ready=true){if(!instance)instance=new MemeController();instance.activate(ready);},deactivate(){instance?.deactivate();}};}
})(typeof window!=='undefined'?window:globalThis);
