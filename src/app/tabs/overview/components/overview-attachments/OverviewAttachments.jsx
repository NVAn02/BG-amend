import InfoOutlined from '@ant-design/icons/es/icons/InfoOutlined';

import CloseOutlined from '@ant-design/icons/es/icons/CloseOutlined';

import { ATTACHMENT_GROUPS } from '../../store/overview.store.js';

import { useOverviewAttachments } from '../../hooks/useOverviewAttachments.js';

import { ActionButton } from './ActionButton.jsx';

/**

 * Nút icon nhỏ (thông tin / xóa) nằm cạnh tên tệp đính kèm.

 *

 * @param {object} props

 * @param {'info' | 'remove'} [props.variant='info']

 * @param {() => void} [props.onClick]

 * @param {string} props.ariaLabel

 * @returns {JSX.Element}

 */

const FileIconButton = ({ variant = 'info', onClick, ariaLabel }) => {

    const variantClasses = {

        info: 'bg-blue-600 text-white hover:bg-blue-700',

        remove: 'bg-red-300 text-white hover:bg-red-400',

    };

    const iconMap = {

        info: <InfoOutlined />,

        remove: <CloseOutlined />,

    };

    return (

        <button

            type="button"

            onClick={onClick}

            aria-label={ariaLabel}

            className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] leading-none transition ${variantClasses[variant]}`}

        >

            {iconMap[variant]}

        </button>

    );

};

/**

 * Hiển thị tên tệp đính kèm cùng các nút thao tác nhanh (xem thông tin, xóa).

 *

 * @param {object} props

 * @param {string | { id?: string, name: string, showInfo?: boolean, removable?: boolean }} props.file

 * @param {(file: any) => void} [props.onInfo]

 * @param {(file: any) => void} [props.onRemove]

 * @returns {JSX.Element}

 */

const FileLink = ({ file, onInfo, onRemove }) => {

    const isString = typeof file === 'string';

    const fileName = isString ? file : file.name;

    const showInfo = isString ? true : file.showInfo !== false;

    const removable = isString ? true : file.removable !== false;

    return (

        <div className="inline-flex items-center gap-1">

            <a

                href={`#${encodeURIComponent(fileName)}`}

                onClick={(event) => {

                    event.preventDefault();

                    onInfo?.(file);

                }}

                className="text-sm text-blue-600 underline hover:text-blue-700"

            >

                {fileName}

            </a>

            {showInfo && (

                <FileIconButton

                    variant="info"

                    ariaLabel={`Thông tin file ${fileName}`}

                    onClick={() => onInfo?.(file)}

                />

            )}

            {removable && (

                <FileIconButton

                    variant="remove"

                    ariaLabel={`Xóa file ${fileName}`}

                    onClick={() => onRemove?.(file)}

                />

            )}

        </div>

    );

};

/**

 * Ô nhập văn bản nhiều dòng cho Ghi chú - Tổng quan và Ý kiến ngân hàng.

 *

 * @param {object} props

 * @param {string} props.label

 * @param {string} [props.value]

 * @param {string} [props.placeholder='Textarea']

 * @param {(value: string) => void} [props.onChange]

 * @returns {JSX.Element}

 */

const TextareaField = ({

    label,

    value,

    placeholder = 'Textarea',

    onChange,

}) => (

    <div className="space-y-2">

        <label className="block text-sm font-semibold text-gray-800">{label}</label>

        <textarea

            rows={5}

            value={value ?? ''}

            placeholder={placeholder}

            onChange={(event) => onChange?.(event.target.value)}

            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-700 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"

        />

    </div>

);

/**

 * Cột danh sách tệp đính kèm trong mỗi dòng danh mục.

 *

 * @param {object} props

 * @param {Array<string | object>} [props.files=[]]

 * @param {(file: any) => void} [props.onFileInfo]

 * @param {(file: any) => void} [props.onFileRemove]

 * @returns {JSX.Element}

 */

const FilesCell = ({ files = [], onFileInfo, onFileRemove }) => {

    if (!files.length) return <span className="text-sm text-gray-400">&nbsp;</span>;

    return (

        <div className="flex flex-wrap gap-x-4 gap-y-2">

            {files.map((file, index) => {

                const keyName = typeof file === 'string' ? file : file.id ?? file.name;

                return (

                    <FileLink

                        key={`${keyName}-${index}`}

                        file={file}

                        onInfo={onFileInfo}

                        onRemove={onFileRemove}

                    />

                );

            })}

        </div>

    );

};

