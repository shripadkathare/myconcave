// Adapted from Hyperiux Vault: https://vault.hyperiux.com
"use client"

import {useEffect, useId, useRef, useState} from "react"

type Cell = [number, number];
type GooeyBlock = {
 cr: number;
 cc: number;
 tr: number;
 tc: number;
 sr: number;
 sc: number;
 idle: boolean;
};
const ROWS = 13;
const ROWS_MOBILE = 32;
const CELL_MAX = 48;
const GRID_STROKE = "rgba(255,255,255,0.55)";
const MOBILE_MAX_WIDTH = 768;
const DIGIT_HEIGHT = 9;
const DIGIT_WIDTH = 6;
const DIGIT_GAP = 1;
const MOBILE_DIGIT_HEIGHT = 13;
const MOBILE_DIGIT_WIDTH = 8;
const MOBILE_DIGIT_GAP = 1;

const DIGIT_MAPS = {
 0: ["011100","110011","110011","110011","110011","110011","110011","110011","011100"],
 1: ["001100","011100","001100","001100","001100","001100","001100","001100","011110"],
 2: ["011100","110011","000011","000110","001100","011000","110000","110000","111111"],
 3: ["111100","000011","000011","000011","011100","000011","000011","000011","111100"],
 4: ["000110","001110","011010","110010","110010","111111","000010","000010","000010"],
 5: ["111111","110000","110000","110000","111100","000011","000011","000011","111100"],
 6: ["001110","011000","110000","110000","111100","110011","110011","110011","011100"],
 7: ["111111","000011","000011","000011","000110","001100","001100","011000","011000"],
 8: ["011100","110011","110011","110011","011100","110011","110011","110011","011100"],
 9: ["011100","110011","110011","110011","011111","000011","000011","000110","011000"],
};

function strokeize(rows: string[]) {
 const h = rows.length, w = rows[0].length;
 
 const on = (r: number, c: number) => r >= 0 && r < h && c >= 0 && c < w && rows[r][c] === "1";
 return rows.map((row: string, r: number) =>
  [...row].map((ch: string, c: number) => {
   if (ch !== "1") return "0";
   return (!on(r-1,c) || !on(r+1,c) || !on(r,c-1) || !on(r,c+1)) ? "1" : "0";
  }).join("")
 );
}

const STROKE = Object.fromEntries(
 Object.entries(DIGIT_MAPS).map(([k, v]) => [k, strokeize(v)])
);

function getDigitMetrics(width: number) {
 if (width <= MOBILE_MAX_WIDTH) {
  return {
   digitHeight: MOBILE_DIGIT_HEIGHT,
   digitWidth: MOBILE_DIGIT_WIDTH,
   digitGap: MOBILE_DIGIT_GAP,
  };
 }

 return {
  digitHeight: DIGIT_HEIGHT,
  digitWidth: DIGIT_WIDTH,
  digitGap: DIGIT_GAP,
 };
}

function getScaledCellIndexes(index: number, sourceSize: number, targetSize: number) {
 const start = Math.floor((index * targetSize) / sourceSize);
 const end = Math.floor(((index + 1) * targetSize) / sourceSize);
 const scaledIndexes: number[] = [];

 for (let scaledIndex = start; scaledIndex < Math.max(start + 1, end); scaledIndex++) {
  scaledIndexes.push(scaledIndex);
 }

 return scaledIndexes;
}

function getNumberCells(n: number, rows: number, cols: number, width: number) {
 const digits = [...String(n)].map(Number);
 const { digitHeight, digitWidth, digitGap } = getDigitMetrics(width);
 const totalW = digits.length * digitWidth + (digits.length - 1) * digitGap;
 const startCol = Math.floor((cols - totalW) / 2);
 const rowOff = Math.max(0, Math.floor((rows - digitHeight) / 2));
 
 const cells: Cell[] = [];
 digits.forEach((d: number, i: number) => {
  const baseCol = startCol + i * (digitWidth + digitGap);
  STROKE[d as keyof typeof STROKE].forEach((row: string, r: number) =>
   [...row].forEach((ch: string, c: number) => {
    if (ch !== "1") return;

    const scaledRows = getScaledCellIndexes(r, DIGIT_HEIGHT, digitHeight);
    const scaledCols = getScaledCellIndexes(c, DIGIT_WIDTH, digitWidth);

    scaledRows.forEach(scaledRow => {
     scaledCols.forEach(scaledCol => {
      cells.push([scaledRow + rowOff, scaledCol + baseCol]);
     });
    });
   })
  );
 });
 return cells;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

const easeInOut = (t: number) => t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3)/2;

