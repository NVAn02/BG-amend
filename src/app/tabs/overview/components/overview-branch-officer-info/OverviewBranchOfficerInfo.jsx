import { Fragment } from 'react';

import { useBpmContext } from '@/context/bpm-context.store.js';

import { FormField, TextInput } from '@/components/ui/FormField.jsx';

import { BRANCH_OFFICER_FIELDS } from '../../constants/overview-branch-officer-info.config.js';

import { useOverviewStore } from '../../store/overview.store.js';

import { resolveBranchOfficerInfo } from './overview-branch-officer-info.resolve.js';

const READONLY_INPUT_CLASS =

    'disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-700 disabled:placeholder:text-slate-600';

/**

Khối hiển thị và nhập thông tin cán bộ quan hệ khách hàng, cán bộ tài trợ thương mại

trong tab Tổng quan.



@returns {JSX.Element}

 */

export const OverviewBranchOfficerInfo = () => {

    const context = useBpmContext();

    const storeInfo = useOverviewStore((state) => state.branchOfficerInfo);

    const setBranchOfficerField = useOverviewStore((state) => state.setBranchOfficerField);

    const resolvedInfo = resolveBranchOfficerInfo(context);

    const info = Object.keys(storeInfo).length > 0 ? storeInfo : resolvedInfo;

    const handleFieldChange = (key, nextValue) => {

        if (Object.keys(storeInfo).length === 0) {

            Object.entries(resolvedInfo).forEach(([k, v]) => {

                setBranchOfficerField(k, v ?? '');

            });

        }

        setBranchOfficerField(key, nextValue);

    };

    return (

        <div className="p-4">

            <div className="grid grid-cols-1 gap-x-4 gap-y-4 md:grid-cols-2 xl:grid-cols-4">

                {BRANCH_OFFICER_FIELDS.map((field) => {

                    const isDisabled = !field.editable;

                    const rawValue = info?.[field.key];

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