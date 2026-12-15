import { Button } from 'antd';

import UploadOutlined from '@ant-design/icons/es/icons/UploadOutlined';
import FileSearchOutlined from '@ant-design/icons/es/icons/FileSearchOutlined';
import EyeOutlined from '@ant-design/icons/es/icons/EyeOutlined';
import EditOutlined from '@ant-design/icons/es/icons/EditOutlined';
import SyncOutlined from '@ant-design/icons/es/icons/SyncOutlined';

const getActionIcon = (action) => {
    switch (action) {
        case 'upload-pdf':
        case 'upload-other':
            return <UploadOutlined />;

        case 'generate':
        case 'ocr-gdn':
        case 'ocr-txtv':
            return <FileSearchOutlined />;

        case 'view-ocr-gdn':
        case 'view-ocr-txtv':
            return <EyeOutlined />;

        case 'apply-ocr-gdn':
        case 'apply-ocr-txtv':
            return <EditOutlined />;

        case 'refresh':
            return <SyncOutlined />;

        default:
            return null;
    }
};

/**
 * Nút thao tác trên từng dòng tài liệu đính kèm
 * (Tải lên, Tạo hồ sơ, OCR, xem OCR, áp dụng OCR, làm mới...).
 *
 * @param {object} props
 * @param {'upload' | 'upload-pdf' | 'upload-other' | 'generate' | 'ocr-gdn' | 'view-ocr-gdn' | 'apply-ocr-gdn' | 'ocr-txtv' | 'view-ocr-txtv' | 'apply-ocr-txtv' | 'refresh'} props.action
 * @param {string} props.label
 * @param {() => void} [props.onClick]
 * @param {string} [props.className]
 * @param {boolean} [props.disabled]
 * @param {boolean} [props.loading]
 * @returns {JSX.Element}
 */
export const ActionButton = ({
                                 action,
                                 label,
                                 onClick,
                                 className = '',
                                 disabled = false,
                                 loading = false,
                             }) => (
    <Button
        type="default"
        icon={getActionIcon(action)}
        onClick={onClick}
        disabled={disabled}
        loading={loading}
        className={`inline-flex items-center rounded-xl border-gray-300 text-sm font-medium text-gray-700 shadow-sm hover:border-gray-400 hover:text-gray-800 ${className}`.trim()}
    >
        {label}
    </Button>
);