import { useEffect, useRef, useState, type CSSProperties } from 'react';

export type Mode = 'hero' | 'layers' | 'talk' | 'fix' | 'pack' | 'dam' | 'cup' | 'brew';
type Handle = { set(i: number): void; progress(p: number): void; dispose(): void };

/** 3D sahna. Ko‘rinishga yaqinlashganda yuklanadi, uzoqlashsa xotiradan bo‘shatiladi: telefon qizib ketmasin. */
export function Stage({ mode, p, drive, index = 0, drag, shadow, at, alt, style, className }: { mode: Mode; p?: number; drive?: { current: ((p: number) => void) | null }; index?: number; drag?: boolean; shadow?: number; at?: number; alt?: string; style?: CSSProperties; className?: string }) {
  const box = useRef<HTMLDivElement>(null), h = useRef<Handle | null>(null), last = useRef(p ?? 0), ix = useRef(index);
  const [live, setLive] = useState(false);
  useEffect(() => {
    const el = box.current!; let gone = false, near = false, cv: HTMLCanvasElement | null = null;
    const stop = () => { h.current?.dispose(); h.current = null; cv?.remove(); cv = null; setLive(false); };
    const start = async () => {
      const lib = await import('./scene.js').catch(() => null);
      if (!lib || gone || !near || h.current) return;
      cv = document.createElement('canvas'); cv.className = 'cv'; cv.setAttribute('aria-hidden', 'true'); el.append(cv);
      h.current = lib.mount(cv, mode, { index: ix.current, drag, shadow, at: at ?? 0 }) as Handle | null;
      if (!h.current) { cv.remove(); cv = null; return; }
      h.current.progress(last.current); setLive(true);
    };
    const io = new IntersectionObserver((e) => { near = e[e.length - 1].isIntersecting; near ? start() : stop(); }, { rootMargin: '70% 0px' });
    io.observe(el);
    if (drive) drive.current = (v) => { last.current = v; h.current?.progress(v); };
    return () => { gone = true; io.disconnect(); stop(); if (drive) drive.current = null; };
  }, [mode]);
  useEffect(() => { if (p !== undefined) { last.current = p; h.current?.progress(p); } }, [p]);
  useEffect(() => { ix.current = index; h.current?.set(index); }, [index]);
  return <div ref={box} className={'stage3 ' + (className ?? '')} style={style} role={alt ? 'img' : undefined} aria-label={alt}>{!live && <picture>{mode === 'hero' && <source media="(max-aspect-ratio: 23/20)" srcSet={`${import.meta.env.BASE_URL}3d/hero-tik.webp`} />}<img src={`${import.meta.env.BASE_URL}3d/${mode}.webp`} alt="" /></picture>}</div>;
}

const jobs = new Set<() => void>(); let raf = 0;
const run = () => { raf = 0; jobs.forEach((f) => f()); };
const ask = () => { if (!raf) raf = requestAnimationFrame(run); };
if (typeof window !== 'undefined') { addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); }

/** Skroll bilan boshqariladigan bo‘lim: ekranda qotib turadi, `on` ga 0…1 oralig‘ida yo‘l foizi keladi. */
export function usePin(on: (p: number) => void) {
  const ref = useRef<HTMLElement>(null), cb = useRef(on); cb.current = on;
  useEffect(() => {
    let was = -1;
    const f = () => { const e = ref.current; if (!e) return; const r = e.getBoundingClientRect(), room = r.height - innerHeight; const p = Math.min(1, Math.max(0, room > 40 ? -r.top / room : (innerHeight - r.top) / (innerHeight + r.height))); if (p !== was) { was = p; cb.current(p); } };
    jobs.add(f); f(); return () => { jobs.delete(f); };
  }, []);
  const go = (p: number) => { const e = ref.current; if (!e) return; const y = e.getBoundingClientRect().top + scrollY; scrollTo({ top: y + p * (e.offsetHeight - innerHeight), behavior: calm() ? 'auto' : 'smooth' }); };
  return { ref, go };
}
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Ko‘ringanda bir marta o‘ynaydigan kirish. Boshlang‘ich holat faqat animatsiya ichida: JS ishlamasa ham hammasi ko‘rinadi. */
export function useEnter(kind: 'rise' | 'card' | 'soft' = 'rise', delay = 0) {
  const ref = useRef<any>(null);
  useEffect(() => {
    const e = ref.current as HTMLElement; if (!e || calm()) return;
    const K = { rise: [{ clipPath: 'inset(0 0 100% 0)', transform: 'translateY(46px)' }, { clipPath: 'inset(-10% -10% -20% -10%)', transform: 'none' }], soft: [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], card: [{ opacity: 0, transform: 'perspective(1200px) translateY(90px) rotateX(-28deg) rotateY(-10deg)' }, { opacity: 1, transform: 'perspective(1200px)' }] };
    const a = e.animate(K[kind] as Keyframe[], { duration: 900, delay, easing: 'cubic-bezier(.16,.9,.24,1)', fill: 'both' }); a.pause(); a.onfinish = () => a.cancel();
    const io = new IntersectionObserver((x) => { if (x.some((q) => q.isIntersecting)) { io.disconnect(); a.play(); } }, { rootMargin: '0px 0px -8% 0px' }); io.observe(e.parentElement!);
    return () => { io.disconnect(); a.cancel(); };
  }, []);
  return ref;
}
