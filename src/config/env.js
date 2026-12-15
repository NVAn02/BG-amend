/**
 * Định nghĩa 2 môi trường build duy nhất: LOCAL và EMBED.
 * __EMBED_BUILD__ được Vite define nạp tại thời điểm build.
 */

/** @type {boolean} */
export const IS_EMBED_BUILD = typeof __EMBED_BUILD__ !== 'undefined' ? Boolean(__EMBED_BUILD__) : false;

/** @type {'EMBED' | 'LOCAL'} */
export const BUILD_MODE = IS_EMBED_BUILD ? 'EMBED' : 'LOCAL';

/** @type {string} */
export const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? String(__APP_VERSION__) : '1.0.0';

/** @returns {boolean} */
export const isEmbedEnv = () => IS_EMBED_BUILD;
