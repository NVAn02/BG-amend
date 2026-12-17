import React, { useState } from 'react';

import { Form, Input, Select, Space } from 'antd';

import { AddRemoveButtons } from '../common/AddRemoveButtons.jsx';

import {

  DEPOSIT_ADJUST_OPTIONS,

  MOCK_ACCOUNT_OPTIONS,

  SOURCE_PARTY_OPTIONS,

} from '../../constants/request-information.config.js';

const GRID_2 = 'grid grid-cols-2 gap-x-6 gap-y-3 max-[768px]:grid-cols-1';

// TODO: thay bằng danh sách ký quỹ hiện có từ getAmendDetail

const INITIAL_DEPOSITS = Object.freeze([{ id: 'deposit-1', isNew: false, amount: '10,000', currency: 'USD' }]);

const BlockTitle = ({ children }) => <div className="text-[13px] font-bold text-slate-800">{children}</div>;

// Ô số tiền kèm loại tiền cố định

const AmountWithCurrency = ({ currency, value, disabled = false }) => (

  <Space.Compact block>

    <Input inputMode="decimal" placeholder="Input" defaultValue={value} disabled={disabled} />

    <Select className="!w-[88px] shrink-0" value={currency} disabled />

  </Space.Compact>

);

const AccountSelect = () => (

  <Select placeholder="Select" options={MOCK_ACCOUNT_OPTIONS} showSearch optionFilterProp="label" allowClear />

);

// Ký quỹ đã có: điều chỉnh tăng/giảm

const ExistingDeposit = ({ index, deposit }) => (

  <div className="space-y-3">

    <BlockTitle>Thông tin ký quỹ {index}</BlockTitle>

    <div className={GRID_2}>

      <Form.Item label="Số tiền">

        <AmountWithCurrency value={deposit.amount} currency={deposit.currency} disabled />

      </Form.Item>

      <Form.Item label="Điều chỉnh thông tin ký quỹ">

        <Select options={DEPOSIT_ADJUST_OPTIONS} defaultValue="INCREASE" />

      </Form.Item>

      <Form.Item label="Số tiền điều chỉnh" required>

        <AmountWithCurrency currency={deposit.currency} />

      </Form.Item>

      <Form.Item label="Số tài khoản trích nợ/hoàn ký quỹ" required>

        <AccountSelect />

      </Form.Item>

    </div>

  </div>

);

// Ký quỹ thêm mới

const NewDeposit = ({ index, deposit }) => (

  <div className="space-y-3">

    <BlockTitle>Thông tin ký quỹ {index}</BlockTitle>

    <div className={GRID_2}>

      <Form.Item label="Ký quỹ từ tài khoản" required>

        <Select options={SOURCE_PARTY_OPTIONS} defaultValue="APPLICANT" />

      </Form.Item>

      <div className="max-[768px]:hidden" />

      <Form.Item label="Số tiền" required>

        <AmountWithCurrency currency={deposit.currency} />

      </Form.Item>

      <Form.Item label="Số tài khoản trích nợ ký quỹ" required>

        <AccountSelect />

      </Form.Item>

    </div>

  </div>

);

/**

 * Khối "Thông tin ký quỹ": ký quỹ có sẵn + ký quỹ thêm mới.

 * @returns {JSX.Element}

 */

export const DepositInfoBlock = () => {

  const [deposits, setDeposits] = useState(INITIAL_DEPOSITS);

  const existing = deposits.filter((d) => !d.isNew);

  const added = deposits.filter((d) => d.isNew);

  const addDeposit = () =>

    setDeposits((prev) => [...prev, { id: `deposit-${Date.now()}`, isNew: true, currency: 'USD' }]);

  const removeDeposit = () =>

    setDeposits((prev) => {

      const lastNewIndex = prev.map((d) => d.isNew).lastIndexOf(true);

      return lastNewIndex === -1 ? prev : prev.filter((_, i) => i !== lastNewIndex);

    });

  return (

    <>

      {existing.map((deposit, i) => (

        <ExistingDeposit key={deposit.id} index={i + 1} deposit={deposit} />

      ))}

      <AddRemoveButtons

        addLabel="Thêm thông tin ký quỹ"

        removeLabel="Xoá thông tin ký quỹ"

        onAdd={addDeposit}

        onRemove={removeDeposit}

        canRemove={added.length > 0}

      />

      {added.map((deposit, i) => (

        <NewDeposit key={deposit.id} index={existing.length + i + 1} deposit={deposit} />

      ))}

    </>

  );

};