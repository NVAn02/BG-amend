import { Fragment, useState } from 'react';
import SearchOutlined from '@ant-design/icons/es/icons/SearchOutlined';

import { FormField, TextInput, SelectInput } from '@/components/ui/FormField.jsx';

import { GENERAL_INFO_FIELDS } from '../../constants/overview-general-info.config.js';
import { useOverviewStore } from '../../store/overview.store.js';
import { EcSearchModal } from './EcSearchModal.jsx';

const READONLY_INPUT_CLASS =
    'disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-700';

/**
 * Render control nhập/hiển thị tương ứng theo cấu hình từng trường của Thông tin chính.
 *
 * @param {object} props
 * @param {object} props.field
 * @param {string | number} props.value
 * @param {(key: string, nextValue: string) => void} props.onChange
 * @param {(field: object) => void} [props.onSearch]
 * @param {boolean} [props.searchDisabled=false]
 * @returns {JSX.Element}
 */
const GeneralInfoControl = ({ field, value, onChange, onSearch, searchDisabled = false }) => {
    const isDisabled = !field.editable;

    if (field.type === 'select') {
        return (
            <SelectInput
                value={value}
                options={field.options ?? []}
                disabled={isDisabled}
                onChange={field.editable ? (event) => onChange(field.key, event.target.value) : undefined}
                className={READONLY_INPUT_CLASS}
            />
        );
    }

    if (field.searchable) {
        return (
            <div className="flex w-full">
                <TextInput
                    value={value}
                    placeholder={field.placeholder ?? ''}
                    disabled={isDisabled}
                    onChange={field.editable ? (event) => onChange(field.key, event.target.value) : undefined}
                    className={`${READONLY_INPUT_CLASS} rounded-r-none border-r-0`}
                />
                <button
                    type="button"
                    disabled={searchDisabled}
                    onClick={() => onSearch?.(field)}
                    className="inline-flex h-[30px] w-8 shrink-0 cursor-pointer items-center justify-center rounded-r border border-slate-300 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-800 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 disabled:hover:bg-slate-100 disabled:hover:text-slate-400"
                    aria-label={`Tìm kiếm ${field.label}`}
                    title={`Tìm kiếm ${field.label}`}
                >
                    <SearchOutlined />
                </button>
            </div>
        );
    }

    return (
        <TextInput
            value={value}
            placeholder={field.placeholder ?? ''}
            copyable={Boolean(field.copyable)}
            disabled={isDisabled}
            onChange={field.editable ? (event) => onChange(field.key, event.target.value) : undefined}
            className={READONLY_INPUT_CLASS}
        />
    );
};

/**
 * Khối hiển thị và hiệu chỉnh Thông tin chính của hồ sơ bảo lãnh sửa đổi
 * trong tab Tổng quan.
 *
 * @returns {JSX.Element}
 */
export const OverviewGeneralInfo = () => {
    const owgtMast = useOverviewStore((state) => state.owgtMast);
    const appMast = useOverviewStore((state) => state.appMast);
    const setField = useOverviewStore((state) => state.setOwgtMastField);
    const [ecModalOpen, setEcModalOpen] = useState(false);

    const handleFieldChange = (key, value) => {
        const field = GENERAL_INFO_FIELDS.find((item) => item.key === key);
        setField(key, field?.objectValue ? { ...owgtMast[key], name: value, value } : value);
    };

    const handleSearchField = (field) => {
        if (field.key === 'ecId') {
            setEcModalOpen(true);
        }
    };

    const handleSelectEc = (record) => {
        if (record?.originalId != null) {
            setField('ecId', String(record.originalId));
        }
        setEcModalOpen(false);
    };

    return (
        <div className="p-4">
            <div className="grid grid-cols-1 gap-x-4 gap-y-4 md:grid-cols-2 xl:grid-cols-4">
                {GENERAL_INFO_FIELDS.map((field) => {
                    const spanClass = field.colSpan === 2 ? 'min-w-0 md:col-span-2' : 'min-w-0';
                    const rawValue = field.objectValue
                        ? owgtMast[field.key]?.value ?? owgtMast[field.key]?.name
                        : owgtMast[field.key];
                    const fieldValue = rawValue !== null && rawValue !== undefined ? String(rawValue) : '';
                    const searchDisabled =
                        typeof field.searchEnabled === 'function' ? !field.searchEnabled(appMast) : false;

                    return (
                        <Fragment key={field.key}>
                            <div className={spanClass}>
                                <FormField label={field.label} required={Boolean(field.required)}>
                                    <GeneralInfoControl
                                        field={field}
                                        value={fieldValue}
                                        onChange={handleFieldChange}
                                        onSearch={handleSearchField}
                                        searchDisabled={searchDisabled}
                                    />
                                </FormField>
                            </div>

                            {field.spacerAfter && (
                                <div className="hidden xl:block" aria-hidden="true" />
                            )}
                        </Fragment>
                    );
                })}
            </div>

            <EcSearchModal
                open={ecModalOpen}
                selectedEcId={owgtMast.ecId ? String(owgtMast.ecId) : ''}
                cifNo={owgtMast.cifNo ? String(owgtMast.cifNo) : ''}
                brnId={owgtMast.brnId ? String(owgtMast.brnId) : ''}
                onCancel={() => setEcModalOpen(false)}
                onSelect={handleSelectEc}
            />
        </div>
    );
};
