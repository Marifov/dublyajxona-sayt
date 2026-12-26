import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// Ishlab chiqish paytida so‘rovlar yangi nusxaning serveriga (8001) ketadi, asl dasturga (8000) emas.
export default defineConfig({ plugins: [react()], build: { assetsDir: 'fayllar', chunkSizeWarningLimit: 700 }, server: { proxy: { '/api': 'http://127.0.0.1:8001' } } });
