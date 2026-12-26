import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api, clock, day, enterTest, LANG, mins, SINOV, som, TIER, TIERS, upload, type Brief, type Me, type Order, type Plan, type Tier } from './api';
import { Stage } from './stage';
import { A, Err, go, Logo, Page, useAct, useApp, useTitle, Waiting } from './ui';

type Msg = { id: number; admin: boolean; text: string; at: string };
/** Administrator bilan yozishma. Bot ulangan bo‘lsa, javob Telegramga ham boradi. */
function Chat() {
  const { me } = useApp(), a = useAct(), [list, setList] = useState<Msg[]>([]), [t, setT] = useState('');
  useEffect(() => { let on = true; const f = () => api<Msg[]>('/messages').then((x) => on && setList(x)).catch(() => null); f(); const i = setInterval(f, 15000); return () => { on = false; clearInterval(i); }; }, []);
  return <section className="panel" id="yordam"><h2>Bizga yozing</h2><p>Pishiq yoki Qoyilmaqom kerakmi, yo biror joyi tushunarsizmi, yozavering.{me?.telegram ? ' Javobi Telegramingizga ham boradi.' : ' Javobi shu yerda chiqadi.'}</p>
    {!!list.length && <ul className="chat" aria-label="Yozishma">{list.map((m) => <li key={m.id} className={m.admin ? 'biz' : ''}><small>{m.admin ? 'Dublyajxona' : 'Siz'}, {day(m.at)}</small>{m.text}</li>)}</ul>}
    <form className="form" onSubmit={(e) => { e.preventDefault(); if (t.trim()) a.act(async () => { setList(await api<Msg[]>('/messages', 'POST', { text: t.trim() })); setT(''); }); }}><label className="f"><span>Xabaringiz</span><textarea rows={3} maxLength={2000} value={t} onChange={(e) => setT(e.target.value)} /></label><button className="btn kok" disabled={a.busy || !t.trim()}>{a.busy ? 'Ketyapti…' : 'Yuborish'}</button></form><Err>{a.err}</Err></section>;
}

function Split({ children, title }: { children: any; title: string }) {
  useTitle(title);
  return <div className="split"><div className="left sariq"><A to="/" className="brand"><Logo />Dublyajxona</A><Stage mode="cup" shadow={0.16} alt="Bug‘i ovoz to‘lqini bo‘lib chiqayotgan piyola" /><p className="motto">Begonacha quying, o‘zimizcha eshiting</p></div><main className="right"><div className="box">{children}</div></main></div>;
}
const F = ({ label, ...o }: any) => <label className="f"><span>{label}</span><input {...o} /></label>;

