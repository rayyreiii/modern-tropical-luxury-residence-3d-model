import { existsSync, readdirSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
/** Stills present in public/renders; the gallery lists only these. */
const stills = existsSync('public/renders') ? readdirSync('public/renders').filter((f) => f.endsWith('-s.webp')).map((f) => f.slice(0, -7)) : [];
export default defineConfig({ base: './', define: { __STILLS__: JSON.stringify(stills) }, plugins: [react()], build: { chunkSizeWarningLimit: 1600, assetsInlineLimit: 0, modulePreload: { polyfill: false } } });
