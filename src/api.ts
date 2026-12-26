export class ApiError extends Error { constructor(public status: number, msg: string) { super(msg); } }

function text(body: any, status: number): string {
  if (typeof body?.detail === 'string') return body.detail;
  if (Array.isArray(body?.detail)) { // FastAPI tekshiruv xatosi inglizcha keladi
    const f = String(body.detail[0]?.loc?.at(-1) ?? '');
    return f === 'email' ? 'Emailni to‘g‘ri yozing' : f === 'password' || f === 'old' ? 'Parol kamida 8 ta belgi bo‘lsin' : 'Bir joyi noto‘g‘ri to‘ldirilgan, qarab chiqing';
  }
  return status >= 500 ? 'Serverda nimadir bo‘ldi. Birozdan keyin yana urinib ko‘ring' : 'Bajarib bo‘lmadi, yana urinib ko‘ring';
}

/** Vercel’dagi sinov sayti: server yo‘q, javoblarni sinov.ts beradi. */
export const SINOV = !!import.meta.env.VITE_SINOV;
const mock = SINOV ? import('./sinov') : null;
export const fileUrl = async (id: string, kind: string, v: number, download = false) => (mock ? (await mock).media(id, kind) : `/api/projects/${id}/files/${kind}?${download ? 'download=1&' : ''}v=${v}`);
export const enterTest = async (admin = false) => (await mock!).enter(admin);

export async function api<T = any>(path: string, method = 'GET', body?: unknown): Promise<T> {
  if (mock) return (await mock).answer(path, method, body);
  let r: Response;
  try {
    r = await fetch('/api' + path, { method, credentials: 'same-origin', headers: body === undefined ? undefined : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch { throw new ApiError(0, 'Server javob bermayapti. Internetni tekshirib ko‘ring'); }
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new ApiError(r.status, text(d, r.status));
  return d as T;
}

/** Yuklash foizini ko‘rsatish uchun XMLHttpRequest: fetch buni bera olmaydi. */
export function upload(form: FormData, onProgress: (p: number) => void): { done: Promise<{ id: string }>; stop: () => void } {
  if (mock) { let stop = () => {}, off = false; return { done: mock.then((m) => { const j = m.take(form, onProgress); stop = j.stop; if (off) stop(); return j.done; }), stop: () => { off = true; stop(); } }; }
  const x = new XMLHttpRequest();
  const done = new Promise<{ id: string }>((ok, no) => {
    x.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    x.onload = () => { let d: any = null; try { d = JSON.parse(x.responseText); } catch { /* server matn qaytardi */ } x.status < 300 && d ? ok(d) : no(new ApiError(x.status, text(d, x.status))); };
    x.onerror = () => no(new ApiError(0, 'Yuklash uzilib qoldi. Internetni tekshirib, yana urinib ko‘ring'));
    x.onabort = () => no(new ApiError(-1, 'Yuklash to‘xtatildi'));
    x.open('POST', '/api/projects'); x.send(form);
  });
  return { done, stop: () => x.abort() };
}

export type Config = { tiers: Tier[]; setup: boolean; clone: boolean; keep_days: number; demo: boolean; ready: boolean; max_minutes: number; max_upload_mb: number; free_minutes: number; waitlist: boolean; free_via_bot: boolean };
export type Tier = 'xomaki' | 'pishiq' | 'qoyil';
export const TIER: Record<Tier, string> = { xomaki: 'Xomaki', pishiq: 'Pishiq', qoyil: 'Qoyilmaqom' };
export const TIERS = Object.keys(TIER) as Tier[];
export type Me = { email: string; name: string; tg_only: boolean; minutes_left: number; minutes: Record<Tier, number>; admin: boolean; editor: boolean; bot: boolean; telegram: boolean; free_used: boolean; access: 'ok' | 'waiting' | 'no'; verified: boolean };
export type Brief = { id: string; title: string; source_lang: string; detected_lang: string | null; duration: number; status: 'queued' | 'processing' | 'review' | 'done' | 'failed'; progress: number; demo: boolean; error: string | null; created_at: string; version: number; width: number; height: number; expired: boolean; tier: Tier; with_editor: boolean; to_check: boolean };
export type Seg = { id: string; speaker_id: string; start: number; end: number; text_src: string; text_uz: string | null; text_spoken: string | null; emotion: string; speed: number; overlap: boolean; tempo: number | null; audio_dur: number | null; warning: string | null; audio: string | null; text_ai?: string | null };
export type Work = { id: number; status: string; due_at: string; sent_at: string | null; note: string; reason: string; returns: number; rating: number | null; staff: boolean; client?: string; editor?: string | null; mine?: boolean; seconds?: number; clone_ok?: boolean };
export type Spk = { id: string; name: string; kind: string; gender: string | null; age: string | null; traits: string; seconds: number; voice_id: string | null; clone_id: string | null };
export type Project = Brief & { work: Work | null; owner: boolean; background_used: string | null; needs_render: boolean; marked: boolean; genre: string | null; steps: { name: string; status: string; progress: number; seconds: number | null }[]; speakers: Spk[]; segments: Seg[]; cost_usd?: number };
export type Voice = { id: string; name: string; kind: string };
export type Plan = { id: string; name: string; minutes: number; price: number; tier: Tier };
export type Order = { id: number; plan: string; tier: Tier; minutes: number; amount: number; provider: string; status: string; created_at: string };

export const som = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0so‘m';
export const mins = (n: number) => { const r = Math.round(n * 10) / 10; return String(r).replace('.', ',') + '\u00a0daqiqa'; };
export const clock = (s: number) => { const t = Math.max(0, Math.floor(s)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
const OY = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
export const day = (iso: string) => { const d = new Date(iso); return `${d.getDate()}-${OY[d.getMonth()]}`; };
export const when = (iso: string | null) => { if (!iso) return ''; const d = new Date(iso); return `${day(iso)}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
export const LANG: Record<string, string> = { auto: 'O‘zi aniqlasin', en: 'Inglizcha', ru: 'Ruscha', zh: 'Xitoycha', tr: 'Turkcha', ko: 'Koreyscha', ar: 'Arabcha', de: 'Nemischa', fr: 'Fransuzcha', es: 'Ispancha' };
