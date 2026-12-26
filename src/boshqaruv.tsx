import { useEffect, useRef, useState, type ReactNode } from 'react';
import { api, clock, day, LANG, mins, SINOV, som, TIER, TIERS, when, type Tier } from './api';
import { isLate, n1, WS, type W } from './ish';
import { A, Err, go, Logo, useAct, useApp, useTitle } from './ui';

const NAV: [string, [string, string][]][] = [['Kundalik ish', [['bugun', 'Bugun'], ['buyurtma', 'Buyurtmalar'], ['muharrir', 'Muharrirlar'], ['xat', 'Xatlar']]], ['Pul va mijoz', [['stat', 'Statistika'], ['tolov', 'To‘lovlar'], ['mijoz', 'Foydalanuvchilar']]], ['Tizim', [['narx', 'Narxlar'], ['sozlama', 'Kalit va sozlamalar'], ['tizim', 'Tizim holati']]]];
const par = (k: string) => new URLSearchParams(location.search).get(k) || '';
const to = (b: string, o: Record<string, string> = {}) => '/admin/?' + new URLSearchParams({ b, ...o });
const num = (x: number) => String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
const PAY: Record<string, string> = { payme: 'Payme', click: 'Click', manual: 'Qo‘lda' }, OST: Record<string, string> = { new: 'To‘lanmagan', paid: 'To‘langan', canceled: 'Bekor bo‘lgan' };
const ago = (iso: string | null) => { if (!iso) return 'kirmagan'; const m = Math.round((Date.now() - +new Date(iso)) / 60000); return m < 15 ? 'hozir' : m < 60 ? `${m} daqiqa oldin` : m < 1440 ? `${Math.round(m / 60)} soat oldin` : day(iso); };

/** Ma’lumotni olib, vaqti-vaqti bilan yangilab turadi. */
function useGet<T>(path: string, every = 0) {
  const [d, setD] = useState<T | null>(null), [err, setErr] = useState(''), live = useRef(path);
  const load = async () => { live.current = path; try { const x = await api<T>(path); if (live.current === path) { setD(x); setErr(''); } } catch (e: any) { if (live.current === path) setErr(e.message); } };
  useEffect(() => { load(); if (!every) return; const t = setInterval(() => !document.hidden && load(), every); return () => clearInterval(t); }, [path]);
  return { d, err, load };
}
const Box = ({ title, sub, children, className = '' }: { title?: string; sub?: ReactNode; children: ReactNode; className?: string }) => <section className={'panel ' + className}>{title && <h2>{title}</h2>}{sub && <p className="mut tag">{sub}</p>}{children}</section>;
const Nums = ({ items }: { items: [string, ReactNode, ReactNode?][] }) => <section className="panel nums" aria-label="Asosiy raqamlar">{items.map(([a, b, c]) => <div key={a}><span>{a}</span><b>{b}</b>{c && <small>{c}</small>}</div>)}</section>;
const Tabs = ({ v, set, items, label }: { v: string; set: (x: string) => void; items: [string, string][]; label: string }) => <div className="seg kich" role="group" aria-label={label}>{items.map(([k, n]) => <button key={k} aria-pressed={k === v} onClick={() => set(k)}>{n}</button>)}</div>;
const Bars = ({ rows, unit = '' }: { rows: [string, number, string?][]; unit?: string }) => { const m = Math.max(1, ...rows.map((r) => r[1])); return rows.length ? <ul className="bars">{rows.map(([n, v, t]) => <li key={n}><span>{n}</span><b>{t ?? num(v) + unit}</b><i><u style={{ width: `${(v / m) * 100}%` }} /></i></li>)}</ul> : <p className="mut">Hali ma’lumot yo‘q.</p>; };

/** Kunlik ustunlar: bitta ko‘rsatkich, ustiga borilsa yoki tanlansa qiymati chiqadi. */
function Days({ rows, k, fmt }: { rows: any[]; k: string; fmt: (n: number) => string }) {
  const [on, setOn] = useState<number | null>(null), step = Math.max(1, Math.ceil(rows.length / 31));
  const R = Array.from({ length: Math.ceil(rows.length / step) }, (_, i) => { const x = rows.slice(i * step, (i + 1) * step); return { d: x[0].d, e: x[x.length - 1].d, v: x.reduce((a, b) => a + b[k], 0) }; });
  const m = Math.max(1, ...R.map((r) => r.v)), cur = on !== null ? R[on] : null, tot = R.reduce((a, r) => a + r.v, 0);
  return <div><p className="oqi" role="status">{cur ? <><b>{fmt(cur.v)}</b> {day(cur.d + 'T00:00')}{cur.e !== cur.d && ' – ' + day(cur.e + 'T00:00')}</> : <><b>{fmt(tot)}</b> jami</>}</p>
    <div className="days" onPointerLeave={() => setOn(null)}>{R.map((r, i) => <button key={r.d} aria-label={`${day(r.d + 'T00:00')}: ${fmt(r.v)}`} onPointerEnter={() => setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(null)}><i style={{ height: r.v ? `max(4px, ${(r.v / m) * 100}%)` : 0 }} className={on === i ? 'on' : ''} /></button>)}</div>
    <div className="dax"><span>{day(R[0].d + 'T00:00')}</span><span>{day(R[R.length - 1].e + 'T00:00')}</span></div></div>;
}

