import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, mins, SINOV, type Config, type Me } from './api';

export const Ctx = createContext<{ cfg: Config; me: Me | null; reload: () => Promise<Me | null> }>(null!);
export const useApp = () => useContext(Ctx);

export const go = (to: string, replace = false) => { history[replace ? 'replaceState' : 'pushState'](null, '', to); dispatchEvent(new Event('yol')); };
/** Sayt ichidagi havola: sahifa qayta yuklanmaydi. */
export function A({ to, children, className, onClick, ...o }: { to: string; children: ReactNode; className?: string; onClick?: () => void; [k: string]: any }) {
  return <a href={to} className={className} {...o} onClick={(e) => { onClick?.(); if (import.meta.env.VITE_KORIK) { e.preventDefault(); dispatchEvent(new Event('korik')); return; } if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); go(to); }}>{children}</a>;
}
export function Logo({ size = 27 }: { size?: number }) {
  return <svg width={size} height={(size * 120) / 112} viewBox="0 0 112 120" fill="currentColor" aria-hidden="true">{[[0, 2, 116], [20, 3, 35], [20, 82, 35], [40, 6, 36], [40, 78, 36], [60, 12, 38], [60, 70, 38], [80, 22, 76], [100, 40, 40]].map(([x, y, h], i) => <rect key={i} x={x} y={y} width="12" height={h} rx="6" />)}</svg>;
}
export const Err = ({ children }: { children?: ReactNode }) => (children ? <p role="alert" className="xato">{children}</p> : null);
export const useTitle = (t: string) => useEffect(() => { document.title = t ? `${t} · Dublyajxona` : 'Dublyajxona'; }, [t]);

/** Tugma bosilgach javob kelguncha qayta bosilmaydi; xato bo‘lsa matnini beradi. */
export function useAct() {
  const [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const act = async (f: () => Promise<unknown>) => { if (busy) return; setBusy(true); setErr(''); try { await f(); } catch (e: any) { setErr(e.message); } finally { setBusy(false); } };
  return { busy, err, setErr, act };
}

export function Bar() {
  const { me, cfg } = useApp(), path = location.pathname; const [open, setOpen] = useState(false);
  const L: [string, string][] = me ? [['/videolar/', 'Videolarim'], ['/yangi/', 'Yangi video'], ['/pricing/', 'Paketlar']] : [['/pricing/', 'Paketlar']];
  if (me && (me.editor || me.admin)) L.push(['/ish/', 'Muharrir ishi']);
  if (me?.admin) L.push(['/admin/', 'Boshqaruv']);
  return <><header className="bar"><div className="wrap">
    <A to="/" className="brand"><Logo />Dublyajxona</A>
    <nav aria-label="Asosiy menyu" className={open ? 'open' : ''}>{L.map(([to, n]) => <A key={to} to={to} aria-current={path === to ? 'page' : undefined} onClick={() => setOpen(false)}>{n}</A>)}</nav>
    {me ? <><A to="/pricing/" className="bal">{mins(Object.values(me.minutes).reduce((x, y) => x + y, 0))}</A><A to="/account/" className="ava" aria-label="Profilim">{(me.name || me.email || '?').trim()[0]?.toUpperCase()}</A></> : path !== '/login/' && <A to="/login/" className="btn dark sm">Kirish</A>}
    <button className="burger" aria-expanded={open} aria-label="Menyu" onClick={() => setOpen(!open)}><svg width="22" height="16" viewBox="0 0 22 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d={open ? 'M4 2 L18 14 M18 2 L4 14' : 'M1.5 2 H20.5 M1.5 8 H20.5 M1.5 14 H20.5'} /></svg></button>
  </div></header>
    {cfg.demo && <p className="demo">{SINOV ? 'Sinov sayti: hammasi namuna, videongiz hech qayerga yuborilmaydi.' : 'Sinov rejimi: tarjima haqiqiy emas, faqat sayt ishlashini ko‘rish uchun.'}</p>}</>;
}
export function Page({ title, sub, side, children }: { title: string; sub?: ReactNode; side?: ReactNode; children: ReactNode }) {
  useTitle(title);
  return <><Bar /><main className="wrap page"><div className="head"><div><h1>{title}</h1>{sub && <p className="sub">{sub}</p>}</div>{side}</div>{children}</main></>;
}
/** Navbatdagi yoki qabul qilinmagan mijozga holatini aytadi. */
export function Waiting() {
  const { me } = useApp(); if (!me || me.access === 'ok') return null;
  return <section className="note"><div><h2>{me.access === 'waiting' ? 'Navbatdasiz' : 'Hozircha joy yo‘q'}</h2><p>{me.access === 'waiting' ? 'Hammani birdan ololmaymiz, har kimga o‘zimiz navbat bilan ochamiz. Navbatingiz kelsa, ' + (me.telegram ? 'Telegramdan yozamiz.' : 'daqiqangiz shu yerda ko‘rinadi.') : 'Bu safar bepul sinovga sizni ololmadik. Paket olsangiz, kutmasdan ishlataverasiz.'}</p></div>{me.minutes_left <= 0 && <A to="/pricing/" className="btn dark">Paketlarni ko‘rish</A>}</section>;
}
export const reloadMe = () => api<Me>('/me').catch(() => null);
