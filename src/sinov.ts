/** Sinov sayti uchun server o‘rnini bosuvchi namuna. Hech narsa tashqariga yuborilmaydi: holat shu brauzer xotirasida,
 *  tanlangan video esa faqat ochiq turgan sahifada turadi. Asl saytda bu fayl yig‘ilmaga kirmaydi. */
import { ApiError, type Config, type Me, type Order, type Project, type Seg, type Tier } from './api';

const KEY = 'dublyajxona-sinov-2', N = ['extract', 'separate', 'transcribe', 'speakers', 'translate', 'synthesize', 'mix', 'export'], LONG = 26000;
const T: [number, number, number, string, string][] = [[0, .4, 3.1, 'What makes a pendulum swing slower?', 'Mayatnik nega sekinroq tebranadi?'], [1, 3.6, 4.9, 'A heavier weight?', 'Yuki og‘irroq bo‘lsami?'], [0, 5.4, 7.7, 'No. Only a longer string.', 'Yo‘q. Faqat ipi uzunroq bo‘lsa.']];
type P = Project & { t0?: number; ed0?: number };
type S = { me: Me | null; ps: P[]; os: Order[] };
const now = () => new Date().toISOString(), id = () => Math.random().toString(36).slice(2, 12);
const make = (title: string, dur: number, o: Partial<P> = {}): P => {
  const k = dur / 8.4;
  return { id: id(), title, source_lang: 'auto', detected_lang: 'en', duration: dur, status: 'done', progress: 1, demo: true, error: null, created_at: now(), version: 1, width: 1280, height: 720, expired: false, background_used: null, needs_render: false, marked: true, genre: 'Dars', tier: 'xomaki', with_editor: false, to_check: false, work: null, owner: true,
    steps: N.map((name) => ({ name, status: 'done', progress: 1, seconds: 2 })), speakers: [{ id: 's0', name: 'Domla', kind: 'male', gender: 'male', age: 'adult', traits: '', seconds: 5 * k, voice_id: 'v0', clone_id: null }, { id: 's1', name: 'O‘quvchi', kind: 'female', gender: 'female', age: 'teen', traits: '', seconds: 1.3 * k, voice_id: 'v2', clone_id: null }],
    segments: T.map(([w, a, b, en, uz], i): Seg => ({ id: 'g' + i, speaker_id: 's' + w, start: a * k, end: b * k, text_src: en, text_uz: uz, text_spoken: null, emotion: 'neutral', speed: 1, overlap: false, tempo: 1, audio_dur: (b - a) * k, warning: null, audio: null })), ...o };
};
const fresh = (): S => ({ me: null, ps: [make('Mayatnik, 7-dars', 8.4, { id: 'namuna', source_lang: 'en' })], os: [] });
let s: S = (() => { try { const x = JSON.parse(localStorage.getItem(KEY) || ''); if (Array.isArray(x.ps)) return x; } catch { /* birinchi marta */ } return fresh(); })();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* xotira yopiq bo‘lsa, faqat shu ochilishda turadi */ } };
const files = new Map<string, string>();

