import React, { Fragment, useState } from 'react';

import { DatePicker, Form, Input, Select } from 'antd';

import { SectionCard } from '@/components/ui/SectionCard.jsx';

import { AddRemoveButtons } from '../common/AddRemoveButtons.jsx';

import {

  ADVISING_BANK_MODE,

  CATALOG_TYPES,

  DEFAULT_SEND_METHOD_CODE,

  MAX_ADVISING_BANKS,

  MOCK_ACCOUNT_OPTIONS,

  SOURCE_PARTY_OPTIONS,

} from '../../constants/request-information.config.js';

import { useCustomerRequestCatalog } from '../../hooks/useCustomerRequestCatalog.js';

import { AdvisingBankBlock } from './AdvisingBankBlock.jsx';

const DATE_FORMAT = 'DD/MM/YYYY';

const ISSUE_METHOD_OPTIONS = [
  { value: 'PAPER', label: 'Bản giấy' },
  { value: 'DIGITAL', label: 'Bản điện tử ký số' },
  { value: 'SWIFT', label: 'SWIFT' },
];

const GRID_2 = 'grid grid-cols-2 gap-x-6 gap-y-3 max-[768px]:grid-cols-1';

const GRID_4 = 'grid grid-cols-4 gap-x-6 gap-y-3 max-[1200px]:grid-cols-2 max-[768px]:grid-cols-1';

const createBank = (overrides = {}) => ({

  id: `bank-${Date.now()}`,

  mode: ADVISING_BANK_MODE.NAME_ADDRESS,

  name: '',

  ...overrides,

});

const INITIAL_BANKS = Object.freeze([createBank({ id: 'bank-1' })]);

// Phần riêng của bảo lãnh đối ứng

const CounterIssuanceFields = ({ issueByOptions, feeMethodOptions }) => (

  <>

    <div className={GRID_2}>

      <Form.Item label="Cách thức sửa đổi cam kết bảo lãnh đối ứng" required>

        <Select options={issueByOptions} placeholder="Chọn cách thức phát hành" allowClear />

      </Form.Item>

      <Form.Item label="Cách thức thu phí sửa đổi và xuất hóa đơn">

        <Select options={feeMethodOptions} placeholder="Chọn cách thức thu phí" allowClear />

      </Form.Item>

      <Form.Item label="Cách thức gửi sửa đổi cam kết bảo lãnh đối ứng">

        <Input.TextArea rows={2} placeholder="Textarea" />

      </Form.Item>

    </div>

    <Form.Item label="Phí sửa đổi bảo lãnh">

      <Input.TextArea rows={3} placeholder="Textarea" />

    </Form.Item>

  </>

);

/**

 * Section "Cách thức phát hành sửa đổi cam kết bảo lãnh".

 * - Không đối ứng: cách thức + ngân hàng thông báo + người nhận/email/phí.

 * - Có đối ứng: khối "Bảo lãnh chính" (cách thức + chỉ dẫn cụ thể + ngân hàng thông báo)

 *   và khối "Bảo lãnh đối ứng"; người nhận/email/phí không hiển thị.

 * "Nội dung đề nghị khác" luôn nằm chung ở cuối.

 * @param {{ isCounterGuarantee?: boolean }} props

 * @returns {JSX.Element}

 */

