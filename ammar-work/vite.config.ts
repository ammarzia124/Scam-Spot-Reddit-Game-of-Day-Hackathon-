import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  plugins: [react()],
  root: 'src/client',
  build: {
    outDir: resolve(__dirname, 'webroot'),
    emptyOutDir: true,
  },
  resolve: {
    alias: {
      '@shared': resolve(__dirname, 'src/shared'),
    },
  },
  // VITE_MOCK=1 activates mock mode (no Devvit runtime needed for local dev)
  envDir: resolve(__dirname),
});
