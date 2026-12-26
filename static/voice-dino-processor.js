/* Continuous 16 kHz mono PCM; 100 ms packets retain phonemes across boundaries. */
class DinoPCMProcessor extends AudioWorkletProcessor {
  constructor(){super();this.samples=[];this.position=0;this.packet=new Int16Array(1600);this.offset=0;this.energy=0;}
  process(inputs){
    const channels=inputs[0];if(!channels?.length)return true;
    const count=channels[0].length;
    for(let i=0;i<count;i++){let value=0;for(const channel of channels)value+=channel[i]/channels.length;this.samples.push(value);}
    const step=sampleRate/16000;
    while(this.position+1<this.samples.length){
      const index=Math.floor(this.position),fraction=this.position-index;
      const value=Math.max(-1,Math.min(1,this.samples[index]*(1-fraction)+this.samples[index+1]*fraction));
      this.packet[this.offset++]=Math.round(value*32767);this.energy+=value*value;this.position+=step;
      if(this.offset===1600){const data=this.packet.buffer;this.port.postMessage({pcm:data,level:Math.sqrt(this.energy/1600)},[data]);this.packet=new Int16Array(1600);this.offset=0;this.energy=0;}
    }
    const used=Math.min(Math.floor(this.position),this.samples.length-1);if(used){this.samples.splice(0,used);this.position-=used;}
    return true;
  }
}
registerProcessor('dino-pcm',DinoPCMProcessor);
