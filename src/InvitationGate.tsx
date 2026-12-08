import { useEffect, useRef, useState } from 'react';
import './invitation-gate.css';

export function shouldShowInvitation() {
  return true;
}

function Lace({ bottom = false }: { bottom?: boolean }) {
  return <svg className={`envelope-lace ${bottom ? 'envelope-lace-bottom' : ''}`} viewBox="0 0 640 50" fill="none" aria-hidden="true">
    <defs><pattern id={`lace-${bottom ? 'bottom' : 'top'}`} width="64" height="50" patternUnits="userSpaceOnUse">
      <path d="M0 49V35Q0 24 8 24Q7 12 19 14Q23 1 32 7Q41 1 45 14Q57 12 56 24Q64 24 64 35V49Z" fill="#f2eee2"/>
      <g stroke="#bcb4a0" strokeWidth=".8" opacity=".8"><path d="M4 45Q7 17 32 13Q57 17 60 45M11 45Q13 24 32 21Q51 24 53 45M20 45Q20 33 32 28Q44 33 44 45M0 47h64M32 13v32M9 29l23 16 23-16M17 20l15 25 15-25"/><circle cx="32" cy="10" r="1.5"/><circle cx="18" cy="18" r="1.5"/><circle cx="46" cy="18" r="1.5"/><circle cx="7" cy="28" r="1.5"/><circle cx="57" cy="28" r="1.5"/></g>
    </pattern></defs><path d="M0 0h640v50H0z" fill={`url(#lace-${bottom ? 'bottom' : 'top'})`}/>
  </svg>;
}

export default function InvitationGate({ onOpening, onOpened }: { onOpening: () => Promise<void>; onOpened: () => void }) {
  const [opening, setOpening] = useState(false);
  const [pending, setPending] = useState(false);
  const requested = useRef(false);
  const mounted = useRef(true);
  const gate = useRef<HTMLDivElement>(null);
  useEffect(() => { mounted.current = true; gate.current?.focus({ preventScroll: true }); return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    if (!opening) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => {
      onOpened();
    }, reduced ? 80 : 2800);
    return () => window.clearTimeout(timer);
  }, [opening, onOpened]);

  function open() {
    if (requested.current) return;
    requested.current = true;
    setPending(true);
    const ready = onOpening();
    const animate = () => {
      if (!mounted.current) return;
      setOpening(true);
      window.requestAnimationFrame(() => document.getElementById('wedding-title')?.focus({ preventScroll: true }));
    };
    if (window.matchMedia('(pointer: coarse)').matches) void ready.then(animate, animate);
    else animate();
  }

  return <div ref={gate} tabIndex={-1} className={`invitation-gate ${opening ? 'is-opening' : ''}`} role="dialog" aria-busy={pending && !opening} aria-modal={opening ? undefined : true} aria-hidden={opening || undefined} inert={opening} aria-labelledby="letter-title" aria-describedby="letter-hint">
    <div className="intro-backdrop" aria-hidden="true"><div className="intro-curtain intro-curtain-left"/><div className="intro-curtain intro-curtain-right" onTransitionEnd={e => { if (opening && e.target === e.currentTarget && e.propertyName === 'transform') onOpened(); }}/></div>
    <div className="letter-scene">
      <p className="letter-kicker"><span className="letter-eyebrow">{import.meta.env.VITE_DEMO_MODE === '1' ? 'Интерактивная демоверсия портфолио' : 'Особенное письмо для особенных людей'}</span><span className="letter-motto">Премьера неотвратима,<br/>свадьба незабываема</span></p>
      <div className="envelope">
        <Lace/><Lace bottom/>
        <div className="envelope-paper"/>
        <svg className="envelope-folds" viewBox="0 0 640 440" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="left-fold" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f0eddf"/><stop offset="1" stopColor="#e5e0d1"/></linearGradient><linearGradient id="right-fold"><stop stopColor="#e7e2d4"/><stop offset="1" stopColor="#f4f1e7"/></linearGradient><linearGradient id="top-fold" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#faf7ed"/><stop offset="1" stopColor="#eae5d8"/></linearGradient></defs><path d="M0 0 320 223 0 440Z" fill="url(#left-fold)" stroke="#d7d0bc"/><path d="m640 0-320 223 320 217Z" fill="url(#right-fold)" stroke="#d7d0bc"/><path d="m0 440 320-237 320 237" fill="#f3efe3" stroke="#d2c9b5"/></svg>
        <div className="envelope-flap"><svg viewBox="0 0 640 440" preserveAspectRatio="none" aria-hidden="true"><path className="envelope-top-flap" d="M0 0h640L332 241q-12 9-24 0Z" fill="url(#top-fold)" stroke="#d2c9b5"/></svg><div className="letter-heading"><span>Свадебное</span><h2 id="letter-title">Приглашение</h2><p>15 июня 2030</p></div></div>
        <button className="wax-seal" onClick={open} disabled={pending || opening} aria-label="Открыть свадебное приглашение"><span className="wax-seal-rim"/><span className="wax-monogram">А & А</span><span className="wax-open">Открыть</span><span className="wax-flourish">❦</span></button>
        <div className="envelope-address envelope-address-sender"><div><span>От:</span><i>Жениха и невесты — Алексея и Анны</i></div></div>
      </div>
      <p className="letter-hint" id="letter-hint">Нажмите на печать, чтобы открыть<span>С любовью, Алексей и Анна</span></p>
    </div>
  </div>;
}