/* ---------- Bugun ---------- */
function Bugun() {
  const { d, err } = useGet<any>('/admin/today', 30000); if (!d) return <Err>{err}</Err>;
  const w = d.works, m = d.month, T: [string, string, string, string][] = [];
  if (!d.ready) T.push(['Tarjima xizmati ulanmagan', 'Gemini kaliti kiritilmaguncha hech kim video tashlay olmaydi', 'Kalitni kiritish', to('sozlama')]);
  if (!d.worker) T.push(['Video tayyorlaydigan dastur to‘xtagan', 'Yangi videolar navbatda turib qoladi. Serverda «dublyajxona holat»ni ko‘ring', 'Tizim holati', to('tizim')]);
  if (w.late) T.push([`${w.late} ta buyurtma kechikyapti`, 'Va’da qilingan muddat o‘tib ketgan', 'Ochish', to('buyurtma', { f: 'kech' })]);
  if (w.back) T.push([`${w.back} ta videoni mijoz qaytardi`, 'Nimasi yoqmaganini yozgan', 'Ochish', to('buyurtma', { f: 'back' })]);
  if (w.new) T.push([`${w.new} ta videoga muharrir kerak`, 'Xomakisi tayyor, hech kim olmagan', 'Tayinlash', to('buyurtma', { f: 'new' })]);
  if (d.letters_n) T.push([`${d.letters_n} ta xat javob kutyapti`, `${d.letters[0].name}: ${d.letters[0].text}`, 'Javob yozish', to('xat')]);
  if (d.waiting) T.push([`${d.waiting} kishi navbatda`, 'Bepul sinovga ruxsat kutyapti', 'Ko‘rish', to('mijoz', { g: 'waiting' })]);
  if (d.failed.length) T.push([`${d.failed.length} ta videoda xato chiqdi`, `${d.failed[0].title}: ${d.failed[0].error ?? ''}`, 'Ko‘rish', to('tizim')]);
  const left = m.income - m.tax - m.sales - m.api - m.editors;
  return <><section className="panel ishlar" aria-label="Sizni kutayotgan ishlar">{T.length ? T.map(([a, b, c, l]) => <div key={a}><div><b>{a}</b><p>{b}</p></div><A to={l} className="btn dark sm">{c}</A></div>) : <div><div><b>Kutib turgan ish yo‘q</b><p>Hammasi joyida.</p></div></div>}</section>
    <Nums items={[['Bugungi tushum', som(d.income[0]), `kecha ${som(d.income[1])}`], ['Ro‘yxatdan o‘tdi', `${d.signups[0]} kishi`, `kecha ${d.signups[1]}`], ['Bepul sinov oldi', `${d.trials[0]} kishi`, `kecha ${d.trials[1]}`], ['Saytga kirdi', `${d.active} kishi`, 'bugun'], ['Tayyor bo‘ldi', `${d.done} video`, `${d.busy} tasi navbatda`]]} />
    <Box title="Shu oy qo‘lda qoladigan pul" sub="Jamoa oyligi va server kirmagan. AI va muharrir haqi haqiqiy hisobdan olinadi."><Pul m={m} left={left} owed={m.owed_cost} /><A to={to('stat')} className="link">Batafsil statistika</A></Box></>;
}
function Pul({ m, left, owed }: { m: any; left: number; owed: number }) {
  const free = left - owed, P: [string, number, string][] = [['Qoladi', Math.max(0, free), '#1f3bff'], ['Hali bajariladigan ish', owed, '#d9a8e8'], ['Soliq va to‘lov haqi', m.tax, '#e0761a'], ['Sotuv', m.sales, '#0a9a80'], ['AI', m.api, '#b04fd0'], ['Muharrirlar', m.editors, '#0e1116']], sum = P.reduce((a, x) => a + x[1], 0);
  return <><p className="katta">{som(free)}</p><p className="mut">Tushum {som(m.income)}{m.income > 0 && `, shundan ${Math.round((free / m.income) * 100)}% qoladi`}</p>
    {m.income > 0 && sum > 0 && <><div className="bolak" role="img" aria-label={P.map((x) => `${x[0]} ${som(x[1])}`).join(', ')}>{P.filter((x) => x[1] > 0).map(([n, v, c]) => <span key={n} style={{ flex: v, background: c }} />)}</div><ul className="izoh">{P.map(([n, v, c]) => <li key={n}><i style={{ background: c }} />{n}<b>{num(v)}</b></li>)}</ul></>}
    {owed > 0 && <p className="need">Mijozlar hisobida puli olingan yoki sovg‘a qilingan daqiqalar bor. Ularni bajarish taxminan {som(owed)} turadi, shuncha pulni sarflab yubormang.</p>}</>;
}

/* ---------- Buyurtmalar ---------- */
type Ed = { id: string; name: string; rate: number; telegram: boolean; blocked: boolean; busy: number; videos: number; minutes: number; per_minute: number | null; on_time: number; returns: number; rating: number | null; fixed: number | null; pay: number };
function Buyurtma() {
  const { d, err, load } = useGet<W[]>('/work', 20000), eds = useGet<Ed[]>('/admin/editors'), a = useAct(), [f, setF] = useState(par('f') || 'open'), [q, setQ] = useState(''), [sel, setSel] = useState<number | null>(null);
  const F: Record<string, (w: W) => boolean> = { open: (w) => /ai|new|edit|back/.test(w.status), new: (w) => w.status === 'new' && !w.editor_id, back: (w) => w.status === 'back', kech: isLate, sent: (w) => w.status === 'sent', all: () => true };
  const rows = (d ?? []).filter((w) => F[f](w) && (!q.trim() || `${w.id} ${w.title} ${w.client}`.toLowerCase().includes(q.trim().toLowerCase()))), w = rows.find((x) => x.id === sel) ?? rows[0];
  const put = (b: object) => a.act(async () => { await api(`/admin/work/${w.id}`, 'PATCH', b); await load(); });
  return <><Err>{err || a.err}</Err><Tabs label="Saralash" v={f} set={setF} items={[['open', 'Ishda'], ['new', 'Muharrirsiz'], ['kech', 'Kechikkan'], ['back', 'Qaytgan'], ['sent', 'Topshirilgan'], ['all', 'Hammasi']]} />
    {d && !d.length ? <Box><p>Pishiq yoki Qoyilmaqom qilib tashlangan video hali yo‘q. Xomaki videolar bu yerga tushmaydi, ular o‘zi tayyor bo‘ladi.</p></Box> : <div className="ikki">
      <Box className="royxat"><label className="f"><span>Raqam, video yoki mijoz</span><input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <div className="tanla">{rows.map((x) => <button key={x.id} aria-pressed={x === w} onClick={() => setSel(x.id)}><span className="nm"><b>{x.urgent && 'Shoshilinch: '}{x.title}</b><small>№{x.id}, {TIER[x.tier]}, {n1(x.minutes)} daqiqa, {x.client}</small></span><span className={'stt ' + WS[x.status][1]}>{x.error ? 'Xato chiqdi' : WS[x.status][0]}<small className={isLate(x) ? 'kech' : ''}>{x.sent_at && x.status !== 'back' ? `topshirildi ${day(x.sent_at)}` : when(x.due_at)}</small></span></button>)}{d && !rows.length && <p className="mut">Bu yerda hozircha yo‘q.</p>}</div></Box>
      {w && <Box title={w.title} sub={`№${w.id}, ${when(w.created_at)} da tushgan`} key={w.id}>
        <div className="form"><label className="f"><span>Muharrir</span><select value={w.editor_id ?? ''} disabled={a.busy || /sent|done/.test(w.status)} onChange={(e) => put({ editor_id: e.target.value })}><option value="">Tayinlanmagan</option>{w.editor_id && !eds.d?.some((e) => e.id === w.editor_id) && <option value={w.editor_id}>{w.editor}</option>}{eds.d?.filter((e) => !e.blocked || e.id === w.editor_id).map((e) => <option key={e.id} value={e.id}>{e.name}, {e.busy ? `${e.busy} ta ishi bor` : 'bo‘sh'}</option>)}</select></label>
          {!/sent|done/.test(w.status) && <><label className="f"><span>Muddati</span><input type="datetime-local" defaultValue={new Date(+new Date(w.due_at) - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)} onBlur={(e) => { const v = new Date(e.target.value); if (!isNaN(+v) && Math.abs(+v - +new Date(w.due_at)) > 60000) put({ due_at: v.toISOString() }); }} /></label><label className="chk"><input type="checkbox" checked={w.urgent} disabled={a.busy} onChange={(e) => put({ urgent: e.target.checked })} /><span>Shoshilinch, ro‘yxatda birinchi tursin</span></label></>}</div>
        <dl className="kv"><div><dt>Mijoz</dt><dd><A to={to('mijoz', { id: w.client_id! })}>{w.client}</A></dd></div><div><dt>Tahrirga ketgani</dt><dd>{Math.round(w.seconds / 60)} daqiqa</dd></div><div><dt>Muharrir haqi</dt><dd>{som(w.pay)}</dd></div>{w.returns > 0 && <div><dt>Qaytgan</dt><dd>{w.returns} marta</dd></div>}{w.rating && <div><dt>Mijoz bahosi</dt><dd>{w.rating} / 5</dd></div>}</dl>
        {w.error && <Err>{w.error}</Err>}{w.reason && <p className="iqt"><b>Qaytarganda yozgani</b>{w.reason}</p>}{w.note && <p className="iqt"><b>Mijozning iltimosi</b>{w.note}</p>}{w.review && <p className="iqt"><b>Mijozning fikri</b>{w.review}</p>}
        <A to={`/project/?id=${w.project}`} className="btn kok wide">Videoni ochish</A></Box>}</div>}</>;
}

