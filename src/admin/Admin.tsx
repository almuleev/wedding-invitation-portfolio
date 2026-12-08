import { matchesRegistryFilter, type RegistryFilter } from './registryFilter';
import { useEffect, useMemo, useRef, useState } from 'react';
import './admin.css';

type Session = { authenticated: boolean; csrf: string; expiresAt: number };
type Guest = { id: string; name: string; attendance: 'yes' | 'no'; registryAttendance: boolean | null; registryApproved: boolean; registryApprovedAt: string | null; drinks: string[]; comment: string; submittedAt: string; responseCount: number };
type Report = { mode: 'latest' | 'all'; rows: Guest[]; stats: { total: number; attending: number; registryAttending: number; registryApproved: number; declined: number; unspecified: number; nondrinkers: number; drinks: { name: string; count: number }[] }; totalResponses: number; repeatedResponses: number; updatedAt: string; backup: { count: number; createdAt: string } | null };
const api = import.meta.env.BASE_URL + 'api/admin/';
const time = (value: string) => new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(value));

function DownloadIcon() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></svg>; }

export default function Admin() {
  const [session, setSession] = useState<Session | null>(null);
  const [booting, setBooting] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'latest' | 'all'>('latest');
  const [refresh, setRefresh] = useState(0);
  const [search, setSearch] = useState('');
  const [attendance, setAttendance] = useState('');
  const [drink, setDrink] = useState('');
  const [registryFilter, setRegistryFilter] = useState<RegistryFilter>('');
  const [registrySaving, setRegistrySaving] = useState<string | null>(null);
  const [registryValue, setRegistryValue] = useState(false);
  const registryRequest = useRef(false);
  const [deletingGuest, setDeletingGuest] = useState<Guest | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [notice, setNotice] = useState('');
  const deleteDialog = useRef<HTMLDialogElement>(null);
  const table = useRef<HTMLElement>(null);

  function signedOut() { setDeletingGuest(null); setSession(null); setReport(null); setPassword(''); }
  useEffect(() => {
    document.title = 'Организатор · Алексей и Анна';
    let active = true;
    fetch(api + 'session', { cache: 'no-store' }).then(async response => {
      if (!response.ok) throw new Error('Не удалось открыть кабинет. Обновите страницу.');
      const data = await response.json();
      if (active) { setConfigured(data.configured !== false); if (data.authenticated) setSession(data); }
    }).catch(err => { if (active) setError(err.message); }).finally(() => { if (active) setBooting(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!session) return;
    const controller = new AbortController();
    setLoading(true); setError('');
    fetch(api + 'responses?mode=' + mode, { cache: 'no-store', signal: controller.signal }).then(async response => {
      if (response.status === 401) { signedOut(); throw new Error('Сеанс завершён. Войдите снова.'); }
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Не удалось загрузить ответы.');
      if (!controller.signal.aborted) setReport(data);
    }).catch(err => { if (!controller.signal.aborted) setError(err.message); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [session, mode, refresh]);

  useEffect(() => {
    if (!session) return;
    const update = () => { if (document.visibilityState === 'visible') setRefresh(value => value + 1); };
    const timer = setInterval(update, 60000);
    window.addEventListener('focus', update);
    return () => { clearInterval(timer); window.removeEventListener('focus', update); };
  }, [session]);

  useEffect(() => {
    if (!deletingGuest || !deleteDialog.current) return;
    const modal = deleteDialog.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    modal.showModal();
    return () => { modal.close(); document.body.style.overflow = previousOverflow; };
  }, [deletingGuest]);

  function askDelete(guest: Guest) { setDeleteError(''); setNotice(''); setDeletingGuest(guest); }
  async function removeGuest() {
    if (!session || !deletingGuest || deleting) return;
    const guest = deletingGuest;
    setDeleting(true); setDeleteError('');
    try {
      const response = await fetch(api + 'responses/' + encodeURIComponent(guest.id), {
        method: 'DELETE', headers: { 'X-CSRF-Token': session.csrf },
      });
      if (response.status === 401) { signedOut(); setError('Сеанс завершён. Войдите снова.'); return; }
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Не удалось удалить анкету.');
      setDeletingGuest(null);
      setNotice(`Анкета «${guest.name}» удалена.`);
      setRefresh(value => value + 1);
    } catch (err) { setDeleteError(err instanceof Error ? err.message : 'Не удалось связаться с сервером.'); }
    finally { setDeleting(false); }
  }

  async function saveRegistryApproval(guest: Guest, approved: boolean) {
    if (!session || registryRequest.current) return;
    registryRequest.current = true;
    setRegistrySaving(guest.id); setRegistryValue(approved); setError(''); setNotice('');
    try {
      const response = await fetch(api + 'responses/' + encodeURIComponent(guest.id) + '/registry', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': session.csrf }, body: JSON.stringify({ approved }),
      });
      if (response.status === 401) { signedOut(); setError('Сеанс завершён. Войдите снова.'); return; }
      const decision = await response.json();
      if (!response.ok) throw new Error(decision.error || 'Не удалось сохранить согласование.');
      setReport(previous => {
        if (!previous) return previous;
        const rows = previous.rows.map(row => row.id === guest.id ? { ...row, registryApproved: decision.registryApproved, registryApprovedAt: decision.registryApprovedAt } : row);
        return { ...previous, rows, stats: { ...previous.stats, registryApproved: rows.filter(row => row.attendance === 'yes' && row.registryApproved).length } };
      });
      setNotice(`ЗАГС · ${guest.name}: ${approved ? 'согласовано' : 'согласование снято'}.`);
      setRefresh(value => value + 1);
    } catch (err) { setError(err instanceof Error ? err.message : 'Не удалось связаться с сервером.'); }
    finally { registryRequest.current = false; setRegistrySaving(null); }
  }

  function registryControls(row: Guest) {
    if (row.attendance !== 'yes') return <span>—</span>;
    return <div className="organizer-registry-controls">
      <label className="organizer-registry-choice readonly" title="Ответ гостя сохраняется без изменений"><input type="checkbox" checked={row.registryAttendance === true} disabled aria-label={`Желание гостя прийти в ЗАГС: ${row.name}`}/><span>{row.registryAttendance === null ? 'Не указано' : row.registryAttendance ? 'Хочет прийти' : 'Не планирует'}<small>ответ гостя</small></span></label>
      <label className="organizer-registry-choice"><input type="checkbox" checked={registrySaving === row.id ? registryValue : row.registryApproved} disabled={!!registrySaving || loading || deleting} onChange={event => saveRegistryApproval(row, event.target.checked)} aria-label={`ЗАГС согласован: ${row.name}`}/><span>Согласовано<small>{registrySaving === row.id ? 'Сохраняем…' : 'отметка организатора'}</small></span></label>
    </div>;
  }

  async function login(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const response = await fetch(api + 'login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Не удалось войти.');
      setSession(data); setPassword(''); setShowPassword(false);
    } catch (err) { setError(err instanceof Error ? err.message : 'Не удалось связаться с сервером.'); }
    finally { setBusy(false); }
  }

  async function logout() {
    if (!session) return;
    setBusy(true);
    try {
      const response = await fetch(api + 'logout', { method: 'POST', headers: { 'X-CSRF-Token': session.csrf } });
      if (!response.ok && response.status !== 401) throw new Error('Не удалось выйти. Обновите страницу и повторите.');
      signedOut(); setError('');
    } catch (err) { setError(err instanceof Error ? err.message : 'Ошибка соединения.'); }
    finally { setBusy(false); }
  }

  async function download() {
    setExporting(true); setError('');
    try {
      const response = await fetch(api + 'export.xlsx?mode=' + mode, { cache: 'no-store' });
      if (response.status === 401) { signedOut(); throw new Error('Сеанс завершён. Войдите снова.'); }
      if (!response.ok) throw new Error('Не удалось подготовить файл. Попробуйте ещё раз.');
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a'); link.href = url; link.download = 'Гости-Алексей-и-Анна.xlsx'; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) { setError(err instanceof Error ? err.message : 'Не удалось скачать файл.'); }
    finally { setExporting(false); }
  }

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('ru');
    return (report?.rows || []).filter(row => (!attendance || row.attendance === attendance) && (!drink || (row.attendance === 'yes' && (drink === '__unspecified' ? row.drinks.length === 0 : row.drinks.includes(drink)))) && matchesRegistryFilter(row, registryFilter) && (!query || `${row.name} ${row.comment}`.toLocaleLowerCase('ru').includes(query)));
  }, [report, search, attendance, drink, registryFilter]);

  if (booting) return <div className="organizer organizer-boot" role="status">Открываем кабинет…</div>;
  if (!session) return <main className="organizer organizer-login">
    <div className="organizer-login-card"><a className="organizer-monogram" href={import.meta.env.BASE_URL} aria-label="Открыть приглашение">А <span>&</span> А</a><p className="organizer-kicker">15 июня 2030 · Демо-город</p><h1>Кабинет организатора</h1><p className="organizer-login-copy">Все ответы гостей и подготовка к нашему дню — в одном месте.</p>
      <form onSubmit={login}><label htmlFor="organizer-password">Пароль</label><div className="organizer-password-field"><input id="organizer-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} maxLength={128} required disabled={!configured} onChange={event => setPassword(event.target.value)} /><button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}>{showPassword ? 'Скрыть' : 'Показать'}</button></div>
        {error && <p className="organizer-error" role="alert">{error}</p>}{!configured && <p className="organizer-error">Вход пока недоступен. Попробуйте позже.</p>}
        <button className="organizer-button primary" type="submit" disabled={busy || !configured}>{busy ? 'Входим…' : 'Войти в кабинет'}</button>
      </form><a className="organizer-back-link" href={import.meta.env.BASE_URL}>Открыть приглашение</a>
    </div><p className="organizer-login-foot">Алексей и Анна · только для организаторов</p>
  </main>;

  const stats = report?.stats;
  const activeFilters = !!(search || attendance || drink || registryFilter);
  return <div className="organizer organizer-dashboard">
    <header className="organizer-header"><div className="organizer-brand"><span className="organizer-monogram">А <span>&</span> А</span><span className="organizer-brand-label">Кабинет организатора</span></div><div className="organizer-header-actions"><a href={import.meta.env.BASE_URL} target="_blank" rel="noreferrer">Приглашение</a><button type="button" onClick={logout} disabled={busy}>Выйти</button></div></header>
    <main className="organizer-content">
      <div className="organizer-page-heading"><div><p className="organizer-kicker">Наш свадебный день · 15 июня 2030</p><h1>Ответы гостей</h1><p className="organizer-updated" role="status">{loading ? 'Обновляем ответы…' : report ? 'Обновлено: ' + time(report.updatedAt) + ' · время Москвы' : 'Загружаем ответы…'}</p></div><div className="organizer-page-actions"><button className="organizer-button" type="button" onClick={() => setRefresh(value => value + 1)} disabled={loading}>Обновить</button><button className="organizer-button primary" type="button" onClick={download} disabled={!report || exporting}><DownloadIcon/>{exporting ? 'Готовим файл…' : 'Скачать Excel'}</button></div></div>
      {error && <div className="organizer-error organizer-banner" role="alert">{error}<button onClick={() => setRefresh(value => value + 1)} type="button">Повторить</button></div>}

      {notice && <p className="organizer-notice" role="status">{notice}</p>}
      <div className="organizer-mode"><div className="organizer-tabs" aria-label="Учёт повторных анкет"><button type="button" aria-pressed={mode === 'latest'} onClick={() => setMode('latest')}>Последние ответы</button><button type="button" aria-pressed={mode === 'all'} onClick={() => setMode('all')}>Все анкеты {report ? `(${report.totalResponses})` : ''}</button></div><p>{mode === 'latest' ? 'На каждое имя — последний ответ.' : 'Учитываются все отправки, включая повторные.'}{report && report.repeatedResponses > 0 ? ` Повторных анкет: ${report.repeatedResponses}.` : ''}{report ? ` В ЗАГС хотят прийти: ${report.stats.registryAttending}. Согласовано: ${report.stats.registryApproved}.` : ''}</p></div>

      <div className="organizer-stat-grid">{[
        ['Всего', stats?.total, 'гостей по анкетам', 'total'],
        ['Придут', stats?.attending, 'подтвердили участие', 'yes'],
        ['Не смогут', stats?.declined, 'сообщили об отсутствии', 'no'],
        ['Без предпочтений', stats?.unspecified, 'придут, напитки не выбраны', 'empty'],
      ].map(([label, count, help, key]) => <section className={`organizer-stat ${key}`} key={key}><h2>{label}</h2><strong>{count ?? '—'}</strong><p>{help}</p></section>)}</div>

      <div className="organizer-middle"><section className="organizer-panel organizer-drinks"><div className="organizer-panel-heading"><div><p className="organizer-kicker">Праздничный стол</p><h2>Предпочтения по напиткам</h2></div><span className="organizer-count-label">{stats?.attending ?? '—'} подтверждений</span></div><p className="organizer-panel-copy">Только гости, которые придут. Нажмите на напиток, чтобы увидеть их имена.</p><div className="organizer-drink-list">{stats?.drinks.map(item => <button type="button" className={`organizer-drink-row ${drink === item.name ? 'selected' : ''} ${item.name === 'Не пью алкоголь' ? 'nonalcohol' : ''}`} key={item.name} aria-pressed={drink === item.name} onClick={() => { setDrink(value => value === item.name ? '' : item.name); setAttendance('yes'); table.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}><span className="organizer-drink-name">{item.name}</span><span className="organizer-drink-bar"><span style={{ width: `${stats.attending ? item.count / stats.attending * 100 : 0}%` }}/></span><strong>{item.count}</strong></button>)}</div><p className="organizer-small-note">Можно выбрать несколько напитков, поэтому сумма выборов может быть больше числа гостей.</p></section>
      <aside className="organizer-panel organizer-notes"><p className="organizer-kicker">На заметку</p><h2>Чтобы всё сошлось</h2><div className="organizer-note-item"><span>Учёт гостей</span><p>Одна анкета считается одним гостем. В режиме «Последние ответы» совпадающие имена объединяются. Если у разных гостей одинаковые имена, включите «Все анкеты».</p></div><div className="organizer-note-item"><span>Выгрузка Excel</span><p>Три листа: гости в выбранном режиме, статистика напитков и полная история всех ответов. Поиск и фильтры таблицы не ограничивают выгрузку.</p></div><div className="organizer-note-item"><span>Резервная копия</span><p>{report?.backup ? 'Последний снимок: ' + time(report.backup.createdAt) + '. Хранятся до 30 дневных снимков на сервере.' : 'Появится после первого ответа гостя. Ответы хранятся отдельно от кода сайта.'}</p></div></aside></div>

      <section ref={table} className="organizer-panel organizer-guests"><div className="organizer-panel-heading"><div><p className="organizer-kicker">Каждый ответ важен</p><h2>Список гостей</h2></div><span className="organizer-count-label">Показано {filtered.length} из {report?.rows.length ?? 0}</span></div><div className="organizer-filters"><label className="organizer-search">Поиск<input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Имя или комментарий"/></label><label>Присутствие<select value={attendance} onChange={event => setAttendance(event.target.value)}><option value="">Все гости</option><option value="yes">Придут</option><option value="no">Не смогут</option></select></label><label>Напитки<select value={drink} onChange={event => setDrink(event.target.value)}><option value="">Все напитки</option>{stats?.drinks.map(item => <option key={item.name}>{item.name}</option>)}<option value="__unspecified">Не указаны</option></select></label><label>ЗАГС<select value={registryFilter} onChange={event => setRegistryFilter(event.target.value as RegistryFilter)}><option value="">Все ответы</option><option value="wants">Хотят прийти</option><option value="approved">Согласовано</option><option value="pending">Хотят, но не согласовано</option><option value="declined">Не планируют</option><option value="unknown">Не указали</option></select></label>{activeFilters && <button className="organizer-filter-reset" onClick={() => { setSearch(''); setAttendance(''); setDrink(''); setRegistryFilter(''); }} type="button">Сбросить</button>}</div>
        <p className="organizer-small-note organizer-registry-help">«Хочет прийти» — ответ гостя. «Согласовано» — ваша отметка для этой анкеты; её можно поставить или снять.</p>
        {!filtered.length ? <div className="organizer-empty"><span>♡</span><h3>{!report ? 'Загружаем ответы' : report.rows.length ? 'Ничего не найдено' : 'Первые ответы ещё впереди'}</h3><p>{!report ? 'Пожалуйста, подождите.' : report.rows.length ? 'Измените поиск или сбросьте фильтры.' : 'Когда гости заполнят анкету, их имена и предпочтения появятся здесь.'}</p></div> : <>
          <div className="organizer-table-scroll"><table><thead><tr><th>Гость</th><th>Участие</th><th>ЗАГС</th><th>Напитки</th><th>Комментарий</th><th>Дата ответа</th><th>Действие</th></tr></thead><tbody>{filtered.map(row => <tr key={row.id}><td><strong>{row.name}</strong>{row.responseCount > 1 && <span className="organizer-repeat">Ответов на это имя: {row.responseCount}</span>}</td><td><span className={'organizer-attendance ' + row.attendance}>{row.attendance === 'yes' ? 'Придёт' : 'Не сможет'}</span></td><td>{registryControls(row)}</td><td>{row.attendance === 'yes' ? row.drinks.join(', ') || 'Не указаны' : '—'}</td><td className="organizer-comment">{row.comment || '—'}</td><td className="organizer-date">{time(row.submittedAt)}</td><td><button type="button" className="organizer-delete" disabled={deleting || loading || !!registrySaving} onClick={() => askDelete(row)} aria-label={`Удалить анкету: ${row.name}`}>Удалить</button></td></tr>)}</tbody></table></div>
          <div className="organizer-guest-cards">{filtered.map(row => <article key={row.id}><div className="organizer-guest-card-top"><h3>{row.name}</h3><span className={'organizer-attendance ' + row.attendance}>{row.attendance === 'yes' ? 'Придёт' : 'Не сможет'}</span></div>{row.responseCount > 1 && <span className="organizer-repeat">Ответов на это имя: {row.responseCount}</span>}<dl><dt>ЗАГС</dt><dd>{registryControls(row)}</dd><dt>Напитки</dt><dd>{row.attendance === 'yes' ? row.drinks.join(', ') || 'Не указаны' : '—'}</dd>{row.comment && <><dt>Комментарий</dt><dd>{row.comment}</dd></>}</dl><div className="organizer-card-actions"><time dateTime={row.submittedAt}>{time(row.submittedAt)}</time><button type="button" className="organizer-delete" disabled={deleting || loading || !!registrySaving} onClick={() => askDelete(row)} aria-label={`Удалить анкету: ${row.name}`}>Удалить</button></div></article>)}</div>
        </>}
      </section><footer className="organizer-footer"><span>Алексей и Анна · кабинет организатора</span><span>Ответы обновляются раз в минуту</span></footer>
    </main>
    <dialog ref={deleteDialog} className="organizer-delete-dialog" aria-labelledby="delete-title" aria-describedby="delete-description" onCancel={event => { if (deleting) event.preventDefault(); else setDeletingGuest(null); }} onClick={event => { if (!deleting && event.target === event.currentTarget) setDeletingGuest(null); }}>
      {deletingGuest && <><h2 id="delete-title">Удалить анкету?</h2><p className="organizer-delete-name">{deletingGuest.name}</p><p className="organizer-delete-date">Ответ от {time(deletingGuest.submittedAt)}</p><p id="delete-description">Эта анкета исчезнет из списка гостей, статистики и Excel. Другие анкеты сохранятся.</p>{deletingGuest.responseCount > 1 && <p>У этого гостя есть предыдущие ответы. После удаления в режиме «Последние ответы» появится предыдущая анкета.</p>}{deleteError && <p className="organizer-error" role="alert">{deleteError}</p>}<div className="organizer-delete-actions"><button type="button" className="organizer-button" autoFocus disabled={deleting} onClick={() => setDeletingGuest(null)}>Отмена</button><button type="button" className="organizer-button organizer-delete-confirm" disabled={deleting} onClick={removeGuest}>{deleting ? 'Удаляем…' : 'Удалить анкету'}</button></div></>}
    </dialog>
  </div>;
}
