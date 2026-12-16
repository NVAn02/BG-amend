import React, { useState } from 'react';

import { Form, Input, Select, Space } from 'antd';

import { SectionCard } from '@/components/ui/SectionCard.jsx';

import { AddRemoveButtons } from '../common/AddRemoveButtons.jsx';

import {

    AMOUNT_DIRECTION,

    CURRENCIES,

    MAX_CURRENCY_ROWS,

} from '../../constants/request-information.config.js';

import { CurrencyAmountRow } from './CurrencyAmountRow.jsx';

const createRow = (currency, overrides = {}) => ({

    id: `${currency}-${Date.now()}`,

    currency,

    before: '0',

    direction: AMOUNT_DIRECTION.INCREASE,

    delta: '',

    isNew: true,

    ...overrides,

});

// TODO: thay bằng dữ liệu từ getAmendDetail

const INITIAL_MAIN_ROWS = Object.freeze([

    createRow('VND', { id: 'VND', before: '1,000,000,000', isNew: false }),

    createRow('USD', { id: 'USD', before: '10,000', isNew: false }),

]);

const INITIAL_COUNTER_ROWS = Object.freeze([createRow('USD', { id: 'counter-USD', before: '10,000', isNew: false })]);

// Một khối số tiền (chính hoặc đối ứng), tự quản lý danh sách dòng

const AmountGroup = ({ title, initialRows }) => {

    const [rows, setRows] = useState(initialRows);

    const usedCurrencies = rows.map((r) => r.currency);

    const updateRow = (id, patch) =>

        setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));

    const addRow = () => {

        const currency = CURRENCIES.find((c) => !usedCurrencies.includes(c));

        if (currency) setRows((prev) => [...prev, createRow(currency)]);

    };

    // Xoá dòng cuối cùng, luôn giữ lại ít nhất 1 dòng

    const removeRow = () => setRows((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));

    return (

        <div className="space-y-4">

            {title && <div className="text-[13px] font-bold text-slate-800">{title}</div>}

            {rows.map((row) => (

                <CurrencyAmountRow

                    key={row.id}

                    row={row}

                    availableCurrencies={CURRENCIES.filter((c) => c === row.currency || !usedCurrencies.includes(c))}

                    onChange={(patch) => updateRow(row.id, patch)}

                />

            ))}

            <AddRemoveButtons

                addLabel="Thêm loại tiền"

                removeLabel="Xoá loại tiền"

                onAdd={addRow}

                onRemove={removeRow}

                showAdd={rows.length < MAX_CURRENCY_ROWS}

                showRemove={rows.length > 1}

            />

            <div className="grid grid-cols-4 gap-x-6 max-[1200px]:grid-cols-2 max-[768px]:grid-cols-1">

                <Form.Item label="Số tiền đề nghị phát hành bảo lãnh">

                    {/* TODO: lấy từ dữ liệu bảo lãnh */}

                    <Space.Compact block>

                        <Input value="10,000" disabled />

                        <Select className="!w-[88px] shrink-0" value="CNY" disabled />

                    </Space.Compact>

                </Form.Item>

            </div>

        </div>

    );

};

/**

 * Section "Sửa đổi số tiền bảo lãnh".

 * Có bảo lãnh đối ứng → thêm khối "Số tiền bảo lãnh đối ứng" bên dưới.

 * @param {{ isCounterGuarantee?: boolean }} props

 * @returns {JSX.Element}

 */

export const AmountModificationSection = ({ isCounterGuarantee = false }) => (

    <SectionCard title="Sửa đổi số tiền bảo lãnh">

        <div className="space-y-6">

            <AmountGroup

                title={isCounterGuarantee ? 'Số tiền bảo lãnh chính' : ''}

                initialRows={INITIAL_MAIN_ROWS}

            />

            {isCounterGuarantee && (

                <AmountGroup title="Số tiền bảo lãnh đối ứng" initialRows={INITIAL_COUNTER_ROWS} />

            )}

        </div>

    </SectionCard>

);