function shuffle<T>(arr: T[]) {
 const a = [...arr];
 for (let i = a.length - 1; i > 0; i--) {
  const j = (Math.random() * (i + 1)) | 0;
  [a[i], a[j]] = [a[j], a[i]];
 }
 return a;
}

function randomLayout(n: number, rows: number, cols: number) {
 
 const all: Cell[] = [];
 for (let r = 0; r < rows; r++)
  for (let c = 0; c < cols; c++) all.push([r, c]);
 return shuffle(all).slice(0, n);
}

function getRowsForWidth(width: number) {
 // Tablet uses the desktop (wide, 13-row) layout — only phones go vertical.
 if (width <= MOBILE_MAX_WIDTH) return ROWS_MOBILE;
 return ROWS;
}

function assignTargets(blocks: GooeyBlock[], targets: Cell[]) {
 const used = new Set();
 blocks.slice(0, targets.length).forEach((b: GooeyBlock) => {
  let best = -1, bestD = Infinity;
  targets.forEach(([tr, tc]: Cell, i: number) => {
   if (used.has(i)) return;
   const d = (b.cr - tr) ** 2 + (b.cc - tc) ** 2;
   if (d < bestD) { bestD = d; best = i; }
  });
  used.add(best);
  b.tr = targets[best][0];
  b.tc = targets[best][1];
  b.idle = false;
 });
 blocks.slice(targets.length).forEach((b: GooeyBlock) => {
  const t = targets[Math.floor(Math.random() * targets.length)];
  b.tr = t[0]; b.tc = t[1]; b.idle = true;
 });
}

function drawCapsule(
 ctx: CanvasRenderingContext2D,
 x1: number,
 y1: number,
 x2: number,
 y2: number,
 r: number,
) {
 const dx = x2-x1, dy = y2-y1, d = Math.hypot(dx, dy);
 if (d < 0.001) { ctx.beginPath(); ctx.arc(x1, y1, r, 0, Math.PI*2); ctx.fill(); return; }
 const nx = -dy/d, ny = dx/d, ang = Math.atan2(dy, dx);
 ctx.beginPath();
 ctx.moveTo(x1+nx*r, y1+ny*r); ctx.lineTo(x2+nx*r, y2+ny*r);
 ctx.arc(x2, y2, r, ang+Math.PI/2, ang-Math.PI/2);
 ctx.lineTo(x1-nx*r, y1-ny*r);
 ctx.arc(x1, y1, r, ang-Math.PI/2, ang+Math.PI/2);
 ctx.closePath(); ctx.fill();
}



type Props = { value: number }

