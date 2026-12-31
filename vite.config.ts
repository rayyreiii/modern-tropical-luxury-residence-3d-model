import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ base: './', plugins: [react()], build: { chunkSizeWarningLimit: 1600, assetsInlineLimit: 0, modulePreload: { polyfill: false } } });