/* ---------- Muharrirlar ---------- */
function Muharrir() {
  const [days, setDays] = useState('30'), { d, err } = useGet<Ed[]>('/admin/editors?days=' + days), sum = (k: 'pay' | 'videos' | 'minutes' | 'returns') => (d ?? []).reduce((a, e) => a + e[k], 0);
  return <><Err>{err}</Err><Tabs label="Davr" v={days} set={setDays} items={[['7', '7 kun'], ['30', '30 kun'], ['90', '90 kun']]} />
    {d && !d.length ? <Box title="Hali muharrir yo‘q"><p>Odam avval saytga Telegram orqali kirsin. Keyin Foydalanuvchilar bo‘limida uni ochib, «Muharrir qilish»ni bosing. Muharrirsiz ham bo‘ladi: buyurtmalarni o‘zingiz tahrirlaysiz.</p><A to={to('mijoz')} className="btn kok">Foydalanuvchilar</A></Box>
      : d && <Box title="Kim qancha ishladi" sub="Vaqtni tahrir oynasi o‘zi sanaydi. Haq topshirilgan videolar bo‘yicha."><div className="tbl"><table className="keng"><thead><tr>{['Muharrir', 'Ishda', 'Topshirdi', '1 daqiqaga ketgani', 'Vaqtida', 'Qaytgan', 'Tuzatgan gapi', 'Baho', 'To‘lanadi'].map((x) => <th key={x} scope="col">{x}</th>)}</tr></thead><tbody>{d.map((e) => <tr key={e.id}><th scope="row"><A to={to('mijoz', { id: e.id })}>{e.name}</A></th><td>{e.busy || 'bo‘sh'}</td><td>{e.videos} video, {n1(e.minutes)} daq.</td><td>{e.per_minute === null ? '—' : n1(e.per_minute) + ' daqiqa'}</td><td>{e.videos ? `${e.on_time} / ${e.videos}` : '—'}</td><td>{e.returns}</td><td>{e.fixed === null ? '—' : e.fixed + '%'}</td><td>{e.rating === null ? '—' : n1(e.rating)}</td><td><b>{num(e.pay)}</b></td></tr>)}</tbody><tfoot><tr><th scope="row">Jami</th><td /><td>{sum('videos')} video, {n1(Math.round(sum('minutes') * 10) / 10)} daq.</td><td /><td /><td>{sum('returns')}</td><td /><td /><td><b>{num(sum('pay'))}</b></td></tr></tfoot></table></div></Box>}</>;
}

/* ---------- Xatlar ---------- */
type Th = { id: string; name: string; phone: string | null; telegram: boolean; waiting: boolean; thread: { id: number; admin: boolean; text: string; at: string }[] };
const Talk = ({ list }: { list: Th['thread'] }) => <ul className="chat teskari" aria-label="Yozishma">{list.map((m) => <li key={m.id} className={m.admin ? 'biz' : ''}><small>{m.admin ? 'Biz' : 'Mijoz'}, {when(m.at)}</small>{m.text}</li>)}</ul>;
function Reply({ id, done }: { id: string; done: () => void }) {
  const a = useAct(), [t, setT] = useState(''), [m, setM] = useState('');
  return <form className="form" onSubmit={(e) => { e.preventDefault(); a.act(async () => { const r = await api(`/admin/messages/${id}`, 'POST', { text: t.trim() }); setT(''); setM(r.told ? 'Telegramiga ham yetdi.' : 'Saqlandi. Telegramiga yetmadi, saytda ko‘radi.'); done(); }); }}><label className="f"><span>Javob</span><textarea rows={3} maxLength={2000} value={t} onChange={(e) => { setT(e.target.value); setM(''); }} /></label><button className="btn kok" disabled={a.busy || !t.trim()}>Yuborish</button><p role="status" className="okk">{m}</p><Err>{a.err}</Err></form>;
}
function Xat() {
  const { d, err, load } = useGet<Th[]>('/admin/messages', 15000), [sel, setSel] = useState(''), x = d?.find((t) => t.id === sel) ?? d?.[0];
  if (d && !d.length) return <Box><p>Hali hech kim yozmagan. Saytdagi yoki botdagi murojaatlar shu yerga tushadi.</p></Box>;
  return <><Err>{err}</Err>{x && <div className="ikki"><Box className="royxat"><div className="tanla">{d!.map((t) => <button key={t.id} aria-pressed={t === x} onClick={() => setSel(t.id)}><span className="nm"><b>{t.name}</b><small>{t.thread.at(-1)?.text.slice(0, 80)}</small></span><span className={'stt ' + (t.waiting ? 'warn' : 'mut')}>{t.waiting ? 'Javob kutyapti' : 'Javob berilgan'}<small>{ago(t.thread.at(-1)!.at)}</small></span></button>)}</div></Box>
    <Box title={x.name} sub={[x.phone, x.telegram ? 'Telegrami ulangan' : 'Telegramsiz'].filter(Boolean).join(', ')} key={x.id}><Talk list={x.thread} /><Reply id={x.id} done={load} /><A to={to('mijoz', { id: x.id })} className="link">Mijoz haqida hammasi</A></Box></div>}</>;
}

