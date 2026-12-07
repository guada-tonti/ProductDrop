import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/ProductDrop/' : '/',
  plugins: [react()],
  server: {
    port: 3090,
  },
  preview: {
    port: 4090,
  },
}));

