import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    tsconfigPaths: true,
    // A helper library ships its own older three.js. Two copies would double the download and break checks between them.
    dedupe: ['three'],
  },
  server: {
    port: 5173,
  },
});
