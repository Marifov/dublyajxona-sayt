import '@fontsource/onest/400.css'; import '@fontsource/onest/500.css'; import '@fontsource/onest/600.css'; import '@fontsource/sora/600.css'; import '@fontsource/sora/700.css';
import './style.css';
import { lazy, StrictMode, Suspense, useEffect, useState, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { api, type Config, type Me } from './api';
import { Landing } from './landing';
import { Account, Forgot, Login, New, Pricing, Reset, Verify, Videos } from './pages';
import { ProjectPage } from './project';
const Admin = lazy(() => import('./boshqaruv')), Ish = lazy(() => import('./ish')), Setup = lazy(() => import('./setup'));
import { A, Ctx, go, Page, reloadMe } from './ui';

const R: Record<string, [ComponentType, boolean]> = { '/': [Landing, false], '/login/': [Login, false], '/forgot/': [Forgot, false], '/reset/': [Reset, false], '/verify/': [Verify, false], '/pricing/': [Pricing, false], '/videolar/': [Videos, true], '/yangi/': [New, true], '/project/': [ProjectPage, true], '/account/': [Account, true], '/ish/': [Ish, true], '/admin/': [Admin, true], '/setup/': [Setup, false] };
const Lost = () => <Page title="Bunday sahifa yo‘q"><A to="/" className="btn kok">Bosh sahifaga</A></Page>;

/** Faqat landingni ko‘rsatadigan ko‘rik: serverga ulanmaydi. */
function Korik() {
  const [m, setM] = useState(false);
  useEffect(() => { let t = 0; const f = () => { setM(true); clearTimeout(t); t = window.setTimeout(() => setM(false), 4000); }; addEventListener('korik', f); return () => { removeEventListener('korik', f); clearTimeout(t); }; }, []);
  return <Ctx.Provider value={{ cfg: { setup: false, clone: false, keep_days: 30, demo: false, ready: true, max_minutes: 60, max_upload_mb: 2048, free_minutes: 10, waitlist: false, free_via_bot: true }, me: null, reload: async () => null }}><Landing /><div role="status" className={m ? 'save' : 'vh'}>{m && <span style={{ paddingBlock: 12, paddingRight: 12 }}>Bu faqat ko‘rik. Kirish va video tashlash dasturning o‘zida ishlaydi.</span>}</div></Ctx.Provider>;
}
function App() {
  const [cfg, setCfg] = useState<Config | null>(null), [me, setMe] = useState<Me | null | undefined>(), [err, setErr] = useState(''), [loc, setLoc] = useState(location.pathname + location.search);
  const reload = async () => { const m = await reloadMe(); setMe(m); return m; };
  const boot = () => { setErr(''); api<Config>('/config').then(setCfg).catch((e) => setErr(e.message)); reload(); };
  useEffect(boot, []);
  useEffect(() => { const f = () => { const n = location.pathname + location.search; setLoc((o) => { if (o !== n) scrollTo({ top: 0, behavior: 'instant' }); return n; }); }; addEventListener('popstate', f); addEventListener('yol', f); return () => { removeEventListener('popstate', f); removeEventListener('yol', f); }; }, []);
  const path = location.pathname.replace(/\/?$/, '/'), [C, need] = R[path] ?? [Lost, false], out = need && me === null, inn = path === '/login/' && !!me;
  useEffect(() => { if (out) go('/login/?n=' + encodeURIComponent(location.pathname + location.search), true); else if (inn && !new URLSearchParams(location.search).get('n')) go('/videolar/', true); }, [out, inn]);
  if (err) return <main className="boot"><h1>Ochilmadi</h1><p role="alert">{err}</p><button className="btn kok" onClick={boot}>Yana urinish</button></main>;
  if (!cfg || me === undefined || out) return <main className="boot" aria-busy="true"><p className="vh">Ochilyapti</p><span className="eq" aria-hidden="true">{[0, 1, 2, 3, 4].map((i) => <i key={i} style={{ animationDelay: `${i * 90}ms` }} />)}</span></main>;
  return <Ctx.Provider value={{ cfg, me, reload }}><Suspense fallback={<main className="boot" aria-busy="true"><p className="vh">Ochilyapti</p></main>}><C key={path + (path === '/project/' ? loc : '')} /></Suspense></Ctx.Provider>;
}
createRoot(document.getElementById('app')!).render(<StrictMode>{import.meta.env.VITE_KORIK ? <Korik /> : <App />}</StrictMode>);
