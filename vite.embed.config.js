import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteAliases } from './vite.alias.js';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

const VENDOR_EXTERNALS = [
  'react',
  'react-dom',
  'react-dom/client',
  'react/jsx-runtime',
  'zustand',
  'zustand/vanilla',
  'axios',
];

const VENDOR_GLOBALS = {
  react: 'BgAmendVendor.React',
  'react-dom': 'BgAmendVendor.ReactDOM',
  'react-dom/client': 'BgAmendVendor.ReactDOMClient',
  'react/jsx-runtime': 'BgAmendVendor.ReactJsxRuntime',
  zustand: 'BgAmendVendor.Zustand',
  'zustand/vanilla': 'BgAmendVendor.ZustandVanilla',
  axios: 'BgAmendVendor.Axios',
};

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: viteAliases,
  },
  define: {
    __EMBED_BUILD__: JSON.stringify(true),
    __APP_VERSION__: JSON.stringify(pkg.version),
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
  build: {
    outDir: 'dist-embed',
    emptyOutDir: false,
    cssCodeSplit: false,
    sourcemap: false,
    lib: {
      entry: 'src/embed.jsx',
      name: 'BgAmendApp',
      formats: ['iife'],
      fileName: () => 'bg-amend-app.js',
    },
    rollupOptions: {
      external: VENDOR_EXTERNALS,
      output: {
        globals: VENDOR_GLOBALS,
        exports: 'default',
        assetFileNames: (assetInfo) => {
          if (assetInfo.name && assetInfo.name.endsWith('.css')) {
            return 'bg-amend-app.css';
          }
          return '[name][extname]';
        },
      },
    },
  },
});
