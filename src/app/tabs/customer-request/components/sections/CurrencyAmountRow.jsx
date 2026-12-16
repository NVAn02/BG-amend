import React from 'react';

import { Form, Input, Select, Space } from 'antd';

import { AMOUNT_DIRECTION, AMOUNT_DIRECTION_OPTIONS } from '../../constants/request-information.config.js';

import { formatAmount, parseAmount } from '../../utils/amount.utils.js';

// Số tiền sau = trước ± tăng/giảm. Chưa nhập tăng/giảm thì để trống.

const calcAfter = ({ before, direction, delta }) => {

    if (delta === '' || delta === undefined) return '';

    const b = parseAmount(before);

    const d = parseAmount(delta);

    return formatAmount(direction === AMOUNT_DIRECTION.DECREASE ? b - d : b + d);

};

/**

 * Một dòng sửa đổi số tiền theo một loại tiền. Mọi ô đều chỉnh sửa được.

 * "Số tiền sau sửa đổi" tự tính lại khi đổi trước/tăng-giảm/số tiền tăng-giảm,

 * người dùng vẫn sửa tay được.

 * @param {{ row: { currency: string, before: string, direction: string, delta: string, after?: string }, availableCurrencies: string[], onChange: (patch: object) => void }} props

 * @returns {JSX.Element}

 */

export const CurrencyAmountRow = ({ row, availableCurrencies, onChange }) => {

    // Đổi 1 trong 3 ô đầu vào → cập nhật kèm số tiền sau

    const changeWithRecalc = (patch) => {

        const next = { ...row, ...patch };

        onChange({ ...patch, after: calcAfter(next) });

    };

    const currencyOptions = availableCurrencies.map((c) => ({ value: c, label: c }));

    // Ô số tiền + chọn loại tiền (đổi loại tiền ở ô nào cũng áp dụng cho cả dòng)

    const renderAmount = (value, onValueChange) => (

        <Space.Compact block>

            <Input inputMode="decimal" placeholder="Input" value={value} onChange={(e) => onValueChange(e.target.value)} />

            <Select

                className="!w-[88px] shrink-0"

                value={row.currency}

                options={currencyOptions}

                onChange={(currency) => onChange({ currency })}

            />

        </Space.Compact>

    );

    return (

        <div className="grid grid-cols-4 gap-x-6 gap-y-3 max-[1200px]:grid-cols-2 max-[768px]:grid-cols-1">

            <Form.Item label="Số tiền bảo lãnh trước sửa đổi">

                {renderAmount(row.before, (before) => changeWithRecalc({ before }))}

            </Form.Item>

            <Form.Item label="Tăng/giảm" required>

                <Select

                    options={AMOUNT_DIRECTION_OPTIONS}

                    value={row.direction}

                    onChange={(direction) => changeWithRecalc({ direction })}

                />

            </Form.Item>

            <Form.Item label={row.direction === AMOUNT_DIRECTION.DECREASE ? 'Số tiền giảm' : 'Số tiền tăng'}>

                {renderAmount(row.delta, (delta) => changeWithRecalc({ delta }))}

            </Form.Item>

            <Form.Item label="Số tiền bảo lãnh sau sửa đổi">

                {renderAmount(row.after ?? calcAfter(row), (after) => onChange({ after }))}

            </Form.Item>

        </div>

    );

};