import { describe, expect, it } from 'vitest';
import {
    buildRuleContext,
    resolveCategoryActions,
    resolveCategoryNote,
    resolveCategoryStatus,
    resolveCategoryVisible,
    resolveFileDeletable,
    resolveOverviewAttachments,
} from './overview-attachments.resolve.js';
import { MOCK_CATEGORY_LIST } from '../../mocks/overview.mock.js';

const makeCategory = (cateCd, cateType = 'CUST', cateFiles = []) => ({
    cateId: 1,
    cateCd,
    cateType,
    cateName: cateCd,
    cateOrder: 1,
    cateFiles,
});

const bpmFile = { fileId: 1, fileName: 'a.pdf', fileServ: 'A497_BPM', ocrStat: 'DONE' };
const bpmDashFile = { fileId: 2, fileName: 'b.pdf', fileServ: 'A497-BPM', ocrStat: 'APPROVED' };
const efastFile = { fileId: 3, fileName: 'c.pdf', fileServ: 'EFAST', ocrStat: 'FILLED' };

describe('overview-attachments.resolve', () => {
    it('ưu tiên trường appMast mới, kể cả null và false, so với trường mock cũ', () => {
        expect(buildRuleContext({
            editFlg: null, editFlag: 'EDIT',
            tfRouteFlag: 'BR', tfRouteFlg: 'HO',
            signTypeFlag: null, signTypeFlg: 'MANUAL',
            amlCheckReq: false, isCheckAML: true,
        })).toMatchObject({
            editFlag: '', tfRouteFlg: 'BR', signTypeFlg: '', isCheckAML: false,
        });
    });
    it.each([
        ['WAITING_OCR', 'Chờ xử lý OCR'],
        ['WAITING_CONFIRM', 'chờ xác nhận OCR'],
        ['CONFIRMED', 'Chờ xác nhận OCR'],
        ['FAILED', 'OCR thất bại'],
        ['APPROVED', 'Đã xác nhận OCR'],
        ['FILLED', 'Đã áp dụng OCR'],
        ['REJECTED', 'Đã từ chối OCR'],
    ])('hiển thị nhãn %s từ file, kết quả OCR hoặc danh mục', (status, label) => {
        const ocrStat = ` ${status.toLowerCase()} `;
        const categories = [
            makeCategory('BGF37', 'CUST', [{ ...bpmFile, ocrStat }]),
            makeCategory('BGF37', 'CUST', [{ ...bpmFile, ocrStat: null, cateOcrRes: [{ ocrStat }] }]),
            { ...makeCategory('BGF37'), cateStat: ocrStat },
        ];

        for (const category of categories) {
            expect(resolveCategoryStatus(category)).toBe(label);
        }
    });

    it.each(['BGF37', 'BGF38'])('%s: đồng bộ thao tác cho các trạng thái OCR mới', (cateCd) => {
        const maker = { appStat: '01A', chanId: 'A497_BPM', step: 'MAKER' };
        const view = { ...maker, step: 'VIEW' };
        const suffix = cateCd === 'BGF38' ? 'txtv' : 'gdn';

        for (const ocrStat of ['WAITING_CONFIRM', 'CONFIRMED', 'FAILED', 'REJECTED']) {
            const category = makeCategory(cateCd, 'CUST', [{ ...bpmFile, ocrStat }]);
            const expected = ['FAILED', 'REJECTED'].includes(ocrStat)
                ? [`ocr-${suffix}`]
                : [`view-ocr-${suffix}`, 'refresh'];

            expect(resolveCategoryActions(category, maker).map((action) => action.action)).toEqual(expected);
            expect(resolveCategoryActions(category, view)).toEqual([]);
        }
    });

    it('01A / Quầy / MAKER: BGF37 hiện nút OCR theo từng trạng thái ocrStat và ẩn Tải lên khi có file', () => {
        const appMast = { appStat: '01A', chanId: 'A497_BPM', step: 'MAKER' };

        // chưa có file -> chỉ hiện Tải lên (ẩn nút OCR)
        expect(resolveCategoryActions(makeCategory('BGF37', 'CUST', []), appMast).map((a) => a.action))
            .toEqual(['upload-pdf']);
        expect(resolveCategoryStatus(makeCategory('BGF37', 'CUST', []))).toBe('');

        // null + đã có file -> chỉ OCR (ẩn Tải lên)
        const nullFile = { ...bpmFile, ocrStat: null };
        expect(resolveCategoryActions(makeCategory('BGF37', 'CUST', [nullFile]), appMast).map((a) => a.action))
            .toEqual(['ocr-gdn']);
        expect(resolveCategoryStatus(makeCategory('BGF37', 'CUST', [nullFile]))).toBe('');

        // Waiting_ocr -> refresh + 'Chờ xử lý OCR'
        const waitingFile = { ...bpmFile, ocrStat: 'Waiting_ocr' };
        expect(resolveCategoryActions(makeCategory('BGF37', 'CUST', [waitingFile]), appMast).map((a) => a.action))
            .toEqual(['refresh']);
        expect(resolveCategoryStatus(makeCategory('BGF37', 'CUST', [waitingFile]))).toBe('Chờ xử lý OCR');

        // waiting_confirm -> view-ocr-gdn + refresh + 'chờ xác nhận OCR'
        const waitingConfirmFile = { ...bpmFile, ocrStat: 'waiting_confirm' };
        expect(resolveCategoryActions(makeCategory('BGF37', 'CUST', [waitingConfirmFile]), appMast).map((a) => a.action))
            .toEqual(['view-ocr-gdn', 'refresh']);
        expect(resolveCategoryStatus(makeCategory('BGF37', 'CUST', [waitingConfirmFile]))).toBe('chờ xác nhận OCR');

        // approved -> view-ocr-gdn + apply-ocr-gdn + refresh + 'Đã xác nhận OCR'
        expect(resolveCategoryActions(makeCategory('BGF37', 'CUST', [bpmDashFile]), appMast).map((a) => a.action))
            .toEqual(['view-ocr-gdn', 'apply-ocr-gdn', 'refresh']);
        expect(resolveCategoryStatus(makeCategory('BGF37', 'CUST', [bpmDashFile]))).toBe('Đã xác nhận OCR');

        // filled -> view-ocr-gdn + apply-ocr-gdn + refresh + 'Đã áp dụng OCR'
        expect(resolveCategoryActions(makeCategory('BGF37', 'CUST', [efastFile]), appMast).map((a) => a.action))
            .toEqual(['view-ocr-gdn', 'apply-ocr-gdn', 'refresh']);
        expect(resolveCategoryStatus(makeCategory('BGF37', 'CUST', [efastFile]))).toBe('Đã áp dụng OCR');
    });

    it('01A / Quầy / MAKER: BGF38 hiện nút OCR toàn văn theo từng trạng thái ocrStat', () => {
        const appMast = { appStat: '01A', chanId: 'A497_BPM', step: 'MAKER' };

        expect(resolveCategoryActions(makeCategory('BGF38', 'CUST', []), appMast).map((a) => a.action))
            .toEqual(['upload-pdf']);
        expect(
            resolveCategoryActions(makeCategory('BGF38', 'CUST', [{ ...bpmFile, ocrStat: null }]), appMast)
                .map((a) => a.action),
        ).toEqual(['ocr-txtv']);
        expect(
            resolveCategoryActions(makeCategory('BGF38', 'CUST', [{ ...bpmFile, ocrStat: 'Waiting_ocr' }]), appMast)
                .map((a) => a.action),
        ).toEqual(['refresh']);
        expect(
            resolveCategoryActions(makeCategory('BGF38', 'CUST', [{ ...bpmFile, ocrStat: 'waiting_confirm' }]), appMast)
                .map((a) => a.action),
        ).toEqual(['view-ocr-txtv', 'refresh']);
        expect(
            resolveCategoryActions(makeCategory('BGF38', 'CUST', [bpmDashFile]), appMast)
                .map((a) => a.action),
        ).toEqual(['view-ocr-txtv', 'apply-ocr-txtv', 'refresh']);
    });

    it('resolveFileDeletable: chỉ cho xóa khi fileServ là A497_BPM hoặc A497-BPM đối với mode BPM_FILE_ONLY', () => {
        const appMast = { appStat: '01A', chanId: 'A497_BPM', step: 'MAKER' };
        const cat = makeCategory('BGF37', 'CUST', [bpmFile, bpmDashFile, efastFile]);

        expect(resolveFileDeletable(cat, bpmFile, appMast)).toBe(true);
        expect(resolveFileDeletable(cat, bpmDashFile, appMast)).toBe(true);
        expect(resolveFileDeletable(cat, efastFile, appMast)).toBe(false);
    });

    it('01B / eFAST / MAKER: BGF37 chỉ có Tải lên (ẩn khi có file), BGF38 có note đỏ', () => {
        const appMast = { appStat: '01B', chanId: 'EFAST', step: 'MAKER' };

        expect(resolveCategoryActions(makeCategory('BGF37', 'CUST', []), appMast).map((a) => a.action))
            .toEqual(['upload-pdf']);
        expect(resolveCategoryActions(makeCategory('BGF37', 'CUST', [bpmFile]), appMast))
            .toEqual([]);
        expect(resolveCategoryNote(makeCategory('BGF38', 'CUST', []), appMast))
            .toContain('Mẫu thư bảo lãnh (bản nháp)');
    });

    it('06A / MAKER: kiểm tra điều kiện Tạo hồ sơ của BGF24, BGF25, BGF44, BGF45 và không phụ thuộc editFlag', () => {
        const base = {
            appStat: '06A',
            chanId: 'A497_BPM',
            step: 'MAKER',
            editFlag: 'END', // 06A không check editFlag
            tfRouteFlg: 'BR',
            isCheckAML: false,
            amdType: 'commit',
            amdFlagOthr: [],
        };

        expect(resolveCategoryActions(makeCategory('BGF24', 'BPM'), base)).toEqual([]);
        expect(resolveCategoryActions(makeCategory('BGF25', 'BPM'), base)).toEqual([]);
        expect(resolveCategoryActions(makeCategory('BGF44', 'BPM'), base).map((a) => a.action)).toEqual(['generate']);
        expect(resolveCategoryActions(makeCategory('BGF45', 'BPM'), base).map((a) => a.action)).toEqual(['generate']);

        const internalWithFlag = {
            ...base,
            amdType: 'internal',
            amdFlagOthr: ['SUBIND'],
            tfRouteFlg: 'BR',
            isCheckAML: true,
        };
        expect(resolveCategoryActions(makeCategory('BGF44', 'BPM'), internalWithFlag)).toEqual([]);
        expect(resolveCategoryActions(makeCategory('BGF45', 'BPM'), internalWithFlag).map((a) => a.action)).toEqual(['generate']);
        expect(resolveCategoryActions(makeCategory('BGF25', 'BPM'), internalWithFlag).map((a) => a.action)).toEqual(['generate']);
    });

    it.each([
        { label: '06A', appMast: { appStat: '06A', chanId: 'A497_BPM', step: 'MAKER' } },
        { label: '08 BPM', appMast: { appStat: '08', chanId: 'A497_BPM', step: 'MAKER' } },
        { label: '09 BPM', appMast: { appStat: '09', chanId: 'A497_BPM', step: 'MAKER' } },
        { label: '11 BPM EDIT', appMast: { appStat: '11', chanId: 'A497_BPM', step: 'MAKER', editFlg: 'EDIT' } },
    ])('$label / MAKER: BGF37 và BGF38 ẩn nút Tải lên khi đã có file', ({ appMast }) => {
        const nullFile = { ...bpmFile, ocrStat: null };

        expect(resolveCategoryActions(makeCategory('BGF37', 'CUST', []), appMast).map((a) => a.action))
            .toEqual(['upload-pdf']);
        expect(resolveCategoryActions(makeCategory('BGF37', 'CUST', [nullFile]), appMast).map((a) => a.action))
            .toEqual(['ocr-gdn']);

        expect(resolveCategoryActions(makeCategory('BGF38', 'CUST', []), appMast).map((a) => a.action))
            .toEqual(['upload-pdf']);
        expect(resolveCategoryActions(makeCategory('BGF38', 'CUST', [nullFile]), appMast).map((a) => a.action))
            .toEqual(['ocr-txtv']);
    });

    it('10.1 / CHECKER1: BGF25 và BGF26 phụ thuộc isCheckAML', () => {
        const noAml = { appStat: '10.1', step: 'CHECKER1', isCheckAML: false };
        const withAml = { appStat: '10.1', step: 'CHECKER1', isCheckAML: true };

        expect(resolveCategoryActions(makeCategory('BGF25', 'BPM'), noAml)).toEqual([]);
        expect(resolveCategoryActions(makeCategory('BGF25', 'BPM'), withAml).map((a) => a.action)).toEqual(['generate']);
        expect(resolveCategoryActions(makeCategory('BGF26', 'BPM'), noAml)).toEqual([]);
        expect(resolveCategoryActions(makeCategory('BGF26', 'BPM'), withAml).map((a) => a.action)).toEqual(['upload-pdf']);
    });

    it('15 / MAKER và 15 / SIGN: dùng chung nhóm 15_MAKER_SIGN và xử lý BGF51 theo signTypeFlg', () => {
        for (const step of ['MAKER', 'SIGN']) {
            const manual = { appStat: '15', step, signTypeFlg: 'MANUAL' };
            const esign = { appStat: '15', step, signTypeFlg: 'ESIGN' };
            const cat51 = makeCategory('BGF51', 'BPM', [bpmFile]);

            expect(resolveCategoryActions(cat51, manual).map((a) => a.action)).toEqual(['upload-pdf']);
            expect(resolveFileDeletable(cat51, bpmFile, manual)).toBe(true);

            expect(resolveCategoryActions(cat51, esign)).toEqual([]);
            expect(resolveFileDeletable(cat51, bpmFile, esign)).toBe(false);
        }
    });

    it('VIEW lớn: Xem kết quả OCR chỉ hiện khi ocrStat là APPROVED hoặc FILLED; BGF29 mở Tải lên cho Maker ở 10.1', () => {
        const view101 = { appStat: '10.1', step: 'VIEW', isMaker: true };

        expect(resolveCategoryActions(makeCategory('BGF37', 'CUST', [bpmFile]), view101)).toEqual([]);
        expect(
            resolveCategoryActions(makeCategory('BGF37', 'CUST', [bpmDashFile]), view101).map((a) => a.action),
        ).toEqual(['view-ocr-gdn']);
        expect(
            resolveCategoryActions(makeCategory('BGF38', 'CUST', [efastFile]), view101).map((a) => a.action),
        ).toEqual(['view-ocr-txtv']);

        expect(resolveCategoryActions(makeCategory('BGF29', 'BPM', []), view101).map((a) => a.action)).toEqual(['upload-pdf']);
        expect(resolveFileDeletable(makeCategory('BGF29', 'BPM', [bpmFile]), bpmFile, view101)).toBe(true);
    });

    it('16 / VIEW: ẩn BGF46/47, BGF48 chỉ hiện khi có file, BGF29 có Tải lên nhưng không cho xóa', () => {
        const appMast = { appStat: '16', step: 'VIEW', tfRouteFlg: 'BR', amdType: 'internal' };

        expect(resolveCategoryVisible(makeCategory('BGF46', 'EE', [bpmFile]), appMast)).toBe(false);
        expect(resolveCategoryVisible(makeCategory('BGF47', 'EE', [bpmFile]), appMast)).toBe(false);
        expect(resolveCategoryVisible(makeCategory('BGF48', 'EE', []), appMast)).toBe(false);
        expect(resolveCategoryVisible(makeCategory('BGF48', 'EE', [bpmFile]), appMast)).toBe(true);

        const bgf29 = makeCategory('BGF29', 'BPM', [bpmFile]);
        expect(resolveCategoryActions(bgf29, appMast).map((a) => a.action)).toEqual(['upload-pdf']);
        expect(resolveFileDeletable(bgf29, bpmFile, appMast)).toBe(false);
    });

    it('Fallback khi appMast không khớp nhóm nào: hiện tất cả danh mục ở chế độ chỉ xem', () => {
        const unknown = { appStat: '99', step: 'UNKNOWN' };
        const result = resolveOverviewAttachments(MOCK_CATEGORY_LIST, unknown);

        const total = result.customerRows.length + result.bpmRows.length + result.eeRows.length;
        expect(total).toBe(MOCK_CATEGORY_LIST.length);
        for (const row of [...result.customerRows, ...result.bpmRows, ...result.eeRows]) {
            expect(row.actions).toEqual([]);
            for (const f of row.cateFiles) {
                expect(f.deletable).toBe(false);
            }
        }
    });
});
