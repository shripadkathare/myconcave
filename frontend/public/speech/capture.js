// Convert the device sample rate to Whistle's mono 16 kHz PCM.
class MicInput extends AudioWorkletProcessor {
 constructor(){
  super()
  this.frame=new Float32Array(1600)
  this.used=this.phase=this.sum=this.count=0
  this.port.onmessage=()=>{
   this.ended=true
   if(this.used)this.port.postMessage(this.frame.slice(0,this.used))
   this.port.postMessage(null)
  }
 }
 process(inputs){
  if(this.ended)return false
  const channel=inputs[0][0]
  if(!channel)return true
  for(let i=0;i<channel.length;i++){
   this.sum+=channel[i];this.count++;this.phase+=16000
   if(this.phase>=sampleRate){
    this.phase-=sampleRate
    this.frame[this.used++]=this.sum/this.count
    this.count=this.sum=0
    if(this.used===this.frame.length){
     this.port.postMessage(this.frame)
     this.used=0
    }
   }
  }
  return true
 }
}
registerProcessor('mic-input',MicInput)
