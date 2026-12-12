/**
 * Cấu hình nhãn hiển thị và danh mục trạng thái cho GeneralInfoBar.
 */

export const GENERAL_INFO_LABELS = Object.freeze({
  sectionTitle: 'Thông tin chung',
  createdAt: 'Ngày tạo',
  bpmId: 'Mã hồ sơ BPM',
  branchCode: 'Chi nhánh',
  cifNo: 'Số CIF',
  branchConsultStatus: 'Tư vấn ĐVKD',
  hqConsultStatus: 'Tư vấn Hội sở',
  seniorHqStatus: 'Phê duyệt cấp cao HS',
  requestTypes: 'Loại yêu cầu tu chỉnh',
  emptyValue: '—',
});

export const CONSULT_STATUS_MAP = Object.freeze({
  NOT_REQUIRED: Object.freeze({ label: 'Không yêu cầu', tone: 'neutral' }),
  PENDING: Object.freeze({ label: 'Chờ ý kiến', tone: 'warning' }),
  IN_PROGRESS: Object.freeze({ label: 'Đang tư vấn', tone: 'info' }),
  APPROVED: Object.freeze({ label: 'Đồng ý', tone: 'success' }),
  REJECTED: Object.freeze({ label: 'Từ chối', tone: 'danger' }),
});

export const SENIOR_HQ_STATUS_MAP = Object.freeze({
  NOT_REQUIRED: Object.freeze({ label: 'Không trình cấp cao', tone: 'neutral' }),
  PENDING: Object.freeze({ label: 'Chờ phê duyệt', tone: 'warning' }),
  APPROVED: Object.freeze({ label: 'Đã phê duyệt', tone: 'success' }),
  REJECTED: Object.freeze({ label: 'Không phê duyệt', tone: 'danger' }),
});

export const REQUEST_TYPE_LABELS = Object.freeze({
  EXTEND_EXPIRY: 'Gia hạn hiệu lực',
  INCREASE_AMOUNT: 'Tăng số tiền bảo lãnh',
  DECREASE_AMOUNT: 'Giảm số tiền bảo lãnh',
  CHANGE_BENEFICIARY: 'Thay đổi bên nhận bảo lãnh',
  OTHER: 'Tu chỉnh điều khoản khác',
});
