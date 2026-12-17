import React from 'react';

import { Form, Input, Radio, Select } from 'antd';

import {

  ADVISING_BANK_MODE,

  COUNTRY_OPTIONS,

  PROVINCE_OPTIONS,

} from '../../constants/request-information.config.js';

/**

 * Một ngân hàng thông báo: nhập theo BIC Code hoặc theo Tên và địa chỉ.

 * Giả định: chọn BIC thì khoá nhóm tên/địa chỉ và ngược lại — cần BA xác nhận.

 * @param {{ bank: { id: string, mode: string, name?: string }, onChange: (patch: object) => void }} props

 * @returns {JSX.Element}

 */

export const AdvisingBankBlock = ({ bank, onChange }) => {

  const isBic = bank.mode === ADVISING_BANK_MODE.BIC;

  return (

    <div className="space-y-3">

      <div className="grid grid-cols-4 gap-x-6 gap-y-3 max-[1200px]:grid-cols-2 max-[768px]:grid-cols-1">

        <div className="flex flex-col justify-end">

          <Radio.Group

            className="flex flex-col gap-1"

            value={bank.mode}

            onChange={(e) => onChange({ mode: e.target.value })}

          >

            <Radio value={ADVISING_BANK_MODE.BIC}>BIC Code</Radio>

            <Radio value={ADVISING_BANK_MODE.NAME_ADDRESS}>Tên và địa chỉ</Radio>

          </Radio.Group>

        </div>

        <Form.Item label="BIC Code">

          <Input placeholder="Nhập BIC Code" disabled={!isBic} />

        </Form.Item>

      </div>

      <div className="grid grid-cols-2 gap-x-6 gap-y-3 max-[768px]:grid-cols-1">

        <Form.Item label="Tên ngân hàng thông báo">

          <Input placeholder="Input" defaultValue={bank.name} disabled={isBic} />

        </Form.Item>

        <Form.Item label="Địa chỉ ngân hàng thông báo">

          <Input placeholder="Input" disabled={isBic} />

        </Form.Item>

        <Form.Item label="Mã - Tên quốc gia">

          <Select

            placeholder="Select"

            options={COUNTRY_OPTIONS}

            disabled={isBic}

            showSearch

            optionFilterProp="label"

            allowClear

          />

        </Form.Item>

        <Form.Item label="Mã tỉnh">

          <Select

            placeholder="Select"

            options={PROVINCE_OPTIONS}

            disabled={isBic}

            showSearch

            optionFilterProp="label"

            allowClear

          />

        </Form.Item>

      </div>

    </div>

  );

};