/* ---------- Statistika ---------- */
function Stat() {
  const [days, setDays] = useState('30'), { d, err } = useGet<any>('/admin/stats?days=' + days), [k, setK] = useState('income'); if (!d) return <Err>{err}</Err>;
  const m = d.money, left = m.income - m.tax - m.sales - m.api - m.editors, t = d.trial, c = d.clients, fu = d.funnel;
  const ch = d.prev_income ? Math.round((m.income / d.prev_income - 1) * 100) : null;
  return <><Tabs label="Davr" v={days} set={setDays} items={[['7', '7 kun'], ['30', '30 kun'], ['90', '90 kun'], ['365', '1 yil']]} />
    <Nums items={[['Tushum', som(m.income), ch === null ? 'oldingi davrda bo‘lmagan' : `oldingi davrdan ${ch >= 0 ? ch + '% ko‘p' : -ch + '% kam'}`], ['Mijoz', `${c.payers} kishi`, `${c.repeat} tasi yana oldi`], ['O‘rtacha to‘lov', som(c.avg)], ['Video', `${d.videos.n} ta`, `${n1(d.videos.minutes)} daqiqa`], ['Xato chiqqani', `${d.videos.failed} ta`, d.videos.n ? `${Math.round((d.videos.failed / d.videos.n) * 100)}%` : '']]} />
    <Box title="Kunma-kun"><Tabs label="Ko‘rsatkich" v={k} set={setK} items={[['income', 'Tushum'], ['signups', 'Yangi odam'], ['videos', 'Video']]} /><Days rows={d.series} k={k} fmt={k === 'income' ? som : (n) => `${n} ta`} /></Box>
    <Box title="Pul qayerga ketadi" sub={`Soliq va to‘lov haqi ${d.settings.tax}%, sotuv ${d.settings.sales}%, dollar ${num(d.settings.usd)} so‘m deb olingan.`}><Pul m={m} left={left} owed={d.owed_cost} /></Box>
    <Box title="Har tarif qancha foyda beradi" sub="Sotilgan daqiqalarning hammasi bajarilsa. Maqsad: kamida 55%."><div className="tbl"><table className="keng"><thead><tr>{['Tarif', 'Sotildi', 'Tushum', '1 daqiqa tannarxi', 'Qoladi', 'Marja'].map((x) => <th key={x} scope="col">{x}</th>)}</tr></thead><tbody>{TIERS.map((x) => { const r = d.tiers[x]; return <tr key={x}><th scope="row">{TIER[x]}</th><td>{r.orders} ta, {num(r.minutes)} daq.</td><td>{num(r.income)}</td><td>{num(r.cost.value)}{r.cost.guess && <small className="mut"> taxmin</small>}</td><td>{num(r.net)}</td><td className={r.margin !== null && r.margin < 55 ? 'kech' : ''}>{r.margin === null ? '—' : r.margin + '%'}</td></tr>; })}</tbody></table></div><p className="mut tag">Hisoblarda ishlatilmagan daqiqa: {TIERS.map((x) => `${TIER[x]} ${n1(d.owed_minutes[x])}`).join(', ')}.</p></Box>
    <div className="two"><Box title="Odamlar qayerda to‘xtayapti" sub="Shu davrda ro‘yxatdan o‘tganlar"><Bars rows={fu.map(([n, v]: [string, number], i: number) => [n, v, i && fu[i - 1][1] ? `${v} kishi, ${Math.round((v / fu[i - 1][1]) * 100)}%` : `${v} kishi`])} /></Box>
      <Box title="Bepul sinov o‘zini oqlayaptimi" sub={`Shart: olganlarning kamida ${t.target} foizi paket olsin`}><dl className="kv"><div><dt>Oldi</dt><dd>{t.given} / {t.limit} kishi</dd></div><div><dt>Keyin paket oldi</dt><dd>{t.buyers} kishi, {n1(t.percent)}%</dd></div></dl><p className="mut tag">{t.given < 30 ? 'Xulosa qilishga hali erta, kamida 30 kishi kerak.' : t.percent >= t.target ? 'Oqlayapti, davom etavering.' : 'Shartdan past. Tekin daqiqani 1 ga tushirishni o‘ylang.'}{t.full && ' O‘rinlar tugagan, yangilarga tekin daqiqa berilmayapti.'}</p></Box>
      <Box title="Qaysi tildan"><Bars rows={d.langs.map(([l, v]: [string, number]) => [LANG[l] ?? 'Boshqa', v])} unit=" ta" /></Box><Box title="Video uzunligi"><Bars rows={d.sizes} unit=" ta" /></Box>
      <Box title="Qaysi paytda tashlashadi"><Bars rows={[['Tunda, 0–6', d.hours[0]], ['Ertalab, 6–12', d.hours[1]], ['Kunduzi, 12–18', d.hours[2]], ['Kechqurun, 18–24', d.hours[3]]]} unit=" ta" /></Box>
      <Box title="Eng ko‘p to‘laganlar" sub="Hamma vaqt bo‘yicha">{c.top.length ? <dl className="kv">{c.top.map((x: any) => <div key={x.id}><dt><A to={to('mijoz', { id: x.id })}>{x.name}</A></dt><dd>{som(x.sum)}, {x.share}%</dd></div>)}</dl> : <p className="mut">Hali to‘lov yo‘q.</p>}</Box></div></>;
}

