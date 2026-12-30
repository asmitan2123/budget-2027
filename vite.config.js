// Vite turns these files into a normal website in /dist.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import offlinePlugin from './offline-plugin.js';

export default defineConfig({
  plugins: [react(), offlinePlugin()],
  base: './',
  publicDir: false,
});
