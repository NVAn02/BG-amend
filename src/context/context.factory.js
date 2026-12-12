import { IS_EMBED_BUILD } from '@/config/env.js';
import { createDevContext } from '@/context/dev-context.js';
import { deepMerge, isPlainObject } from '@/utils/validators.js';

/**
 * 1 điểm quyết định cho 2 môi trường:
 * - EMBED build: parent BUỘC phải bind context lúc mount (thiếu -> throw fail-fast).
 * - LOCAL build: tự sinh fixture từ createDevContext(), có thể merge nếu caller truyền context.
 *
 * @param {unknown} [providedContext]
 * @param {{ isEmbed?: boolean }} [options]
 * @returns {Record<string, unknown>}
 */
export const resolveBpmContext = (providedContext, options = {}) => {
  const isEmbed = options.isEmbed !== undefined ? Boolean(options.isEmbed) : IS_EMBED_BUILD;

  if (isEmbed) {
    if (!isPlainObject(providedContext)) {
      throw new Error(
        'BgAmendApp.mount: EMBED build bắt buộc truyền options.context hợp lệ từ BPM Coach.'
      );
    }
    return providedContext;
  }

  const devBase = createDevContext();
  if (isPlainObject(providedContext)) {
    return deepMerge(devBase, providedContext);
  }
  return devBase;
};
