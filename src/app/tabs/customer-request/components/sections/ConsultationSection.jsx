import React, { useState } from 'react';

import { Checkbox, Form, Input } from 'antd';

/**

 * Khối nền trắng không tiêu đề: xin ý kiến + nút xử lý cuối màn.

 * @returns {JSX.Element}

 */

export const ConsultationSection = () => {

  const [consultBranch, setConsultBranch] = useState(false);

  const [consultHeadOffice, setConsultHeadOffice] = useState(false);

  return (

    <section className="space-y-4 rounded-md border border-slate-200 bg-white px-5 py-5 shadow-sm">

      <div className="grid grid-cols-4 gap-x-6 gap-y-3 max-[1200px]:grid-cols-2 max-[768px]:grid-cols-1">

        <div className="space-y-1.5">

          <Checkbox checked={consultBranch} onChange={(e) => setConsultBranch(e.target.checked)}>

            Xin ý kiến nội bộ chi nhánh

          </Checkbox>

          {/* TODO: đổi sang multi-select cán bộ khi có API */}

          {consultBranch && <Input placeholder="Chọn cán bộ xin ý kiến" />}

        </div>

        <Checkbox checked={consultHeadOffice} onChange={(e) => setConsultHeadOffice(e.target.checked)}>

          Xin ý kiến Trụ sở chính

        </Checkbox>

        {/* Figma đang để mờ → tạm disabled, cần BA xác nhận điều kiện mở */}

        <Checkbox disabled>Xin ý kiến cấp cao Trụ sở chính</Checkbox>

      </div>

      <Form.Item label="Nội dung cần xin ý kiến">

        <Input.TextArea rows={3} placeholder="Textarea" />

      </Form.Item>

    </section>

  );

};