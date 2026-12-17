import React from 'react';



import { Form, Input, Select } from 'antd';

import { COUNTRY_OPTIONS } from '../../constants/request-information.config.js';



const GRID_2 = 'grid grid-cols-2 gap-x-6 gap-y-3 max-[768px]:grid-cols-1';

const GROUP_TITLE = 'text-[12px] font-bold text-slate-800';



// Nhóm "Trước / Sau sửa đổi" dạng văn bản

const BeforeAfterGroup = ({ title }) => (

  <div className="space-y-2">

    <div className={GROUP_TITLE}>{title}</div>

    <div className={GRID_2}>

      <Form.Item label="Trước sửa đổi">

        <Input.TextArea rows={3} disabled />

      </Form.Item>

      <Form.Item label="Sau sửa đổi" required>

        <Input.TextArea rows={3} placeholder="Textarea" />

      </Form.Item>

    </div>

  </div>

);

// Ô chọn quốc gia

const CountryField = () => (

  <div className={GRID_2}>

    <Form.Item label="Quốc gia" required>

      <Select placeholder="Select" options={COUNTRY_OPTIONS} showSearch optionFilterProp="label" allowClear />

    </Form.Item>

  </div>

);

/**

 * Nội dung khối "Bên được bảo lãnh".

 * @returns {JSX.Element}

 */

export const ApplicantPartyBlock = () => (

  <>

    <BeforeAfterGroup title="Tên liên danh" />

    <CountryField />

    <BeforeAfterGroup title="Tên Bên được bảo lãnh" />

    <BeforeAfterGroup title="Trụ sở giao dịch/Địa chỉ" />

    <CountryField />

  </>

);

/**

 * Nội dung khối "Bên nhận bảo lãnh".

 * Có bảo lãnh đối ứng → nhãn đổi thành "Bên nhận bảo lãnh chính".

 * @param {{ isCounterGuarantee?: boolean }} props

 * @returns {JSX.Element}

 */

export const BeneficiaryPartyBlock = ({ isCounterGuarantee = false }) => (

  <>

    <BeforeAfterGroup title={isCounterGuarantee ? 'Tên Bên nhận bảo lãnh chính' : 'Tên Bên nhận bảo lãnh'} />

    <BeforeAfterGroup title="Trụ sở giao dịch/Địa chỉ" />

    <CountryField />

  </>

);