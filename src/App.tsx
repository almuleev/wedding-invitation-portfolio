import Theatre from './Theatre';
import Photo from './Photo';
import { waitForOpeningAudio } from './soundtrack';
import DressCode from './DressCode';
import BackgroundMusic, { type MusicHandle } from './BackgroundMusic';
import Monogram from './Monogram';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Bow, Icon } from './Illustrations';
import Palace from './Palace';
import ScratchDate from './ScratchDate';
import RSVP from './RSVP';
import { wedding } from './wedding';
import InvitationGate, { shouldShowInvitation } from './InvitationGate';
import WishesCarousel from './WishesCarousel';
import Curtain from './Curtain';

const navItems = [['date','Дата'],['place','Место'],['program','Программа'],['dresscode','Дресс-код'],['rsvp','Анкета']];

function CouplePhoto({ small = false }: { small?: boolean }) {
  return <div className={`couple-photo ${small?'small':''}`}><Photo file={small ? 'couple-evening.jpg' : 'couple-by-water.jpg'} alt={small ? 'Алексей и Анна на вечерней прогулке' : 'Алексей и Анна у воды'} sizes={small ? '155px' : '320px'}/></div>;
}

function Countdown() {
  const [now,setNow]=useState(Date.now());
  useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer);},[]);
  const seconds=Math.max(0,Math.floor((new Date(wedding.date).getTime()-now)/1000));
  const values=[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60];
  return <div className="countdown-wrap"><span className="eyebrow">До начала нашей новой главы</span><div className="countdown" aria-label="Обратный отсчёт до свадьбы">{values.map((value,i)=><div className="countdown-item" key={i}><span>{String(value).padStart(2,'0')}</span><small>{['дней','часов','минут','секунд'][i]}</small></div>)}</div></div>;
}

