import { useEffect, useRef, useState, type ReactNode } from 'react';
import { api, SINOV, som, type Plan } from './api';
import { Stage, calm, useEnter, usePin, type Mode } from './stage';
import { A, Logo, useApp, useTitle } from './ui';

type Pack = { name: string; min: number; sum: number };
const DESC = (m: number) => (m <= 20 ? 'Ta’mini ko‘rib olishga.' : m <= 120 ? 'Kursning bir bo‘limiga yetadi.' : 'Butun kanal yoki kursga.');
const HAS = ['Har gapirganga alohida ovoz', 'Matnini o‘zingiz tuzatasiz', 'MP4 va SRT fayl'];

function Rise({ children, className }: { children: ReactNode; className?: string }) { const r = useEnter(); return <h2 ref={r} className={className}>{children}</h2>; }

type StepT = { t: string; d?: string; top?: string; extra?: ReactNode };
/** Ekranda qotib turadigan 3D bo‘lim: skroll sahnani, sahna esa matnni yetaklaydi. */
function Scene({ id, title, mode, cls, steps, edge, stop, long = 4.4, alt, onStep, index, flip }: { id?: string; title: string; mode: Mode; cls: string; steps: StepT[]; edge: number[]; stop: number[]; long?: number; alt: string; onStep?: (i: number) => void; index?: number; flip?: boolean }) {
  const [k, setK] = useState(0), drive = useRef<((p: number) => void) | null>(null), bars = useRef<(HTMLElement | null)[]>([]);
  const put = (p: number) => {
    drive.current?.(p);
    steps.forEach((_, i) => { const b = bars.current[i]; if (b) b.style.transform = `scaleX(${Math.min(1, Math.max(0, (p - edge[i]) / (edge[i + 1] - edge[i]))).toFixed(3)})`; });
    let n = 0; while (n < steps.length - 1 && p >= edge[n + 1]) n++; setK(n);
  };
  const pin = usePin((p) => { if (!calm()) put(p); });
  useEffect(() => { if (calm()) put(stop[0]); }, []);
  useEffect(() => { onStep?.(k); }, [k]);
  return <section id={id} ref={pin.ref} className={`pin ${cls} ${flip ? 'flip' : ''}`} style={{ ['--long' as any]: long }}>
    <div className="hold">
      <Stage mode={mode} drive={drive} index={index} alt={alt} className="pcv" shadow={mode === 'talk' ? 0.5 : undefined} />
      <div className="wrap ptx">
        <h2 className="kick">{title}</h2>
        <div className="steps">
          <div className="stack">{steps.map((s, i) => <div key={i} className={'st ' + (i === k ? 'on' : i < k ? 'up' : 'down')} aria-hidden={i !== k}>{s.top && <p className="who">{s.top}</p>}<h3>{s.t}</h3>{s.d && <p>{s.d}</p>}{s.extra}</div>)}</div>
          <div className="rail">{steps.map((s, i) => <button key={i} type="button" aria-label={`${i + 1}-qadam: ${s.t}`} aria-current={i === k} onClick={() => (calm() ? put(stop[i]) : pin.go(stop[i]))}><span><i ref={(e) => { bars.current[i] = e; }} /></span></button>)}</div>
        </div>
      </div>
    </div>
  </section>;
}

function Card({ i, P }: { i: number; P: Pack }) {
  const r = useEnter('card', i * 110), { me } = useApp();
  return <article ref={r} className={'tier ' + ['oq', 'kok', 'qora'][i % 3]}><h3>{P.name}</h3><p>{DESC(P.min)}</p><div className="sum">{som(P.sum)}<small>{P.min} daqiqa video, daqiqasi {som(P.sum / P.min)}</small></div><ul>{HAS.map((x) => <li key={x}>{x}</li>)}</ul><A to={me ? '/pricing/' : '/login/'} className="btn">Shundan oling</A></article>;
}

