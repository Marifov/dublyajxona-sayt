// Har manzil uchun index.html: server (FastAPI StaticFiles) /login/ kabi manzillarni papkadan o‘qiydi.
import { cpSync, mkdirSync } from 'node:fs';
for (const p of ['login', 'videolar', 'yangi', 'project', 'pricing', 'account', 'forgot', 'reset', 'verify', 'ish', 'admin', 'setup', '404']) { mkdirSync(`dist/${p}`, { recursive: true }); cpSync('dist/index.html', `dist/${p}/index.html`); }
cpSync('dist/index.html', 'dist/404.html');
