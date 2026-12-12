import axios from 'axios';
import { getBpmContext } from '@/context/bpm-context.store.js';
import { logger } from '@/utils/logger/index.js';
import { isPlainObject } from '@/utils/validators.js';

const DEFAULT_GATEWAY_PATH = '/gateway';

/**
 * Chuẩn hóa kết quả trả về từ mọi nhánh transport về cùng một envelope BPM:
 * { response: { status, data, ... } }
 *
 * @param {unknown} raw
 * @returns {{ response: Record<string, unknown> }}
 */
const normalizeEnvelope = (raw) => {
  if (isPlainObject(raw) && isPlainObject(raw.response)) {
    return raw;
  }
  return {
    response: {
      status: 'SUCCESS',
      data: raw ?? null,
    },
  };
};

/**
 * Bọc Promise với timeout watchdog TUỲ CHỌN.
 * Chỉ kích hoạt khi timeoutMs > 0; nếu 0 / null / undefined thì chạy không giới hạn.
 *
 * @template T
 * @param {Promise<T>} promise
 * @param {number | null | undefined} timeoutMs
 * @param {string} operation
 * @returns {Promise<T>}
 */
const withOptionalTimeout = (promise, timeoutMs, operation) => {
  if (typeof timeoutMs !== 'number' || !Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    return promise;
  }

  let timerId = null;
  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => {
      reject(new Error(`Service "${operation}" vượt quá thời gian chờ (${timeoutMs}ms)`));
    }, timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timerId) {
      clearTimeout(timerId);
    }
  });
};

/**
 * Nhánh 1 (EMBED): gọi host binding context.services[op]({ params, load, error }).
 *
 * @param {Function} serviceFn
 * @param {Record<string, unknown>} params
 * @param {string} operation
 * @param {number | null} timeoutMs
 * @returns {Promise<{ response: Record<string, unknown> }>}
 */
const invokeHostBinding = (serviceFn, params, operation, timeoutMs) => {
  const execPromise = new Promise((resolve, reject) => {
    let settled = false;
    const settleResolve = (payload) => {
      if (!settled) {
        settled = true;
        resolve(normalizeEnvelope(payload));
      }
    };
    const settleReject = (err) => {
      if (!settled) {
        settled = true;
        reject(err instanceof Error ? err : new Error(String(err || `Lỗi service ${operation}`)));
      }
    };

    try {
      const maybePromise = serviceFn({
        params,
        load: settleResolve,
        error: settleReject,
      });

      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise.then(settleResolve, settleReject);
      }
    } catch (err) {
      settleReject(err);
    }
  });

  return withOptionalTimeout(execPromise, timeoutMs, operation);
};

/**
 * Nhánh 2 & 3 (LOCAL HTTP):
 * - Có endpoint { path, method } với path không rỗng -> REST trực tiếp.
 * - Thiếu hoặc path rỗng -> fallback POST gateway { funcName, body }.
 *
 * @param {Readonly<Record<string, unknown>>} context
 * @param {string} operation
 * @param {Record<string, unknown>} params
 * @returns {Promise<{ response: Record<string, unknown> }>}
 */
const invokeHttpTransport = async (context, operation, params) => {
  const api = context.api || {};
  const baseUrl = typeof api.baseUrl === 'string' ? api.baseUrl : '';
  const timeoutMs = typeof api.timeoutMs === 'number' && api.timeoutMs > 0 ? api.timeoutMs : 0;
  const headers = isPlainObject(api.defaultHeaders) ? { ...api.defaultHeaders } : {};
  const endpoints = isPlainObject(api.endpoints) ? api.endpoints : {};
  const opEndpoint = endpoints[operation];

  const hasDirectEndpoint = opEndpoint && typeof opEndpoint.path === 'string' && opEndpoint.path !== '';

  let requestConfig;
  if (hasDirectEndpoint) {
    const method = (opEndpoint.method || 'POST').toUpperCase();
    const url = `${baseUrl}${opEndpoint.path}`;
    const isQueryMethod = method === 'GET' || method === 'DELETE';

    requestConfig = {
      url,
      method,
      headers,
      ...(timeoutMs > 0 ? { timeout: timeoutMs } : {}),
      ...(isQueryMethod ? { params } : { data: params }),
    };
  } else {
    const gatewayPath =
      endpoints.gateway && typeof endpoints.gateway.path === 'string' && endpoints.gateway.path !== ''
        ? endpoints.gateway.path
        : DEFAULT_GATEWAY_PATH;

    requestConfig = {
      url: `${baseUrl}${gatewayPath}`,
      method: 'POST',
      headers,
      ...(timeoutMs > 0 ? { timeout: timeoutMs } : {}),
      data: {
        funcName: operation,
        body: params,
      },
    };
  }

  const res = await axios.request(requestConfig);
  return normalizeEnvelope(res.data);
};

/**
 * Transport DUY NHẤT cho toàn bộ app (N1).
 * Thứ tự ưu tiên:
 * 1. context.services[operation] (host binding — EMBED luôn thắng)
 * 2. LOCAL + api.endpoints[operation] có path -> REST trực tiếp
 * 3. LOCAL fallback -> POST gateway { funcName, body }
 *
 * @param {string} operation
 * @param {Record<string, unknown>} [params]
 * @returns {Promise<{ response: Record<string, unknown> }>}
 */
export const callService = async (operation, params = {}) => {
  if (typeof operation !== 'string' || !operation.trim()) {
    throw new Error('callService: tên operation không hợp lệ');
  }

  const context = getBpmContext();
  if (!context) {
    throw new Error(`callService("${operation}"): BPM Context chưa được khởi tạo`);
  }

  const hostFn = context.services?.[operation];
  if (typeof hostFn === 'function') {
    logger.debug(`callService[${operation}] -> EMBED host binding`);
    return invokeHostBinding(hostFn, params, operation, context.api?.timeoutMs ?? null);
  }

  logger.debug(`callService[${operation}] -> LOCAL HTTP transport`);
  return invokeHttpTransport(context, operation, params);
};
