import React,{useRef,useEffect} from 'react'

// A single sphere made of tilted, animated ink contours.
export default function Orb({active}){
 const ref=useRef(null)
 useEffect(()=>{
  const el=ref.current,ctx=el.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let frame,last=-100
  function draw(ms){
   if(!reduced)frame=requestAnimationFrame(draw)
   if(ms-last<40)return
   last=ms
   const t=reduced?1:ms*.00055
   ctx.setTransform(3,0,0,3,300,300)
   ctx.clearRect(-100,-100,200,200)
   ctx.rotate(-.5+.17*Math.sin(t))
   for(let i=0;i<=94;i++){
    const v=i/94*Math.PI-Math.PI/2,r=89*Math.cos(v)
    ctx.beginPath()
    for(let j=0;j<=164;j++){
     const a=Math.PI*2*j/164
     const x=r*Math.cos(a),z=r*Math.sin(a)
     const y=89*Math.sin(v)
     const distortion=Math.sin(x*.042+1.4*v+t)*.35+Math.cos(t*.77+v*3)*.28
     const w=distortion+(active?.24:.05)*Math.sin(t*5+a*3+v)
     ctx.lineTo(x,y*Math.cos(w)-z*Math.sin(w))
    }
    ctx.lineWidth=.86
    ctx.strokeStyle='rgba(0,0,0,.83)'
    ctx.stroke()
   }
  }
  draw(0)
  return()=>cancelAnimationFrame(frame)
 },[active])
 return <div aria-hidden="true" className={'visual '+(active?'live':'')}>
 {[false,true].map(flip=><div className="bars" key={String(flip)} style={{transform:flip?'scaleX(-1)':''}}>
 {Array.from({length:42},(_,i)=><i key={i} style={{height:(5+Math.sin(i*.29)**2*(8+i*1.45)*(.5+.5*Math.sin(i*1.77)**2))+'%',opacity:.07+i*.014,animationDelay:-i*.13+'s'}}/>)}
 </div>)}
 <canvas ref={ref} width="600" height="600" className="orb"/>
 </div>
}
