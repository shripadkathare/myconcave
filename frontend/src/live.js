import {audioGate,rms} from './speechFilter'
 export const supportsWhistle=!!(window.Worker&&window.WebAssembly&&window.AudioWorkletNode&&navigator.mediaDevices?.getUserMedia&&(window.AudioContext||window.webkitAudioContext))

// One in-flight inference per interview turn. Batch queued frames when a
// device decodes slower than speech. Only the pending suffix can be revised.
export function whistle({prepared,onReady,onText,onFinish,onFailure,onLevel}){
 const gate=audioGate()
 let worker,ctx,stream=prepared,node,source,watchdog,flushTimer
 let closed=false,stopping=false,ready=false,captured=false,processing=false
 let queued=[],size=0,confirmed=''
 function release(){
  stream?.getTracks().forEach(t=>t.stop())
  source?.disconnect();node?.disconnect()
  if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{})
  ctx=null
 }
 function abort(){
  closed=true;clearTimeout(watchdog);clearTimeout(flushTimer)
  worker?.terminate();release();queued=[]
 }
 function fail(e){
  if(closed)return
  abort();onFailure(e?.name==='NotAllowedError')
 }
 function watch(){clearTimeout(watchdog);watchdog=setTimeout(fail,60000)}
 function pump(){
  if(closed||processing||!ready)return
  if(!size&&captured){processing=true;watch();worker.postMessage(null);return}
  if(size<14400&&!captured)return
  const part=new Float32Array(Math.min(64000,size))
  let cursor=0
  while(cursor<part.length){
   const head=queued[0],take=Math.min(head.length,part.length-cursor)
   part.set(head.subarray(0,take),cursor);cursor+=take
   if(take===head.length)queued.shift();else queued[0]=head.subarray(take)
  }
  size-=cursor;processing=true;watch();worker.postMessage(part,[part.buffer])
 }
 function finishCapture(){
  if(captured||closed)return
  captured=true;release();pump()
 }
 function stop(){
  if(stopping||closed)return
  stopping=true;node.port.postMessage('finish')
  stream.getTracks().forEach(t=>t.stop())
  flushTimer=setTimeout(finishCapture,500)
 }
 async function start(){
  watch()
  ctx=new (window.AudioContext||window.webkitAudioContext)()
  await ctx.resume()
  if(closed)return
  worker=new Worker('/speech/stream.js')
  worker.onerror=fail
  const loaded=new Promise(resolve=>{
   worker.onmessage=({data})=>{
    if(closed)return
    if(data.error){fail();return}
    if(data.ready){ready=true;resolve();return}
    clearTimeout(watchdog);processing=false
    confirmed=[confirmed,data.text].filter(Boolean).join(' ').trim()
    onText([confirmed,data.pending].filter(Boolean).join(' ').trim())
    if(data.done){abort();onFinish(confirmed);return}
    pump()
   }
  })
  await Promise.all([loaded,ctx.audioWorklet.addModule('/speech/capture.js')])
  if(closed)return
  stream=prepared||await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}})
  if(closed){release();return}
  source=ctx.createMediaStreamSource(stream)
  node=new AudioWorkletNode(ctx,'mic-input',{channelCount:1})
  node.port.onmessage=({data})=>{
   if(closed||captured)return
   if(!data){finishCapture();return}
   const level=rms(data)
   onLevel(Math.min(1,level*10))
   for(const frame of gate(data,level)){
    queued.push(frame);size+=frame.length
   }
   pump()
  }
  node.onprocessorerror=fail
  stream.getAudioTracks()[0].onended=()=>{if(!stopping)fail()}
  source.connect(node);node.connect(ctx.destination)
  clearTimeout(watchdog);onReady()
 }
 start().catch(fail)
 return {stop,abort}
}


