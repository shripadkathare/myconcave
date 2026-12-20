import React from 'react'
import {Download,RotateCcw} from 'lucide-react'

function suggestion(answer){
 if(!/\b(I|my|mine)\b/i.test(answer))return 'What did you personally do? Add one decision you owned.'
 if(!/\b(because|since|instead|rather|chose|decided|so that)\b/i.test(answer))return 'Explain why you chose that approach and what else you considered.'
 if(!/\d|\b(result|led to|reduced|increased|improved|learned|feedback)\b/i.test(answer))return 'How did you know it worked? Add a result or a piece of feedback.'
 return 'Try telling the same story more briefly, keeping your decision and its outcome.'
}

export default function Report({role,turns,total,duration,download}){
 const words=turns.reduce((sum,t)=>sum+t.answer.trim().split(/\s+/).length,0)
 return <main className="report">
  <p>{role}</p>
  <h1>Interview report</h1>
  <dl>{[['Answered',turns.length+' of '+total],['Duration',duration],['Words',words]].map(([name,value])=>
   <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
  {turns.length?<><h2>Answer review</h2>
   <p>These practice prompts use simple wording checks on your submitted answers.</p>
   {turns.map(({question,answer},i)=><article key={i}>
    <h3>{i+1}. {question}</h3><p>{answer}</p>
    <aside><strong>Next practice</strong> {suggestion(answer)}</aside>
   </article>)}</>:<p>No answers were submitted. Start a new interview to practice your first response.</p>}
  <div className="flex gap-3 flex-wrap mt-6">
   <button className="primary" onClick={()=>location.hash="top"}><RotateCcw/>New interview</button>
   {!!turns.length&&<button className="outlined" onClick={download}><Download/>Download transcript</button>}
   <a href="#top" className="self-center underline">Back home</a>
  </div>
 </main>
}
