import { useState } from 'react';
import { api } from './api';
import { A, Err, go, Logo, useAct, useApp, useTitle } from './ui';

/** Server birinchi marta yoqilganda administrator hisobini ochish. Kod faqat serverda ko‘rinadi. */
export default function Setup() {
  const { cfg, reload } = useApp(), a = useAct(), [ok, setOk] = useState(false); useTitle('Birinchi sozlash');
  const code = new URLSearchParams(location.search).get('code') || '';
  return <main className="right tik100"><div className="box"><A to="/" className="brand"><Logo />Dublyajxona</A>
    {!cfg.setup && !ok ? <><h1 style={{ marginTop: 26 }}>Bu ish qilingan</h1><p>Administrator hisobi bor. Shu hisob bilan kiring.</p><A to="/login/" className="btn kok big wide">Kirish</A></>
      : <><h1 style={{ marginTop: 26 }}>Administrator hisobi</h1><p>Boshqaruvga shu email va parol bilan kirasiz.</p><form className="form" onSubmit={(e) => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.currentTarget)); a.act(async () => { setOk(true); await api('/setup', 'POST', d); await reload(); go('/admin/?b=sozlama', true); }); }}>
        <label className="f"><span>Ismingiz</span><input name="name" autoComplete="name" maxLength={120} /></label><label className="f"><span>Email</span><input name="email" type="email" required autoComplete="email" /></label><label className="f"><span>Parol, kamida 8 ta belgi</span><input name="password" type="password" required minLength={8} autoComplete="new-password" /></label>
        <label className="f"><span>Serverdagi kod</span><input name="code" required defaultValue={code} autoComplete="off" /></label><button className="btn kok big wide" disabled={a.busy}>Hisobni ochish</button></form><Err>{a.err}</Err></>}</div></main>;
}