/* ---------- Kirish ---------- */
export function Login() {
  const { cfg, reload } = useApp(), a = useAct();
  const [entry, setEntry] = useState<{ url: string; key: string; number: number } | null>(null), [state, setState] = useState('');
  const [mail, setMail] = useState(false), [reg, setReg] = useState(false);
  const next = () => { const n = new URLSearchParams(location.search).get('n') || ''; go(/^\/[a-z]+\//.test(n) ? n : '/videolar/', true); };
  useEffect(() => {
    if (!entry) return; let on = true, t = 0;
    const look = async () => {
      try { const r = await api<{ status: string }>('/auth/telegram/check', 'POST', { token: entry.key }); if (!on) return;
        if (r.status === 'ok') { await reload(); next(); return; }
        if (r.status === 'expired' || r.status === 'no') { setState(r.status); setEntry(null); return; } } catch { /* tarmoq uzilsa, keyingi safar so‘raladi */ }
      if (on) t = window.setTimeout(look, 2000);
    };
    t = window.setTimeout(look, 2000); return () => { on = false; clearTimeout(t); };
  }, [entry]);
  const tg = () => a.act(async () => { setState(''); const w = window.open('', '_blank'); try { const e = await api('/auth/telegram', 'POST'); setEntry(e); if (w) { w.opener = null; w.location.href = e.url; } } catch (e) { w?.close(); throw e; } });
  const send = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.currentTarget)); a.act(async () => { await api(reg ? '/auth/register' : '/auth/login', 'POST', d); await reload(); next(); }); };
  if (entry) return <Split title="Kirish"><h1>Telegramni oching</h1>
    <ol className="ol"><li><b>«Boshlash»ni bosing</b>Birinchi marta bo‘lsa, bot kontaktingizni so‘raydi. Shu bilan yozilib ham olasiz.</li><li><b>Mana shu raqamni tanlang</b><span className="num">{entry.number}</span></li><li><b>Shu sahifaga qayting</b>U yog‘iga o‘zi kiritib yuboradi.</li></ol>
    <a className="btn kok big wide" href={entry.url} target="_blank" rel="noreferrer">Botni ochish</a><button className="btn soft wide" onClick={() => setEntry(null)}>Boshidan boshlash</button><p className="mut" role="status">Botdan javob kutyapmiz…</p></Split>;
  if (SINOV) return <Split title="Kirish"><h1>Sinab ko‘ring</h1><p>Bu sinov sayti, hisob ochish shart emas. 10 daqiqa Xomaki va 10 daqiqa Pishiq bilan mehmon bo‘lib kirasiz.</p><button className="btn kok big wide" onClick={async () => { await enterTest(); await reload(); next(); }}>Mehmon bo‘lib kirish</button><button className="btn soft wide" onClick={async () => { await enterTest(true); await reload(); go('/admin/', true); }}>Boshqaruvni ko‘rish</button><p className="mut" style={{ marginTop: 20 }}>Asl saytda Telegram orqali kiriladi. Bu yerda to‘lov ham haqiqiy emas.</p></Split>;
  const tgOn = cfg.free_via_bot;
  return <Split title={reg ? 'Yozilish' : 'Kirish'}><h1>{reg ? 'Yozilib oling' : 'Keling, kiring'}</h1>
    {state && <Err>{state === 'no' ? 'Botda boshqa raqam bosildi yoki rad etildi. Qaytadan urinib ko‘ring' : 'Vaqti o‘tib ketdi. Qaytadan urinib ko‘ring'}</Err>}
    {tgOn && <><p>Parol o‘ylab topish shart emas, Telegramingiz bilan kirasiz.{cfg.waitlist && ' Yangi bo‘lsangiz, navbatga ham shu yerda yozilasiz.'}</p><button className="btn kok big wide" disabled={a.busy} onClick={tg}>{a.busy ? 'Ochilyapti…' : 'Telegram orqali kirish'}</button></>}
    {(mail || !tgOn) ? <form onSubmit={send} className="form">{reg && <F label="Ismingiz" name="name" autoComplete="name" maxLength={120} />}<F label="Email" name="email" type="email" required autoComplete="email" /><F label="Parol" name="password" type="password" required minLength={8} autoComplete={reg ? 'new-password' : 'current-password'} /><button className={'btn big wide ' + (tgOn ? 'dark' : 'kok')} disabled={a.busy}>{a.busy ? 'Bir daqiqa…' : reg ? 'Yozilish' : 'Kirish'}</button></form> : null}
    <Err>{a.err}</Err>
    <div className="alt">{tgOn && <button className="link" onClick={() => setMail(!mail)}>{mail ? 'Emailsiz kirish' : 'Email bilan kirish'}</button>}{!tgOn && <button className="link" onClick={() => { setReg(!reg); a.setErr(''); }}>{reg ? 'Hisobim bor' : 'Hisobim yo‘q, yozilaman'}</button>}{(mail || !tgOn) && !reg && <A to="/forgot/" className="link">Parolim esimda yo‘q</A>}</div></Split>;
}
export function Forgot() {
  const a = useAct(), [ok, setOk] = useState(false);
  return <Split title="Parolni tiklash"><h1>Parolni yangilaymiz</h1>{ok ? <p role="status">Shu email bizda bo‘lsa, havola yubordik. Pochtangizni qarang, bir soat ishlaydi.</p> : <form className="form" onSubmit={(e) => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.currentTarget)); a.act(async () => { await api('/auth/forgot', 'POST', d); setOk(true); }); }}><F label="Email" name="email" type="email" required autoComplete="email" /><button className="btn kok big wide" disabled={a.busy}>Havola yuborish</button></form>}<Err>{a.err}</Err><div className="alt"><A to="/login/" className="link">Kirishga qaytish</A></div></Split>;
}
const token = () => new URLSearchParams(location.search).get('token') || '';
export function Reset() {
  const a = useAct(), { reload } = useApp();
  return <Split title="Yangi parol"><h1>Yangi parol qo‘ying</h1><form className="form" onSubmit={(e) => { e.preventDefault(); const p = new FormData(e.currentTarget).get('password'); a.act(async () => { await api('/auth/reset', 'POST', { token: token(), password: p }); await reload(); go('/videolar/', true); }); }}><F label="Yangi parol, kamida 8 ta belgi" name="password" type="password" required minLength={8} autoComplete="new-password" /><button className="btn kok big wide" disabled={a.busy}>Saqlash</button></form><Err>{a.err}</Err></Split>;
}
export function Verify() {
  const [m, setM] = useState('Tekshiryapmiz…'), once = useRef(false), { reload } = useApp();
  useEffect(() => { if (once.current) return; once.current = true; api('/auth/verify', 'POST', { token: token() }).then(() => { setM('Email tasdiqlandi, rahmat!'); reload(); }).catch((e) => setM(e.message)); }, []);
  return <Split title="Email"><h1>Emailni tasdiqlash</h1><p role="status">{m}</p><A to="/videolar/" className="btn kok big wide">Videolarimga o‘tish</A></Split>;
}

