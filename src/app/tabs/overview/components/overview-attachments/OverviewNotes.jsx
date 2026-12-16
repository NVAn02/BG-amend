/**
 * Ghi chú tổng quan và ý kiến ngân hàng lấy từ `getOwgtMast`.
 *
 * @param {object} props
 * @param {object} props.owgtMast
 * @param {(value: string) => void} props.onNoteInfoChange
 * @param {(value: string) => void} props.onBankDemandChange
 * @returns {JSX.Element}
 */
export const OverviewNotes = ({
    owgtMast,
    onNoteInfoChange,
    onBankDemandChange,
}) => (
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
                value={owgtMast.noteInfo ?? ''}
                onChange={(e) => onNoteInfoChange(e.target.value)}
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
                value={owgtMast.bankDemand ?? ''}
                onChange={(e) => onBankDemandChange(e.target.value)}
                placeholder="Textarea"
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none"
            />
        </div>
    </div>
);
