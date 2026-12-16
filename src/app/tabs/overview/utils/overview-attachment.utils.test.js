import { describe, expect, it } from 'vitest';
import {
    getAttachmentAccept,
    normalizeAttachmentFileName,
    validateAttachmentFile,
} from './overview-attachment.utils.js';

const makeFile = (name, type, size = 10) => ({ name, type, size });

describe('overview-attachment.utils', () => {
    it('trả accept theo loại nút upload', () => {
        expect(getAttachmentAccept('upload-pdf')).toContain('application/pdf');
        expect(getAttachmentAccept('upload-pdf')).not.toContain('.docx');
        expect(getAttachmentAccept('upload-other')).toContain('.docx');
    });

    it('bỏ dấu tiếng Việt và thay đ/Đ', () => {
        expect(normalizeAttachmentFileName('Đề nghị đổi.pdf')).toBe('De nghi doi.pdf');
    });

    it('validate định dạng, dung lượng và ký tự đặc biệt', () => {
        expect(validateAttachmentFile(makeFile('a.docx', 'application/msword'), 'upload-pdf').valid).toBe(false);
        expect(validateAttachmentFile(makeFile('a.pdf', 'application/pdf', 52428801), 'upload-pdf').valid).toBe(false);
        expect(validateAttachmentFile(makeFile('a-b.pdf', 'application/pdf'), 'upload-pdf').valid).toBe(false);
        expect(validateAttachmentFile(makeFile('Hồ sơ.pdf', 'application/pdf'), 'upload-other')).toEqual({
            valid: true,
            normalizedFileName: 'Ho so.pdf',
        });
    });
});
