import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
const rootDir = path.dirname(fileURLToPath(import.meta.url));
export default defineConfig({
    plugins: [react()],
    root: rootDir,
    publicDir: false,
    server: {
        middlewareMode: false,
        proxy: {
            '/api': 'http://localhost:3000'
        }
    },
    build: {
        outDir: 'dist/client',
        emptyOutDir: true,
        rollupOptions: {
            input: path.resolve(rootDir, 'src/client/main.tsx'),
            output: {
                entryFileNames: 'assets/main.js',
                chunkFileNames: 'assets/[name].js',
                assetFileNames: 'assets/[name][extname]'
            }
        }
    }
});
