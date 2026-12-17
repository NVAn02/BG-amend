import { Table } from 'antd';

const DEFAULT_PAGE_SIZE_OPTIONS = [5, 10, 20, 50];

const DEFAULT_PAGINATION_LOCALE = Object.freeze({
    items_per_page: '/ trang',
    jump_to: 'Đi đến',
    page: '',
});

const getRecordKey = (record, rowKey) =>
    typeof rowKey === 'function' ? rowKey(record) : record?.[rowKey];

/**
 * Bảng dữ liệu dùng chung hỗ trợ chọn dòng (đơn/nhiều) và phân trang tiếng Việt.
 *
 * @param {object} props
 * @param {Array<object>} props.columns
 * @param {Array<object>} [props.dataSource=[]]
 * @param {string | ((record: object) => string | number)} [props.rowKey='id']
 * @param {boolean} [props.loading=false]
 * @param {string} [props.emptyText='Không có bản ghi nào']
 * @param {'radio' | 'checkbox' | null} [props.selectionType='radio']
 * @param {Array<string | number>} [props.selectedRowKeys=[]]
 * @param {(keys: Array<string | number>, rows: Array<object>) => void} [props.onSelectChange]
 * @param {false | { current: number, pageSize: number, total: number, pageSizeOptions?: number[], onChange?: (page: number, pageSize: number) => void }} [props.pagination=false]
 * @param {object} [props.scroll={ x: 'max-content' }]
 * @param {'small' | 'middle' | 'large'} [props.size='small']
 * @param {boolean} [props.bordered=true]
 * @returns {JSX.Element}
 */
export const SelectableTable = ({
    columns,
    dataSource = [],
    rowKey = 'id',
    loading = false,
    emptyText = 'Không có bản ghi nào',
    selectionType = 'radio',
    selectedRowKeys = [],
    onSelectChange,
    pagination = false,
    scroll = { x: 'max-content' },
    size = 'small',
    bordered = true,
    ...rest
}) => {
    const rowSelection = selectionType
        ? {
            type: selectionType,
            selectedRowKeys,
            onChange: (keys, rows) => onSelectChange?.(keys, rows),
        }
        : undefined;

    const handleRow = selectionType === 'radio'
        ? (record) => ({
            onClick: () => {
                const key = getRecordKey(record, rowKey);
                if (key !== undefined && key !== null) {
                    onSelectChange?.([key], [record]);
                }
            },
            className: 'cursor-pointer',
        })
        : undefined;

    const resolvedPagination = pagination
        ? {
            showSizeChanger: true,
            pageSizeOptions: DEFAULT_PAGE_SIZE_OPTIONS,
            showQuickJumper: true,
            showTotal: (count, range) => `Hiển thị ${range[0]}-${range[1]} / ${count} bản ghi`,
            locale: DEFAULT_PAGINATION_LOCALE,
            ...pagination,
        }
        : false;

    return (
        <Table
            rowKey={rowKey}
            size={size}
            bordered={bordered}
            loading={loading}
            columns={columns}
            dataSource={dataSource}
            scroll={scroll}
            locale={{ emptyText }}
            rowSelection={rowSelection}
            onRow={handleRow}
            pagination={resolvedPagination}
            {...rest}
        />
    );
};
