/**
 * Chọn giá trị chuỗi/số hợp lệ đầu tiên từ danh sách ứng viên.
 *
 * @param {...unknown} values
 * @returns {string}
 */
const pickFirstValue = (...values) => {
    for (const val of values) {
        if (val !== null && val !== undefined && String(val).trim() !== '') {
            return String(val);
        }
    }
    return '';
};

/**
 * Trích xuất dữ liệu khối Thông tin chính từ BPM context.
 *
 * @param {object | null | undefined} context
 * @returns {Record<string, string>}
 */
export const resolveGeneralInfo = (context) => {
    const amend = context?.amend ?? {};
    const process = context?.process ?? {};
    const bpmData = context?.bpm?.data ?? context?.bpm ?? {};
    const general = amend.generalInfo ?? bpmData.generalInfo ?? {};

    const firstRequestType = Array.isArray(amend.requestTypes)
        ? amend.requestTypes[0]
        : '';

    return {
        cifNo: pickFirstValue(general.cifNo, amend.cifNo, bpmData.cifNo),
        customerName: pickFirstValue(
            general.customerName,
            amend.customerName,
            bpmData.customerName,
        ),
        address: pickFirstValue(general.address, amend.address, bpmData.address),
        customerSegment: pickFirstValue(
            general.customerSegment,
            amend.customerSegment,
            bpmData.customerSegment,
        ),
        contactName: pickFirstValue(
            general.contactName,
            amend.contactName,
            bpmData.contactName,
        ),
        channel: pickFirstValue(
            general.channel,
            amend.channel,
            context?.system?.channelId,
        ),
        transactionStatus: pickFirstValue(
            general.transactionStatus,
            amend.transactionStatus,
            amend.statusLabel,
        ),
        transactionType: pickFirstValue(
            general.transactionType,
            amend.transactionType,
            bpmData.transactionType,
        ),
        requestType: pickFirstValue(
            general.requestType,
            amend.requestType,
            firstRequestType,
        ),
        guaranteeMethod: pickFirstValue(
            general.guaranteeMethod,
            amend.guaranteeMethod,
            bpmData.guaranteeMethod,
        ),
        efastTransNo: pickFirstValue(
            general.efastTransNo,
            amend.efastTransNo,
            bpmData.efastTransNo,
        ),
        ecTransNo: pickFirstValue(
            general.ecTransNo,
            amend.ecTransNo,
            bpmData.ecTransNo,
        ),
        egpRequestNo: pickFirstValue(
            general.egpRequestNo,
            amend.egpRequestNo,
            bpmData.egpRequestNo,
        ),
        relatedBpmTransNo: pickFirstValue(
            general.relatedBpmTransNo,
            amend.relatedBpmTransNo,
            amend.bpmId,
            process.businessId,
        ),
        bgNo: pickFirstValue(general.bgNo, amend.bgNo, bpmData.bgNo),
        relatedBgNo: pickFirstValue(
            general.relatedBgNo,
            amend.relatedBgNo,
            bpmData.relatedBgNo,
        ),
        originalBgNo: pickFirstValue(
            general.originalBgNo,
            amend.originalBgNo,
            bpmData.originalBgNo,
        ),
        debtGroupStatus: pickFirstValue(
            general.debtGroupStatus,
            amend.debtGroupStatus,
            bpmData.debtGroupStatus,
        ),
    };
};