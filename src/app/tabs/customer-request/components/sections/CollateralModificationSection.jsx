import React from 'react';

import { Form, Input, Tag } from 'antd';

import { SectionCard } from '@/components/ui/SectionCard.jsx';

import { COLLATERAL_TYPES } from '../../constants/request-information.config.js';

import { DepositInfoBlock } from './DepositInfoBlock.jsx';

import { AccountBlockadeBlock } from './AccountBlockadeBlock.jsx';

const GRID_2 = 'grid grid-cols-2 gap-x-6 gap-y-3 max-[768px]:grid-cols-1';

// Cặp Trước / Sau sửa đổi dạng văn bản

const BeforeAfterTextarea = () => (

  <div className={GRID_2}>

    <Form.Item label="Trước sửa đổi">

      <Input.TextArea rows={3} disabled />

    </Form.Item>

    <Form.Item label="Sau sửa đổi">

      <Input.TextArea rows={3} placeholder="Textarea" />

    </Form.Item>

  </div>

);

/**

 * Section "Sửa đổi biện pháp đảm bảo".

 * @returns {JSX.Element}

 */

export const CollateralModificationSection = () => (

  <SectionCard title="Sửa đổi biện pháp đảm bảo">

    <div className="space-y-4">

      <div className="space-y-1.5">

        <div className="text-[12px] font-semibold text-slate-800">Biện pháp đảm bảo của khoản bảo lãnh</div>

        <div className="flex flex-wrap gap-y-2">

          {COLLATERAL_TYPES.map((type) => (

            <Tag key={type}>{type}</Tag>

          ))}

        </div>

      </div>

      <SectionCard title="Thông tin ký quỹ" variant="sub" collapsible={false}>

        <DepositInfoBlock />

      </SectionCard>

      <SectionCard title="Thông tin phong tỏa tài khoản" variant="sub" collapsible={false}>

        <AccountBlockadeBlock />

      </SectionCard>

      <SectionCard

        title="Chi tiết Cầm cố/thế chấp bằng tài sản khác của khách hàng/bên thứ 3"

        variant="sub"

        collapsible={false}

      >

        <BeforeAfterTextarea />

      </SectionCard>

      <SectionCard title="Biện pháp bảo đảm khác" variant="sub" collapsible={false}>

        <BeforeAfterTextarea />

      </SectionCard>

    </div>

  </SectionCard>

);