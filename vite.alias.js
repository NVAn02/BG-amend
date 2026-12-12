import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Alias map dùng chung cho vite.config.js, vite.embed.config.js, vite.vendor.config.js.
 * Phải đồng bộ 1-1 với jsconfig.json.
 */
export const viteAliases = {
  '@': path.resolve(__dirname, 'src'),
  '@app': path.resolve(__dirname, 'src/app'),
  '@components': path.resolve(__dirname, 'src/components'),
  '@constants': path.resolve(__dirname, 'src/constants'),
  '@context': path.resolve(__dirname, 'src/context'),
  '@config': path.resolve(__dirname, 'src/config'),
  '@services': path.resolve(__dirname, 'src/services'),
  '@store': path.resolve(__dirname, 'src/store'),
  '@hooks': path.resolve(__dirname, 'src/hooks'),
  '@utils': path.resolve(__dirname, 'src/utils'),
};
