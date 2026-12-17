import { useEffect, useState } from 'react';
import { Button, Modal } from 'antd';

import { SelectableTable } from '@/components/ui/SelectableTable.jsx';
import { searchEcList } from '../../services/overview.service.js';

const DEFAULT_PAGE_SIZE = 5;

const formatAmount = (value) => {
    if (value === null || value === undefined || value === '') return '';
    const num = Number(value);
    return Number.isFinite(num) ? num.toLocaleString('en-US') : String(value);
};

const EC_TABLE_COLUMNS = [
    {
        title: 'EC ID',
        dataIndex: 'originalId',
        key: 'originalId',
        width: 140,
    },
    {
        title: 'Loại giao dịch',
        dataIndex: 'transTypeName',
        key: 'transTypeName',
        width: 210,
    },
    {
        title: 'Tên khách hàng',
        dataIndex: 'gtInfClueName',
        key: 'gtInfClueName',
        width: 220,
    },
    {
        title: 'Loại tiền',
        dataIndex: 'bidGtValueUnit',
        key: 'bidGtValueUnit',
        width: 90,
        align: 'center',
    },
    {
        title: 'Số tiền bảo lãnh',
        dataIndex: 'bidGtValue',
        key: 'bidGtValue',
        width: 150,
        align: 'right',
        render: formatAmount,
    },
    {
        title: 'Số giao dịch eGP',
        dataIndex: 'gtNo',
        key: 'gtNo',
        width: 150,
    },
    {
        title: 'Trạng thái',
        dataIndex: 'status',
        key: 'status',
        width: 130,
    },
    {
        title: 'Thời gian gửi đề nghị',
        dataIndex: 'createdDate',
        key: 'createdDate',
        width: 165,
    },
    {
        title: 'Mã Chi nhánh nhận đề nghị',
        dataIndex: 'branchCode',
        key: 'branchCode',
        width: 150,
        align: 'center',
    },
];

const normalizeSearchResponse = (res) => {
    if (Array.isArray(res)) {
        return { items: res, total: res.length };
    }
    const items = res?.listECInfo ?? res?.ECData?.listECInfo ?? [];
    const total = Number.isFinite(Number(res?.total)) ? Number(res.total) : items.length;
    return { items: Array.isArray(items) ? items : [], total };
};

/**
 * Popup tìm kiếm và chọn một bản ghi thông tin EC cho trường Số giao dịch EC.
 *
 * @param {object} props
 * @param {boolean} props.open
 * @param {string} [props.selectedEcId='']
 * @param {string} [props.cifNo='']
 * @param {string} [props.brnId='']
 * @param {() => void} props.onCancel
 * @param {(record: object) => void} props.onSelect
 * @returns {JSX.Element}
 */
export const EcSearchModal = ({
    open,
    selectedEcId = '',
    cifNo = '',
    brnId = '',
    onCancel,
    onSelect,
}) => {
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
    const [rows, setRows] = useState([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [selectedRecord, setSelectedRecord] = useState(null);

    useEffect(() => {
        if (!open) return;
        setPage(1);
        setSelectedRecord(null);
        setError(null);
    }, [open]);

    useEffect(() => {
        if (!open) return undefined;

        let cancelled = false;
        setLoading(true);
        setError(null);

        searchEcList(cifNo, brnId, page, pageSize)
            .then((res) => {
                if (cancelled) return;
                const { items, total: nextTotal } = normalizeSearchResponse(res);
                setRows(items);
                setTotal(nextTotal);
                if (selectedEcId) {
                    const matched = items.find(
                        (item) => String(item.originalId) === String(selectedEcId),
                    );
                    if (matched) setSelectedRecord((prev) => prev ?? matched);
                }
            })
            .catch((err) => {
                if (cancelled) return;
                setRows([]);
                setTotal(0);
                setError(err?.message || 'Không tải được danh sách thông tin EC');
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [open, selectedEcId, cifNo, brnId, page, pageSize]);

    const selectedKey = selectedRecord?.originalId ?? null;

    const handleConfirm = () => {
        if (!selectedRecord) return;
        onSelect?.(selectedRecord);
    };

    const handlePageChange = (nextPage, nextPageSize) => {
        if (nextPageSize !== pageSize) {
            setPageSize(nextPageSize);
            setPage(1);
        } else {
            setPage(nextPage);
        }
    };

    return (
        <Modal
            open={open}
            title="Tìm kiếm thông tin EC"
            width={1120}
            destroyOnHidden
            onCancel={onCancel}
            footer={(
                <div className="flex justify-end gap-2">
                    <Button onClick={onCancel}>Hủy</Button>
                    <Button
                        type="primary"
                        disabled={!selectedRecord}
                        onClick={handleConfirm}
                    >
                        Chọn
                    </Button>
                </div>
            )}
        >
            <div className="space-y-3">
                <div className="text-sm font-semibold text-slate-700">
                    Danh sách bản ghi
                </div>

                {error && (
                    <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
                        {error}
                    </div>
                )}

                <SelectableTable
                    rowKey="originalId"
                    loading={loading}
                    columns={EC_TABLE_COLUMNS}
                    dataSource={rows}
                    selectedRowKeys={selectedKey != null ? [selectedKey] : []}
                    onSelectChange={(_keys, selectedRows) => setSelectedRecord(selectedRows[0] ?? null)}
                    pagination={{
                        current: page,
                        pageSize,
                        total,
                        onChange: handlePageChange,
                    }}
                />
            </div>
        </Modal>
    );
};
