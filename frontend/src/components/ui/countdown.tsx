"use client"

import { useEffect, useRef, useState } from "react"
import GooeyCounter from "./gooey-counter"



const seconds = [5, 4, 3, 2, 1] as const

type CountdownProps = {
  voice: boolean
  finish: () => void
  cancel: () => void
}

export function Countdown({ voice, finish, cancel }: CountdownProps) {
  const [remaining, setRemaining] = useState<number>(seconds.length)
  const onFinish = useRef(finish)
  useEffect(() => { onFinish.current = finish }, [finish])

  useEffect(() => {
    const timers = seconds.map((second, index) =>
      window.setTimeout(() => setRemaining(second - 1), (index + 1) * 1000)
    )
    return () => timers.forEach(id => window.clearTimeout(id))
  }, [])

  useEffect(() => {
    if (remaining !== 0) return
    const timer = window.setTimeout(() => onFinish.current(), 500)
    return () => window.clearTimeout(timer)
  }, [remaining])

  return (
    <section className="countdown w-full max-w-6xl text-center" aria-label="Interview countdown">
      <h2 className="text-sm font-medium">Interview starts in</h2>
      <span className="sr-only" role="timer" aria-live="polite" aria-atomic="true">{remaining}</span>
      <GooeyCounter value={remaining}/>
      <p className="text-sm text-neutral-700">
        {voice ? "Your mic starts after the question." : "Your mic stays off."}
      </p>
      <button className="outlined mt-4" onClick={cancel}>Back to setup</button>
    </section>
  )
}

