/**

 * Danh mục lựa chọn cho trường Loại đề nghị.

 */

export const OVERVIEW_REQUEST_TYPE_OPTIONS = Object.freeze([

    { value: 'Tư vấn', label: 'Tư vấn' },

    { value: 'Phát hành sửa đổi', label: 'Phát hành sửa đổi' },

    { value: 'Giảm trừ một phần', label: 'Giảm trừ một phần' },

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

        key: 'customerName',

        label: 'Tên khách hàng',

        type: 'text',

        editable: false,

    },

    {

        key: 'address',

        label: 'Địa chỉ',

        type: 'text',

        colSpan: 2,

        editable: false,

    },

    {

        key: 'customerSegment',

        label: 'Đối tượng khách hàng',

        type: 'text',

        editable: false,

    },

    {

        key: 'contactName',

        label: 'Tên liên hệ của khách hàng',

        type: 'text',

        editable: true,

        placeholder: 'Nhập tên liên hệ',

    },

    {

        key: 'channel',

        label: 'Kênh gửi đề nghị',

        type: 'text',

        editable: false,

    },

    {

        key: 'transactionStatus',

        label: 'Trạng thái giao dịch',

        type: 'text',

        editable: false,

    },

    {

        key: 'transactionType',

        label: 'Loại giao dịch',

        type: 'text',

        editable: false,

    },

    {

        key: 'requestType',

        label: 'Loại đề nghị',

        type: 'select',

        editable: true,

        options: OVERVIEW_REQUEST_TYPE_OPTIONS,

    },

    {

        key: 'guaranteeMethod',

        label: 'Phương thức bảo lãnh',

        type: 'text',

        editable: false,

        spacerAfter: true,

    },

    {

        key: 'efastTransNo',

        label: 'Số giao dịch eFAST',

        type: 'text',

        editable: false,

    },

    {

        key: 'ecTransNo',

        label: 'Số giao dịch EC',

        type: 'text',

        editable: false,

    },

    {

        key: 'egpRequestNo',

        label: 'Số đề nghị phát hành eGP',

        type: 'text',

        editable: false,

    },

    {

        key: 'relatedBpmTransNo',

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

        key: 'debtGroupStatus',

        label: 'Tình trạng nhóm nợ bên đề nghị',

        type: 'text',

        editable: false,

    },

]);