import React, { useState } from 'react';

import { ConfigProvider, Form } from 'antd';

import { MODIFICATION_TYPE_KEYS } from '../constants/request-information.config.js';

import { CustomerInfoSection } from './sections/CustomerInfoSection.jsx';

import { MainInfoSection } from './sections/MainInfoSection.jsx';

import { AmountModificationSection } from './sections/AmountModificationSection.jsx';

import { ValidityModificationSection } from './sections/ValidityModificationSection.jsx';

import { OtherModificationSection } from './sections/OtherModificationSection.jsx';

import { CollateralModificationSection } from './sections/CollateralModificationSection.jsx';

import { IssuanceMethodSection } from './sections/IssuanceMethodSection.jsx';

import { CustomerCommitmentSection } from './sections/CustomerCommitmentSection.jsx';

import { ConsultationSection } from './sections/ConsultationSection.jsx';

/**

 * antd theme for this tab, matching Figma: 12px text, 30px controls,

 * Form.Item without bottom margin (spacing comes from Tailwind grid gaps).

 */

const TAB_THEME = Object.freeze({

    token: { fontSize: 12, controlHeight: 30 },

    components: {

        Form: { itemMarginBottom: 0, verticalLabelPadding: '0 0 6px' },

    },

});

/**

 * Sub-tab "Thông tin đề nghị".

 * Section sửa đổi chỉ hiện khi tick loại tương ứng ở "Loại sửa đổi".

 * Tích "Bảo lãnh đối ứng" → các section có phần đối ứng hiện thêm khối đối ứng.

 * eGP / nội bộ không gắn section nào; các section từ "Cách thức phát hành" trở xuống luôn hiện.

 * @returns {JSX.Element}

 */

export const RequestInformationTab = () => {

    const [selectedTypes, setSelectedTypes] = useState(() => new Set());

    const [isCounterGuarantee, setIsCounterGuarantee] = useState(false);

    const toggleType = (key) =>

        setSelectedTypes((prev) => {

            const next = new Set(prev);

            if (next.has(key)) next.delete(key);

            else next.add(key);

            return next;

        });

    const isSelected = (key) => selectedTypes.has(key);

    return (

        <ConfigProvider theme={TAB_THEME}>

            {/* Form chỉ cung cấp layout dọc cho mọi Form.Item bên trong, không render thẻ <form> */}

            <Form layout="vertical" colon={false} component={false}>

                <div className="space-y-4 [&_.ant-form-item-label>label]:font-semibold">

                    <CustomerInfoSection />

                    <MainInfoSection

                        selectedTypes={selectedTypes}

                        onToggleType={toggleType}

                        isCounterGuarantee={isCounterGuarantee}

                        onCounterGuaranteeChange={setIsCounterGuarantee}

                    />

                    {isSelected(MODIFICATION_TYPE_KEYS.AMOUNT) && (

                        <AmountModificationSection isCounterGuarantee={isCounterGuarantee} />

                    )}

                    {isSelected(MODIFICATION_TYPE_KEYS.TENOR) && (

                        <ValidityModificationSection isCounterGuarantee={isCounterGuarantee} />

                    )}

                    {isSelected(MODIFICATION_TYPE_KEYS.OTHER) && (

                        <OtherModificationSection isCounterGuarantee={isCounterGuarantee} />

                    )}

                    {isSelected(MODIFICATION_TYPE_KEYS.COMMIT) && <CollateralModificationSection />}

                    <IssuanceMethodSection isCounterGuarantee={isCounterGuarantee} />

                    <CustomerCommitmentSection />

                    <ConsultationSection />

                </div>

            </Form>

        </ConfigProvider>

    );

};