/**
 * Logger nội bộ theo cấp độ (DEBUG < INFO < WARN < ERROR < SILENT).
 * App không bridge log ra host; mọi lỗi được ghi nhận qua logger này.
 */

const LOG_LEVEL_WEIGHT = Object.freeze({
  DEBUG: 10,
  INFO: 20,
  WARN: 30,
  ERROR: 40,
  SILENT: 99,
});

const PREFIX = '[BgAmendApp]';

let currentLevel = 'WARN';

/**
 * Cập nhật mức log hiện tại.
 *
 * @param {string} level
 * @returns {void}
 */
export const setLogLevel = (level) => {
  const normalized = typeof level === 'string' ? level.toUpperCase() : '';
  if (Object.prototype.hasOwnProperty.call(LOG_LEVEL_WEIGHT, normalized)) {
    currentLevel = normalized;
  }
};

/**
 * Lấy mức log hiện tại.
 *
 * @returns {string}
 */
export const getLogLevel = () => currentLevel;

const shouldLog = (level) => LOG_LEVEL_WEIGHT[level] >= LOG_LEVEL_WEIGHT[currentLevel];

/**
 * Internal logger API.
 */
export const logger = Object.freeze({
  /**
   * @param {string} message
   * @param {...unknown} args
   */
  debug: (message, ...args) => {
    if (shouldLog('DEBUG')) {
      console.debug(PREFIX, message, ...args);
    }
  },
  /**
   * @param {string} message
   * @param {...unknown} args
   */
  info: (message, ...args) => {
    if (shouldLog('INFO')) {
      console.info(PREFIX, message, ...args);
    }
  },
  /**
   * @param {string} message
   * @param {...unknown} args
   */
  warn: (message, ...args) => {
    if (shouldLog('WARN')) {
      console.warn(PREFIX, message, ...args);
    }
  },
  /**
   * @param {string} message
   * @param {...unknown} args
   */
  error: (message, ...args) => {
    if (shouldLog('ERROR')) {
      console.error(PREFIX, message, ...args);
    }
  },
});

/**
 * Tạo logger theo scope cụ thể (ví dụ `createLogger('BpmContext')`).
 *
 * @param {string} [scope]
 * @returns {typeof logger}
 */
export const createLogger = (scope) => {
  const tag = scope ? `[${scope}]` : '';
  const format = (message) => (tag ? `${tag} ${message}` : message);

  return Object.freeze({
    debug: (message, ...args) => logger.debug(format(message), ...args),
    info: (message, ...args) => logger.info(format(message), ...args),
    warn: (message, ...args) => logger.warn(format(message), ...args),
    error: (message, ...args) => logger.error(format(message), ...args),
  });
};