/* ---------- To‘lovlar ---------- */
function Tolov() {
  const [days, setDays] = useState('30'), [st, setSt] = useState('all'), { d, err } = useGet<any>(`/admin/payments?days=${days}&status=${st}`); if (!d) return <Err>{err}</Err>;
  const csv = () => { const L = [['Raqam', 'Sana', 'Mijoz', 'Paket', 'Tarif', 'Daqiqa', 'So‘m', 'Usul', 'Holati', 'Provayder raqami'], ...d.rows.map((r: any) => [r.id, r.at, r.client, r.plan, TIER[r.tier as Tier], r.minutes, r.amount, PAY[r.provider], OST[r.status], r.external ?? ''])];
    const safe = (x: any) => { const v = String(x); return '"' + (/^[=+\-@\t\r]/.test(v) ? "'" + v : v).replace(/"/g, '""') + '"'; }, u = URL.createObjectURL(new Blob(['\ufeff' + L.map((r) => r.map(safe).join(';')).join('\r\n')], { type: 'text/csv' })), e = document.createElement('a'); e.href = u; e.download = 'tolovlar.csv'; e.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); };
  return <><div className="qator"><Tabs label="Davr" v={days} set={setDays} items={[['7', '7 kun'], ['30', '30 kun'], ['90', '90 kun'], ['365', '1 yil']]} /><Tabs label="Holati" v={st} set={setSt} items={[['all', 'Hammasi'], ['paid', 'To‘langan'], ['new', 'To‘lanmagan'], ['canceled', 'Bekor']]} /></div>
    <Nums items={d.by.length ? d.by.map((x: any) => [PAY[x.provider], som(x.sum), `${x.n} ta to‘lov`]) : [['Tushum', som(0), 'shu davrda to‘lov yo‘q']]} />
    <Box title="Har bir to‘lov"><div className="tbl"><table className="keng"><thead><tr>{['Raqam', 'Vaqti', 'Mijoz', 'Nima', 'So‘m', 'Usul', 'Holati'].map((x) => <th key={x} scope="col">{x}</th>)}</tr></thead><tbody>{d.rows.map((r: any) => <tr key={r.id}><td>{r.id}</td><td>{when(r.at)}</td><td><A to={to('mijoz', { id: r.client_id })}>{r.client}</A></td><td>{r.plan}, {r.minutes} daq.{r.provider !== 'manual' && ' ' + TIER[r.tier as Tier]}</td><td><b>{num(r.amount)}</b></td><td>{PAY[r.provider]}</td><td className={r.status === 'paid' ? 'okk' : 'mut'}>{OST[r.status]}</td></tr>)}</tbody></table></div>{!d.rows.length && <p className="mut">Bu yerda hozircha yo‘q.</p>}{!!d.rows.length && <button className="btn soft" onClick={csv}>Excel uchun yuklab olish</button>}</Box></>;
}

/* ---------- Foydalanuvchilar ---------- */
const GR: [string, string][] = [['all', 'Hammasi'], ['new', '7 kunda kelgan'], ['idle', 'Sinamagan'], ['tried', 'Sinagan, olmagan'], ['buyers', 'Mijozlar'], ['low', 'Daqiqasi tugayapti'], ['waiting', 'Navbatda'], ['blocked', 'Bloklangan'], ['staff', 'Jamoa']];
function Mijoz() {
  const id = par('id'), [g, setG] = useState(par('g') || 'all'), [q, setQ] = useState(''), [ask, setAsk] = useState(''), [page, setPage] = useState(0);
  useEffect(() => { const t = setTimeout(() => { setAsk(q); setPage(0); }, 300); return () => clearTimeout(t); }, [q]);
  const { d, err, load } = useGet<any>(`/admin/people?group=${g}&q=${encodeURIComponent(ask)}&page=${page}`), a = useAct();
  if (id) return <Odam id={id} />; if (!d) return <Err>{err}</Err>;
  return <><Err>{err || a.err}</Err><Nums items={[['Ro‘yxatdan o‘tgan', `${d.counts.all} kishi`, `7 kunda ${d.counts.new}`], ['7 kunda faol', `${d.active7} kishi`], ['Mijoz bo‘lgan', `${d.counts.buyers} kishi`, d.counts.all ? `${Math.round((d.counts.buyers / d.counts.all) * 100)}%` : '']]} />
    <div className="guruhlar" role="group" aria-label="Guruh">{GR.filter(([k]) => d.counts[k] || k === 'all' || k === g).map(([k, n]) => <button key={k} aria-pressed={k === g} onClick={() => { setG(k); setPage(0); }}><b>{d.counts[k]}</b>{n}</button>)}</div>
    <Box><label className="f"><span>Ism, email yoki telefon</span><input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      <div className="tbl"><table className="keng"><thead><tr>{['Kim', 'Qolgan daqiqasi', 'Video', 'To‘lagan', 'Oxirgi kirgani', ''].map((x, i) => <th key={i} scope="col">{x}</th>)}</tr></thead><tbody>{d.rows.map((u: any) => <tr key={u.id}><th scope="row"><A to={to('mijoz', { id: u.id })}>{u.name}</A><small className="mut blok">{[u.phone, u.admin && 'administrator', u.editor && 'muharrir', u.blocked && 'bloklangan', u.access === 'waiting' && 'navbatda'].filter(Boolean).join(', ')}</small></th><td>{TIERS.filter((t) => u.minutes[t] > 0).map((t) => `${TIER[t]} ${n1(u.minutes[t])}`).join(', ') || '0'}</td><td>{u.videos}</td><td>{num(u.paid)}</td><td>{ago(u.seen_at)}</td><td>{u.access === 'waiting' && <button className="btn dark sm" disabled={a.busy} onClick={() => a.act(async () => { await api(`/admin/users/${u.id}`, 'PATCH', { accept: true }); await load(); })}>Qabul qilish</button>}</td></tr>)}</tbody></table></div>
      {!d.rows.length && <p className="mut">Hech kim topilmadi.</p>}{(page > 0 || d.more) && <div className="dl"><button className="btn soft sm" disabled={!page} onClick={() => setPage(page - 1)}>Oldingisi</button><button className="btn soft sm" disabled={!d.more} onClick={() => setPage(page + 1)}>Keyingisi</button></div>}</Box></>;
}
function Odam({ id }: { id: string }) {
  const { d, err, load } = useGet<any>('/admin/people/' + id), a = useAct(), [msg, setMsg] = useState(''), [f, setF] = useState({ n: '', tier: 'xomaki', paid: '', why: '' }); if (!d) return <Err>{err}</Err>;
  const put = (b: object, m: string) => a.act(async () => { await api('/admin/users/' + id, 'PATCH', b); setMsg(m); await load(); }), nn = Number(f.n.replace(',', '.')), sum = Number(f.paid.replace(/\s/g, '')) || 0;
  const PS: Record<string, string> = { queued: 'Navbatda', processing: 'Tayyorlanyapti', failed: 'Xato', review: 'Matn ko‘rikda', done: 'Tayyor' };
  return <><A to={to('mijoz')} className="link">Ro‘yxatga qaytish</A><div className="qator"><h2 className="ismi">{d.name}</h2>{!d.admin && <button className="btn soft sm" disabled={a.busy} onClick={() => { if (d.blocked || confirm('Bloklansa, saytga ham, botga ham kira olmaydi. Bloklaylikmi?')) put({ blocked: !d.blocked }, d.blocked ? 'Blokdan chiqdi' : 'Bloklandi'); }}>{d.blocked ? 'Blokdan chiqarish' : 'Bloklash'}</button>}</div>
    <Err>{err || a.err}</Err><p role="status" className="okk">{msg}</p>
    <Nums items={[...TIERS.filter((t) => t === 'xomaki' || d.minutes[t] > 0).map((t): [string, string] => [TIER[t], mins(d.minutes[t])]), ['Jami to‘lagan', som(d.paid)], ['AI xarajati', som(d.cost)], ['Oxirgi kirgani', ago(d.seen_at)]]} />
    <div className="two"><Box title="Daqiqa qo‘shish yoki olish" sub="Olib tashlash uchun minus bilan yozing. Har biri tarixda qoladi."><form className="form" onSubmit={(e) => { e.preventDefault(); put({ add_minutes: nn, tier: f.tier, paid: sum || null, reason: f.why }, `${nn > 0 ? '+' : ''}${n1(nn)} daqiqa yozildi`); setF({ n: '', tier: f.tier, paid: '', why: '' }); }}>
        <div className="juft"><label className="f"><span>Necha daqiqa</span><input required inputMode="decimal" value={f.n} onChange={(e) => setF({ ...f, n: e.target.value })} /></label><label className="f"><span>Tarifi</span><select value={f.tier} onChange={(e) => setF({ ...f, tier: e.target.value })}>{TIERS.map((t) => <option key={t} value={t}>{TIER[t]}</option>)}</select></label></div>
        <label className="f"><span>Qancha pul oldingiz, so‘m</span><input inputMode="numeric" placeholder="Tekin bo‘lsa, bo‘sh qolsin" value={f.paid} onChange={(e) => setF({ ...f, paid: e.target.value })} /></label><label className="f"><span>Sababi</span><input maxLength={200} value={f.why} onChange={(e) => setF({ ...f, why: e.target.value })} /></label><button className="btn kok" disabled={a.busy || !nn}>Yozib qo‘yish</button></form></Box>
      <Box title="Kim o‘zi"><dl className="kv">{d.phone && <div><dt>Telefon</dt><dd>{d.phone}</dd></div>}{d.email && <div><dt>Email</dt><dd>{d.email}</dd></div>}<div><dt>Telegram</dt><dd>{d.telegram ? 'Ulangan' : 'Ulanmagan'}</dd></div><div><dt>Ro‘yxatdan o‘tgani</dt><dd>{when(d.created_at)}</dd></div><div><dt>Bepul sinov</dt><dd>{d.free_at ? when(d.free_at) : 'olmagan'}</dd></div></dl>
        {d.access === 'waiting' && <div className="dl"><button className="btn kok sm" disabled={a.busy} onClick={() => put({ accept: true }, 'Qabul qilindi')}>Sinovga qabul qilish</button><button className="btn soft sm" disabled={a.busy} onClick={() => put({ accept: false }, 'Rad etildi')}>Olmaslik</button></div>}
        <h3>Muharrirlik</h3><p className="mut tag">Muharrir faqat o‘ziga berilgan videolarni ko‘radi, boshqaruvga kira olmaydi.</p><div className="dl"><button className="btn soft sm" disabled={a.busy} onClick={() => put({ editor: !d.editor }, d.editor ? 'Muharrirlikdan olindi' : 'Endi muharrir')}>{d.editor ? 'Muharrirlikdan olish' : 'Muharrir qilish'}</button></div>
        {d.editor && <label className="f"><span>Haqi, soatiga so‘m</span><input inputMode="numeric" defaultValue={d.rate} onBlur={(e) => { const r = Number(e.target.value.replace(/\s/g, '')); if (r >= 0 && r !== d.rate) put({ rate: r }, 'Haqi saqlandi, yangi ishlarga ta’sir qiladi'); }} /></label>}</Box>
      <Box title="Videolari">{d.projects.length ? <dl className="kv">{d.projects.map((p: any) => <div key={p.id}><dt>{p.work ? <A to={`/project/?id=${p.id}`}>{p.title}</A> : p.title}<small className="mut blok">{TIER[p.tier as Tier]}, {n1(p.minutes)} daq., {day(p.created_at)}</small></dt><dd>{(p.work && WS[p.status]?.[0]) || PS[p.status]}</dd></div>)}</dl> : <p className="mut">Hali video tashlamagan.</p>}<p className="mut tag">Xomaki videolarning ichini siz ham ko‘rmaysiz, ular mijozniki.</p></Box>
      <Box title="To‘lovlari">{d.orders.length ? <dl className="kv">{d.orders.map((o: any) => <div key={o.id}><dt>{o.plan}, {o.minutes} daq.<small className="mut blok">{PAY[o.provider]}, {when(o.at)}</small></dt><dd>{num(o.amount)}<small className="mut blok">{OST[o.status]}</small></dd></div>)}</dl> : <p className="mut">Hali to‘lamagan.</p>}</Box>
      <Box title="Yozishma">{!!d.thread.length && <Talk list={d.thread} />}<Reply id={id} done={load} /></Box><Box title="Tarixi"><Tarix rows={d.logs} /></Box></div></>;
}
const Tarix = ({ rows }: { rows: any[] }) => rows.length ? <ul className="tarix">{rows.map((l, i) => <li key={i}><small>{when(l.at)}</small><span><b>{l.who}</b> {l.what}</span></li>)}</ul> : <p className="mut">Hali yozuv yo‘q.</p>;

/* ---------- Narxlar ---------- */
type Pl = { id: string; name: string; minutes: number; price: number; active: boolean; tier: Tier };
function Narx() {
  const { d, err, load } = useGet<Pl[]>('/admin/plans'), st = useGet<any>('/admin/stats?days=30');
  return <><Err>{err}</Err>{d && TIERS.map((t) => <Box key={t} title={TIER[t]} sub={st.d && `1 daqiqasi bizga ${num(st.d.tiers[t].cost.value)} so‘mga tushadi${st.d.tiers[t].cost.guess ? ' (taxmin, o‘lchov ko‘paygach o‘zi aniqlashadi)' : ''}`}><div className="narxlar">{d.filter((p) => p.tier === t).map((p) => <Plan key={p.id} p={p} s={st.d} done={load} />)}<Plan key={'yangi' + d.length} p={{ id: '', name: '', minutes: 0, price: 0, active: true, tier: t }} s={st.d} done={load} /></div></Box>)}</>;
}
function Plan({ p, s, done }: { p: Pl; s: any; done: () => void }) {
  const a = useAct(), [v, setV] = useState({ name: p.name, minutes: p.minutes ? String(p.minutes) : '', price: p.price ? String(p.price) : '' }), [ok, setOk] = useState(''), m = Number(v.minutes), r = Number(v.price.replace(/\s/g, ''));
  const marja = s && m > 0 && r > 0 ? Math.round((1 - (s.settings.tax + s.settings.sales) / 100 - (m * s.tiers[p.tier].cost.value) / r) * 100) : null, dirty = v.name !== p.name || m !== p.minutes || r !== p.price;
  const save = (active: boolean) => a.act(async () => { await api('/admin/plans', 'PUT', { id: p.id || null, name: v.name.trim(), minutes: m, price: r, active, tier: p.tier }); setOk('Saqlandi'); done(); });
  return <form className="narx" onSubmit={(e) => { e.preventDefault(); if (marja !== null && marja < 55 && !confirm(`Marjasi ${marja}%, maqsad kamida 55%. Baribir saqlaylikmi?`)) return; save(p.active); }}><label className="f"><span>{p.id ? 'Nomi' : 'Yangi paket nomi'}</span><input required maxLength={60} value={v.name} onChange={(e) => { setV({ ...v, name: e.target.value }); setOk(''); }} /></label><label className="f"><span>Daqiqa</span><input required inputMode="numeric" value={v.minutes} onChange={(e) => { setV({ ...v, minutes: e.target.value }); setOk(''); }} /></label><label className="f"><span>Narxi, so‘m</span><input required inputMode="numeric" value={v.price} onChange={(e) => { setV({ ...v, price: e.target.value }); setOk(''); }} /></label>
    <p className={marja !== null && marja < 55 ? 'kech' : 'mut'}>{marja === null ? '' : `Marja ${marja}%, daqiqasi ${num(r / m)}`}{!p.active && ' Saytda ko‘rinmaydi.'} <span role="status" className="okk">{ok}</span></p><div className="dl"><button className="btn dark sm" disabled={a.busy || !dirty || !(m >= 1) || !(r >= 1000)}>{p.id ? 'Saqlash' : 'Qo‘shish'}</button>{p.id && !dirty && <button type="button" className="btn soft sm" disabled={a.busy} onClick={() => save(!p.active)}>{p.active ? 'Yashirish' : 'Sotuvga chiqarish'}</button>}</div><Err>{a.err}</Err></form>;
}

/* ---------- Sozlamalar ---------- */
type SV = { values: Record<string, any>; choices: Record<string, string[]>; using: Record<string, string | null>; demo: boolean };
const NM: Record<string, string> = { gemini_key: 'API kalit', claude_key: 'API kalit', claude_model: 'Model', translate_provider: 'Kim o‘giradi', eleven_key: 'API kalit', eleven_tts_model: 'Ovoz modeli', gemini_tts_model: 'Ovoz modeli', tts_provider: 'Kim o‘qiydi', stt_provider: 'Nutqni kim yozadi', telegram_token: 'Bot tokeni', public_url: 'Sayt manzili', payme_merchant_id: 'Merchant ID', payme_key: 'Kalit', payme_test: 'Sinov kassasi', click_service_id: 'Service ID', click_merchant_id: 'Merchant ID', click_secret: 'Maxfiy kalit', smtp_host: 'SMTP server', smtp_port: 'Port', smtp_user: 'Login', smtp_password: 'Parol', smtp_from: 'Kimdan', free_minutes: 'Necha daqiqa', free_users: 'Necha kishiga', waitlist: 'Har kimni o‘zim qabul qilaman', max_minutes: 'Eng uzun video, daqiqa', keep_days: 'Tayyor video necha kun turadi', pishiq_hours: 'Pishiq va’dasi, soat', qoyil_hours: 'Qoyilmaqom va’dasi, soat', usd_rate: '1 dollar, so‘m', tax_percent: 'Soliq va to‘lov haqi, %', sales_percent: 'Sotuvga ketadigani, %', auto: 'O‘zi tanlasin', gemini: 'Gemini', claude: 'Claude', elevenlabs: 'ElevenLabs' };
const SG: [string, string, string[], string?][] = [['Gemini', 'Nutqni yozish, tarjima va zaxira ovoz. Usiz dublyaj ishlamaydi.', ['gemini_key', 'gemini_tts_model'], 'gemini'], ['ElevenLabs', 'Jonliroq ovoz. Qoyilmaqomdagi ovoz nusxasi faqat shu bilan ishlaydi.', ['eleven_key', 'eleven_tts_model', 'tts_provider', 'stt_provider'], 'elevenlabs'], ['Claude', 'Tarjimaga yordamchi yoki asosiy model.', ['claude_key', 'claude_model', 'translate_provider'], 'claude'],
  ['Telegram bot', 'Bitta token faqat bitta joyda ishlasin: ikki serverga qo‘yilsa, bot chalkashadi.', ['telegram_token'], 'telegram'], ['Payme', 'Kassa manzili: sayt manzili + /api/pay/payme', ['payme_merchant_id', 'payme_key', 'payme_test']], ['Click', 'Prepare: /api/pay/click/prepare, Complete: /api/pay/click/complete', ['click_service_id', 'click_merchant_id', 'click_secret']],
  ['Bepul sinov', 'Bitta Telegram hisobiga bir marta, faqat Xomaki.', ['free_minutes', 'free_users', 'waitlist']], ['Va’da va saqlash', 'Muddat o‘tsa, buyurtma «Kechikkan»ga tushadi.', ['pishiq_hours', 'qoyil_hours', 'max_minutes', 'keep_days']], ['Hisob-kitob', 'Statistikadagi foyda shu raqamlar bilan hisoblanadi.', ['usd_rate', 'tax_percent', 'sales_percent']], ['Sayt va email', 'Email parolni tiklash uchun kerak, bo‘lmasa ham sayt ishlayveradi.', ['public_url', 'smtp_host', 'smtp_port', 'smtp_user', 'smtp_password', 'smtp_from'], 'email']];
function Sozlama() {
  const { d, err, load } = useGet<SV>('/admin/settings'); if (!d) return <Err>{err}</Err>;
  return <><Box title="Hozir kim ishlayapti"><dl className="kv">{[['Nutqni yozadi', 'stt'], ['O‘giradi', 'translate'], ['O‘qiydi', 'tts']].map(([n, k]) => <div key={k}><dt>{n}</dt><dd className={d.using[k] ? '' : 'kech'}>{d.demo ? 'Sinov rejimi' : NM[d.using[k] ?? ''] ?? 'Ulanmagan'}</dd></div>)}</dl></Box><div className="two">{SG.map((g) => <Guruh key={g[0]} g={g} d={d} done={load} />)}</div><Solish /></>;
}
function Guruh({ g: [title, sub, keys, test], d, done }: { g: (typeof SG)[number]; d: SV; done: () => void }) {
  const a = useAct(), b = useAct(), [v, setV] = useState<Record<string, any>>({}), [m, setM] = useState(''), aud = useRef<HTMLAudioElement>(null), secret = (k: string) => typeof d.values[k] === 'object' && d.values[k] !== null;
  const set = (k: string, x: any) => { setV({ ...v, [k]: x }); setM(''); };
  return <Box title={title} sub={sub}><form className="form" autoComplete="off" onSubmit={(e) => { e.preventDefault(); a.act(async () => { const out: Record<string, any> = {}; for (const [k, x] of Object.entries(v)) if (!secret(k) || x) out[k] = typeof x === 'string' ? x.trim() : x; await api('/admin/settings', 'PUT', out); setV({}); setM('Saqlandi'); done(); }); }}>
    {keys.map((k) => { const x = d.values[k], cur = v[k] ?? x; return typeof x === 'boolean' ? <label key={k} className="chk"><input type="checkbox" checked={cur} onChange={(e) => set(k, e.target.checked)} /><span>{NM[k]}</span></label>
      : d.choices[k] ? <label key={k} className="f"><span>{NM[k]}</span><select value={cur} onChange={(e) => set(k, e.target.value)}>{d.choices[k].map((c) => <option key={c} value={c}>{NM[c] ?? c}</option>)}</select></label>
        : secret(k) ? <div key={k}><label className="f"><span>{NM[k]}{x.set && `, hozirgisi …${x.tail}`}</span><input type="password" autoComplete="new-password" placeholder={x.set ? 'Almashtirish uchun yangisini qo‘ying' : 'Shu yerga qo‘ying'} value={v[k] ?? ''} onChange={(e) => set(k, e.target.value)} /></label>{x.set && <button type="button" className="link bad" disabled={a.busy} onClick={() => { if (confirm(`${title} uzilsinmi?`)) a.act(async () => { await api('/admin/settings', 'PUT', { [k]: null }); setM('Uzildi'); done(); }); }}>Uzib qo‘yish</button>}</div>
          : <label key={k} className="f"><span>{NM[k]}</span><input inputMode={typeof x === 'number' ? 'decimal' : undefined} value={cur ?? ''} onChange={(e) => set(k, e.target.value)} /></label>; })}
    <div className="dl"><button className="btn dark sm" disabled={a.busy || !Object.keys(v).length}>Saqlash</button>{test && <button type="button" className="btn soft sm" disabled={b.busy || !!Object.keys(v).length} onClick={() => b.act(async () => { setM(''); const r = await api('/admin/test/' + test, 'POST'); setM(r.text); if (r.audio && aud.current) { aud.current.src = 'data:audio/mpeg;base64,' + r.audio; aud.current.hidden = false; aud.current.play().catch(() => null); } })}>{b.busy ? 'Tekshiryapmiz…' : 'Tekshirib ko‘rish'}</button>}</div>
    <p role="status" className="okk">{m}</p><audio ref={aud} controls hidden /><Err>{a.err || b.err}</Err></form></Box>;
}
function Solish() {
  const mine = useGet<any[]>('/projects'), [id, setId] = useState(''), [r, setR] = useState<any>(null), a = useAct(), L = (mine.d ?? []).filter((p) => p.version);
  if (!L.length) return null;
  return <Box title="Tarjimalarni solishtirish" sub="O‘zingizning videongizdagi dastlabki gaplar har model bilan o‘giriladi. Video o‘zgarmaydi, narxi bir necha tiyin."><div className="dl"><select aria-label="Video" className="tan" value={id || L[0].id} onChange={(e) => { setId(e.target.value); setR(null); }}>{L.map((p) => <option key={p.id} value={p.id}>{p.title}, {clock(p.duration)}</option>)}</select><button className="btn soft" disabled={a.busy} onClick={() => a.act(async () => setR(await api('/admin/compare/' + (id || L[0].id), 'POST')))}>{a.busy ? 'O‘girilyapti…' : 'Solishtirish'}</button></div><Err>{a.err}</Err>
    {r && (r.models.length ? <div className="tbl"><table className="keng"><thead><tr><th scope="col">Asli</th>{r.models.map((m: any) => <th key={m.model} scope="col">{m.model}<small className="blok">{m.error ? 'xato' : `${n1(m.seconds)} s, daqiqasi $${m.usd_min}`}</small></th>)}</tr></thead><tbody>{r.source.map((x: string, i: number) => <tr key={i}><td>{x}</td>{r.models.map((m: any) => <td key={m.model}>{m.error ? (i ? '' : m.error) : m.texts[i]}</td>)}</tr>)}</tbody></table></div> : <p>Avval Gemini yoki Claude kalitini ulang.</p>)}</Box>;
}

/* ---------- Tizim ---------- */
const STP: Record<string, string> = { extract: 'Ovozni ajratish', separate: 'Fonni ajratish', transcribe: 'Matnga yozish', speakers: 'Ovoz tanlash', translate: 'O‘girish', synthesize: 'O‘qish', mix: 'Aralashtirish', export: 'Videoni yig‘ish' };
function Tizim() {
  const { d, err } = useGet<any>('/admin/system', 20000); if (!d) return <Err>{err}</Err>; const gb = (x: number) => n1(Math.round(x / 1073741824 * 10) / 10) + ' GB', part = d.disk.used / d.disk.total, old = !d.backup_at || Date.now() - +new Date(d.backup_at) > 2 * 864e5;
  return <><Nums items={[['Video tayyorlaydigan dastur', d.worker ? 'Ishlayapti' : <span className="kech">To‘xtagan</span>, `${d.running} ta ishda, ${d.queued} ta navbatda`], ['Disk', <span className={part > .85 ? 'kech' : ''}>{Math.round(part * 100)}% band</span>, `${gb(d.disk.used)} / ${gb(d.disk.total)}`], ['Oxirgi zaxira', <span className={old ? 'kech' : ''}>{d.backup_at ? when(d.backup_at) : 'olinmagan'}</span>, 'har kuni 03:30 da']]} />
    <div className="two"><Box title="Bosqichlar qancha vaqt oladi" sub="10 daqiqalik videoga, oxirgi 30 kun"><Bars rows={Object.keys(STP).filter((k) => d.steps[k] !== undefined).map((k) => [STP[k], d.steps[k], d.steps[k] >= 60 ? `${Math.floor(d.steps[k] / 60)} daq ${d.steps[k] % 60} s` : `${d.steps[k]} s`])} /></Box>
      <Box title="AI xarajati" sub="Oxirgi 30 kun, model bo‘yicha"><Bars rows={d.models.map((m: any) => [m.model, m.usd, `$${n1(m.usd)}, ${num(m.n)} so‘rov`])} /></Box></div>
    <Box title="Oxirgi xatolar">{d.errors.length ? <ul className="tarix">{d.errors.map((e: any, i: number) => <li key={i}><small>{when(e.at)}</small><span><b>{e.title}</b> {e.error}</span></li>)}</ul> : <p className="mut">Xato chiqmagan.</p>}</Box><Box title="Kim nima qildi" sub="Buni hech kim o‘chira olmaydi."><Tarix rows={d.logs} /></Box></>;
}

const PAGE: Record<string, [string, () => ReactNode]> = { bugun: ['Bugun', Bugun], buyurtma: ['Buyurtmalar', Buyurtma], muharrir: ['Muharrirlar', Muharrir], xat: ['Xatlar', Xat], stat: ['Statistika', Stat], tolov: ['To‘lovlar', Tolov], mijoz: ['Foydalanuvchilar', Mijoz], narx: ['Narxlar', Narx], sozlama: ['Kalit va sozlamalar', Sozlama], tizim: ['Tizim holati', Tizim] };
export default function Admin() {
  const { me } = useApp(), b = PAGE[par('b')] ? par('b') : 'bugun', [title, C] = PAGE[b], [open, setOpen] = useState(false), today = useGet<any>(me?.admin ? '/admin/today' : '/me', 60000); useTitle(title);
  useEffect(() => { if (me && !me.admin) go('/videolar/', true); }, [me]); if (!me?.admin) return null;
  const n: Record<string, number> = { buyurtma: (today.d?.works?.new ?? 0) + (today.d?.works?.back ?? 0), xat: today.d?.letters_n ?? 0 };
  return <div className="adm"><aside><div className="amb"><A to="/" className="brand"><Logo size={24} />Dublyajxona</A><button className="burger" aria-expanded={open} aria-label="Bo‘limlar" onClick={() => setOpen(!open)}><svg width="22" height="16" viewBox="0 0 22 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d={open ? 'M4 2 L18 14 M18 2 L4 14' : 'M1.5 2 H20.5 M1.5 8 H20.5 M1.5 14 H20.5'} /></svg></button></div>
    <nav aria-label="Boshqaruv" className={open ? 'open' : ''}>{NAV.map(([g, L]) => <div key={g}><p>{g}</p>{L.map(([k, t]) => <A key={k} to={to(k)} aria-current={k === b ? 'page' : undefined} onClick={() => setOpen(false)}>{t}{!!n[k] && <em>{n[k]}</em>}</A>)}</div>)}<div><A to="/videolar/">Saytga qaytish</A></div></nav></aside>
    <main>{SINOV && <p className="need">Bu namuna: ismlar, raqamlar va to‘lovlar o‘ylab topilgan, o‘zgartirsangiz saqlanmaydi.</p>}<h1>{title}</h1><C key={b + par('id')} /></main></div>;
}
