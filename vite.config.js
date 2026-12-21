import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import grokHandler from './api/grok.js';
import playwrightHandler from './api/playwright.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function localServerlessProxyPlugin() {
  return {
    name: 'ai-testpilot-serverless-proxy',
    configureServer(server) {
      // Load private server-only env vars into process.env for local serverless middleware only.
      // Vite NEVER exposes non-VITE_ variables to client code.
      const env = loadEnv('development', __dirname, '');
      for (const [key, value] of Object.entries(env)) {
        if (!key.startsWith('VITE_') && process.env[key] === undefined) {
          process.env[key] = value;
        }
      }

      server.middlewares.use('/api/grok', async (req, res, next) => {
        try {
          await grokHandler(req, res);
        } catch (err) {
          next(err);
        }
      });

      server.middlewares.use('/api/playwright', async (req, res, next) => {
        try {
          await playwrightHandler(req, res);
        } catch (err) {
          next(err);
        }
      });
    },
  };
}

export default defineConfig({
  root: path.resolve(__dirname, 'frontend'),
  publicDir: path.resolve(__dirname, 'public'),
  envDir: __dirname,
  plugins: [react(), localServerlessProxyPlugin()],
  build: {
    outDir: path.resolve(__dirname, 'dist'),
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          charts: ['recharts'],
          pdf: ['jspdf', 'jspdf-autotable'],
        },
      },
    },
  },
  server: {
    port: 5173,
    open: false,
  },
});
