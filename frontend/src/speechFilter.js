// Filter each full recognition snapshot, including interim results.
 // A later snapshot can still expand "thank you" to "thank you for asking".
export function cleanTranscript(text){
 const phrase=String.raw`\bthank[\s-]*you\b`
 const end=String.raw`[\s.!?,;:…'"“”‘’—–-]*`
 // Drop repeated runs even when the recognizer omits sentence boundaries.
 const repeated=new RegExp('(?:'+phrase+end+'){2,}', 'gi')
 const isolated=new RegExp('(^|[.!?…;]\\s*)'+end+phrase+'(?=$|[.!?…;])'+end,'gi')
 const trailing=new RegExp(phrase+end+'$','i')
 return text.trim()
  .replace(repeated,'')
  .replace(isolated,(_,boundary)=>boundary?boundary.trimEnd()+' ':'')
  .replace(trailing,'')
  .trim()
}

export function rms(frame){
 let power=0
 for(const sample of frame)power+=sample*sample
 return Math.sqrt(power/frame.length)
}

// Keep 200 ms before speech and 500 ms after it for soft consonants.
// Frames are 100 ms at 16 kHz. Never stream an unlimited quiet tail.
export function audioGate(){
 let tail=0
 const prior=[]
 return (frame,level)=>{
  if(level>=.0025)tail=6
  if(tail>0){
   tail--
   return [...prior.splice(0),frame]
  }
  prior.push(frame)
  if(prior.length>2)prior.shift()
  return []
 }
}

