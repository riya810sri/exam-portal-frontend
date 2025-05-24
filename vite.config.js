import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import process from 'process';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd());

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 3001,
      headers: {
        'Cache-Control': 'no-cache',
      },
      middlewareMode: false,
      hmr: {
        port: 3001,
      },
      // Add MIME type handling for Firefox
      configure: (middlewares) => {
        middlewares.use((req, res, next) => {
          if (req.url && req.url.includes('.js')) {
            res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          }
          next();
        });
        return middlewares;
      },
    },
    optimizeDeps: {
      force: true,
      // Force re-optimization on dev server restart
      esbuildOptions: {
        target: 'es2020',
      },
    },
    define: {
      'process.env': Object.entries(env).reduce((prev, [key, val]) => {
        prev[key] = JSON.stringify(val);
        return prev;
      }, {}),
    },
  };
});