export function Landing() {
  const { me, cfg } = useApp(); useTitle('');
  const drive = useRef<((p: number) => void) | null>(null), tx = useRef<HTMLDivElement>(null), h1 = useEnter(), sub = useEnter('soft', 250), cta = useEnter('soft', 380);
  const [open, setOpen] = useState(false), [pack, setPack] = useState(0), [packs, setPacks] = useState<Pack[]>([]);
  const hero = usePin((p) => { if (calm()) return; drive.current?.(p); if (tx.current) tx.current.style.transform = `translateY(${(p * -60).toFixed(1)}px)`; });
  useEffect(() => { api<{ plans: Plan[] }>('/plans').then((d) => setPacks(d.plans.filter((p) => p.tier === 'xomaki').sort((a, b) => a.minutes - b.minutes).slice(0, 6).map((p) => ({ name: p.name, min: p.minutes, sum: p.price })))).catch(() => null); }, []);
  const three = packs.length === 3, free = cfg.free_minutes > 0, start = me ? '/videolar/' : '/login/';
  const word = me ? 'Videolarimga o‘tish' : cfg.waitlist ? 'Navbatga yozilib qo‘ying' : free ? `${cfg.free_minutes} daqiqasi tekin, sinab ko‘ring` : 'Kirib ko‘ring';
  const nav = [['#qanday', 'Qanaqa ishlaydi'], ['#farqi', 'Yoqmasa-chi'], ['#narx', 'Nechpul'], ['#savol', 'Savollar']];
  return <div className="land">{SINOV && <p className="belgi">Sinov sayti</p>}
    <section ref={hero.ref} className="pin sariq heropin" style={{ ['--long' as any]: 1.9 }}><div className="hold">
      <Stage mode="hero" drive={drive} at={calm() ? 9 : 0} alt="Ko‘k choynakdan qora ovoz to‘lqini piyolaga quyilmoqda, piyoladan o‘zbekcha ovoz chiqmoqda" className="hcv" />
      <header className="wrap lhead"><A to="/" className="brand"><Logo />Dublyajxona</A><nav aria-label="Asosiy menyu"><span className="lnk">{nav.map(([h, n]) => <a key={h} href={h}>{n}</a>)}</span><A to={start} className="strong">{me ? 'Videolarim' : 'Kirish'}</A><button type="button" className="burger" aria-expanded={open} aria-label="Menyu" onClick={() => setOpen(!open)}><svg width="22" height="16" viewBox="0 0 22 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d={open ? 'M4 2 L18 14 M18 2 L4 14' : 'M1.5 2 H20.5 M1.5 8 H20.5 M1.5 14 H20.5'} /></svg></button></nav>{open && <div className="drop">{nav.map(([h, n]) => <a key={h} href={h} onClick={() => setOpen(false)}>{n}</a>)}</div>}</header>
      <div ref={tx} className="wrap htx"><h1 ref={h1}>Begonacha quying, o‘zimizcha eshiting</h1><p ref={sub}>Inglizchami, ruschami, tashlayvering. O‘zbekcha gapirtirib qaytaramiz. Yoqmagan gapini o‘zingiz tuzatib qo‘yasiz.</p><div ref={cta}><A to={start} className="btn kok big">{word}</A></div></div>
    </div></section>

    <Scene id="qanday" title="Videoni nima qilamiz o‘zi?" mode="layers" cls="kok" long={4.6} edge={[0, .18, .4, .6, 1]} stop={[.05, .36, .55, .76]} alt="Video uch qatlamga ajraladi: tasvir, ovoz va matn" steps={[
      { t: 'Videoni tashlaysiz', d: 'Darsmi, intervyumi, reklamami, farqi yo‘q. Inglizcha yo ruscha bo‘lsa bo‘ldi.' },
      { t: 'Gapini ajratib olamiz', d: 'Tasviriga tegmaymiz. Kim qachon gapirganini bittalab yozib chiqamiz.' },
      { t: 'O‘zimizchaga o‘giramiz', d: 'Har gap o‘z vaqtida turadi. Yoqmasa, o‘zingiz to‘g‘rilab qo‘yasiz.' },
      { t: 'Yangi ovoz ulaymiz', d: 'Domlaga bitta ovoz, o‘quvchiga boshqasi. Bo‘ldi, video tayyor.' }]} />

    <Scene title="Ikki kishi gapirsa, ovozi ham ikki xil" mode="talk" cls="qora" long={3.8} edge={[0, .333, .667, 1]} stop={[.17, .5, .83]} alt="Ko‘k va sariq piyola bir-biriga ovoz uzatyapti" flip steps={[
      { top: 'Domla', t: 'Mayatnik nega sekinroq tebranadi?', d: 'What makes a pendulum swing slower?' },
      { top: 'O‘quvchi', t: 'Yuki og‘irroq bo‘lsami?', d: 'A heavier weight?' },
      { top: 'Domla', t: 'Yo‘q. Faqat ipi uzunroq bo‘lsa.', d: 'No. Only a longer string.' }]} />

    <Scene id="farqi" title="AI o‘giradi. So‘nggi so‘z sizniki." mode="fix" cls="oqish" long={3.8} edge={[0, .2, .56, 1]} stop={[.05, .36, .9]} alt="Qalam xato so‘zni chizib tashlaydi, o‘rniga to‘g‘ri atama chiqadi" steps={[
      { t: 'Xomakisi shunaqa', d: 'Tushunsa bo‘ladi-yu, fizikada «muddat» deyishmaydi.' },
      { t: 'Yoqmadimi? Ustiga yozasiz', d: 'Gapni bosasiz, o‘zingizga yoqqanini yozasiz. Dastur o‘rganish shart emas.' },
      { t: 'Bo‘ldi, joyiga tushdi', d: 'O‘sha gapning o‘zi qaytadan o‘qiladi. Qolgani joyida turadi.' }]} />

    {three && <Scene id="narx" title="Qancha quyamiz?" mode="pack" cls="sariq" long={3.6} edge={[0, .333, .667, 1]} stop={[.15, .5, .85]} index={pack} onStep={setPack} flip alt="Tanlangan hajm: piyola, choynak yoki lagan osh" steps={packs.map((P) => ({
      t: P.name, d: `${P.min} daqiqa video`, extra: <dl className="mini"><div><dt>Narxi</dt><dd>{som(P.sum)}</dd></div><div><dt>Bir daqiqasi</dt><dd>{som(P.sum / P.min)}</dd></div></dl> }))} />}

    <section id={three ? undefined : 'narx'} className="wrap sec"><Rise>{packs.length ? 'Qaysi birini olasiz?' : 'Narxlarni hozircha o‘zimizdan so‘rang'}</Rise>
      <div className="tiers boshi">{packs.map((P, i) => <Card key={P.name + P.min} i={i} P={P} />)}</div>
      <p className="fine">Pulini Payme yo Clickdan to‘laysiz. Oyma-oy to‘lov yo‘q. {cfg.waitlist ? 'Tekin sinovni hozircha navbat bilan ochyapmiz, tekin videoda kichkina Dublyajxona belgisi turadi.' : free ? `Tekin ${cfg.free_minutes} daqiqa bir marta beriladi, videoda kichkina Dublyajxona belgisi turadi.` : ''}</p>
    </section>

    <section className="wrap sec"><div className="cta sariq"><div><h2>O‘quv markazingiz bormi? Bitta darsingizni o‘zimizcha eshitib ko‘ring</h2><p>Bitta dars videosini tashlang, o‘zbekchasini o‘zingiz eshitasiz. Yoqsa, butun kursni gaplashamiz.</p><A to={start} className="btn kok big">{me ? 'Videolarimga o‘tish' : 'Yozilib qo‘ying'}</A></div><Stage mode="dam" drag shadow={0.16} alt="Bug‘i ovoz to‘lqini bo‘lib chiqayotgan choynak" className="dcv" /></div></section>

    <section id="savol" className="wrap sec faq"><Rise>Ko‘p so‘rashadi</Rise><div>
      {[['Qaysi tildan o‘girasizlar?', 'Eng zo‘ri inglizcha bilan ruscha. Boshqa tillarni ham tashlab ko‘rsangiz bo‘ladi, lekin natijasini o‘zingiz tekshirib oling.'],
        ['Labi ham o‘zbekcha qimirlaydimi?', 'Yo‘q. Gapi vaqtiga tushadi, lekin tasviri o‘sha-o‘sha qoladi.'],
        ['Birovning videosini tashlasam bo‘ladimi?', 'Egasi ruxsat bergan bo‘lsagina. Tashlashdan oldin haqqingiz borligini tasdiqlaysiz.'],
        ['Tarjimasi yoqmasa-chi?', 'Yoqmagan gapini yozib tuzatasiz, o‘shaning o‘zi qaytadan o‘qiladi.'],
        ...(cfg.keep_days ? [['Videom qancha turadi?', `${cfg.keep_days} kun. Keyin o‘chadi, shuning uchun tayyorini yuklab oling.`]] : [])].map(([q, a], i) => <details key={q} open={!i}><summary>{q}</summary><p>{a}</p></details>)}</div></section>
    <footer className="wrap foot"><span>Dublyajxona, 2026</span><div><a href="#narx">Nechpul</a><a href="#savol">Savollar</a><A to={start}>{me ? 'Videolarim' : 'Kirish'}</A></div></footer>
  </div>;
}
