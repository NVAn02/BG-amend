import { Fragment } from 'react';

import { FormField, TextInput } from '@/components/ui/FormField.jsx';

import { BRANCH_OFFICER_FIELDS } from '../../constants/overview-branch-officer-info.config.js';

import { useOverviewStore } from '../../store/overview.store.js';

const READONLY_INPUT_CLASS =

    'disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-700 disabled:placeholder:text-slate-600';

/**

Khối hiển thị và nhập thông tin cán bộ quan hệ khách hàng, cán bộ tài trợ thương mại

trong tab Tổng quan.



@returns {JSX.Element}

 */

export const OverviewBranchOfficerInfo = () => {

    const owgtMast = useOverviewStore((state) => state.owgtMast);
    const setField = useOverviewStore((state) => state.setOwgtMastField);
    const handleFieldChange = (key, value) => {
        const field = BRANCH_OFFICER_FIELDS.find((item) => item.key === key);
        setField(key, field?.objectValue ? {...owgtMast[key], name: value, value} : value);
    };

    return (

        <div className="p-4">

            <div className="grid grid-cols-1 gap-x-4 gap-y-4 md:grid-cols-2 xl:grid-cols-4">

                {BRANCH_OFFICER_FIELDS.map((field) => {

                    const isDisabled = !field.editable;

                    const rawValue = field.objectValue ? owgtMast[field.key]?.value ?? owgtMast[field.key]?.name : owgtMast[field.key];

                    const fieldValue =

                        rawValue !== null && rawValue !== undefined ? String(rawValue) : '';

                    return (

                        <Fragment key={field.key}>

                            <div className="min-w-0">

                                <FormField label={field.label}>

                                    <TextInput

                                        value={fieldValue}

                                        placeholder={field.placeholder ?? ''}

                                        disabled={isDisabled}

                                        onChange={

                                            field.editable

                                                ? (event) =>

                                                    handleFieldChange(

                                                        field.key,

                                                        event.target.value,

                                                    )

                                                : undefined

                                        }

                                        className={READONLY_INPUT_CLASS}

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

        </div>

    );

};