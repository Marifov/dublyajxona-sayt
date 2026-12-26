import { useEffect, useState } from 'react';
import { api, som, TIER, when, type Tier } from './api';
import { A, Err, go, Page, useAct } from './ui';

export type W = { id: number; project: string; title: string; tier: Tier; minutes: number; status: string; project_status: string; error: string | null; client: string; client_id?: string; editor: string | null; editor_id: string | null; urgent: boolean; note: string; reason: string; returns: number; seconds: number; pay: number; rating: number | null; review: string; due_at: string; sent_at: string | null; created_at: string; expired: boolean };
export const WS: Record<string, [string, string]> = { ai: ['AI tayyorlayapti', 'blue'], new: ['Muharrir kerak', 'warn'], edit: ['Tahrirda', 'blue'], back: ['Mijoz qaytardi', 'bad'], sent: ['Javob kutyapti', 'mut'], done: ['Yopilgan', 'ok'] };
export const isLate = (w: W) => !w.sent_at && new Date(w.due_at) < new Date();
export const n1 = (x: number) => String(x).replace('.', ',');

/** Muharrirning ish stoli: o‘ziga berilgan va bo‘sh turgan ishlar. */
export default function Ish() {
  const [list, setList] = useState<W[] | null>(null), [err, setErr] = useState(''), a = useAct();
  const load = () => api<W[]>('/work').then((x) => { setList(x); setErr(''); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); const t = setInterval(load, 20000); return () => clearInterval(t); }, []);
  const open = (list ?? []).filter((w) => /new|edit|back/.test(w.status)), rest = (list ?? []).filter((w) => !/new|edit|back/.test(w.status));
  const Row = ({ w }: { w: W }) => <li><div className="wrow"><span className="nm"><b>{w.title}</b><small>{TIER[w.tier]}, {n1(w.minutes)} daqiqa, {w.client}</small>{w.reason && w.status === 'back' && <small className="wrn">{w.reason}</small>}</span>
    <span className={'stt ' + WS[w.status][1]}>{WS[w.status][0]}<small className={isLate(w) ? 'kech' : ''}>{w.status === 'done' || w.status === 'sent' ? (w.rating ? `baho ${w.rating}` : '') : `${isLate(w) ? 'kechikdi, ' : ''}${when(w.due_at)}gacha`}</small></span>
    {(w.status === 'new' || w.status === 'back') ? <button className="btn dark sm" disabled={a.busy} onClick={() => a.act(async () => { const r = await api(`/work/${w.id}/take`, 'POST'); go(`/project/?id=${r.project}`); })}>{w.editor_id ? 'Boshlash' : 'Olaman'}</button> : w.status !== 'ai' && <A to={`/project/?id=${w.project}`} className="btn soft sm">Ochish</A>}</div></li>;
  return <Page title="Muharrir ishi" sub="Ishni oching, eshitib tuzating va mijozga topshiring. Vaqt o‘zi sanaladi."><Err>{err || a.err}</Err>
    {list && <><h2 className="guruh">Qilinadigan ish</h2>{open.length ? <ul className="rows">{open.map((w) => <Row key={w.id} w={w} />)}</ul> : <p className="panel">Hozircha ish yo‘q. Yangisi tushsa, Telegramdan yozamiz.</p>}
      {!!rest.length && <><h2 className="guruh">Qolganlari</h2><ul className="rows">{rest.map((w) => <Row key={w.id} w={w} />)}</ul></>}
      <p className="mut" style={{ marginTop: 20 }}>Shu ro‘yxatdagi ishlaringiz haqi: {som(list.reduce((x, w) => x + w.pay, 0))}</p></>}</Page>;
}
