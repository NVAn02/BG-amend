import { Button } from '@/components/ui/Button.jsx';

const TEXTAREA_CLASS =
    'w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none';

/**
 * Ô nhập nhiều dòng có nhãn.
 *
 * @param {object} props
 * @param {string} props.id
 * @param {string} props.label
 * @param {string} props.value
 * @param {number} props.rows
 * @param {string} props.placeholder
 * @param {(value: string) => void} props.onChange
 * @returns {JSX.Element}
 */
const NoteField = ({ id, label, value, rows, placeholder, onChange }) => (
    <div>
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-gray-800">
            {label}
        </label>
        <textarea
            id={id}
            rows={rows}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className={TEXTAREA_CLASS}
        />
    </div>
);

/**
 * Ghi chú tổng quan và ý kiến ngân hàng lấy từ `getOwgtMast`.
 *
 * @param {object} props
 * @param {object} props.owgtMast
 * @param {boolean} [props.saving=false]
 * @param {(value: string) => void} props.onNoteInfoChange
 * @param {(value: string) => void} props.onBankDemandChange
 * @param {() => void} props.onSave
 * @returns {JSX.Element}
 */
export const OverviewNotes = ({
    owgtMast,
    saving = false,
    onNoteInfoChange,
    onBankDemandChange,
    onSave,
}) => (
    <div className="space-y-4 pt-1">
        <NoteField
            id="overview-general-note"
            label="Ghi chú - Tổng quan"
            rows={4}
            value={owgtMast.noteInfo ?? ''}
            placeholder="Nhập ghi chú tổng quan"
            onChange={onNoteInfoChange}
        />

        <NoteField
            id="overview-bank-opinion"
            label="Ý kiến ngân hàng"
            rows={3}
            value={owgtMast.bankDemand ?? ''}
            placeholder="Nhập ý kiến ngân hàng"
            onChange={onBankDemandChange}
        />

        <div className="flex justify-end">
            <Button onClick={onSave} disabled={saving} aria-busy={saving}>
                {saving ? 'Đang lưu...' : 'Lưu ghi chú'}
            </Button>
        </div>
    </div>
);
