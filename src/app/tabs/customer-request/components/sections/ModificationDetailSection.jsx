import React from 'react';
import { SectionCard } from '../../../../../components/ui/SectionCard.jsx';
import { DateInput, FormField, TextInput } from '../../../../../components/ui/FormField.jsx';

export const ModificationDetailSection = () => {
    return (
        <SectionCard title="Nội dung sửa đổi chi tiết">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
                <FormField label="Số tiền bảo lãnh cũ">
                    <TextInput placeholder="Nhập số tiền cũ" />
                </FormField>

                <FormField label="Số tiền bảo lãnh mới">
                    <TextInput placeholder="Nhập số tiền mới" />
                </FormField>

                <FormField label="Hiệu lực cũ đến ngày">
                    <DateInput />
                </FormField>

                <FormField label="Hiệu lực mới đến ngày">
                    <DateInput />
                </FormField>

                <div className="col-span-1 md:col-span-2 xl:col-span-4">
                    <FormField label="Nội dung sửa đổi khác">
                        <textarea
                            rows={4}
                            placeholder="Nhập nội dung sửa đổi khác"
                            className="box-border w-full resize-y rounded-[3px] border-[#d0d5dd] p-2.5 text-[13px] outline-none"
                        />
                    </FormField>
                </div>
            </div>
        </SectionCard>

    );
};