/** Tayyorlanish vaqtga qarab hisoblanadi: sahifani yangilasa ham davom etadi. */
function tick(p: P) {
  if (p.ed0 && Date.now() - p.ed0 > 15000) { p.ed0 = undefined; p.with_editor = false; p.to_check = true; p.work!.status = 'sent'; p.work!.sent_at = now(); p.segments[0].text_uz = 'Mayatnik nega sekinroq tebranadi?'; save(); }
  if (!p.t0) return p;
  const all = p.version ? 9000 : LONG, k = Math.min(1, (Date.now() - p.t0) / all) * 8;
  p.steps = N.map((name, i) => ({ name, status: k >= i + 1 ? 'done' : k > i ? 'running' : 'pending', progress: Math.min(1, Math.max(0, k - i)), seconds: null }));
  p.progress = Math.round((k / 8) * 1000) / 1000; p.status = k >= 8 ? 'done' : 'processing';
  if (k >= 8) { p.t0 = undefined; p.version++; p.needs_render = false; if (p.work?.status === 'ai') { p.work.status = 'edit'; p.with_editor = true; p.ed0 = Date.now(); } save(); }
  return p;
}
const brief = (p: P) => tick(p);
const find = (i: string) => { const p = s.ps.find((x) => x.id === i); if (!p) throw new ApiError(404, 'Bunday video yo‘q'); return tick(p); };
export const config: Config = { setup: false, clone: false, keep_days: 30, demo: true, ready: true, max_minutes: 60, max_upload_mb: 2048, free_minutes: 10, waitlist: false, free_via_bot: false };
const RATE: Record<Tier, number[]> = { xomaki: [3000, 3000, 3000], pishiq: [39000, 36000, 33000], qoyil: [69000, 65000, 60000] };
const PLANS = (Object.keys(RATE) as Tier[]).flatMap((tier) => [['Bir piyola', 10], ['Bir choynak', 60], ['To‘y oshi', 600]].map(([name, m], i) => ({ id: tier + i, name: name as string, minutes: m as number, price: RATE[tier][i] * (m as number), tier })));

export function enter(admin = false) { s.me = { email: '', name: admin ? 'Namuna boshliq' : 'Mehmon', tg_only: true, minutes_left: 10, minutes: { xomaki: 10, pishiq: 10, qoyil: 0 }, admin, editor: false, bot: true, telegram: true, free_used: true, access: 'ok', verified: true }; save(); }
/** Boshqaruv namunasi: raqamlar o‘ylab topilgan, dasturning o‘zi hisoblab bergan ko‘rinishda saqlangan. */
async function boss(path: string, method: string) {
  if (method !== 'GET') { if (path.startsWith('/admin/messages/')) return { told: true, telegram: true }; throw new ApiError(400, 'Bu namuna, shuning uchun saqlanmaydi. Asl boshqaruvda ishlaydi'); }
  const all: Record<string, any> = (await import('./namuna.json')).default, d = structuredClone(all[path] ?? all[path.replace(/([?&])(q|page)=[^&]*/g, '')]);
  if (!d) throw new ApiError(404, 'Namunada bu qism yo‘q');
  const shift = Date.now() - all.at, move = (x: any): any => (typeof x === 'string' && /^\d{4}-\d\d-\d\dT.*Z$/.test(x) ? new Date(+new Date(x) + shift).toISOString() : Array.isArray(x) ? x.map(move) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, move(v)])) : x);
  return move(d);
}

