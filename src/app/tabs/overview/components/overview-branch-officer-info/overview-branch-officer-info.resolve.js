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
 * Trích xuất thông tin cán bộ quan hệ khách hàng và cán bộ tài trợ thương mại
 * từ BPM context.
 *
 * @param {object | null | undefined} context
 * @returns {Record<string, string>}
 */
export const resolveBranchOfficerInfo = (context) => {
    const amend = context?.amend ?? {};
    const user = context?.user ?? {};
    const bpmData = context?.bpm?.data ?? context?.bpm ?? {};
    const officer = amend.branchOfficerInfo ?? bpmData.branchOfficerInfo ?? {};

    return {
        rmCode: pickFirstValue(officer.rmCode, amend.rmCode, bpmData.rmCode),
        rmName: pickFirstValue(officer.rmName, amend.rmName, bpmData.rmName),
        rmDeptName: pickFirstValue(
            officer.rmDeptName,
            amend.rmDeptName,
            bpmData.rmDeptName,
        ),
        tfOfficerCode: pickFirstValue(
            officer.tfOfficerCode,
            amend.tfOfficerCode,
            bpmData.tfOfficerCode,
            user.userId,
        ),
        tfOfficerName: pickFirstValue(
            officer.tfOfficerName,
            amend.tfOfficerName,
            bpmData.tfOfficerName,
            user.fullName,
        ),
        tfDeptName: pickFirstValue(
            officer.tfDeptName,
            amend.tfDeptName,
            bpmData.tfDeptName,
            user.roomCode,
        ),
        tfPhone: pickFirstValue(
            officer.tfPhone,
            amend.tfPhone,
            bpmData.tfPhone,
        ),
    };
};