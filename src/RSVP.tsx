import { playClickSound } from './audio';
import { useState } from 'react';
import { wedding } from './wedding';
import { Icon } from './Illustrations';

const demo = import.meta.env.VITE_DEMO_MODE === '1';

export default function RSVP() {
  const [attendance, setAttendance] = useState('yes');
  const [registryAttendance, setRegistryAttendance] = useState(false);
  const [drinks, setDrinks] = useState<string[]>([]);
  const [status, setStatus] = useState<'idle'|'sending'|'success'|'error'>('idle');
  const [error, setError] = useState('');
  const [guestName, setGuestName] = useState('');
  function toggleDrink(value: string) {
    playClickSound();
    setDrinks(prev=>prev.includes(value) ? prev.filter(d=>d!==value) : value==='Не пью алкоголь' ? [value] : [...prev.filter(d=>d!=='Не пью алкоголь'),value]);
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setStatus('sending'); setError('');
    if (demo) {
      setGuestName(String(data.get('name') || '').trim());
      setStatus('success');
      return;
    }
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}api/rsvp`, {method:'POST', headers:{'Content-Type':'application/json'},body:JSON.stringify({name:String(data.get('name')||'').trim(),attendance,registryAttendance:attendance==='yes' && registryAttendance,drinks:attendance==='yes'?drinks:[],comment:String(data.get('comment')||'').trim(),website:data.get('website')})});
      if (!response.ok) {
        const result = await response.json().catch(()=>({}));
        throw new Error(result.error || 'Не удалось сохранить ответ. Попробуйте ещё раз или свяжитесь с Анной.');
      }
      setGuestName(String(data.get('name')||'').trim()); setStatus('success');
    } catch (err) {setStatus('error');setError(err instanceof Error?err.message:'Ошибка соединения. Попробуйте ещё раз.');}
  }
  if(status==='success') return <div className="rsvp-success" role="status"><Icon name={attendance==='yes'?'heart':'check'}/><h3>Спасибо, {guestName.split(' ')[0]}!</h3><p>{demo ? 'Так выглядит подтверждение ответа. Это демонстрация: данные никуда не отправлены и не сохранены.' : attendance==='yes'?'Ваш ответ сохранён. Очень ждём встречи с вами в наш особенный день.':'Ваш ответ сохранён. Спасибо, что сообщили — будем мысленно рядом!'}</p><button className="text-button" onClick={()=>{setStatus('idle');setAttendance('yes');setRegistryAttendance(false);setDrinks([]);}}>Заполнить для другого гостя</button></div>;
  return <form className="rsvp-form" onSubmit={submit}>
    <label className="field-label" htmlFor="guest-name">Ваше имя и фамилия <span>*</span></label>
    {demo && <p className="field-help">Попробуйте анкету с вымышленным именем. Ответ останется только на экране до обновления страницы.</p>}
    <input id="guest-name" name="name" placeholder={demo ? 'Например, Демонстрационный гость' : 'Например, Анна Иванова'} autoComplete={demo ? 'off' : 'name'} minLength={2} maxLength={120} required />
    <div className="honeypot" aria-hidden="true"><label>Сайт<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
    <fieldset><legend>Сможете разделить этот день с нами?</legend><div className="attendance-options">
      <label className={`choice-card ${attendance==='yes'?'selected':''}`}><input type="radio" name="attendance" value="yes" checked={attendance==='yes'} onChange={()=>setAttendance('yes')}/><span className="radio-mark"/><span>С удовольствием приду!</span></label>
      <label className={`choice-card ${attendance==='no'?'selected':''}`}><input type="radio" name="attendance" value="no" checked={attendance==='no'} onChange={()=>{setAttendance('no');setRegistryAttendance(false);}}/><span className="radio-mark"/><span>К сожалению, не смогу</span></label>
    </div></fieldset>
    {attendance==='yes' && <div className="registry-option"><label className="registry-choice"><input type="checkbox" name="registryAttendance" checked={registryAttendance} onChange={event => setRegistryAttendance(event.target.checked)} aria-describedby="registry-help"/><span>Хочу присутствовать на регистрации в ЗАГСе</span></label><p className="field-help" id="registry-help">Необязательно. Пожалуйста, согласуйте своё присутствие с невестой.</p></div>}
    {attendance==='yes' && <fieldset className="drinks-field"><legend>Что вы предпочитаете пить?</legend><p className="field-help">Можно выбрать несколько вариантов</p><div className="drink-options">{wedding.drinks.map(drink=><label key={drink} className={`drink-chip ${drinks.includes(drink)?'selected':''}`}><input type="checkbox" checked={drinks.includes(drink)} onChange={()=>toggleDrink(drink)}/><span>{drink}</span></label>)}</div></fieldset>}
    <label className="field-label" htmlFor="guest-comment">Что нам ещё нужно знать?</label>
    <textarea id="guest-comment" name="comment" rows={3} maxLength={1000} placeholder={attendance === 'yes' ? 'Пожелания по питанию или пара тёплых слов…' : 'Пара тёплых слов…'} />
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="button button-wine submit-button" type="submit" onClick={() => playClickSound()} disabled={status==='sending'}>{status==='sending'?'Сохраняем ответ…':'Подтвердить ответ'}<Icon name="heart"/></button>
    <p className="form-note">С любовью к вашим планам. Пожалуйста, ответьте до {wedding.rsvpDeadline}.</p>
  </form>;
}
