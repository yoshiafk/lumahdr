import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const wsTarget = process.env.VITE_LUMAHDR_TARGET || 'ws://127.0.0.1:8090';

export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/ws': {
        target: wsTarget,
        ws: true,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/ws/, ''),
      },
    },
  },
  build: {
    outDir: '../www',
    emptyOutDir: true,
    target: 'es2022',
    assetsInlineLimit: 4096,
    rollupOptions: {
      output: {
        // Emit only .js and .css extensions so Qt FileServer MIME map serves every file.
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
});
