import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // ffmpeg.wasm spawns its own worker via new URL(..., import.meta.url); pre-bundling breaks that.
  optimizeDeps: {
    exclude: ['@ffmpeg/ffmpeg', '@ffmpeg/util'],
    // Pre-bundle up front so late discovery never creates a second copy of React.
    include: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime', 'react/jsx-dev-runtime', 'zustand', 'lucide-react'],
  },
  worker: { format: 'es' },
});
