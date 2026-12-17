import React from 'react';

import { Form, Input } from 'antd';

import { SectionCard } from '@/components/ui/SectionCard.jsx';

/**

 * Section "Cam kết của khách hàng".

 * @returns {JSX.Element}

 */

export const CustomerCommitmentSection = () => (

  <SectionCard title="Cam kết của khách hàng">

    <div className="space-y-4">

      <Form.Item label="Nội dung cam kết của khách hàng từ OCR">

        {/* TODO: đổ dữ liệu OCR */}

        <Input.TextArea rows={8} disabled />

      </Form.Item>

      <Form.Item label="Nội dung cam kết khác của khách hàng">

        <Input.TextArea rows={8} placeholder="Textarea" />

      </Form.Item>

    </div>

  </SectionCard>

);