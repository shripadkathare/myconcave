"use client"

import {useEffect,useRef,useState} from "react"
import {cn} from "@/lib/utils"
import {Progress} from "@/components/ui/progress"
import {X,Check,Play,ArrowRight,RotateCcw,Mic,Camera,Wifi,Volume2} from "lucide-react"

type State="checking"|"ready"|"failed"|"off"
type Props={
 roles:string[]
 role:string
 total:number
 setRole:(role:string)=>void
 setTotal:(total:number)=>void
 voice:boolean
 camera:State
 stream:MediaStream|null
 toggleCamera:(enabled:boolean)=>void
 toggleVoice:(enabled:boolean)=>void
 dismiss:()=>void
 proceed:()=>void
}

function useConnection(){
 const [connection,set]=useState<State>("checking")
 const [attempt,retry]=useState(0)
 useEffect(()=>{
  let active=true
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),5000)
  const refresh=()=>retry(n=>n+1)
  window.addEventListener("online",refresh)
  window.addEventListener("offline",refresh)
  set("checking")
  if(!navigator.onLine)set("failed")
  else fetch("https://www.gstatic.com/generate_204",{
   mode:"no-cors",credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer",
   signal:controller.signal
  }).then(()=>{if(active)set("ready")},()=>{if(active)set("failed")})
  return ()=>{
   active=false
   controller.abort()
   clearTimeout(timer)
   window.removeEventListener("online",refresh)
   window.removeEventListener("offline",refresh)
  }
 },[attempt])
 return [connection,()=>retry(n=>n+1)] as const
}

function useMicrophone(voice:boolean){
 const [mic,set]=useState<State>("checking")
 const [attempt,retry]=useState(0)
 const meter=useRef<HTMLMeterElement>(null)
 useEffect(()=>{
  if(!voice)return
  let closed=false,feed:MediaStream|undefined,ctx:AudioContext|undefined,timer:number
  function release(){
   window.clearInterval(timer)
   feed?.getTracks().forEach(t=>t.stop())
   if(ctx&&ctx.state!=="closed")void ctx.close()
  }
  function fail(){release();if(!closed)set("failed")}
  async function test(){
   set("checking")
   try{
    feed=await navigator.mediaDevices.getUserMedia({audio:true,video:false})
    if(closed){release();return}
    const track=feed.getAudioTracks()[0]
    if(!track||track.readyState!=="live")return fail()
    track.onended=fail
    track.onmute=()=>set("failed")
    track.onunmute=()=>set("ready")
    ctx=new AudioContext()
    const analyser=ctx.createAnalyser()
    ctx.createMediaStreamSource(feed).connect(analyser)
    const samples=new Float32Array(analyser.fftSize)
    timer=window.setInterval(()=>{
     analyser.getFloatTimeDomainData(samples)
     let peak=0
     for(const v of samples)peak=Math.max(peak,Math.abs(v))
     if(meter.current)meter.current.value=Math.min(1,peak*5)
    },80)
    set(track.muted?"failed":"ready")
   }catch{fail()}
  }
  void test()
  return ()=>{closed=true;release()}
 },[voice,attempt])
 return {mic:voice?mic:"off" as State,meter,retryMic:()=>retry(n=>n+1)}
}

