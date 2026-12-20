import {useEffect,useState} from "react"
import {motion,useReducedMotion} from "motion/react"
import {Moon,Sun,AudioLines,Mic,Play,Square,Plus,Menu,X,Code2,BriefcaseBusiness,PenTool,ChartNoAxesCombined,Layers} from "lucide-react"
import "@fontsource/instrument-serif/latin-400-italic.css"
import "./home.css"
import "./studio.css"

const areas=[
 ["General interview","Introduce yourself and talk through a challenge.",BriefcaseBusiness],
 ["Software engineering","Explain a design decision and its trade-offs.",Code2],
 ["Product management","Describe how you set priorities and measured impact.",Layers],
 ["UX design","Walk through a design choice and user feedback.",PenTool],
 ["Marketing","Discuss a campaign, its audience and its results.",ChartNoAxesCombined]
] as const
const faq=[
 ["Can I practice without a microphone?","Yes. Type in the answer box and send your response. You can also stop the microphone and correct a transcript before sending it."],
 ["How do follow-up questions work?","Practice mode uses rules to pick a follow-up based on your answer. For model-generated questions, select Browser AI in Settings on a supported device. OpenAI mode needs a separately configured local server."],
 ["Where are my answers stored?","Your browser keeps up to 20 interview transcripts. Download or clear them under Transcripts in the studio. Whistle processes speech on your device. Browser captions may use an external speech service."],
 ["How long is a practice interview?","Choose 3, 5 or 8 questions during setup. Take your time with each answer and end the session whenever you’re ready."]
]
const sample="Tell me about a decision you made on a recent project. What made it difficult?"
export function ThemeButton({dark,toggle}:{dark:boolean,toggle:()=>void}){
 const label=dark?"Switch to light mode":"Switch to dark mode"
 return <button className="switcher" onClick={toggle} title={label} aria-label={label}>{dark?<Sun/>:<Moon/>}</button>
}
export function Brand(){return <span className="brand"><AudioLines strokeWidth={2.6}/>ConvokeAI</span>}
export default function Home({dark,toggle,begin}:{dark:boolean,toggle:()=>void,begin:(role?:string)=>void}){
 const [focus,choose]=useState<string>("General interview")
 const [menu,expand]=useState(false),[demo,show]=useState(false),[playing,play]=useState(false)
 const reduced=useReducedMotion()
 useEffect(()=>()=>window.speechSynthesis?.cancel(),[])
 function preview(){
  if(demo){window.speechSynthesis?.cancel();play(false);show(false);return}
  show(true)
  if(!window.speechSynthesis)return
  const u=new SpeechSynthesisUtterance(sample)
  u.lang='en-US';u.onend=u.onerror=()=>play(false)
  play(true);speechSynthesis.speak(u)
 }
 const links=<>{['How it works','Roles','FAQ'].map(l=><a key={l} href={'#'+l.toLowerCase().replaceAll(' ','-')} onClick={()=>expand(false)}>{l}</a>)}</>
 return <div className="landing" id="top">
 <div className="mast shell"><a href="#top" aria-label="ConvokeAI home"><Brand/></a><nav>{links}</nav>
 <div className="tools"><ThemeButton dark={dark} toggle={toggle}/>
 <button className="hamb" aria-label="Navigation" aria-expanded={menu} onClick={()=>expand(!menu)}>{menu?<X/>:<Menu/>}</button></div>
 {menu&&<div className="mobilelinks">{links}</div>}</div>
 <div className="shell">
 <section className="intro">
 <motion.div className="pitch" initial={reduced?false:{opacity:0,y:14}} animate={{opacity:1,y:0}} transition={{duration:.32,ease:[.2,.75,.25,1]}}>
 <div className="kicker"><AudioLines size={18}/> AI interview practice</div>
 <h1>Practice for<br/><em>the real thing.</em></h1>
 <p>Answer out loud, see a live transcript, and get follow-up questions based on what you say.</p>
 {focus!==areas[0][0]&&<div className="mt-4 text-sm">{focus}</div>}<div className="choices"><button className="pill" onClick={()=>begin(focus)}><Mic/>Start</button><button className="sample" onClick={preview}>{demo?playing?<Square/>:<X/>:<Play fill="currentColor"/>}{demo?playing?'Stop sample':'Close sample':'Try a sample'}</button></div>
 {demo&&<div role="status" className="quote">{sample}</div>}
 </motion.div>
 </section>
 <section className="band" id="how-it-works"><h2>How it works</h2><div className="steps">
 {[[Layers,"Choose a role","Pick a focus and set the number of questions during setup."],[Mic,"Talk it through","Speak or type, review your words, then send your answer for a follow-up."],[AudioLines,"Review your answers","Read the full transcript, download a copy or start another round."]].map(([Icon,title,body]:any,i)=><motion.article key={title} initial={reduced?false:{opacity:0,y:12}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{delay:i*.07}}><Icon/><h3>{title}</h3><p>{body}</p></motion.article>)}</div></section>
 <section className="band split" id="roles"><h2>Practice by role</h2><div>{areas.map(([name,desc,Icon])=><button className="roleRow" key={name} aria-pressed={focus===name} onClick={()=>{choose(name);location.hash="top";document.querySelector<HTMLButtonElement>(".choices .pill")?.focus({preventScroll:true});window.scrollTo(0,0)}}><Icon/><span>{name}<small>{desc}</small></span><Play/></button>)}</div></section>
 <section className="band split" id="faq"><h2>Questions</h2><div>{faq.map(([q,a])=><details key={q}><summary>{q}<Plus size={18}/></summary><p>{a}</p></details>)}</div></section>
 <div className="bottom"><a href="#top"><Brand/></a></div>
 </div></div>
}

