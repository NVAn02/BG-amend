/**

 * Danh mục lựa chọn cho trường Loại đề nghị.

 */

export const OVERVIEW_REQUEST_TYPE_OPTIONS = Object.freeze([
    { value: 'PHBG', label: 'Phát hành' },
]);

/**

 * Cấu hình danh sách trường của khối Thông tin chính trong tab Tổng quan.

 */

export const GENERAL_INFO_FIELDS = Object.freeze([

    {

        key: 'cifNo',

        label: 'CIF khách hàng đề nghị',

        type: 'text',

        required: true,

        copyable: true,

        editable: false,

    },

    {

        key: 'cifName',

        label: 'Tên khách hàng',

        type: 'text',

        editable: false,

    },

    {

        key: 'cifAddr',

        label: 'Địa chỉ',

        type: 'text',

        colSpan: 2,

        editable: false,

    },

    {

        key: 'cifSmnm',

        label: 'Đối tượng khách hàng',

        type: 'text',

        editable: false,

    },

    {

        key: 'cifContName',

        label: 'Tên liên hệ của khách hàng',

        type: 'text',

        editable: true,

        placeholder: 'Nhập tên liên hệ',

    },

    {

        key: 'chanNm',

        label: 'Kênh gửi đề nghị',

        type: 'text',

        editable: false,

    },

    {

        key: 'trxStatNm',

        label: 'Trạng thái giao dịch',

        type: 'text',

        editable: false,

    },

    {

        key: 'trxTypeNm',

        label: 'Loại giao dịch',

        type: 'text',

        editable: false,

    },

    {

        key: 'reqType',
        objectValue: true,

        label: 'Loại đề nghị',

        type: 'select',

        editable: true,

        options: OVERVIEW_REQUEST_TYPE_OPTIONS,

    },

    {

        key: 'lmtTypeNm',

        label: 'Phương thức bảo lãnh',

        type: 'text',

        editable: false,

        spacerAfter: true,

    },

    {

        key: 'efastId',

        label: 'Số giao dịch eFAST',

        type: 'text',

        editable: false,

    },

    {

        key: 'ecId',

        label: 'Số giao dịch EC',

        type: 'text',

        editable: false,

    },

    {

        key: 'egpId',

        label: 'Số đề nghị phát hành eGP',

        type: 'text',

        editable: false,

    },

    {

        key: 'rltBpmId',

        label: 'Số giao dịch BPM liên quan',

        type: 'text',

        editable: false,

    },

    {

        key: 'bgNo',

        label: 'Số BG',

        type: 'text',

        editable: false,

    },

    {

        key: 'relatedBgNo',

        label: 'Số BG liên quan',

        type: 'text',

        editable: false,

    },

    {

        key: 'originalBgNo',

        label: 'Số BG gốc',

        type: 'text',

        editable: false,

    },

    {

        key: 'deptGrpCif',

        label: 'Tình trạng nhóm nợ bên đề nghị',

        type: 'text',

        editable: false,

    },

]);