/* ---------- Videolarim ---------- */
export const stateOf = (p: Brief) => p.expired ? ['Muddati tugab, fayli o‘chgan', 'mut'] : p.with_editor ? ['Muharrirda', 'blue'] : p.to_check && p.status === 'done' ? ['Tayyor, ko‘rib bering', 'warn'] : p.status === 'done' ? ['Tayyor', 'ok'] : p.status === 'failed' ? ['O‘xshamadi', 'bad'] : p.status === 'review' ? ['Matnini ko‘rib bering', 'warn'] : p.status === 'queued' && !p.progress ? ['Navbatda turibdi', 'blue'] : [`Tayyorlanyapti, ${Math.round(p.progress * 100)}%`, 'blue'];
export function Videos() {
  const { me } = useApp(), [list, setList] = useState<Brief[] | null>(null), [err, setErr] = useState(''), [tab, setTab] = useState(0);
  useEffect(() => { let on = true, t = 0; const f = async () => { try { const d = await api<Brief[]>('/projects'); if (!on) return; setList(d); setErr(''); if (d.some((p) => /queued|processing/.test(p.status))) t = window.setTimeout(f, 4000); } catch (e: any) { if (on) { setErr(e.message); t = window.setTimeout(f, 8000); } } }; f(); return () => { on = false; clearTimeout(t); }; }, []);
  const mm = TIERS.filter((t) => me!.minutes[t] > 0 || t === 'xomaki'), rows = (list ?? []).filter((p) => !tab || (tab === 2) === (p.status === 'done'));
  return <Page title="Videolarim" side={<A to="/yangi/" className="btn kok">Yangi video tashlash</A>}>
    <Waiting />
    <section className="baly">{mm.map((t) => <div key={t}><small>{TIER[t]}</small><b>{mins(me!.minutes[t])}</b></div>)}<div className="wv" aria-hidden="true">{Array.from({ length: 60 }, (_, i) => <i key={i} style={{ height: `${18 + Math.abs(Math.sin(i * .61 + 2) * .65 + Math.sin(i * 2.3) * .35) * 82}%`, animationDelay: `${-i * 90}ms` }} />)}</div><A to="/pricing/" className="btn white">Yana olish</A></section>
    <Err>{err}</Err>
    {list && !list.length && <section className="empty"><Stage mode="cup" shadow={0.13} alt="Bo‘sh piyola" /><div><h2>Hali hech narsa yo‘q</h2><p>Birinchi videongizni tashlang, o‘zbekcha qilib qaytaramiz.</p><A to="/yangi/" className="btn kok big">Video tashlash</A></div></section>}
    {!!list?.length && <><div className="seg tabs" role="group" aria-label="Saralash">{['Hammasi', 'Ishda', 'Tayyor'].map((n, i) => <button key={n} aria-pressed={tab === i} onClick={() => setTab(i)}>{n}</button>)}</div>
      <ul className="rows">{rows.map((p) => { const [s, c] = stateOf(p); return <li key={p.id}><A to={`/project/?id=${p.id}`}><span className={'tile ' + c} aria-hidden="true"><svg viewBox="0 0 48 48" width="48" height="48"><path d="M12 20v8M18 15v18M24 11v26M30 17v14M36 21v6" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /></svg></span><span className="nm"><b>{p.title}</b><small>{[p.tier !== 'xomaki' && TIER[p.tier], clock(p.duration), LANG[p.detected_lang ?? ''] ?? (p.source_lang === 'auto' ? '' : LANG[p.source_lang]), day(p.created_at)].filter(Boolean).join(', ')}</small></span><span className={'stt ' + c}>{s}{/queued|processing/.test(p.status) && <span className="pb"><i style={{ transform: `scaleX(${p.progress})` }} /></span>}</span></A></li>; })}{!rows.length && <li className="none">Bu yerda hozircha yo‘q.</li>}</ul></>}
  </Page>;
}

