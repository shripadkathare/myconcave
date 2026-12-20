import { cn } from "@/lib/utils"

export function Progress({value,className,label="Interview readiness"}:{label?:string;value:number;className?:string}){
 const percent=Math.max(0,Math.min(value,100))
 return <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}
  className={cn("h-2 overflow-hidden rounded-full bg-neutral-200",className)}>
  <div className="h-full bg-neutral-900 origin-left motion-safe:transition-transform" style={{transform:'scaleX('+percent/100+')'}}/>
 </div>
}
