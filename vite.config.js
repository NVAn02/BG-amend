import { readFileSync } from 'node:fs';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { viteAliases } from './vite.alias.js';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const proxyTarget = env.VITE_BPM_PROXY_TARGET || 'http://localhost:8080';
  const proxyHeaders = {};

  if (env.VITE_BPM_BASIC_AUTH) {
    proxyHeaders.Authorization = `Basic ${env.VITE_BPM_BASIC_AUTH}`;
  }

  return {
    plugins: [react()],
    resolve: {
      alias: viteAliases,
    },
    define: {
      __EMBED_BUILD__: JSON.stringify(false),
      __APP_VERSION__: JSON.stringify(pkg.version),
    },
    server: {
      port: 3000,
      proxy: {
        '/bas': {
          target: proxyTarget,
          changeOrigin: true,
          secure: false,
          headers: proxyHeaders,
        },
      },
    },
    build: {
      outDir: `dist/v${pkg.version}`,
      emptyOutDir: true,
    },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: './src/test/setup.js',
      include: ['src/**/*.test.{js,jsx}'],
    },
  };
});
