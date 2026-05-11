import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
const rootDir = path.dirname(fileURLToPath(import.meta.url));
const clientHtmlEntry = path.resolve(rootDir, 'index.html');
function virtualClientHtml() {
    return {
        name: 'linkbox-client-html-entry',
        enforce: 'pre',
        resolveId(id) {
            if (id === clientHtmlEntry) {
                return id;
            }
            return null;
        },
        load(id) {
            if (id === clientHtmlEntry) {
                return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Linkbox</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/client/main.tsx"></script>
  </body>
</html>
`;
            }
            return null;
        }
    };
}
export default defineConfig({
    plugins: [virtualClientHtml(), react()],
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
            input: clientHtmlEntry,
            output: {
                entryFileNames: 'assets/main.js',
                chunkFileNames: 'assets/[name].js',
                assetFileNames: 'assets/[name][extname]'
            }
        }
    }
});
