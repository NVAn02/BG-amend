import InfoCircleOutlined from '@ant-design/icons/es/icons/InfoCircleOutlined';
import CloseCircleOutlined from '@ant-design/icons/es/icons/CloseCircleOutlined';
import { useOverviewAttachments } from '../../hooks/useOverviewAttachments.js';
import { ATTACHMENT_GROUPS } from '../../store/overview.store.js';
import { ActionButton } from './ActionButton.jsx';

/**
 * Hiển thị danh sách tệp trong cột Tài liệu (`row.cateFiles`).
 *
 * @param {object} props
 * @param {Array<object>} [props.cateFiles=[]]
 * @param {object} props.row
 * @param {(file: object, row: object) => void} [props.onFileInfo]
 * @param {(file: object, row: object) => void} [props.onFileRemove]
 * @returns {JSX.Element | null}
 */
const FileListCell = ({ cateFiles = [], row, onFileInfo, onFileRemove }) => {
    if (!cateFiles.length) return null;

    return (
        <div className="flex flex-col gap-1.5">
            {cateFiles.map((file, index) => {
                const fileKey = file.fileId ?? `${file.fileName}-${index}`;

                return (
                    <div key={fileKey} className="flex items-center gap-1.5">
                        {file.fileUrl ? (
                            <a
                                href={file.fileUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-sm text-[#1D4ED8] underline hover:text-blue-800"
                                title={file.fileName}
                            >
                                {file.fileName}
                            </a>
                        ) : (
                            <button
                                type="button"
                                onClick={() => onFileInfo?.(file, row)}
                                className="text-left text-sm text-[#1D4ED8] underline hover:text-blue-800"
                                title={file.fileName}
                            >
                                {file.fileName}
                            </button>
                        )}


                        <button
                            type="button"
                            onClick={() => onFileInfo?.(file, row)}
                            className="inline-flex items-center text-xs text-[#2563EB] hover:text-blue-800"
                            aria-label={`Thông tin OCR tệp ${file.fileName}`}
                            title="Xem thông tin OCR"
                        >
                            <InfoCircleOutlined />
                        </button>

                        {file.deletable && (
                            <button
                                type="button"
                                onClick={() => onFileRemove?.(file, row)}
                                className="inline-flex items-center text-xs text-red-400 hover:text-red-600"
                                aria-label={`Xóa tệp ${file.fileName}`}
                                title="Xóa tệp"
                            >
                                <CloseCircleOutlined />
                            </button>
                        )}
                    </div>
                );
            })}
        </div>
    );
};

/**
 * Hiển thị nhóm nút thao tác trên từng dòng (`row.actions`).
 *
 * @param {object} props
 * @param {Array<object>} [props.actions=[]]
 * @param {(item: object) => void} [props.onAction]
 * @returns {JSX.Element | null}
 */
const ActionsCell = ({ actions = [], onAction }) => {
    if (!actions.length) return null;

    return (
        <div className="flex flex-wrap gap-2">
            {actions.map((item, index) => (
                <ActionButton
                    key={`${item.action}-${item.label}-${index}`}
                    action={item.action}
                    label={item.label}
                    disabled={item.disabled}
                    loading={item.loading}
                    onClick={() => onAction?.(item)}
                />
            ))}
        </div>
    );
};

/**
 * Bảng tài liệu đính kèm theo từng nhóm (Hồ sơ khách hàng / Hồ sơ BPM / Hồ sơ EE).
 *
 * @param {object} props
 * @param {string} props.title
 * @param {Array<object>} [props.rows=[]]
 * @param {string} props.groupKey
 * @param {(file: object, row: object) => void} [props.onFileInfo]
 * @param {(file: object, row: object, groupKey: string) => void} [props.onFileRemove]
 * @param {(item: object, row: object, groupKey: string) => void} [props.onAction]
 * @returns {JSX.Element}
 */
const AttachmentGroupTable = ({
                                  title,
                                  rows = [],
                                  groupKey,
                                  onFileInfo,
                                  onFileRemove,
                                  onAction,
                              }) => (
    <div className="space-y-2.5">
        <h4 className="text-sm font-semibold text-gray-800">{title}</h4>

        <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
            <table className="w-full min-w-[760px] table-fixed border-collapse text-left text-sm">
                <thead>
                <tr className="border-b border-gray-200 bg-gray-50/70 text-xs font-semibold text-gray-800">
                    <th className="w-[30%] border-r border-gray-200 px-3 py-2.5">
                        Danh mục
                    </th>
                    <th className="w-[36%] border-r border-gray-200 px-3 py-2.5">
                        Tài liệu
                    </th>
                    <th className="w-[20%] border-r border-gray-200 px-3 py-2.5">
                        Thao tác
                    </th>
                    <th className="w-[14%] px-3 py-2.5">Trạng thái</th>
                </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                {rows.map((row) => (
                    <tr key={row.cateId} className="align-middle hover:bg-gray-50/40">
                        <td className="border-r border-gray-200 px-3 py-3 font-medium text-gray-700">
                            <div>{row.cateName}</div>
                            {row.note && (
                                <div className="mt-1 text-xs font-normal text-red-600">
                                    {row.note}
                                </div>
                            )}
                        </td>
                        <td className="border-r border-gray-200 px-3 py-3">
                            <FileListCell
                                cateFiles={row.cateFiles}
                                row={row}
                                onFileInfo={onFileInfo}
                                onFileRemove={(file, targetRow) =>
                                    onFileRemove?.(file, targetRow, groupKey)
                                }
                            />
                        </td>
                        <td className="border-r border-gray-200 px-3 py-2.5">
                            <ActionsCell
                                actions={row.actions}
                                onAction={(item) => onAction?.(item, row, groupKey)}
                            />
                        </td>
                        <td className="px-3 py-3 text-sm text-gray-600">
                            {row.status && <div>{row.status}</div>}
                        </td>
                    </tr>
                ))}
                </tbody>
            </table>
        </div>
    </div>
);

/**
 * Khối Tài liệu đính kèm và Ghi chú trong tab Tổng quan.
 *
 * @returns {JSX.Element}
 */
export const OverviewAttachments = () => {
    const {
        customerRows,
        bpmRows,
        eeRows,
        generalNote,
        bankOpinion,
        fileInputRef,
        handleFileInputChange,
        handleFileInfo,
        handleFileRemove,
        handleAction,
        handleGeneralNoteChange,
        handleBankOpinionChange,
    } = useOverviewAttachments();

    return (
        <div className="space-y-6 p-4">
            <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={handleFileInputChange}
            />

            <AttachmentGroupTable
                title="Hồ sơ khách hàng"
                rows={customerRows}
                groupKey={ATTACHMENT_GROUPS.CUSTOMER}
                onFileInfo={handleFileInfo}
                onFileRemove={handleFileRemove}
                onAction={handleAction}
            />

            <AttachmentGroupTable
                title="Hồ sơ BPM"
                rows={bpmRows}
                groupKey={ATTACHMENT_GROUPS.BPM}
                onFileInfo={handleFileInfo}
                onFileRemove={handleFileRemove}
                onAction={handleAction}
            />

            <AttachmentGroupTable
                title="Hồ sơ EE"
                rows={eeRows}
                groupKey={ATTACHMENT_GROUPS.EE}
                onFileInfo={handleFileInfo}
                onFileRemove={handleFileRemove}
                onAction={handleAction}
            />

            <div className="space-y-4 pt-1">
                <div>
                    <label
                        htmlFor="overview-general-note"
                        className="mb-1.5 block text-sm font-medium text-gray-800"
                    >
                        Ghi chú - Tổng quan
                    </label>
                    <textarea
                        id="overview-general-note"
                        rows={4}
                        value={generalNote}
                        onChange={(e) => handleGeneralNoteChange(e.target.value)}
                        placeholder="Textarea"
                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none"
                    />
                </div>

                <div>
                    <label
                        htmlFor="overview-bank-opinion"
                        className="mb-1.5 block text-sm font-medium text-gray-800"
                    >
                        Ý kiến ngân hàng
                    </label>
                    <textarea
                        id="overview-bank-opinion"
                        rows={3}
                        value={bankOpinion}
                        onChange={(e) => handleBankOpinionChange(e.target.value)}
                        placeholder="Textarea"
                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none"
                    />
                </div>
            </div>
        </div>
    );
};