import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { viteAliases } from './vite.alias.js';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

export default defineConfig({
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
    emptyOutDir: true,
    sourcemap: false,
    lib: {
      entry: 'src/vendor.js',
      name: 'BgAmendVendor',
      formats: ['iife'],
      fileName: () => 'bg-amend-vendor.js',
    },
  },
});