export async function answer(path: string, method: string, body: any): Promise<any> {
  await new Promise((r) => setTimeout(r, 160));
  const [u] = path.split('?'), a = u.split('/').filter(Boolean);
  if (u === '/config') return config;
  if (u === '/plans') return { providers: ['payme', 'click'], plans: PLANS };
  if (!s.me) throw new ApiError(401, 'Avval kiring');
  if (u === '/me') return { ...s.me };
  if (/^\/(admin|work)/.test(u)) { if (!s.me.admin) throw new ApiError(403, 'Bu bo‘lim faqat administrator uchun'); return boss(path, method); }
  if (u === '/auth/logout') { s = fresh(); save(); return {}; }
  if (u === '/messages') { const L = ((s as any).ms ??= []); if (method === 'POST') { L.push({ id: L.length + 1, admin: false, text: body.text, at: now() }, { id: L.length + 2, admin: true, text: 'Bu sinov sayti, xabaringiz hech kimga bormadi. Asl saytda shu yerda javob beramiz.', at: now() }); save(); } return structuredClone(L); }
  if (u === '/voices') return [['v0', 'Jasur', 'male'], ['v1', 'Bobur', 'male'], ['v2', 'Malika', 'female'], ['v3', 'Nigora', 'female']].map(([i, name, kind]) => ({ id: i, name, kind }));
  if (u === '/orders' && method === 'POST') { const p = PLANS.find((x) => x.id === body.plan_id)!, o: Order = { id: 1000 + s.os.length + 1, plan: p.name, tier: p.tier, minutes: p.minutes, amount: p.price, provider: body.provider, status: 'new', created_at: now() }; s.os.unshift(o); save(); return { ...o, url: `/account/?order=${o.id}` }; }
  if (u === '/orders') { const out = structuredClone(s.os); for (const o of s.os) if (o.status === 'new' && Date.now() - +new Date(o.created_at) > 2500) { o.status = 'paid'; s.me.minutes[o.tier] += o.minutes; s.ps.forEach((p) => { p.marked = false; }); save(); } return out; }
  if (a[0] === 'projects') {
    if (a.length === 1) return s.ps.map(brief).map((p) => ({ ...p }));
    const p = find(a[1]);
    if (a.length === 2) { if (method === 'DELETE') { s.ps = s.ps.filter((x) => x !== p); save(); return {}; } return structuredClone(p); }
    if (a[2] === 'accept') { p.to_check = false; Object.assign(p.work!, { status: 'done', rating: body.rating }); save(); return {}; }
    if (a[2] === 'return') { p.to_check = false; p.with_editor = true; p.ed0 = Date.now(); Object.assign(p.work!, { status: 'back', reason: body.text }); save(); return {}; }
    if (a[2] === 'render') { p.t0 = Date.now(); p.status = 'processing'; save(); return {}; }
    if (a[2] === 'segments') { const g = p.segments.find((x) => x.id === a[3])!; if (a[4] !== 'retake') Object.assign(g, body); p.needs_render = true; save(); return {}; }
    if (a[2] === 'speakers') { Object.assign(p.speakers.find((x) => x.id === a[3])!, body); if (body.voice_id) p.needs_render = true; save(); return {}; }
  }
  throw new ApiError(404, 'Sinov saytida bu qism yo‘q');
}

export function take(form: FormData, on: (p: number) => void) {
  let stop = false; const f = form.get('file') as File;
  const done = new Promise<{ id: string }>((ok, no) => {
    const v = document.createElement('video'), url = URL.createObjectURL(f); v.preload = 'metadata'; v.src = url;
    let n = 0, dur = 60, w = 1280, h = 720; v.onloadedmetadata = () => { if (isFinite(v.duration)) dur = v.duration; w = v.videoWidth || w; h = v.videoHeight || h; };
    const t = setInterval(() => { if (stop) { clearInterval(t); return no(new ApiError(-1, 'Yuklash to‘xtatildi')); } n += .06; on(Math.min(1, n)); if (n < 1.1) return; clearInterval(t);
      const tier = String(form.get('tier')) as Tier; if (dur / 60 > s.me!.minutes[tier]) return no(new ApiError(402, 'Hisobingizda daqiqa yetmayapti'));
      const p = make(String(form.get('title') || '').trim() || f.name.replace(/\.[^.]+$/, ''), dur, { version: 0, status: 'queued', progress: 0, width: w, height: h, source_lang: String(form.get('source_lang')), t0: Date.now(), tier, work: tier === 'xomaki' ? null : { id: 1, status: 'ai', due_at: new Date(Date.now() + 48 * 36e5).toISOString(), sent_at: null, note: String(form.get('note') || ''), reason: '', returns: 0, rating: null, staff: false } }); s.me!.minutes[tier] -= dur / 60; files.set(p.id, url); s.ps.unshift(p); save(); ok({ id: p.id }); }, 90);
  });
  return { done, stop: () => { stop = true; } };
}
const tc = (x: number) => new Date(x * 1000).toISOString().slice(11, 23).replace('.', ',');
export function media(i: string, kind: string): string {
  if (kind === 'srt') return 'data:application/x-subrip;charset=utf-8,' + encodeURIComponent((s.ps.find((p) => p.id === i)?.segments ?? []).map((g, k) => `${k + 1}\n${tc(g.start)} --> ${tc(g.end)}\n${g.text_uz}\n`).join('\n'));
  return files.get(i) ?? (i === 'namuna' ? (kind === 'result' ? '/namuna-uz.mp4' : '/namuna-en.mp4') : '');
}