export default function OnboardingBlock({roles,role,total,setRole,setTotal,voice,camera,stream,toggleCamera,toggleVoice,dismiss,proceed}:Props){

 const preview=useRef<HTMLVideoElement>(null)
 const [connection,reconnect]=useConnection()
 const {mic,meter,retryMic}=useMicrophone(voice)
 const [skipTone,skip]=useState(false)
 const [offline,acceptOffline]=useState(false)
 const [audio,setAudio]=useState<State>("off")
 const tone=useRef<AudioContext|null>(null)
 useEffect(()=>{
  return ()=>{void tone.current?.close()}
 },[])
 useEffect(()=>{
  if(preview.current)preview.current.srcObject=stream
 },[stream,camera])
 async function playTone(){
  skip(false)
  try{
   const ctx=tone.current??=new AudioContext()
   await ctx.resume()
   const osc=ctx.createOscillator(),gain=ctx.createGain()
   gain.gain.value=.06
   gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.55)
   osc.connect(gain).connect(ctx.destination)
   osc.start();osc.stop(ctx.currentTime+.56)
   setAudio("ready")
  }catch{setAudio("failed")}
 }
 const steps=[
  {label:"Internet",icon:Wifi,state:connection,detail:connection==="ready"?"Connected":"Could not verify. Local practice is available.",action:reconnect},
  {label:"Microphone",icon:Mic,state:mic,detail:mic==="off"?"Muted":mic==="ready"?"Live · Speak to test":"Check microphone permissions.",action:voice?retryMic:()=>toggleVoice(true)},
  {label:"Camera",icon:Camera,state:camera,detail:camera==="off"?"Video off":camera==="ready"?"Live preview":"Check camera permissions.",action:()=>toggleCamera(true)},
  {label:"Speaker test",icon:Volume2,state:audio,detail:audio==="ready"?"Play tone again":audio==="failed"?"Playback unavailable":"Play a test tone",action:playTone}
 ]
 const completed=steps.filter(s=>s.state==="ready"||s.state==="off"&&s.label!=="Speaker test"||s.label==="Speaker test"&&skipTone||s.label==="Internet"&&offline&&connection==="failed").length
 const canStart=completed===steps.length
 return <div aria-labelledby="check-title" className="checklist w-full max-w-sm rounded-xl border border-neutral-200 bg-white text-neutral-950">
  <section>
   <div className="flex items-start justify-between gap-3 border-b p-4">
    <div><h2 id="check-title" className="font-semibold tracking-tight">Interview setup</h2>
     <span aria-live="polite" className="text-xs text-neutral-600 tabular-nums">{completed} of {steps.length} checks complete</span>
    </div>
    <button type="button" onClick={dismiss} aria-label="Dismiss" className="w-9"><X/></button>
   </div>
   <div className="px-4 pt-4"><Progress value={completed/steps.length*100} className="h-1.5"/></div>
   <div className="setupOptions"><label>Interview focus<select value={role} onChange={e=>setRole(e.target.value)}>{roles.map(r=><option key={r}>{r}</option>)}</select></label><label>Questions<select value={total} onChange={e=>setTotal(Number(e.target.value))}>{[3,5,8].map(n=><option key={n}>{n}</option>)}</select></label></div>
   <ul className="flex flex-col p-2">
    {steps.map(({label,icon:Icon,state,detail,action})=>
     <li key={label} className="flex items-center gap-2 px-2 py-2">
      <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border",state==="ready"&&"bg-neutral-900 text-white")}>
       {state==="ready"?<Check size={14}/>:<Icon size={14}/>}
      </span>
      <div className="flex-1 text-sm font-medium">{label}
       <div className="text-xs font-normal text-neutral-600">{state==="checking"?"Checking…":label==="Speaker test"&&skipTone?"Skipped":label==="Internet"&&connection==="failed"&&offline?"Continuing offline":detail}</div>
       {label==="Microphone"&&mic==="ready"&&<meter ref={meter} min={0} max={1} aria-label="Microphone level" className="block h-3 w-24"/>}
      </div>
      {label==="Speaker test"&&audio!=="ready"&&!skipTone&&<button onClick={()=>skip(true)}>Skip</button>}
      {label==="Internet"&&connection==="failed"&&!offline&&<button onClick={()=>acceptOffline(true)}>Continue offline</button>}
      {label==="Camera"&&stream&&<video ref={preview} muted playsInline autoPlay className="h-12 w-16 rounded-md object-cover"/>}
      {state!=="checking"&&<button type="button" onClick={action} aria-label={label==="Speaker test"?"Play test tone":"Recheck "+label} className="w-9 rounded-md hover:bg-neutral-100">
       {label==="Speaker test"?<Play fill="currentColor"/>:state==="off"?<ArrowRight/>:<RotateCcw/>}
      </button>}
     </li>)}
   </ul>
   <div className="border-t p-4">
    <div className="flex justify-between mb-2">
     {mic==="failed"&&<button onClick={()=>toggleVoice(false)}>Continue muted</button>}
     <button onClick={()=>toggleCamera(camera==="off")}>{camera==="off"?"Use camera":"Turn camera off"}</button>
    </div>
    <button disabled={!canStart} onClick={proceed} className="primary w-full disabled:opacity-40">Start interview <ArrowRight/></button>
   </div>
  </section>
 </div>
}