/* ---------- Yangi video ---------- */
export const TDESC: Record<Tier, string> = { xomaki: 'AI o‘giradi, o‘zingiz tuzatasiz', pishiq: 'Muharrir ko‘rib, xatosini terib beradi', qoyil: 'Muharrir va gapirganning o‘z ovozi' };
const GEN = [['auto', 'O‘zi aniqlasin'], ['lesson', 'Dars'], ['talk', 'Suhbat, podkast'], ['ad', 'Reklama, blog'], ['documentary', 'Hujjatli film'], ['film', 'Film yoki serial'], ['cartoon', 'Multfilm'], ['anime', 'Anime'], ['news', 'Yangilik']];
export function New() {
  const { cfg, me, reload } = useApp(), a = useAct();
  const [file, setFile] = useState<File | null>(null), [len, setLen] = useState<number | null>(null), [over, setOver] = useState(false), [sub, setSub] = useState(false), [tier, setTier] = useState<Tier>(() => TIERS.find((t) => t === new URLSearchParams(location.search).get('t')) ?? (me!.minutes.xomaki > 0 ? 'xomaki' : TIERS.find((t) => me!.minutes[t] > 0) ?? 'xomaki')), [up, setUp] = useState<number | null>(null), stop = useRef<(() => void) | null>(null), inp = useRef<HTMLInputElement>(null);
  const take = (f?: File | null) => {
    a.setErr(''); if (!f) return;
    if (!/\.(mp4|mov|m4v|mkv|webm|avi)$/i.test(f.name)) return a.setErr('Bu fayl video emas. MP4, MOV, MKV, WEBM yoki AVI tashlang');
    if (f.size > cfg.max_upload_mb * 1048576) return a.setErr(`Fayl og‘ir ekan. ${cfg.max_upload_mb} MB gacha bo‘lsin`);
    setFile(f); setLen(null); const v = document.createElement('video'), u = URL.createObjectURL(f); v.preload = 'metadata'; v.onloadedmetadata = () => { if (isFinite(v.duration)) setLen(v.duration); URL.revokeObjectURL(u); }; v.onerror = () => URL.revokeObjectURL(u); v.src = u;
  };
  const need = len === null ? null : len / 60, left = me!.minutes[tier], short = need !== null && need > left, long = need !== null && need > cfg.max_minutes;
  const send = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); if (!file) return a.setErr('Avval videoni tanlang'); const d = new FormData(e.currentTarget); d.set('file', file); d.set('tier', tier); for (const k of ['rights', 'review_first', 'burn_subs', 'clone_ok']) d.set(k, d.get(k) ? 'true' : 'false');
    a.act(async () => { setUp(0); const j = upload(d, setUp); stop.current = j.stop; try { const p = await j.done; await reload(); go(`/project/?id=${p.id}`, true); } finally { setUp(null); stop.current = null; } }); };
  useEffect(() => () => stop.current?.(), []);
  return <Page title="Yangi video" sub="Tashlang, qolganini o‘zimiz qilamiz."><Waiting />
    {!cfg.ready && <Err>Hozircha ovoz va tarjima xizmati ulanmagan. Birozdan keyin urinib ko‘ring.</Err>}
    <form onSubmit={send} className="newf">
      <div>
        <div className={'dropz ' + (over ? 'over ' : '') + (file ? 'has' : '')} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]); }}>
          <input ref={inp} id="fayl" type="file" accept="video/*,.mkv,.avi" className="vh" onChange={(e) => take(e.target.files?.[0])} />
          {up !== null ? <div className="uping"><b>{Math.round(up * 100)}%</b><p role="status">{up < 1 ? 'Yuklanyapti, sahifani yopmang' : 'Yetib keldi, tekshiryapmiz'}</p><span className="pb"><i style={{ transform: `scaleX(${up})` }} /></span><button type="button" className="link" onClick={() => stop.current?.()}>To‘xtatish</button></div>
            : file ? <><b className="fn">{file.name}</b><p>{len !== null ? clock(len) + ', ' : ''}{(file.size / 1048576).toFixed(1).replace('.', ',')} MB</p><label htmlFor="fayl" className="btn soft">Boshqasini tanlash</label></>
              : <><svg width="64" height="64" viewBox="0 0 48 48" aria-hidden="true"><path d="M12 20v8M18 15v18M24 11v26M30 17v14M36 21v6" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /></svg><b>Videoni shu yerga tashlang</b><p>{cfg.max_minutes} daqiqagacha, {cfg.max_upload_mb >= 1024 ? Math.round(cfg.max_upload_mb / 1024) + ' GB' : cfg.max_upload_mb + ' MB'} gacha</p><label htmlFor="fayl" className="btn kok">Fayl tanlash</label></>}
        </div>
        {need !== null && <p className={'need ' + (short || long ? 'bad' : '')} role="status">{long ? `Video ${cfg.max_minutes} daqiqadan uzun ekan, bo‘lib tashlang.` : short ? <>Bunga {mins(need)} kerak, sizda {mins(left)} bor. <A to={`/pricing/?t=${tier}`}>Yana olish</A></> : `${TIER[tier]}dan ${mins(need)} ketadi, ${mins(left - need)} qoladi.`}</p>}
        <Err>{a.err}</Err>
      </div>
      <fieldset disabled={up !== null} className="panel form">
        <div role="radiogroup" aria-label="Qanaqa qilib beraylik?" className="tarif">{TIERS.map((t) => <button type="button" key={t} role="radio" aria-checked={t === tier} onClick={() => setTier(t)}><b>{TIER[t]}</b><span>{TDESC[t]}</span><small>{me!.minutes[t] > 0 ? `${mins(me!.minutes[t])} bor` : 'daqiqa yo‘q'}</small></button>)}</div>
        {tier !== 'xomaki' && <label className="f"><span>Muharrirga gapingiz</span><textarea name="note" rows={3} maxLength={2000} placeholder="Masalan: restoring force = qaytaruvchi kuch. «Siz»lab gapirsin." /></label>}
        <F label="Nomi" name="title" maxLength={200} placeholder={file ? file.name.replace(/\.[^.]+$/, '') : 'Bo‘sh qolsa, fayl nomi qo‘yiladi'} />
        <label className="f"><span>Videoda qaysi tilda gapirishadi?</span><select name="source_lang">{Object.entries(LANG).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
        <label className="f"><span>Qanaqa video?</span><select name="genre">{GEN.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
        <label className="f"><span>Orqadagi musiqa va shovqin</span><select name="background"><option value="auto">Qolsin, ovozga xalaqit bermasin</option><option value="duck">Pasaysin</option><option value="mute">Butunlay o‘chsin</option></select></label>
        {tier === 'xomaki' && <label className="chk"><input type="checkbox" name="review_first" /><span>Ovoz berishdan oldin matnini o‘zim ko‘raman</span></label>}
        <label className="chk"><input type="checkbox" name="burn_subs" checked={sub} onChange={(e) => setSub(e.target.checked)} /><span>Videoga o‘zbekcha yozuvi ham tushsin</span></label>
        {sub && <div className="juft"><label className="f"><span>Yozuv qayerda tursin?</span><select name="sub_pos"><option value="low">Pastda</option><option value="mid">O‘rtada</option><option value="top">Tepada</option></select></label><label className="f"><span>Kattaligi</span><select name="sub_size" defaultValue="m"><option value="s">Kichik</option><option value="m">O‘rtacha</option><option value="l">Katta</option></select></label></div>}
        {tier === 'qoyil' && <label className="chk"><input type="checkbox" name="clone_ok" required /><span>Videoda gapirgan odam ovozidan nusxa olishga rozi</span></label>}
        <label className="chk"><input type="checkbox" name="rights" required /><span>Bu videodan va undagi ovozlardan foydalanishga haqqim bor</span></label>
        <button className="btn kok big wide" disabled={!cfg.ready || !file || short || long || up !== null}>O‘zbekcha qilish</button>
      </fieldset>
    </form></Page>;
}

/* ---------- Paketlar ---------- */
const VES = (m: number) => (m < 30 ? 0 : m < 300 ? 1 : 2);
export function Pricing() {
  const { me } = useApp(), a = useAct(), [d, setD] = useState<{ providers: string[]; plans: Plan[] } | null>(null), [tier, setTier] = useState<Tier>(() => TIERS.find((t) => t === new URLSearchParams(location.search).get('t')) ?? 'xomaki'), [sel, setSel] = useState(1), [e, setE] = useState('');
  useEffect(() => { api('/plans').then((x) => setD(x)).catch((x) => setE(x.message)); }, []);
  const list = d?.plans.filter((x) => x.tier === tier) ?? [], P = list[Math.min(sel, list.length - 1)], T = TIERS.filter((t) => d?.plans.some((x) => x.tier === t));
  const buy = (provider: string) => a.act(async () => { if (!me) return go('/login/?n=/pricing/'); const o = await api('/orders', 'POST', { plan_id: P!.id, provider }); SINOV ? go(o.url) : (location.href = o.url); });
  return <Page title="Qancha quyamiz?" sub="Daqiqasini olasiz, xohlagan paytda ishlatasiz. Oyma-oy to‘lov yo‘q."><Err>{e}</Err>
    {d && !d.plans.length && <p>Hozircha paket qo‘yilmagan.</p>}
    {T.length > 1 && <div className="seg tabs" role="group" aria-label="Tarif">{T.map((t) => <button key={t} aria-pressed={t === tier} onClick={() => setTier(t)}>{TIER[t]}</button>)}</div>}{d && <p className="sub tizoh">{TDESC[tier]}.</p>}
    {P && <div className="buy"><Stage mode="pack" index={VES(P.minutes)} drag shadow={0.13} alt="Tanlangan paket hajmi" />
      <div><div role="radiogroup" aria-label="Paketni tanlang" className="plans">{list.map((p, i) => <button key={p.id} role="radio" aria-checked={p === P} onClick={() => setSel(i)}><b>{p.name}</b><span>{mins(p.minutes)}</span><strong>{som(p.price)}</strong><small>daqiqasi {som(p.price / p.minutes)}</small></button>)}</div>
        {d!.providers.length ? <div className="pay">{d!.providers.map((x) => <button key={x} className="btn kok big" disabled={a.busy} onClick={() => buy(x)}>{x === 'payme' ? 'Payme' : 'Click'} bilan to‘lash</button>)}</div> : <p className="need" role="status">Onlayn to‘lov hali ulanmagan. Ulanganda shu yerdan olasiz.</p>}
        <Err>{a.err}</Err></div></div>}
    <section className="panel more"><h2>Pishiq bilan Qoyilmaqom qanday bo‘ladi?</h2><p>Videoni tashlaysiz, AI xomakisini qiladi, keyin muharrir har gapni eshitib tuzatadi. Tayyorini ko‘rib baho berasiz, yoqmagan joyini qaytarasiz. Har tarifning daqiqasi alohida turadi.</p><A to={me ? '/account/#yordam' : '/login/'} className="btn soft">{me ? 'Savolim bor' : 'Kirish'}</A></section></Page>;
}

/* ---------- Profil ---------- */
const ORD: Record<string, string> = { new: 'To‘lanmagan', paid: 'To‘langan', canceled: 'Bekor bo‘lgan' };
export function Account() {
  const { me, cfg, reload } = useApp(), u = me as Me, a = useAct(), b = useAct(), [ord, setOrd] = useState<Order[] | null>(null), [msg, setMsg] = useState(''), [tg, setTg] = useState('');
  const want = Number(new URLSearchParams(location.search).get('order')) || 0;
  useEffect(() => { let on = true, t = 0, n = 0; const f = () => api<Order[]>('/orders').then((o) => { if (!on) return; setOrd(o); if (want && o.find((x) => x.id === want)?.status === 'new' && n++ < 20) t = window.setTimeout(f, 3000); else if (want) reload(); }).catch(() => on && setOrd([])); f(); return () => { on = false; clearTimeout(t); }; }, []);
  const w = ord?.find((o) => o.id === want);
  return <Page title="Profilim"><Waiting />
    {w && <p className={'need ' + (w.status === 'paid' ? 'okk' : '')} role="status">{w.status === 'paid' ? `To‘lov yetib keldi, ${mins(w.minutes)} qo‘shildi. Rahmat!` : w.status === 'new' ? 'To‘lov tasdig‘ini kutyapmiz…' : 'Bu to‘lov bekor bo‘lgan.'}</p>}
    <div className="two">
      <section className="panel"><h2>Men haqimda</h2><dl className="kv"><div><dt>Ism</dt><dd>{u.name || 'Yozilmagan'}</dd></div>{u.email && <div><dt>Email</dt><dd>{u.email}</dd></div>}<div><dt>Telegram</dt><dd>{u.telegram ? 'Ulangan' : 'Ulanmagan'}</dd></div>{TIERS.map((t) => <div key={t}><dt>{TIER[t]}</dt><dd>{mins(u.minutes[t])}</dd></div>)}</dl>
        {!u.verified && <><p>Email hali tasdiqlanmagan, video tashlash uchun kerak bo‘ladi.</p><button className="btn soft" disabled={a.busy} onClick={() => a.act(async () => { await api('/auth/verify/send', 'POST'); setMsg('Xat yubordik, pochtangizni qarang'); })}>Xatni qayta yuborish</button></>}
        {u.bot && !u.telegram && (tg ? <a className="btn kok" href={tg} target="_blank" rel="noreferrer">Botni ochib, tasdiqlash</a> : <button className="btn kok" disabled={a.busy} onClick={() => a.act(async () => setTg((await api('/telegram/link', 'POST')).url))}>Telegramni ulash</button>)}
        {u.telegram && !u.tg_only && <button className="btn soft" disabled={a.busy} onClick={() => a.act(async () => { await api('/telegram/link', 'DELETE'); await reload(); })}>Telegramni uzish</button>}
        <Err>{a.err}</Err>{msg && <p role="status" className="okk">{msg}</p>}</section>
      {!u.tg_only && <section className="panel"><h2>Parolni almashtirish</h2><form className="form" onSubmit={(e) => { e.preventDefault(); const f = e.currentTarget, d = Object.fromEntries(new FormData(f)); b.act(async () => { await api('/auth/password', 'POST', d); f.reset(); setMsg('Parol almashdi. Boshqa qurilmalardan chiqib ketdingiz'); }); }}><F label="Hozirgisi" name="old" type="password" required autoComplete="current-password" /><F label="Yangisi, kamida 8 ta belgi" name="password" type="password" required minLength={8} autoComplete="new-password" /><button className="btn dark" disabled={b.busy}>Almashtirish</button></form><Err>{b.err}</Err></section>}
    </div>
    <section className="panel"><h2>To‘lovlarim</h2>{!ord ? <p>Qarayapmiz…</p> : ord.length ? <div className="tbl"><table><thead><tr><th>Qachon</th><th>Paket</th><th>Summa</th><th>Holati</th></tr></thead><tbody>{ord.map((o) => <tr key={o.id}><td>{day(o.created_at)}</td><td>{o.plan}, {mins(o.minutes)}</td><td>{som(o.amount)}</td><td>{ORD[o.status] ?? o.status}</td></tr>)}</tbody></table></div> : <p>Hali to‘lov qilmagansiz.</p>}</section>
    <Chat />{!!cfg.keep_days && <p className="mut">Tayyor videolar {cfg.keep_days} kun turadi, keyin o‘chadi.</p>}
    <button className="btn soft" onClick={async () => { await api('/auth/logout', 'POST').catch(() => null); await reload(); go('/', true); }}>Chiqish</button></Page>;
}
