import {rms} from './speechFilter'
let worker
export async function transcribe(blob){
 const audio=new (window.AudioContext||window.webkitAudioContext)()
 let buffer
 try{buffer=await audio.decodeAudioData(await blob.arrayBuffer())}finally{await audio.close()}
 const offline=new OfflineAudioContext(1,Math.ceil(buffer.duration*16000),16000)
 const source=offline.createBufferSource()
 source.buffer=buffer;source.connect(offline.destination);source.start()
 const samples=(await offline.startRendering()).getChannelData(0)
 let audible=false
 for(let i=0;i<samples.length;i+=1600){
  if(rms(samples.subarray(i,i+1600))>=.0025){audible=true;break}
 }
 if(!audible)return ''
 return new Promise((resolve,reject)=>{
 worker??=new Worker(new URL('./whisper.js',import.meta.url),{type:'module'})
 const fail=()=>{clearTimeout(timeout);worker.terminate();worker=null;reject(Error())}
 const timeout=setTimeout(fail,180000)
 worker.onerror=fail
 worker.onmessage=({data})=>{clearTimeout(timeout);if(data.error)fail();else resolve(data.text.trim())}
 worker.postMessage(samples)
 })
}
export async function record(onStop,onError,onLevel,prepared){
 const stream=prepared||await navigator.mediaDevices.getUserMedia({audio:true})
 try{
 const recorder=new MediaRecorder(stream)
 const chunks=[]
 const context=new (window.AudioContext||window.webkitAudioContext)()
 const analyser=context.createAnalyser()
 context.createMediaStreamSource(stream).connect(analyser)
 const frame=new Float32Array(analyser.fftSize)
 const meter=setInterval(()=>{
  analyser.getFloatTimeDomainData(frame)
  onLevel(Math.min(1,rms(frame)*10))
 },50)
 const stopTracks=()=>{
  clearInterval(meter)
  if(context.state!=='closed')context.close().catch(()=>{})
  stream.getTracks().forEach(track=>track.stop())
 }
 let discard=false
 const timer=setTimeout(()=>{if(recorder.state!=='inactive')recorder.stop()},180000)
 recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
 recorder.onerror=()=>{discard=true;stopTracks();clearTimeout(timer);onError()}
 recorder.onstop=()=>{stopTracks();clearTimeout(timer);if(!discard)onStop(new Blob(chunks,{type:recorder.mimeType}))}
 recorder.start()
 return {stop(){if(recorder.state!=='inactive')recorder.stop()},abort(){discard=true;this.stop();stopTracks()}}
 }catch(e){stream.getTracks().forEach(t=>t.stop());throw e}
}


