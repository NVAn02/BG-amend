import { Fragment } from 'react';

import { useBpmContext } from '@/context/bpm-context.store.js';

import { FormField, TextInput, SelectInput } from '@/components/ui/FormField.jsx';

import { GENERAL_INFO_FIELDS } from '../../constants/overview-general-info.config.js';

import { useOverviewStore } from '../../store/overview.store.js';

import { resolveGeneralInfo } from './overview-general-info.resolve.js';

const READONLY_INPUT_CLASS =

    'disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-700';

/**

Render control nhập/hiển thị tương ứng theo cấu hình từng trường của Thông tin chính.



@param {object} props

@param {object} props.field

@param {string | number} props.value

@param {(key: string, nextValue: string) => void} props.onChange

@returns {JSX.Element}

 */

const GeneralInfoControl = ({ field, value, onChange }) => {

    const isDisabled = !field.editable;

    if (field.type === 'select') {

        return (

            <SelectInput

                value={value}

                options={field.options ?? []}

                disabled={isDisabled}

                onChange={(event) => onChange(field.key, event.target.value)}

                className={READONLY_INPUT_CLASS}

            />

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

Khối hiển thị và hiệu chỉnh Thông tin chính của hồ sơ bảo lãnh sửa đổi

trong tab Tổng quan.



@returns {JSX.Element}

 */

export const OverviewGeneralInfo = () => {

    const context = useBpmContext();

    const storeInfo = useOverviewStore((state) => state.generalInfo);

    const setGeneralInfoField = useOverviewStore((state) => state.setGeneralInfoField);

    const resolvedInfo = resolveGeneralInfo(context);

    const info = Object.keys(storeInfo).length > 0 ? storeInfo : resolvedInfo;

    const handleFieldChange = (key, nextValue) => {

        if (Object.keys(storeInfo).length === 0) {

            Object.entries(resolvedInfo).forEach(([k, v]) => {

                setGeneralInfoField(k, v ?? '');

            });

        }

        setGeneralInfoField(key, nextValue);

    };

    return (

        <div className="p-4">

            <div className="grid grid-cols-1 gap-x-4 gap-y-4 md:grid-cols-2 xl:grid-cols-4">

                {GENERAL_INFO_FIELDS.map((field) => {

                    const spanClass = field.colSpan === 2 ? 'min-w-0 md:col-span-2' : 'min-w-0';

                    const rawValue = info?.[field.key];

                    const fieldValue =

                        rawValue !== null && rawValue !== undefined ? String(rawValue) : '';

                    return (

                        <Fragment key={field.key}>

                            <div className={spanClass}>

                                <FormField

                                    label={field.label}

                                    required={Boolean(field.required)}

                                >

                                    <GeneralInfoControl

                                        field={field}

                                        value={fieldValue}

                                        onChange={handleFieldChange}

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