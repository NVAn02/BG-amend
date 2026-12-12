import {
  CONSULT_STATUS_MAP,
  GENERAL_INFO_LABELS,
  REQUEST_TYPE_LABELS,
  SENIOR_HQ_STATUS_MAP,
} from '@/constants/general-info.config.js';
import { resolveUserIdentity } from '@/context/bpm-context.schema.js';

const resolveStatus = (statusMap, rawCode) => {
  if (!rawCode || typeof rawCode !== 'string') {
    return { label: GENERAL_INFO_LABELS.emptyValue, tone: 'neutral' };
  }
  const normalized = rawCode.trim().toUpperCase();
  return statusMap[normalized] || { label: rawCode, tone: 'neutral' };
};

/**
 * Chuẩn hóa dữ liệu hiển thị cho GeneralInfoBar từ BPM context.
 *
 * @param {Readonly<Record<string, unknown>> | null | undefined} context
 * @returns {{
 *   createdAt: string,
 *   bpmId: string,
 *   branchCode: string,
 *   cifNo: string,
 *   branchConsult: { label: string, tone: string },
 *   hqConsult: { label: string, tone: string },
 *   seniorHq: { label: string, tone: string },
 *   requestTypes: string[],
 *   userDisplay: string,
 *   envLabel: string
 * }}
 */
export const resolveGeneralInfo = (context) => {
  const amend = context?.amend || {};
  const processInfo = context?.process || {};
  const identity = resolveUserIdentity(context);
  const empty = GENERAL_INFO_LABELS.emptyValue;

  const rawRequestTypes = Array.isArray(amend.requestTypes) ? amend.requestTypes : [];
  const requestTypes = rawRequestTypes
    .filter((item) => typeof item === 'string' && item.trim() !== '')
    .map((code) => REQUEST_TYPE_LABELS[code] || code);

  const userDisplay = identity.fullName
    ? identity.userId
      ? `${identity.fullName} (${identity.userId})`
      : identity.fullName
    : identity.userId || empty;

  return {
    createdAt: amend.createdAt || empty,
    bpmId: amend.bpmId || processInfo.businessId || processInfo.processInstanceId || empty,
    branchCode: amend.branchCode || identity.branchCode || empty,
    cifNo: amend.cifNo || empty,
    branchConsult: resolveStatus(CONSULT_STATUS_MAP, amend.branchConsultStatus),
    hqConsult: resolveStatus(CONSULT_STATUS_MAP, amend.hqConsultStatus),
    seniorHq: resolveStatus(SENIOR_HQ_STATUS_MAP, amend.seniorHqStatus),
    requestTypes,
    userDisplay,
    envLabel: context?.env || 'dev',
  };
};
