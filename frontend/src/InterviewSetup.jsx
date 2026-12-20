import {useEffect,useRef,useState} from 'react'
import {Video,VideoOff} from 'lucide-react'

export function Camera({enabled,enable,attempt,report}){
 const video=useRef(null)
 const [message,status]=useState('')
 useEffect(()=>{
  if(!enabled){status('');return}
  status('Connecting…')
  const node=video.current
  let closed=false,stream
  function fail(){
   if(closed)return
   status('Camera unavailable. Check permissions or continue without video.')
   report({state:'failed',stream:null})
   stream?.getTracks().forEach(t=>t.stop())
  }
  async function connect(){
   try{
    const feed=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:false})
    if(closed){feed.getTracks().forEach(t=>t.stop());return}
    stream=feed
    feed.getVideoTracks()[0].onended=fail
    node.srcObject=feed
    await node.play()
    if(!closed){status('');report({state:'ready',stream:feed})}
   }catch{fail()}
  }
  connect()
  return ()=>{
   closed=true
   stream?.getTracks().forEach(t=>t.stop())
   node.srcObject=null
  }
 },[enabled,attempt,report])
 return <div className="selfView">
  <video ref={video} muted playsInline aria-label="Your camera preview"/>
  <div role="status">{message}</div>
  <button className="outlined" aria-pressed={enabled&&!message.startsWith("Camera unavailable")} onClick={()=>{
   status(enabled?'':'Connecting…')
   enable(!enabled||message.startsWith("Camera unavailable"))
  }}>{enabled?<VideoOff/>:<Video/>}{enabled&&!message.startsWith('Camera unavailable')?'Turn camera off':'Turn on camera'}</button>
 </div>
}

