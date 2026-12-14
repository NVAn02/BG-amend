/**

 * Cấu hình danh sách trường của khối Thông tin Cán bộ Chi nhánh phụ trách.

 */

export const BRANCH_OFFICER_FIELDS = Object.freeze([

    {

        key: 'rmCode',

        label: 'Mã cán bộ quan hệ khách hàng',

        type: 'text',

        editable: true,

        placeholder: 'Input',

    },

    {

        key: 'rmName',

        label: 'Tên cán bộ quan hệ khách hàng',

        type: 'text',

        editable: false,

        placeholder: 'Tên cán bộ',

    },

    {

        key: 'rmDeptName',

        label: 'Tên phòng ban',

        type: 'text',

        editable: false,

        placeholder: 'Tên phòng ban',

        spacerAfter: true,

    },

    {

        key: 'tfOfficerCode',

        label: 'Mã cán bộ tài trợ thương mại',

        type: 'text',

        editable: true,

        placeholder: 'Input',

    },

    {

        key: 'tfOfficerName',

        label: 'Tên cán bộ tài trợ thương mại',

        type: 'text',

        editable: false,

        placeholder: 'Tên cán bộ',

    },

    {

        key: 'tfDeptName',

        label: 'Tên phòng ban',

        type: 'text',

        editable: false,

        placeholder: 'Tên phòng ban',

    },

    {

        key: 'tfPhone',

        label: 'Số điện thoại',

        type: 'text',

        editable: true,

        placeholder: 'Mã phòng ban',

    },

]);