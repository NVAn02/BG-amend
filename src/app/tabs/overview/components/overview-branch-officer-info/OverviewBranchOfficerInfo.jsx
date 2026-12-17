import { Fragment } from 'react';

import { FormField, SelectInput, TextInput } from '@/components/ui/FormField.jsx';

import { BRANCH_OFFICER_FIELDS } from '../../constants/overview-branch-officer-info.config.js';
import { useOverviewStore } from '../../store/overview.store.js';

const READONLY_INPUT_CLASS =
    'disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-700 disabled:placeholder:text-slate-600';

const toSelectOptions = (list = []) =>
    list.map((item) => ({
        value: item?.value ?? '',
        label: item?.value ?? '',
    }));

/**
 * Khối hiển thị và nhập thông tin cán bộ quan hệ khách hàng, cán bộ tài trợ thương mại
 * trong tab Tổng quan.
 *
 * @returns {JSX.Element}
 */
export const OverviewBranchOfficerInfo = () => {
    const owgtMast = useOverviewStore((state) => state.owgtMast);
    const rmList = useOverviewStore((state) => state.rmList);
    const tfList = useOverviewStore((state) => state.tfList);
    const setField = useOverviewStore((state) => state.setOwgtMastField);

    const optionsByKey = {
        rmList,
        tfList,
    };

    const handleFieldChange = (field, nextValue) => {
        setField(
            field.key,
            field.objectValue
                ? { ...owgtMast[field.key], name: nextValue, value: nextValue }
                : nextValue,
        );

        if (field.nameField) {
            const list = field.optionsKey ? (optionsByKey[field.optionsKey] ?? []) : [];
            const matched = list.find((item) => String(item.value) === String(nextValue));
            setField(field.nameField, matched?.name ?? '');
        }
    };

    return (
        <div className="p-4">
            <div className="grid grid-cols-1 gap-x-4 gap-y-4 md:grid-cols-2 xl:grid-cols-4">
                {BRANCH_OFFICER_FIELDS.map((field) => {
                    const rawValue = field.objectValue
                        ? owgtMast[field.key]?.value ?? owgtMast[field.key]?.name
                        : owgtMast[field.key];
                    const fieldValue = rawValue !== null && rawValue !== undefined ? String(rawValue) : '';
                    const selectOptions = field.optionsKey
                        ? toSelectOptions(optionsByKey[field.optionsKey])
                        : [];

                    return (
                        <Fragment key={field.key}>
                            <div className="min-w-0">
                                <FormField label={field.label}>
                                    {field.type === 'select' ? (
                                        <SelectInput
                                            value={fieldValue}
                                            options={selectOptions}
                                            disabled={!field.editable}
                                            onChange={
                                                field.editable
                                                    ? (event) => handleFieldChange(field, event.target.value)
                                                    : undefined
                                            }
                                            className={READONLY_INPUT_CLASS}
                                        />
                                    ) : (
                                        <TextInput
                                            value={fieldValue}
                                            placeholder={field.placeholder ?? ''}
                                            disabled={!field.editable}
                                            onChange={
                                                field.editable
                                                    ? (event) => handleFieldChange(field, event.target.value)
                                                    : undefined
                                            }
                                            className={READONLY_INPUT_CLASS}
                                        />
                                    )}
                                </FormField>
                            </div>

                            {field.spacerAfter && (
                                <div className="hidden xl:block" aria-hidden="true" />
                            )}
                        </Fragment>
                    );
                })}
            </div>
        </div>
    );
};
