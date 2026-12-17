import React, { useState } from 'react';

import { Form, Input, Select, Space } from 'antd';

import {

  BLOCKADE_ADJUST_OPTIONS,

  MOCK_ACCOUNT_OPTIONS,

  SOURCE_PARTY_OPTIONS,

} from '../../constants/request-information.config.js';

const GRID_4 = 'grid grid-cols-4 gap-x-6 gap-y-3 max-[1200px]:grid-cols-2 max-[768px]:grid-cols-1';

/**

 * Khối "Thông tin phong tỏa tài khoản".

 * @returns {JSX.Element}

 */

export const AccountBlockadeBlock = () => {

  const [accountNo, setAccountNo] = useState(undefined);

  // Tên tài khoản tự điền theo số tài khoản được chọn

  const accountName = MOCK_ACCOUNT_OPTIONS.find((a) => a.value === accountNo)?.accountName ?? '';

  return (

    <>

      {/* Phong tỏa hiện tại — TODO: lấy từ getAmendDetail */}

      <div className={GRID_4}>

        <Form.Item label="Số tiền">

          <Space.Compact block>

            <Input value="10,000" disabled />

            <Select className="!w-[88px] shrink-0" value="USD" disabled />

          </Space.Compact>

        </Form.Item>

        <Form.Item label="Số tài khoản phong toả">

          <Input value="10000022222" disabled />

        </Form.Item>

        <Form.Item label="Điều chỉnh thông tin phong tỏa">

          <Select options={BLOCKADE_ADJUST_OPTIONS} defaultValue="CHANGE" />

        </Form.Item>

      </div>

      <Form.Item label="Nội dung sửa đổi phong tỏa tài khoản">

        <Input.TextArea rows={2} placeholder="Textarea" />

      </Form.Item>

      {/* Phong tỏa mới */}

      <div className={GRID_4}>

        <Form.Item label="Phong tỏa từ tài khoản" required>

          <Select options={SOURCE_PARTY_OPTIONS} defaultValue="APPLICANT" />

        </Form.Item>

        <Form.Item label="Số tiền phong tỏa mới" required>

          <Space.Compact block>

            <Input inputMode="decimal" placeholder="Input" />

            <Select className="!w-[88px] shrink-0" value="USD" disabled />

          </Space.Compact>

        </Form.Item>

        <Form.Item label="Số tài khoản phong toả" required>

          <Select

            placeholder="Select"

            options={MOCK_ACCOUNT_OPTIONS}

            value={accountNo}

            onChange={setAccountNo}

            showSearch

            optionFilterProp="label"

            allowClear

          />

        </Form.Item>

        <Form.Item label="Tên tài khoản phong toả" required>

          <Input value={accountName} disabled />

        </Form.Item>

      </div>

    </>

  );

};