/**

 * Cột nút thao tác trong mỗi dòng danh mục.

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

 * Bảng danh mục tài liệu theo từng nhóm hồ sơ (Khách hàng / BPM / EE).

 *

 * @param {object} props

 * @param {string} props.title

 * @param {string} props.groupKey

 * @param {Array<object>} [props.rows=[]]

 * @param {(file: any, row: object) => void} [props.onFileInfo]

 * @param {(file: any, row: object, groupKey: string) => void} [props.onFileRemove]

 * @param {(item: object, row: object, groupKey: string) => void} [props.onAction]

 * @returns {JSX.Element}

 */

const AttachmentTable = ({

    title,

    groupKey,

    rows = [],

    onFileInfo,

    onFileRemove,

    onAction,

}) => (

    <div>

        <h4 className="mb-3 text-base font-semibold text-gray-800">{title}</h4>

        <div className="overflow-hidden rounded-lg border border-gray-200">

            <table className="min-w-full table-fixed border-collapse">

                <thead className="bg-gray-50">

                    <tr>

                        <th className="w-[32%] border-b border-r border-gray-200 px-4 py-3 text-left text-sm font-semibold text-gray-700">

                            Danh mục

                        </th>

                        <th className="w-[36%] border-b border-r border-gray-200 px-4 py-3 text-left text-sm font-semibold text-gray-700">

                            Tài liệu

                        </th>

                        <th className="w-[20%] border-b border-r border-gray-200 px-4 py-3 text-left text-sm font-semibold text-gray-700">

                            Thao tác

                        </th>

                        <th className="w-[12%] border-b border-gray-200 px-4 py-3 text-left text-sm font-semibold text-gray-700">

                            Trạng thái

                        </th>

                    </tr>

                </thead>

                <tbody className="bg-white [&_tr:last-child_td]:border-b-0">

                    {rows.map((row, index) => (

                        <tr key={`${row.key ?? row.category}-${index}`} className="align-top">

                            <td className="border-b border-r border-gray-200 px-4 py-3 text-sm text-gray-700">

                                <div>{row.category}</div>

                                {row.note && (

                                    <p className="mt-1 text-sm text-red-500">{row.note}</p>

                                )}

                            </td>

                            <td className="border-b border-r border-gray-200 px-4 py-3">

                                <FilesCell

                                    files={row.files}

                                    onFileInfo={(file) => onFileInfo?.(file, row)}

                                    onFileRemove={(file) => onFileRemove?.(file, row, groupKey)}

                                />

                            </td>

                            <td className="border-b border-r border-gray-200 px-4 py-3">

                                <ActionsCell

                                    actions={row.actions}

                                    onAction={(item) => onAction?.(item, row, groupKey)}

                                />

                            </td>

                            <td className="border-b border-gray-200 px-4 py-3 text-sm text-gray-500">

                                {row.status ?? ''}

                            </td>

                        </tr>

                    ))}

                </tbody>

            </table>

        </div>

    </div>

);

/**

 * Khối hiển thị danh mục tài liệu đính kèm (Hồ sơ khách hàng, Hồ sơ BPM, Hồ sơ EE)

 * cùng các trường Ghi chú - Tổng quan và Ý kiến ngân hàng trong tab Tổng quan.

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

                tabIndex={-1}

                aria-hidden="true"

                className="sr-only"

                onChange={handleFileInputChange}

            />

            <AttachmentTable

                title="Hồ sơ khách hàng"

                groupKey={ATTACHMENT_GROUPS.CUSTOMER}

                rows={customerRows}

                onFileInfo={handleFileInfo}

                onFileRemove={handleFileRemove}

                onAction={handleAction}

            />

            <AttachmentTable

                title="Hồ sơ BPM"

                groupKey={ATTACHMENT_GROUPS.BPM}

                rows={bpmRows}

                onFileInfo={handleFileInfo}

                onFileRemove={handleFileRemove}

                onAction={handleAction}

            />

            <AttachmentTable

                title="Hồ sơ EE"

                groupKey={ATTACHMENT_GROUPS.EE}

                rows={eeRows}

                onFileInfo={handleFileInfo}

                onFileRemove={handleFileRemove}

                onAction={handleAction}

            />

            <div className="space-y-5 pt-2">

                <TextareaField

                    label="Ghi chú - Tổng quan"

                    value={generalNote}

                    onChange={handleGeneralNoteChange}

                />

                <TextareaField

                    label="Ý kiến ngân hàng"

                    value={bankOpinion}

                    onChange={handleBankOpinionChange}

                />

            </div>

        </div>

    );

};