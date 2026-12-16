import React, { useState } from 'react';
import { AMEND_TABS } from '@/constants/tabs.config.js';
// import { GuaranteeLetterTemplateTab } from './components/GuaranteeLetterTemplateTab.jsx';
// import { RequestInformationTab } from './components/RequestInformationTab.jsx';

/**

Root component tab 2 — Đề nghị của khách hàng.

CHỦ SỞ HỮU: dev thành viên được phân công tab customerRequest.



Mọi code RIÊNG của tab (sub-component, hook, store, service, constants,

utils) đặt trong folder này; chỉ public API mới re-export qua index.jsx.

Component dùng chung ≥2 tab → nâng lên src/components|hooks|store|services.
*/
// const CUSTOMER_REQUEST_SUB_TABS = [
//   {
//     key: 'requestInformation',
//     label: 'Thông tin đề nghị',
//     component: <RequestInformationTab />,
//   },
//   {
//     key: 'guaranteeLetterTemplate',
//     label: 'Mẫu thư bảo lãnh',
//     component: <GuaranteeLetterTemplateTab />,
//   },
// ];

export const CustomerRequestTab = () => {
  const [activeTab, setActiveTab] = useState(
    CUSTOMER_REQUEST_SUB_TABS[0].key,
  );

  const activeContent = CUSTOMER_REQUEST_SUB_TABS.find(
    (tab) => tab.key === activeTab,
  )?.component;

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">
        {AMEND_TABS.customerRequest.step}. {AMEND_TABS.customerRequest.label}
      </h2>

      <div className="flex gap-2 border-b">
        {CUSTOMER_REQUEST_SUB_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 text-sm font-medium border-b-2 ${activeTab === tab.key
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div>{activeContent}</div>
    </div>

  );
};