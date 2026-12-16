import React, { useState } from 'react';

import { Checkbox, DatePicker, Form, Input, Select } from 'antd';

import { SectionCard } from '@/components/ui/SectionCard.jsx';

import {

    CATALOG_TYPES,

    GUARANTEE_TYPE_OTHER_CODE,

    MODIFICATION_TYPES,

} from '../../constants/request-information.config.js';

import { useCustomerRequestCatalog } from '../../hooks/useCustomerRequestCatalog.js';

const DATE_FORMAT = 'DD/MM/YYYY';

const HEADING_CLASS = 'mb-2.5 flex items-center gap-1 text-[13px] font-semibold';

/**

 * Section "Thông tin chính".

 * "Bảo lãnh đối ứng" và "Loại sửa đổi" do RequestInformationTab giữ state để các section khác ẩn/hiện theo.

 * @param {{

 *   selectedTypes: Set<string>,

 *   onToggleType: (key: string) => void,

 *   isCounterGuarantee: boolean,

 *   onCounterGuaranteeChange: (checked: boolean) => void,

 * }} props

 * @returns {JSX.Element}

 */

export const MainInfoSection = ({ selectedTypes, onToggleType, isCounterGuarantee, onCounterGuaranteeChange }) => {

    const guaranteeTypeOptions = useCustomerRequestCatalog(CATALOG_TYPES.GUARANTEE_TYPE);

    const issueByOptions = useCustomerRequestCatalog(CATALOG_TYPES.ISSUE_BY);

    const [guaranteeType, setGuaranteeType] = useState(undefined);

    const [otherGuarantee, setOtherGuarantee] = useState('');

    const isOtherGuarantee = guaranteeType === GUARANTEE_TYPE_OTHER_CODE;

    const handleGuaranteeTypeChange = (value) => {

        setGuaranteeType(value);

        // Bỏ chọn "Khác" thì xoá nội dung "Bảo lãnh khác" để không gửi dữ liệu thừa

        if (value !== GUARANTEE_TYPE_OTHER_CODE) setOtherGuarantee('');

    };

    return (

        <SectionCard title="Thông tin chính">

            <div className="grid grid-cols-4 gap-3 max-[1200px]:grid-cols-2 max-[768px]:grid-cols-1">

                <Form.Item label="Ngày phát hành bảo lãnh">

                    <DatePicker className="w-full" format={DATE_FORMAT} placeholder="Select date" />

                </Form.Item>

                <Form.Item label="Số hợp đồng cấp bảo lãnh hạn mức">

                    <Input placeholder="Input" />

                </Form.Item>

                <Form.Item label="Ngày hợp đồng">

                    <DatePicker className="w-full" format={DATE_FORMAT} placeholder="Select date" />

                </Form.Item>

                <Form.Item label="Bảo lãnh đối ứng">

                    <Checkbox

                        checked={isCounterGuarantee}

                        onChange={(e) => onCounterGuaranteeChange(e.target.checked)}

                    />

                </Form.Item>

                <Form.Item label="Loại bảo lãnh">

                    <Select

                        placeholder="Select"

                        options={guaranteeTypeOptions}

                        value={guaranteeType}

                        onChange={handleGuaranteeTypeChange}

                        allowClear

                        showSearch

                        optionFilterProp="label"

                    />

                </Form.Item>

                <Form.Item label="Bảo lãnh khác">

                    <Input

                        placeholder="Hạn mức"

                        value={otherGuarantee}

                        onChange={(e) => setOtherGuarantee(e.target.value)}

                        disabled={!isOtherGuarantee}

                    />

                </Form.Item>

                <Form.Item label="Hợp đồng kinh tế số">

                    <Input placeholder="Input" />

                </Form.Item>

                <Form.Item label="Ngày hợp đồng kinh tế">

                    <DatePicker className="w-full" format={DATE_FORMAT} placeholder="Select date" />

                </Form.Item>

                <Form.Item label="Ngày đề nghị sửa đổi">

                    <DatePicker className="w-full" format={DATE_FORMAT} placeholder="Select date" />

                </Form.Item>

                <Form.Item label="Cách thức phát hành CKBL">

                    <Select

                        placeholder="Select"

                        options={issueByOptions}

                        allowClear

                        showSearch

                        optionFilterProp="label"

                    />

                </Form.Item>

                <Form.Item label="Phụ lục Hợp đồng kinh tế số">

                    <Input placeholder="Input" />

                </Form.Item>

                <Form.Item label="Ngày phụ lục hợp đồng kinh tế">

                    <DatePicker className="w-full" format={DATE_FORMAT} placeholder="Select date" />

                </Form.Item>

            </div>

            <div className="mt-4 grid grid-cols-[280px_minmax(0,1fr)] max-[1200px]:grid-cols-1">

                <div className="p-3">

                    <div className={HEADING_CLASS}>

                        <span className="text-red-600">*</span>

                        Loại sửa đổi

                    </div>

                    <div className="flex flex-col gap-2.5">

                        {MODIFICATION_TYPES.map((type) => (

                            <Checkbox

                                key={type.key}

                                checked={selectedTypes.has(type.key)}

                                onChange={() => onToggleType(type.key)}

                            >

                                {type.label}

                            </Checkbox>

                        ))}

                    </div>

                </div>

                <div className="p-3">

                    <div className={HEADING_CLASS}>

                        <span className="text-red-600">*</span>

                        Lý do sửa đổi

                    </div>

                    <Input.TextArea rows={11} placeholder="Textarea" />

                </div>

            </div>

        </SectionCard>

    );

};