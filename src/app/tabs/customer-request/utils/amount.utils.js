/**

 * Parse a formatted amount ("1,000.5") into a number. Empty/invalid → 0.

 * @param {string|number|undefined} value

 * @returns {number}

 */

export const parseAmount = (value) => {

    const n = Number(String(value ?? '').replace(/,/g, ''));

    return Number.isFinite(n) ? n : 0;

};

/**

 * Format a number with thousand separators, e.g. 10000 → "10,000".

 * @param {number} value

 * @returns {string}

 */

export const formatAmount = (value) =>

    new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(value);