import { createLocalContext } from './local-context.js';
import { isEmbedEnv } from '@/config/env.js';

/**
 * Context factory — THE single decision point for "where does the BPM
 * context come from", per build environment (only TWO exist):
 *
 *   ┌─ EMBED build (vite.embed.config.js)
 *   │    context MUST be bound by the parent (onLoad.js):
 *   │      window.BgAmendApp.mount(el, { context })
 *   │    Missing context → fail fast (a silent dev fallback in production
 *   │    would call services with fake credentials — worse than crashing).
 *   │
 *   └─ LOCAL build (vite.config.js, `npm run dev`)
 *        no parent exists → self-build a fixture context from build-time
 *        env (src/context/dev-context.js). Same code path, same store,
 *        same services as embed.
 *
 * Everything downstream (bootstrap, gateway, services) only ever sees a
 * normalized context in the store — they never ask which mode they run in.
 */

/** @returns {boolean} Whether this bundle is the BPM embed (IIFE) build. */
export const isEmbedBuild = () => isEmbedEnv();

/**
 * Resolve the raw (unvalidated) BPM context for this mount.
 *
 * @param {object} [options] - mountApp options.
 * @param {object} [options.context] - Context bound by the host (embed mode).
 * @returns {object} raw context — still needs normalizeBpmContext().
 * @throws {TypeError} in embed builds when the host provided no context.
 */
export const resolveBpmContext = (options = {}) => {
  // 1. Explicit binding — embed (and any caller that knows better).
  if (options.context) {
    return options.context;
  }

  // 2. Embed bundle without a bound context = host integration bug.
  if (isEmbedBuild()) {
    throw new TypeError(
      'mountApp(element, { context }): "context" is required in embed mode — ' +
        'the BPM parent (onLoad.js) must bind the BPM context.'
    );
  }

  // 3. Dev standalone: self-build the fixture context.
  return createLocalContext();
};
