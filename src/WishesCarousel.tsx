import { playClickSound, unlockAudio } from './audio';
import { useEffect, useRef, useState } from 'react';
import { Icon } from './Illustrations';

type Wish = { title: string; text: string; icon: string };

export default function WishesCarousel({ wishes }: { wishes: Wish[] }) {
  const [active, setActive] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const activeRef = useRef(0);
  const touch = useRef<{ x: number; y: number; index: number } | null>(null);
  activeRef.current = active;

  function show(index: number, feedback = true) {
    const target = (index + wishes.length) % wishes.length;
    const element = track.current;
    if (!element) return;
    if (feedback && target !== activeRef.current) playClickSound();
    element.scrollTo({ left: target * element.clientWidth, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }
  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const observer = new ResizeObserver(() => element.scrollTo({ left: activeRef.current * element.clientWidth, behavior: 'instant' }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return <div className="wish-card" role="region" aria-roledescription="карусель" aria-label="Пожелания гостям">
    <p className="wish-position" aria-live="polite">Пожелание {active + 1} из {wishes.length}</p>
    <div ref={track} id="wishes-track" className="wishes-track" tabIndex={0} aria-label="Листайте пожелания" onTouchStart={e => {
      unlockAudio();
      const point = e.touches[0];
      const element = e.currentTarget;
      if (e.touches.length === 1 && point) touch.current = { x: point.clientX, y: point.clientY, index: Math.round(element.scrollLeft / element.clientWidth) };
      else touch.current = null;
    }} onTouchEnd={e => {
      const start = touch.current;
      const point = e.changedTouches[0];
      touch.current = null;
      if (!start || !point) return;
      const dx = point.clientX - start.x;
      const dy = point.clientY - start.y;
      if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        playClickSound();
        show(start.index + (dx < 0 ? 1 : -1), false);
      }
    }} onTouchCancel={() => { touch.current = null; }} onScroll={e => {
      const element = e.currentTarget;
      if (element.clientWidth) setActive(Math.min(wishes.length - 1, Math.max(0, Math.round(element.scrollLeft / element.clientWidth))));
    }} onKeyDown={e => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); show(active + (e.key === 'ArrowRight' ? 1 : -1)); }
      if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); show(e.key === 'Home' ? 0 : wishes.length - 1); }
    }}>
      {wishes.map((wish, index) => <article className="wish-slide" key={wish.title} role="group" aria-roledescription="слайд" aria-label={`${index + 1} из ${wishes.length}`} aria-hidden={active !== index}>
        <div className="wish-content"><Icon name={wish.icon}/><h3>{wish.title}</h3><p>{wish.text}</p></div>
      </article>)}
    </div>
    <div className="wish-pagination">
      <button type="button" className="wish-page-button" onClick={() => show(active - 1)} aria-label="Предыдущее пожелание" aria-controls="wishes-track">Назад</button>
      <div className="wish-pages" aria-label="Выбрать пожелание">{wishes.map((wish, index) => <button type="button" key={wish.title} onClick={() => show(index)} aria-label={wish.title} aria-pressed={active === index} aria-controls="wishes-track"><span/></button>)}</div>
      <button type="button" className="wish-page-button" onClick={() => show(active + 1)} aria-label="Следующее пожелание" aria-controls="wishes-track">Далее</button>
    </div>
    <p className="wish-swipe-hint">Можно листать пальцем</p>
  </div>;
}