export default function App() {
  const [gateVisible, setGateVisible] = useState(shouldShowInvitation);
  const [gateOpening, setGateOpening] = useState(false);
  const music = useRef<MusicHandle>(null);
  const beginOpening = useCallback(() => {
    // Native play must be called synchronously inside the seal click.
    const playback = music.current?.prepare() ?? Promise.resolve();
    if (!window.matchMedia('(pointer: coarse)').matches) {
      setGateOpening(true);
      return Promise.resolve();
    }
    return waitForOpeningAudio(playback, () => music.current?.cancelIntro()).then(() => setGateOpening(true));
  }, []);
  const finishOpening = useCallback(() => setGateVisible(false), []);
  const [menuOpen,setMenuOpen]=useState(false);
  const [active,setActive]=useState('');
  const root=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('visible');observer.unobserve(entry.target);}}),{threshold:.12});
    root.current?.querySelectorAll('.reveal').forEach(element=>observer.observe(element));
    const sections=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting)setActive(entry.target.id);}),{rootMargin:'-20% 0px -55% 0px'});
    navItems.forEach(([id])=>{const el=document.getElementById(id);if(el)sections.observe(el);});
    return()=>{observer.disconnect();sections.disconnect();};
  },[]);
  useLayoutEffect(()=>{document.body.style.overflow=menuOpen||(gateVisible&&!gateOpening)?'hidden':'';return()=>{document.body.style.overflow='';};},[menuOpen,gateVisible,gateOpening]);
  useEffect(()=>{if(gateVisible)window.scrollTo({top:0,behavior:'instant'});},[gateVisible]);
  useLayoutEffect(()=>{document.documentElement.classList.toggle('invitation-active',gateVisible);return()=>document.documentElement.classList.remove('invitation-active');},[gateVisible]);
  useEffect(()=>{const close=(e:KeyboardEvent)=>{if(e.key==='Escape')setMenuOpen(false);};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close);},[]);
  const wishes=[
    {title:'Тёплая атмосфера',text:'Принесите с собой хорошее настроение и желание разделить этот день с близкими.',icon:'heart'},
    {title:'Красота в деталях',text:'Выберите комфортный образ в предложенной палитре.',icon:'glasses'},
    {title:'О самом важном',text:'Главный подарок — возможность провести время вместе.',icon:'gift'},
  ];
  return <div ref={root}>
    <aside id="portfolio-notice" className="portfolio-notice">{import.meta.env.VITE_DEMO_MODE === '1' ? 'Демоверсия портфолио · вымышленные данные. Анкету можно попробовать — ответы никуда не отправляются и не сохраняются.' : 'Портфолио · вымышленные данные. Анкета сохраняет только локальные тестовые ответы. Не вводите личные данные.'}</aside>
    <div className={gateVisible && !gateOpening ? "invitation-content is-concealed" : "invitation-content"} inert={gateVisible && !gateOpening} aria-hidden={(gateVisible && !gateOpening) || undefined}>
    <a className="skip-link" href="#date">Перейти к приглашению</a>
    <header className="site-header"><a className="monogram" href="#home" aria-label="Алексей и Анна — наверх"><Monogram/></a><nav className="desktop-nav" aria-label="Разделы приглашения">{navItems.slice(0,4).map(([id,label])=><a href={`#${id}`} key={id} className={active===id?'active':''}>{label}</a>)}</nav><a className="header-rsvp" href="#rsvp">Буду с вами <span>♡</span></a><button className="menu-toggle" aria-label={menuOpen?'Закрыть меню':'Открыть меню'} aria-expanded={menuOpen} aria-controls="mobile-menu" onClick={()=>setMenuOpen(!menuOpen)}><Icon name={menuOpen?'close':'menu'}/></button></header>
    {menuOpen && <nav id="mobile-menu" className="mobile-menu" aria-label="Мобильное меню">{navItems.map(([id,label])=><a href={`#${id}`} key={id} onClick={()=>setMenuOpen(false)}>{label}</a>)}<Bow/></nav>}
    <main>
      <section id="home" className="hero">
        <div className="hero-frame"/><Curtain/><Curtain right/>
        <div className="hero-content"><div className="hero-topline"><span/>Приглашение на свадьбу<span/></div><Bow className="hero-bow"/><h1 id="wedding-title" tabIndex={-1}><span>Алексей</span><em>и</em><span>Анна</span></h1><p className="hero-caption">У каждой истории есть особенный день.<br/>Мы хотим разделить наш — с вами.</p><div className="hero-date"><span>15</span><i/>06<i/><span>2030</span></div><p className="hero-city">Демо-город</p></div>
        <a className="scroll-hint" href="#date"><span>Наша история начинается</span></a><span className="hero-side-note">С любовью, для вас</span>
      </section>

      <section id="date" className="section date-section"><div className="section-heading reveal"><span className="eyebrow">Маленький секрет большого дня</span><h2>Сохраните дату</h2><p>Сотрите золотой слой, чтобы открыть<br className="mobile-break"/> день начала нашей новой истории.</p></div><div className="reveal"><ScratchDate/></div><div className="date-divider reveal"><span/><Icon name="sparkle"/><span/></div><div className="reveal"><Countdown/></div></section>

      <section className="invitation-section section"><div className="invitation-grid content-width"><div className="photo-composition reveal"><div className="photo-card"><span className="photo-orbit"/><CouplePhoto/><span className="photo-caption">Здесь начинается наша история</span></div><Icon className="photo-sparkle" name="sparkle"/></div><div className="invitation-copy reveal"><span className="eyebrow">Самым близким</span><h2>Дорогие наши!</h2><p>Это официальное приглашение на нашу свадьбу! А получили вы его потому, что мы очень хотим видеть вас в этот день рядом с нами.</p><p>Пусть он будет наполнен улыбками, тёплыми объятиями и моментами, которые мы будем вспоминать вместе.</p><p className="signature">С любовью, Алексей и Анна</p><Bow/></div></div></section>

      <section id="place" className="section place-section">
        <div className="section-heading reveal"><span className="eyebrow">Будем ждать вас здесь</span><h2>Места нашей встречи</h2></div>
        <div className="venue-locations content-width">
          <article className="venue-card reveal" aria-labelledby="registry-venue-title">
            <span className="eyebrow">Регистрация</span>
            <div className="venue-art"><Palace/></div>
            <div className="venue-content">
              <h3 id="registry-venue-title">{wedding.venue}</h3><p className="venue-subtitle">{wedding.venueSubtitle}</p><p className="venue-address">{wedding.address}</p>
              <p className="venue-card-date">15 июня 2030</p>
              <dl className="venue-times"><div><dt>Сбор гостей</dt><dd>13:30</dd></div><div><dt>Регистрация</dt><dd>14:00</dd></div></dl>
              <p className="venue-note">{wedding.venueNote}</p>
              <div className="button-row"><a className="button button-wine" href={wedding.mapUrl} target="_blank" rel="noreferrer" aria-label="Открыть карту Красной площади" title="Демонстрационная ссылка: Красная площадь, Москва"><Icon name="pin"/>Как добраться</a></div>
            </div>
          </article>
          <article className="venue-card venue-card-theatre reveal" aria-labelledby="theatre-venue-title">
            <span className="eyebrow">Праздничный вечер</span>
            <div className="venue-art"><Theatre/></div>
            <div className="venue-content">
              <h3 id="theatre-venue-title">{wedding.theatre.name}</h3><p className="venue-subtitle">{wedding.theatre.subtitle}</p><p className="venue-address">{wedding.theatre.address}</p>
              <p className="venue-card-date">15 июня 2030</p>
              <dl className="venue-times"><div><dt>Сбор гостей</dt><dd>{wedding.theatre.gathering}</dd></div><div><dt>Спектакль</dt><dd>{wedding.theatre.performance}</dd></div></dl>
              <p className="venue-note">Наш праздничный спектакль «Наша история». В главных ролях — жених и невеста.</p>
              <p className="venue-entrance">{wedding.theatre.entrance}</p>
              <div className="button-row"><a className="button button-wine" href={wedding.theatre.mapUrl} target="_blank" rel="noreferrer" aria-label="Открыть карту Красной площади" title="Демонстрационная ссылка: Красная площадь, Москва"><Icon name="pin"/>Как добраться</a></div>
            </div>
          </article>
        </div>
      </section>

      <section id="program" className="program-section section"><div className="program-border"/><div className="section-heading reveal"><Bow/><span className="eyebrow">Наш свадебный день</span><h2>Программа дня</h2><p>У каждого мгновения — своё место в нашей истории.</p></div><div className="timeline content-width">{wedding.schedule.map((event,i)=><article className="timeline-event reveal" key={event.time} style={{'--delay':`${i*100}ms`} as React.CSSProperties}><div className="event-icon"><Icon name={event.icon}/></div><span className="timeline-dot"/><div className="event-content"><span className="event-time">{event.time === 'Без спешки' ? <span className="event-time-label">{event.time}</span> : event.time}</span><h3>{event.title}</h3><p>{event.description}</p></div></article>)}</div><p className="program-footnote reveal">Главное в этот день — вы рядом.</p></section>

      <DressCode/>

      <section className="section wishes-section"><div className="wishes-layout content-width reveal"><div className="wishes-intro"><span className="eyebrow">Несколько слов от нас</span><h2>Маленькие <br/>пожелания</h2><Bow/></div><WishesCarousel wishes={wishes}/></div></section>

      <section id="rsvp" className="section rsvp-section"><div className="rsvp-layout content-width"><div className="rsvp-intro reveal"><span className="eyebrow">Ваше место в нашей истории</span><h2>Будете с нами?</h2><p>Пожалуйста, подтвердите ваше присутствие<br/>до <strong>{wedding.rsvpDeadline}</strong>.</p><div className="rsvp-art"><Bow/><Icon name="heart"/></div><p className="rsvp-personal">Ваш ответ поможет нам<br/>позаботиться о каждом госте.</p></div><div className="rsvp-form-wrap reveal"><RSVP/></div></div></section>

      <section className="contact-section section"><div className="reveal"><span className="eyebrow">Рядом с вами</span><h2>Остались вопросы?</h2><p>По всем вопросам, связанным с мероприятием,<br/>можно обратиться к невесте или жениху.</p><a className="contact-link" href="#portfolio-notice"><span>Анна</span>{wedding.phoneLabel}<Icon name="phone"/></a></div></section>

      <section className="closing-section"><div className="reveal"><CouplePhoto small/><h2>До скорой встречи!</h2><p>С любовью и предвкушением,</p><span className="closing-signature">Алексей и Анна</span><span className="closing-date">15 · 06 · 2030</span><Bow/></div></section>
    </main>
    <footer><a className="monogram" href="#home" aria-label="Вернуться наверх"><Monogram/></a><span>Этот день станет особенным благодаря вам.</span><a href="#rsvp">Подтвердить присутствие</a></footer>
    <details className="music-credit"><summary>Музыка приглашения</summary><p>«Canon in D Major» — Kevin MacLeod (incompetech.com), CC BY 3.0. Композитор — Иоганн Пахельбель. Добавлен звук конверта, изменены громкость и плавность начала и окончания.</p><a href={`${import.meta.env.BASE_URL}audio/CREDITS.txt`} target="_blank" rel="noreferrer">Источник записи и лицензия</a></details>
    </div>
    <BackgroundMusic ref={music} revealed={!gateVisible}/>
    {gateVisible && <InvitationGate onOpening={beginOpening} onOpened={finishOpening}/>}
  </div>;
}
