/**
 * Các hàm tiện ích thuần dùng chung cho validate và xử lý dữ liệu bất biến.
 */

/**
 * Kiểm tra giá trị có phải plain object (không phải null, array, Date, Function).
 *
 * @param {unknown} value
 * @returns {boolean}
 */
export const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date);

/**
 * Kiểm tra chuỗi không rỗng sau khi trim.
 *
 * @param {unknown} value
 * @returns {boolean}
 */
export const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;

/**
 * Đóng băng đệ quy object/array (bỏ qua function để giữ nguyên service binding).
 *
 * @template T
 * @param {T} obj
 * @returns {Readonly<T>}
 */
export const deepFreeze = (obj) => {
  if (obj === null || typeof obj !== 'object' || Object.isFrozen(obj)) {
    return obj;
  }

  Object.keys(obj).forEach((key) => {
    const value = obj[key];
    if (value !== null && typeof value === 'object') {
      deepFreeze(value);
    }
  });

  return Object.freeze(obj);
};

/**
 * Merge sâu hai plain object, trả về bản sao mới không mutate đầu vào.
 *
 * @param {Record<string, unknown>} target
 * @param {Record<string, unknown>} source
 * @returns {Record<string, unknown>}
 */
export const deepMerge = (target = {}, source = {}) => {
  const result = { ...target };

  Object.keys(source || {}).forEach((key) => {
    const srcVal = source[key];
    if (srcVal === undefined) {
      return;
    }

    const tgtVal = result[key];
    if (isPlainObject(tgtVal) && isPlainObject(srcVal)) {
      result[key] = deepMerge(tgtVal, srcVal);
    } else if (Array.isArray(srcVal)) {
      result[key] = [...srcVal];
    } else {
      result[key] = srcVal;
    }
  });

  return result;
};