export default function GooeyCounter({value}: Props) {
 const canvasRef = useRef<HTMLCanvasElement>(null)
 const [fallback, setFallback] = useState(false)
 const gooeyFilterId = "gooey-" + useId().replace(/[^a-zA-Z0-9_-]/g, "")

 useEffect(() => {
  const canvas = canvasRef.current!
  const ctx = canvas.getContext("2d")
  const offscreen = document.createElement("canvas")
  const offCtx = offscreen.getContext("2d")
  if (!ctx || !offCtx) { setFallback(true); return }
  const filterUrl = "url(#" + gooeyFilterId + ")"
  const blobColor = getComputedStyle(canvas).color
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
  const start = performance.now()
  let raf = 0, timer = 0

  function layout() {
   cancelAnimationFrame(raf)
   clearTimeout(timer)
   const vw = canvas.clientWidth, vh = canvas.clientHeight
   if (!canvas.isConnected || !vw || !vh) return
   const rows = getRowsForWidth(vw), cols = 22
   const cell = Math.max(1, Math.floor(Math.min(CELL_MAX, (vw-24)/cols, (vh-24)/rows)))
   const gridW = cols*cell, gridH = rows*cell
   const originX = Math.round((vw-gridW)/2), originY = Math.round((vh-gridH)/2)
   const dpr = Math.min(window.devicePixelRatio || 1, 2, 1080/vw)
   canvas.width = offscreen.width = Math.round(vw*dpr)
   canvas.height = offscreen.height = Math.round(vh*dpr)
   ctx!.setTransform(dpr,0,0,dpr,0,0)
   offCtx!.setTransform(dpr,0,0,dpr,0,0)

   const current = getNumberCells(value,rows,cols,vw)
   const next = getNumberCells(Math.max(0,value-1),rows,cols,vw)
   const blocks: GooeyBlock[] = Array.from({length:Math.max(current.length,next.length)},(_,i)=>{
    const [r,c]=current[i%current.length]
    return {cr:r,cc:c,tr:r,tc:c,sr:r,sc:c,idle:false}
   })

   function draw() {
    if (!ctx || !offCtx) return
    ctx.clearRect(0,0,canvas.width/dpr,canvas.height/dpr)
    offCtx.clearRect(0,0,vw,vh)
   const snapped = blocks.map((b: GooeyBlock) => ({
    r: b.cr, c: b.cc, ir: Math.round(b.cr), ic: Math.round(b.cc),
   }));
   offCtx.fillStyle = blobColor;

   const linkDist = 1.6;
   for (let i = 0; i < snapped.length; i++) {
    const a = snapped[i];
    for (let j = i + 1; j < snapped.length; j++) {
     const b = snapped[j];
     const dx = b.c - a.c, dy = b.r - a.r, dist = Math.hypot(dx, dy);
     if (dist < 0.001 || dist > linkDist) continue;
     const rr = cell * 0.35 * (1 - dist / linkDist);
     if (rr < 1) continue;
     drawCapsule(offCtx,
      originX + (a.c + 0.5) * cell, originY + (a.r + 0.5) * cell,
      originX + (b.c + 0.5) * cell, originY + (b.r + 0.5) * cell, rr);
    }
   }
   for (const s of snapped) {
   offCtx.beginPath();
    const radius = (cell * 0.5) * 0.18;
    if (radius > 0 && offCtx.roundRect) {
     offCtx.roundRect(originX + s.c * cell, originY + s.r * cell, cell, cell, radius);
    } else {
     offCtx.rect(originX + s.c * cell, originY + s.r * cell, cell, cell);
    }
    offCtx.fill();
   }

   ctx.save();
   ctx.filter = filterUrl;
   ctx.drawImage(offscreen, 0, 0, vw, vh);
   ctx.restore();

   // Keep the pixel seams on the digit without drawing a panel behind it.
   ctx.save();
   ctx.globalCompositeOperation = "source-atop";
   ctx.strokeStyle = GRID_STROKE;
   ctx.lineWidth = 0.5;
   for (let x = originX; x <= originX + gridW; x += cell) {
    ctx.beginPath(); ctx.moveTo(x, originY); ctx.lineTo(x, originY + gridH); ctx.stroke();
   }
   for (let y = originY; y <= originY + gridH; y += cell) {
    ctx.beginPath(); ctx.moveTo(originX, y); ctx.lineTo(originX + gridW, y); ctx.stroke();
   }
   ctx.restore();


   }

   draw()
   if (motion.matches || !value) return
   // Keep each digit legible before scattering and reforming on the next beat.
   const scatter = randomLayout(blocks.length,rows,cols)
   let gathering = false
   function frame() {
    const elapsed = performance.now()-start
    if (!gathering && elapsed>=740) {
     gathering=true
     blocks.forEach((b,i)=>{
      b.sr=b.cr=scatter[i][0]
      b.sc=b.cc=scatter[i][1]
     })
     assignTargets(blocks,next)
    }
    const t=easeInOut(clamp01(gathering?(elapsed-740)/240:(elapsed-500)/240))
    blocks.forEach((b,i)=>{
     b.cr=lerp(b.sr,gathering?b.tr:scatter[i][0],t)
     b.cc=lerp(b.sc,gathering?b.tc:scatter[i][1],t)
    })
    draw()
    if(elapsed<980)raf=requestAnimationFrame(frame)
   }
   timer=window.setTimeout(()=>{raf=requestAnimationFrame(frame)},Math.max(0,500-(performance.now()-start)))
  }
  layout()
  const observer = new ResizeObserver(layout)
  observer.observe(canvas)
  motion.addEventListener("change",layout)
  return ()=>{
   observer.disconnect()
   motion.removeEventListener("change",layout)
   clearTimeout(timer)
   cancelAnimationFrame(raf)
  }
 },[value,gooeyFilterId])

 return <div className="relative w-full" aria-hidden="true">
     <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: "absolute" }}>
    <defs>
     <filter id={gooeyFilterId} x="-50%" y="-50%" width="200%" height="200%" colorInterpolationFilters="sRGB">
      <feGaussianBlur in="SourceGraphic" stdDeviation="8" result="blur"/>
      <feColorMatrix in="blur" mode="matrix"
       values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 18 -7" result="goo"/>
      <feComposite in="SourceGraphic" in2="goo" operator="atop"/>
     </filter>
    </defs>
   </svg>


  <canvas ref={canvasRef} className="block w-full" style={{height:"min(60dvh, 620px)"}}/>
  {fallback&&<div className="absolute inset-0 grid place-items-center text-9xl">{value}</div>}
 </div>
}

