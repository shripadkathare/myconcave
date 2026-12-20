// All inference happens in this worker. Only text leaves the worker.
importScripts('cactus.js')
let runtime,lang,out,model,received=false
const capacity=65536
async function start(){
 const response=await fetch('whistle.bin')
 if(!response.ok)throw Error('Weights unavailable')
 const bytes=new Uint8Array(await response.arrayBuffer())
 const m=runtime=await createCactus()
 model=m._malloc(bytes.length)
 m.HEAPU8.set(bytes,model)
 if(m._cactus_load(model,BigInt(bytes.length))<0||!(m._cactus_models()&2))throw Error('Speech unavailable')
 lang=m._malloc(3);m.HEAPU8.set([101,110,0],lang)
 out=m._malloc(capacity)
 postMessage({ready:true})
}
const fail=()=>postMessage({error:true})
onmessage=({data})=>{
 const m=runtime
 try{
  if(!data){
   if(!received){postMessage({done:true});return}
   if(m._cactus_stream_transcribe_stop(out,capacity)<0)throw Error()
   postMessage({done:true,text:JSON.parse(m.UTF8ToString(out)).text})
   return
  }
  const ptr=m._malloc(data.byteLength)
  try{
   m.HEAPU8.set(new Uint8Array(data.buffer),ptr)
   if(m._cactus_stream_transcribe_process(ptr,data.length,lang,0,out,capacity)<0)throw Error()
   received=true
   const {text,pending}=JSON.parse(m.UTF8ToString(out))
   postMessage({text,pending})
  }finally{m._free(ptr)}
 }catch{fail()}
}
start().catch(fail)
