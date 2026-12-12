/**
 * Nguồn sự thật duy nhất (single source of truth) cho danh sách tab của AmendScreen.
 * TAB_IDS, VISIBLE_TABS và DEFAULT_TAB được suy ra tự động từ AMEND_TABS.
 */

/**
 * @typedef {Object} AmendTabConfig
 * @property {string} id - Khóa camelCase duy nhất của tab
 * @property {number} step - Số thứ tự bước nghiệp vụ
 * @property {string} label - Nhãn hiển thị tiếng Việt
 * @property {boolean} visible - Bật/tắt hiển thị tab
 */

/** @type {readonly AmendTabConfig[]} */
export const AMEND_TABS = Object.freeze([
  Object.freeze({
    id: 'overview',
    step: 1,
    label: 'Tổng quan',
    visible: true,
  }),
  Object.freeze({
    id: 'customerRequest',
    step: 2,
    label: 'Đề nghị của khách hàng',
    visible: true,
  }),
  Object.freeze({
    id: 'proposalDraft',
    step: 3,
    label: 'Dự thảo Tờ trình đề xuất',
    visible: true,
  }),
  Object.freeze({
    id: 'stakeholderFeedback',
    step: 4,
    label: 'Ý kiến của các bên liên quan',
    visible: true,
  }),
  Object.freeze({
    id: 'notes',
    step: 6,
    label: 'Ghi chú',
    visible: true,
  }),
]);

/** @type {readonly AmendTabConfig[]} */
export const VISIBLE_TABS = Object.freeze(AMEND_TABS.filter((tab) => tab.visible));

/** @type {readonly string[]} */
export const TAB_IDS = Object.freeze(AMEND_TABS.map((tab) => tab.id));

/** @type {string} */
export const DEFAULT_TAB = VISIBLE_TABS[0]?.id ?? AMEND_TABS[0].id;

/**
 * Kiểm tra tabId có hợp lệ và đang hiển thị hay không.
 *
 * @param {unknown} tabId
 * @returns {boolean}
 */
export const isValidTabId = (tabId) =>
  typeof tabId === 'string' && VISIBLE_TABS.some((tab) => tab.id === tabId);

/**
 * Chuẩn hóa tabId từ host/context; nếu giá trị lạ thì fallback về DEFAULT_TAB.
 *
 * @param {unknown} tabId
 * @returns {string}
 */
export const resolveTabId = (tabId) => (isValidTabId(tabId) ? String(tabId) : DEFAULT_TAB);
