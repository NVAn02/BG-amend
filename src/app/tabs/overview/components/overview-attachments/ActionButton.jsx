import { Button } from 'antd';

import UploadOutlined from '@ant-design/icons/es/icons/UploadOutlined';

import FileSearchOutlined from '@ant-design/icons/es/icons/FileSearchOutlined';

import FileTextOutlined from '@ant-design/icons/es/icons/FileTextOutlined';

import ReloadOutlined from '@ant-design/icons/es/icons/ReloadOutlined';

const getActionIcon = (action) => {

    switch (action) {

        case 'upload':

        case 'upload-pdf':

        case 'upload-other':

            return <UploadOutlined />;

        case 'generate':

            return <FileTextOutlined />;

        case 'ocr':

            return <FileSearchOutlined />;

        case 'refresh':

            return <ReloadOutlined />;

        default:

            return null;

    }

};

/**

 * Nút thao tác trên từng dòng tài liệu đính kèm (Tải lên, Tạo hồ sơ, OCR, Trạng thái).

 *

 * @param {object} props

 * @param {'upload' | 'upload-pdf' | 'upload-other' | 'generate' | 'ocr' | 'refresh'} props.action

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