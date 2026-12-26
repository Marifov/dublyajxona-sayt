import { useEffect, useRef, useState } from 'react';
import { api, clock, fileUrl, LANG, mins, SINOV, type Project, type Seg, type Spk, type Voice } from './api';
import { Stage } from './stage';
import { A, Err, go, Page, useAct, useApp } from './ui';

const STEP: Record<string, [string, string]> = {
  extract: ['Ovozini ajratyapmiz', 'Videodan gapi bilan musiqasi olinadi'], separate: ['Orqa fonini tozalayapmiz', 'Musiqa va shovqin alohida qoladi'],
  transcribe: ['Kim nima deganini yozyapmiz', 'Har gap vaqti bilan yoziladi'], speakers: ['Ovoz tanlayapmiz', 'Har gapirganga o‘ziga mos ovoz'],
  translate: ['O‘zimizchaga o‘giryapmiz', 'Gaplar vaqtiga sig‘adigan qilib o‘giriladi'], synthesize: ['O‘zbekcha o‘qiyapmiz', 'Yangi ovozlar yozilyapti'],
  mix: ['Vaqtiga tushiryapmiz', 'Ovoz tasvirga moslanadi'], export: ['Videoni yig‘yapmiz', 'Oxirgi ish, sal qoldi'] };
const COL = ['#1f3bff', '#e0761a', '#0a9a80', '#b04fd0', '#0e1116', '#8a5a00'];
const WARN: Record<string, string> = { rushed: 'Vaqtiga sig‘ishi uchun tez o‘qilgan. Gapni qisqartirsangiz yaxshi bo‘ladi.', overflow: 'Vaqtiga sig‘madi. Gapni qisqartiring.' };

export function ProjectPage() {
  const id = new URLSearchParams(location.search).get('id') || '';
  const [p, setP] = useState<Project | null>(null), [err, setErr] = useState(''), del = useAct(), { reload } = useApp(), alive = useRef(true);
  const load = async () => { try { const d = await api<Project>('/projects/' + encodeURIComponent(id)); if (alive.current) { setP(d); setErr(''); } } catch (e: any) { if (alive.current) setErr(e.message); } };
  useEffect(() => { alive.current = true; load(); return () => { alive.current = false; }; }, [id]);
  const busy = p ? /queued|processing/.test(p.status) : false;
  useEffect(() => { if (!busy) return; const t = setInterval(load, 2500); return () => { clearInterval(t); reload(); }; }, [busy]);
  if (!p) return <Page title="Video">{err ? <><Err>{err}</Err><A to="/videolar/" className="btn soft">Videolarimga qaytish</A></> : <p role="status">Ochilyapti…</p>}</Page>;
  const lang = LANG[p.detected_lang ?? ''] ?? (p.source_lang === 'auto' ? '' : LANG[p.source_lang]);
  const remove = () => { if (confirm('Video butunlay o‘chadi, qaytarib bo‘lmaydi. O‘chiraveraylikmi?')) del.act(async () => { await api('/projects/' + p.id, 'DELETE'); go('/videolar/', true); }); };
  return <Page title={p.title} sub={[clock(p.duration), lang, p.genre].filter(Boolean).join(', ')} side={<A to="/videolar/" className="btn soft">Videolarim</A>}>
    <Err>{err}</Err>
    {busy ? <Progress p={p} /> : p.expired ? <section className="note"><div><h2>Muddati tugagan</h2><p>Fayllari o‘chib ketgan. Qayta kerak bo‘lsa, videoni yangidan tashlang.</p></div></section> : <Editor key={p.version + p.status} p={p} load={load} />}
    {!busy && <div className="dels"><button className="link bad" disabled={del.busy} onClick={remove}>Videoni o‘chirish</button><Err>{del.err}</Err></div>}
  </Page>;
}

