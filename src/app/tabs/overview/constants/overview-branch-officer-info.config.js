/**

 * Cấu hình danh sách trường của khối Thông tin Cán bộ Chi nhánh phụ trách.

 */

export const BRANCH_OFFICER_FIELDS = Object.freeze([

    {

        key: 'rmId',
        objectValue: true,

        label: 'Mã cán bộ quan hệ khách hàng',

        type: 'text',

        editable: true,

        placeholder: 'Input',

    },

    {

        key: 'rmNm',

        label: 'Tên cán bộ quan hệ khách hàng',

        type: 'text',

        editable: false,

        placeholder: 'Tên cán bộ',

    },

    {

        key: 'rmDpmNm',

        label: 'Tên phòng ban',

        type: 'text',

        editable: false,

        placeholder: 'Tên phòng ban',

        spacerAfter: true,

    },

    {

        key: 'tfId',
        objectValue: true,

        label: 'Mã cán bộ tài trợ thương mại',

        type: 'text',

        editable: true,

        placeholder: 'Input',

    },

    {

        key: 'tfNm',

        label: 'Tên cán bộ tài trợ thương mại',

        type: 'text',

        editable: false,

        placeholder: 'Tên cán bộ',

    },

    {

        key: 'tfDpmNm',

        label: 'Tên phòng ban',

        type: 'text',

        editable: false,

        placeholder: 'Tên phòng ban',

    },

    {

        key: 'tfPhno',

        label: 'Số điện thoại',

        type: 'text',

        editable: true,

        placeholder: 'Mã phòng ban',

    },

]);