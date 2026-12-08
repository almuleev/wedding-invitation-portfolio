import { ScratchSound } from './scratchSound';
import { useEffect, useRef, useState } from 'react';

function ScratchCircle({ value, label, open, onReveal, sound }: { value: string; label: string; open: boolean; onReveal: () => void; sound: ScratchSound }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{x: number; y: number} | null>(null);
  const distance = useRef(0);
  const lastTime = useRef(0);
  function stopDrawing() { drawing.current = false; last.current = null; sound.stop(); }
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = 180 * dpr; canvas.height = 180 * dpr;
    context.scale(dpr, dpr);
    const gradient = context.createLinearGradient(0, 0, 180, 180);
    gradient.addColorStop(0, '#9d773e'); gradient.addColorStop(.28, '#e9d39b'); gradient.addColorStop(.5, '#b88e4e'); gradient.addColorStop(.73, '#f3dfaa'); gradient.addColorStop(1, '#ac8244');
    context.fillStyle = gradient; context.beginPath(); context.arc(90, 90, 89, 0, Math.PI*2); context.fill();
    context.strokeStyle = 'rgba(255,249,221,.55)'; context.lineWidth = .7;
    [78, 82].forEach(r => {context.beginPath(); context.arc(90,90,r,0,Math.PI*2); context.stroke();});
    context.fillStyle = '#75532c'; context.font = '12px Manrope, sans-serif'; context.textAlign = 'center'; context.fillText('СОТРИ МЕНЯ', 90, 95);
  }, []);
  function scratch(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current || open) return;
    const canvas = e.currentTarget;
    const rect = canvas.getBoundingClientRect();
    const point = {x: (e.clientX-rect.left)*180/rect.width, y:(e.clientY-rect.top)*180/rect.height};
    const ctx = canvas.getContext('2d')!;
    ctx.globalCompositeOperation = 'destination-out'; ctx.lineWidth = 34; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(last.current?.x ?? point.x, last.current?.y ?? point.y); ctx.lineTo(point.x,point.y); ctx.stroke();
    const moved = last.current ? Math.hypot(point.x-last.current.x, point.y-last.current.y) : 0;
    if (moved) sound.stroke(moved, e.timeStamp - lastTime.current);
    lastTime.current = e.timeStamp;
    distance.current += moved;
    last.current = point;
    if (distance.current > 350) { stopDrawing(); onReveal(); }
  }
  return <div className={`scratch-circle ${open ? 'is-revealed' : ''}`}>
    <div className="date-value" aria-label={`${label}: ${value}`}><span>{value}</span></div>
    <canvas ref={canvasRef} aria-hidden="true" onPointerDown={e=>{if(open || !e.isPrimary || e.button !== 0)return;sound.begin();drawing.current=true;last.current=null;lastTime.current=e.timeStamp;e.currentTarget.setPointerCapture(e.pointerId);scratch(e);}} onPointerMove={scratch} onPointerUp={stopDrawing} onPointerCancel={stopDrawing} onLostPointerCapture={stopDrawing} />
    {!open && <button className="scratch-accessible" aria-label={`Открыть ${label}`} onClick={onReveal}>Открыть {label}</button>}
  </div>;
}

export default function ScratchDate() {
  const [revealed, setRevealed] = useState([false,false,false]);
  const sound = useRef(new ScratchSound()).current;
  useEffect(() => {
    const silence = () => sound.stop();
    window.addEventListener('blur', silence);
    document.addEventListener('visibilitychange', silence);
    return () => { window.removeEventListener('blur', silence); document.removeEventListener('visibilitychange', silence); sound.dispose(); };
  }, [sound]);
  const complete = revealed.every(Boolean);
  return <div className={`scratch-date ${complete ? 'complete' : ''}`}>
    <div className="scratch-row">{[['15','день'],['июня','месяц'],['2030','год']].map(([value,label],i)=><ScratchCircle key={label} sound={sound} value={value} label={label} open={revealed[i]} onReveal={()=>setRevealed(prev=>prev.map((v,j)=>j===i || v))}/>)}</div>
    <p className="scratch-message" aria-live="polite">{complete ? 'Мы женимся!' : 'Маленький секрет большого дня'}</p>
    {!complete && <button className="text-button" onClick={()=>setRevealed([true,true,true])}>Открыть дату без стирания</button>}
  </div>;
}
