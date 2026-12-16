import React from 'react';

import { DatePicker, Form, Input } from 'antd';

import { SectionCard } from '@/components/ui/SectionCard.jsx';

const DATE_FORMAT = 'DD/MM/YYYY';

// Một cột Trước / Sau sửa đổi

const PeriodColumn = ({ title, disabled = false }) => (

    <div className="space-y-3">

        <div className="text-[13px] font-bold text-[#003EA1]">{title}</div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-3 max-[768px]:grid-cols-1">

            <Form.Item label="Ngày bắt đầu hiệu lực">

                <DatePicker className="w-full" format={DATE_FORMAT} placeholder="Select date" disabled={disabled} />

            </Form.Item>

            <Form.Item label="Ngày hết hạn hiệu lực">

                <DatePicker className="w-full" format={DATE_FORMAT} placeholder="Select date" disabled={disabled} />

            </Form.Item>

        </div>

        <Form.Item label="Cụ thể thời hạn hiệu lực">

            <Input.TextArea rows={3} placeholder="Textarea" disabled={disabled} />

        </Form.Item>

    </div>

);

// Một khối thời hạn (chính hoặc đối ứng)

const ValidityGroup = ({ title }) => (

    <div className="space-y-4">

        {title && <div className="text-[13px] font-bold text-slate-800">{title}</div>}

        <div className="grid grid-cols-2 gap-x-6 gap-y-6 max-[1200px]:grid-cols-1">

            <PeriodColumn title="Trước sửa đổi" disabled />

            <PeriodColumn title="Sau sửa đổi" />

        </div>

    </div>

);

/**

 * Section "Sửa đổi thời hạn hiệu lực bảo lãnh".

 * Có bảo lãnh đối ứng → thêm khối "Thời hạn bảo lãnh đối ứng" bên dưới.

 * @param {{ isCounterGuarantee?: boolean }} props

 * @returns {JSX.Element}

 */

export const ValidityModificationSection = ({ isCounterGuarantee = false }) => (

    <SectionCard title="Sửa đổi thời hạn hiệu lực bảo lãnh">

        <div className="space-y-6">

            <ValidityGroup title={isCounterGuarantee ? 'Thời hạn bảo lãnh chính' : ''} />

            {isCounterGuarantee && <ValidityGroup title="Thời hạn bảo lãnh đối ứng" />}

        </div>

    </SectionCard>

);