function Progress({ p }: { p: Project }) {
  const cur = p.steps.find((s) => s.status === 'running') ?? p.steps.find((s) => s.status !== 'done'), [t, d] = STEP[cur?.name ?? 'export'] ?? ['Tayyorlayapmiz', ''];
  const wait = p.status === 'queued' && !p.steps.some((s) => s.status === 'running');
  return <section className="prog sariq"><Stage mode="brew" p={p.progress} shadow={0.18} alt={`Piyola ${Math.round(p.progress * 100)} foiz to‘ldi`} />
    <div className="ptxt"><p className="pct" aria-hidden="true">{Math.round(p.progress * 100)}%</p><div role="status"><h2>{wait ? 'Navbatda turibdi' : t}</h2><p>{wait ? 'Oldingi video tugashi bilan boshlaymiz' : d}</p></div>
      <ol className="stp">{p.steps.map((s) => <li key={s.name} className={s.status}><span className="tr"><i style={{ transform: `scaleY(${s.status === 'done' ? 1 : s.progress})` }} /></span><span className="vh">{STEP[s.name]?.[0]}: {s.status === 'done' ? 'bo‘ldi' : s.status === 'running' ? 'ketyapti' : 'kutyapti'}</span></li>)}</ol>
      <p>Sahifani yopsangiz ham bo‘ladi, ish to‘xtamaydi. Tayyori «Videolarim»da turadi.</p></div></section>;
}

function Editor({ p, load }: { p: Project; load: () => Promise<void> }) {
  const { cfg } = useApp(), r = useAct(), vid = useRef<HTMLVideoElement>(null), keep = useRef<{ t: number; on: boolean } | null>(null);
  const [uz, setUz] = useState(p.version > 0), [now, setNow] = useState(0), [voices, setVoices] = useState<Voice[]>([]), [dirty, setDirty] = useState(p.needs_render), [ow, setOw] = useState(false);
  const base = `/api/projects/${p.id}`, [url, setUrl] = useState<Record<string, string>>({}), src = uz ? url.result : url.source;
  useEffect(() => { let on = true; Promise.all([fileUrl(p.id, 'source', p.version), fileUrl(p.id, 'result', p.version), fileUrl(p.id, 'result', p.version, true), fileUrl(p.id, 'srt', p.version, true)]).then(([source, result, dl, srt]) => on && setUrl({ source, result, dl, srt })); return () => { on = false; }; }, [p.id, p.version]);
  useEffect(() => { api<Voice[]>('/voices').then(setVoices).catch(() => null); }, []);
  useEffect(() => setDirty(p.needs_render), [p.needs_render]);
  const flip = (v: boolean) => { const e = vid.current; if (e) keep.current = { t: e.currentTime, on: !e.paused }; setUz(v); };
  const seek = (t: number) => { const e = vid.current; if (e) { e.currentTime = t + 0.02; e.play().catch(() => null); } };
  const render = () => r.act(async () => { await api(base.slice(4) + '/render', 'POST'); await load(); });
  const col = (id: string) => COL[Math.max(0, p.speakers.findIndex((s) => s.id === id)) % COL.length];
  const active = p.segments.find((g) => now >= g.start && now < g.end)?.id, review = p.status === 'review', failed = p.status === 'failed';
  const touch = () => { setDirty(true); };
  return <>
    {failed && <section className="note bad"><div><h2>O‘xshamadi</h2><p>{p.error || 'Nimadir xato ketdi.'}{!p.version && ' Daqiqangiz qaytarildi.'}</p></div><button className="btn dark" disabled={r.busy} onClick={render}>Yana urinib ko‘rish</button></section>}
    {review && <section className="note"><div><h2>Matnini bir ko‘rib chiqing</h2><p>Yoqmagan gapini to‘g‘rilang. Ma’qul bo‘lsa, shundan keyin ovoz beramiz.</p></div><button className="btn kok" disabled={r.busy} onClick={render}>Ma’qul, ovoz beravering</button></section>}
    <Err>{r.err}</Err>
    <div className="ed">
      <div className="vside">
        <div className={'vbox ' + (p.height > p.width ? 'tik' : '')}><video ref={vid} src={src} controls playsInline preload="metadata" onLoadedMetadata={(e) => { const k = keep.current; if (k) { e.currentTarget.currentTime = k.t; if (k.on) e.currentTarget.play().catch(() => null); keep.current = null; } }} onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)} /></div>
        {p.version > 0 && <div className="seg tabs" role="group" aria-label="Qaysi ovozda ko‘rasiz"><button aria-pressed={!uz} onClick={() => flip(false)}>Aslida</button><button aria-pressed={uz} onClick={() => flip(true)}>O‘zimizcha</button></div>}
        {p.version > 0 && <div className="dl"><a className="btn kok" href={url.dl} download={SINOV ? 'video uz.mp4' : undefined}>Videoni olish</a><a className="btn soft" href={url.srt} download={SINOV ? 'video uz.srt' : undefined}>Yozuvini olish, SRT</a></div>}
        {SINOV && p.version > 0 && <p className="mut">{url.result ? 'Sinov saytida o‘zbekcha ovoz qo‘yilmaydi, faqat ko‘rinishi namuna.' : 'Videongiz faqat sahifa ochiqligida turadi. Yangilaganingiz uchun ko‘rinmayapti.'}</p>}
        {p.marked && p.version > 0 && <p className="mut">Tekin sinov bo‘lgani uchun videoda kichkina belgi bor. Paket olsangiz, belgisizini qayta yig‘ib beramiz. <A to="/pricing/">Paketlar</A></p>}
        {!!p.speakers.length && <section className="panel"><button className="fold" aria-expanded={ow} onClick={() => setOw(!ow)}>Kim qaysi ovozda gapiradi<span aria-hidden="true">{ow ? '−' : '+'}</span></button>{ow && p.speakers.map((s) => <Speaker key={s.id} s={s} base={base} voices={voices} color={col(s.id)} clone={cfg.clone} done={async () => { touch(); await load(); }} />)}</section>}
      </div>
      <section className="lines" aria-label="Gaplar"><div className="lh"><h2>Gaplari</h2><span>{p.segments.length} ta</span></div>
        {!p.segments.length && <p>Bu videodan gap topilmadi.</p>}
        {p.segments.map((g) => <Line key={g.id} g={g} base={base} color={col(g.speaker_id)} speakers={p.speakers} active={g.id === active} seek={seek} touch={touch} />)}</section>
    </div>
    {dirty && !review && !failed && <div className="save" role="status"><span>O‘zgartirganingiz videoga hali tushmadi</span><button className="btn kok" disabled={r.busy} onClick={render}>{r.busy ? 'Boshlanyapti…' : 'Videoni yangilash'}</button></div>}
  </>;
}

