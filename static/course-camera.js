'use strict';
(() => {
  class CourseCamera {
    constructor(onState){this.onState=onState;this.epoch=0;this.stream=null;this.phase='idle';}
    stop(message='摄像头已关闭。') {this.epoch++;this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;this.phase='idle';this.onState(this.phase,message);}
    async start(video){
      if(this.phase!=='idle')return;const token=++this.epoch;this.phase='starting';this.onState(this.phase,'请允许摄像头，拍摄时只放一件主要物品。');
      try{
        if(!navigator.mediaDevices?.getUserMedia)throw Error('当前地址无法使用摄像头。请在本机 localhost 或 HTTPS 访问，也可以上传本地图片或选用课堂素材。');
        const stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480}},audio:false});
        if(token!==this.epoch){stream.getTracks().forEach(t=>t.stop());return;}
        this.stream=stream;video.srcObject=stream;await video.play();
        if(token!==this.epoch){stream.getTracks().forEach(t=>t.stop());return;}
        this.phase='live';this.onState(this.phase,'摄像头已开启。先选择要保存的类别，再拍摄一张。');
        for(const track of stream.getTracks())track.addEventListener?.('ended',()=>{if(token===this.epoch)this.stop('摄像头连接已中断，请重新开启。');},{once:true});
      }catch(error){if(token===this.epoch)this.stop(error.name==='NotAllowedError'?'摄像头未获允许。可在地址栏允许，或改用上传图片、课堂素材。':error.message||'摄像头无法开启。');}
    }
    async capture(video){
      if(this.phase!=='live'||!video.videoWidth)throw Error('画面还未准备好，请稍后再拍摄。');
      const token=this.epoch,canvas=document.createElement('canvas'),scale=Math.min(1,1024/video.videoWidth);
      canvas.width=Math.round(video.videoWidth*scale);canvas.height=Math.round(video.videoHeight*scale);
      canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.9));
      if(token!==this.epoch||!blob)throw Error('拍摄已取消，请重新开启摄像头。');return blob;
    }
  }
  window.CourseCamera=CourseCamera;
})();