export const IssuanceMethodSection = ({ isCounterGuarantee = false }) => {

  const issueByOptions = useCustomerRequestCatalog(CATALOG_TYPES.ISSUE_BY);

  const sendMethodOptions = useCustomerRequestCatalog(CATALOG_TYPES.SEND_METHOD);

  const feeMethodOptions = useCustomerRequestCatalog(CATALOG_TYPES.FEE_METHOD);

  const [banks, setBanks] = useState(INITIAL_BANKS);

  const [issueMethod, setIssueMethod] = useState();

  // Controlled để giá trị mặc định vẫn đúng khi danh mục tải xong sau lần render đầu

  const [sendMethod, setSendMethod] = useState(DEFAULT_SEND_METHOD_CODE);

  const updateBank = (id, patch) =>

    setBanks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));

  const addBank = () => setBanks((prev) => [...prev, createBank()]);

  const removeBank = () => setBanks((prev) => prev.slice(0, -1));

  // Phần chung: cách thức sửa đổi/gửi + ngân hàng thông báo

  const methodFields = (

    <div className={GRID_2}>

      <Form.Item label="Cách thức sửa đổi cam kết bảo lãnh" required>

        <Select
          options={ISSUE_METHOD_OPTIONS}
          value={issueMethod}
          onChange={setIssueMethod}
          placeholder="Chọn cách thức phát hành"
          allowClear
        />

      </Form.Item>

      <Form.Item label="Cách thức gửi sửa đổi cam kết bảo lãnh">

        <Select placeholder="Select" options={sendMethodOptions} value={sendMethod} onChange={setSendMethod} />

      </Form.Item>

    </div>

  );

  // Nút thêm/xoá nằm sau ngân hàng thứ nhất, đúng như thiết kế

  const bankFields = banks.map((bank, index) => (

    <Fragment key={bank.id}>

      <AdvisingBankBlock bank={bank} onChange={(patch) => updateBank(bank.id, patch)} />

      {index === 0 && (

        <AddRemoveButtons

          addLabel="Thêm ngân hàng thông báo"

          removeLabel="Xoá ngân hàng thông báo"

          onAdd={addBank}

          onRemove={removeBank}

          canAdd={banks.length < MAX_ADVISING_BANKS}

          canRemove={banks.length > 1}

        />

      )}

    </Fragment>

  ));

  // Chỉ có khi KHÔNG có bảo lãnh đối ứng: người nhận cam kết, email, phí

  const deliveryAndFeeFields = (

    <>

      {issueMethod === 'PAPER' && (
        <div className={GRID_4}>

          <Form.Item label="NHCT giao cam kết cho Ông/Bà">

            <Input placeholder="Input" />

          </Form.Item>

          <Form.Item label="CCCD/Hộ chiếu số">

            <Input placeholder="Input" />

          </Form.Item>

          <Form.Item label="Ngày cấp">

            <DatePicker className="w-full" format={DATE_FORMAT} placeholder="Select date" />

          </Form.Item>

          <Form.Item label="Nơi cấp">

            <Input placeholder="Input" />

          </Form.Item>

        </div>
      )}

      {issueMethod === 'DIGITAL' && (
        <div className={GRID_2}>

          <Form.Item label="Email được chỉ định">

            <Input placeholder="Input" type="email" />

          </Form.Item>

        </div>
      )}

      <div className={GRID_2}>

        <Form.Item label="Mức phí sửa đổi">

          <Input.TextArea rows={2} placeholder="Textarea" />

        </Form.Item>

        <Form.Item label="Thời điểm thu phí">

          <Input.TextArea rows={2} placeholder="Textarea" />

        </Form.Item>

        <Form.Item label="Thu phí từ tài khoản">

          <Select options={SOURCE_PARTY_OPTIONS} defaultValue="APPLICANT" />

        </Form.Item>

        <Form.Item label="Tài khoản thu phí">

          <Select placeholder="Select" options={MOCK_ACCOUNT_OPTIONS} showSearch optionFilterProp="label" allowClear />

        </Form.Item>

      </div>

    </>

  );

  const otherRequest = (

    <Form.Item label="Nội dung đề nghị khác">

      <Input.TextArea rows={3} placeholder="Textarea" />

    </Form.Item>

  );

  return (

    <SectionCard title="Cách thức phát hành sửa đổi cam kết bảo lãnh">

      <div className="space-y-4">

        {isCounterGuarantee ? (

          <>

            <SectionCard title="Bảo lãnh chính" variant="sub" collapsible={false}>

              {methodFields}

              <Form.Item label="Chỉ dẫn cụ thể gửi cam kết bảo lãnh">

                <Input.TextArea rows={2} placeholder="Textarea" />

              </Form.Item>

              {issueMethod === 'SWIFT' && bankFields}

            </SectionCard>

            <SectionCard title="Bảo lãnh đối ứng" variant="sub" collapsible={false}>

              <CounterIssuanceFields issueByOptions={issueByOptions} feeMethodOptions={feeMethodOptions} />

            </SectionCard>

          </>

        ) : (

          <>

            {methodFields}

            {issueMethod === 'SWIFT' && bankFields}

            {deliveryAndFeeFields}

          </>

        )}

        {otherRequest}

      </div>

    </SectionCard>

  );

};