const player = typeof Audio !== 'undefined' ? new Audio() : null;
const play = (u: string) => { if (player) { player.src = u; return player.play(); } };
const Play = () => <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M5 2.5 L17 10 L5 17.5 Z" /></svg>;

function Line({ g, base, color, speakers, active, seek, touch }: { g: Seg; base: string; color: string; speakers: Spk[]; active: boolean; seek: (t: number) => void; touch: () => void }) {
  const [txt, setTxt] = useState(g.text_uz ?? ''), saved = useRef(g.text_uz ?? ''), [who, setWho] = useState(g.speaker_id), [sp, setSp] = useState(g.speed), [m, setM] = useState(''), a = useAct();
  const put = (b: object, ok: () => void) => a.act(async () => { await api(`${base.slice(4)}/segments/${g.id}`, 'PATCH', b); ok(); setM('Saqlandi'); touch(); });
  const c = who === g.speaker_id ? color : COL[Math.max(0, speakers.findIndex((s) => s.id === who)) % COL.length], room = Math.round((g.end - g.start) * 14);
  return <article className={'ln ' + (active ? 'act' : '')} style={{ ['--c' as any]: c }}>
    <div className="lt"><button className="tm" onClick={() => seek(g.start)} aria-label={`${clock(g.start)} dan ko‘rish`}><Play />{clock(g.start)}</button><select aria-label="Kim gapiryapti" value={who} onChange={(e) => { const v = e.target.value; put({ speaker_id: v }, () => setWho(v)); }}>{speakers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
    <p className="src">{g.text_src}</p>
    <textarea aria-label="O‘zbekchasi" rows={Math.max(1, Math.ceil(txt.length / 42))} maxLength={2000} value={txt} onChange={(e) => { setTxt(e.target.value); setM(''); }} onBlur={() => { const v = txt.trim(); if (v !== saved.current.trim()) put({ text_uz: v }, () => { saved.current = v; }); }} />
    {(g.warning || (txt !== (g.text_uz ?? '') && txt.length > room * 1.3)) && <p className="wrn">{WARN[g.warning ?? ''] ?? 'Gap uzunroq chiqyapti, vaqtiga sig‘masligi mumkin.'}</p>}
    <div className="lb">{g.audio && <button className="link" onClick={() => play(`${base}/segments/${g.id}/audio?k=${g.audio}`)?.catch(() => a.setErr('Ovozni ochib bo‘lmadi'))}>Ovozini eshitish</button>}{g.audio && <button className="link" disabled={a.busy} onClick={() => a.act(async () => { await api(`${base.slice(4)}/segments/${g.id}/retake`, 'POST'); setM('Yangilaganda boshqacha o‘qiladi'); touch(); })}>Boshqacha o‘qisin</button>}
      <label>Tezligi<select value={sp} onChange={(e) => { const v = Number(e.target.value); put({ speed: v }, () => setSp(v)); }}>{[0.8, 0.9, 1, 1.1, 1.2, 1.3].concat([0.8, 0.9, 1, 1.1, 1.2, 1.3].includes(sp) ? [] : [sp]).map((x) => <option key={x} value={x}>{String(x).replace('.', ',')}</option>)}</select></label><span role="status" className="mut">{a.busy ? 'Saqlanyapti…' : m}</span></div>
    <Err>{a.err}</Err>
  </article>;
}

const KIND: Record<string, string> = { male: 'erkak', female: 'ayol', child: 'bola' };
function Speaker({ s, base, voices, color, clone, done }: { s: Spk; base: string; voices: Voice[]; color: string; clone: boolean; done: () => Promise<void> }) {
  const a = useAct(), [name, setName] = useState(s.name), [ok, setOk] = useState(false), url = `${base.slice(4)}/speakers/${s.id}`;
  const list = [...voices].sort((x, y) => Number(y.kind === s.kind) - Number(x.kind === s.kind));
  return <div className="spk" style={{ ['--c' as any]: color }}><label className="f"><span>Ismi, {mins(s.seconds / 60)} gapirgan</span><input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} onBlur={() => { const n = name.trim(); if (n && n !== s.name) a.act(async () => { await api(url, 'PATCH', { name: n }); await done(); }); }} /></label>
    <div className="vc"><label className="f"><span>Ovozi</span><select value={s.voice_id ?? ''} disabled={a.busy} onChange={(e) => a.act(async () => { await api(url, 'PATCH', { voice_id: e.target.value }); await done(); })}>{!s.voice_id && <option value="">Tanlanmagan</option>}{s.clone_id && <option value={s.clone_id}>O‘zining ovozi</option>}{list.map((v) => <option key={v.id} value={v.id}>{v.name}, {KIND[v.kind] ?? v.kind}</option>)}</select></label>{s.voice_id && s.voice_id !== s.clone_id && !SINOV && <button className="btn soft ic" aria-label="Ovoz namunasini eshitish" disabled={a.busy} onClick={() => a.act(async () => { await play(`/api/voices/sample?id=${encodeURIComponent(s.voice_id!)}`)?.catch(() => { throw new Error('Namunani eshitib bo‘lmadi'); }); })}><Play /></button>}</div>
    {clone && !s.clone_id && s.kind !== 'child' && <div className="cl"><label className="chk"><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} /><span>Ovoz egasi nusxa olishga rozi</span></label><button className="btn soft" disabled={!ok || a.busy} onClick={() => a.act(async () => { await api(url + '/clone', 'POST', { consent: true }); await done(); })}>{a.busy ? 'Olinyapti…' : 'O‘z ovozidan nusxa olish'}</button></div>}
    <Err>{a.err}</Err></div>;
}
