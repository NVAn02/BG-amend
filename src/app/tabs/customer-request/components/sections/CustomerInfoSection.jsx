import React, { useState } from 'react';

import { Button, Checkbox, DatePicker, Form, Input } from 'antd';

import dayjs from 'dayjs';

import CopyOutlined from '@ant-design/icons/es/icons/CopyOutlined';

import { SectionCard } from '@/components/ui/SectionCard.jsx';

const DATE_FORMAT = 'DD/MM/YYYY';

const Spacer = ({ className = '' }) => <div className={`max-[1200px]:hidden ${className}`} />;

// Chặn chọn ngày sau hôm nay (giờ máy người dùng)

const disableFutureDate = (current) => Boolean(current) && current.isAfter(dayjs(), 'day');

// Input có icon sao chép ở cuối, copy đúng giá trị đang hiển thị

const CopyableInput = (props) => {

    const [text, setText] = useState(props.defaultValue ?? '');

    return (

        <Input

            {...props}

            onChange={(e) => {

                setText(e.target.value);

                props.onChange?.(e);

            }}

            suffix={

                <CopyOutlined

                    aria-label="Sao chép"

                    className="cursor-pointer text-slate-400 hover:text-slate-600"

                    onClick={() => text && navigator.clipboard?.writeText(text)}

                />

            }

        />

    );

};

const EMPTY_AUTHORIZATION = Object.freeze({ authorizationNo: '', authorizationDate: null, authorizer: '' });

// TODO: thay bằng dữ liệu từ getAmendDetail

const INITIAL_AUTHORIZATION = Object.freeze({

    authorizationNo: 'Nguyễn Văn An',

    authorizationDate: dayjs('2025-05-23'),

    authorizer: 'Nguyễn Văn An',

});

/**

 * Section "Bên đề nghị sửa đổi bảo lãnh".

 * Tích "Đại diện theo uỷ quyền" → hiện và bắt buộc nhập hàng thông tin uỷ quyền;

 * bỏ tích → ẩn hàng đó và xoá dữ liệu đã nhập.

 * @returns {JSX.Element}

 */

export const CustomerInfoSection = () => {

    const [isAuthorized, setIsAuthorized] = useState(true);

    const [authorization, setAuthorization] = useState(INITIAL_AUTHORIZATION);

    const handleAuthorizedChange = (e) => {

        const checked = e.target.checked;

        setIsAuthorized(checked);

        if (!checked) setAuthorization(EMPTY_AUTHORIZATION);

    };

    const updateAuthorization = (patch) => setAuthorization((prev) => ({ ...prev, ...patch }));

    return (

        <SectionCard

            title="Bên đề nghị sửa đổi bảo lãnh"

            actions={

                <Button type="primary" className="px-6">

                    Cập nhật

                </Button>

            }

        >

            <div className="grid grid-cols-4 gap-x-6 gap-y-4 max-[1200px]:grid-cols-2 max-[768px]:grid-cols-1">

                {/* Hàng 1 */}

                <div className="col-span-2 max-[768px]:col-span-1">

                    <Form.Item label="Tên khách hàng">

                        <CopyableInput defaultValue="Công ty ABC" />

                    </Form.Item>

                </div>

                <Spacer className="col-span-2" />

                {/* Hàng 2 */}

                <Form.Item label="Số ĐKKD/MST/QĐ thành lập">

                    <Input defaultValue="30009" />

                </Form.Item>

                <Form.Item label="Nơi cấp">

                    <Input defaultValue="Việt Nam" />

                </Form.Item>

                <Form.Item label="Ngày cấp">

                    <DatePicker

                        className="w-full"

                        format={DATE_FORMAT}

                        placeholder="Select date"

                        defaultValue={dayjs('2025-05-23')}

                        disabledDate={disableFutureDate}

                    />

                </Form.Item>

                <Form.Item label="Ghi chú ngày cấp">

                    <Input defaultValue="KH" />

                </Form.Item>

                {/* Hàng 3 */}

                <div className="col-span-2 max-[768px]:col-span-1">

                    <Form.Item label="Địa chỉ khách hàng">

                        <Input defaultValue="183 Nguyen Luong Bang" />

                    </Form.Item>

                </div>

                <Form.Item label="Điện thoại">

                    <Input defaultValue="0912345678" />

                </Form.Item>

                <Form.Item label="Fax">

                    <Input defaultValue="0243218444" />

                </Form.Item>

                {/* Hàng 4 */}

                <Form.Item label="Tên người đại diện">

                    <CopyableInput defaultValue="Nguyễn Văn An" />

                </Form.Item>

                <div className="flex items-end pb-1.5">

                    <Checkbox checked={isAuthorized} onChange={handleAuthorizedChange}>

                        Đại diện theo uỷ quyền

                    </Checkbox>

                </div>

                <Spacer className="col-span-2" />

                {/* Hàng 5 */}

                <Form.Item label="Chức vụ người đại diện">

                    <Input defaultValue="Giam doc" />

                </Form.Item>

                <Form.Item label="CCCD/HC của người đại diện">

                    <Input defaultValue="0013821873" />

                </Form.Item>

                <Form.Item label="Nơi cấp">

                    <Input defaultValue="Bo Cong An" />

                </Form.Item>

                <Form.Item label="Ngày cấp">

                    <DatePicker

                        className="w-full"

                        format={DATE_FORMAT}

                        placeholder="Select date"

                        defaultValue={dayjs('2025-05-23')}

                        disabledDate={disableFutureDate}

                    />

                </Form.Item>

                {/* Hàng 6 — chỉ hiện khi "Đại diện theo uỷ quyền" */}

                {isAuthorized && (

                    <>

                        <Form.Item label="Uỷ quyền số" required>

                            <Input

                                value={authorization.authorizationNo}

                                onChange={(e) => updateAuthorization({ authorizationNo: e.target.value })}

                            />

                        </Form.Item>

                        <Form.Item label="Ngày uỷ quyền" required>

                            <DatePicker

                                className="w-full"

                                format={DATE_FORMAT}

                                placeholder="Select date"

                                value={authorization.authorizationDate}

                                onChange={(date) => updateAuthorization({ authorizationDate: date })}

                            />

                        </Form.Item>

                        <Form.Item label="Người uỷ quyền" required>

                            <Input

                                value={authorization.authorizer}

                                onChange={(e) => updateAuthorization({ authorizer: e.target.value })}

                            />

                        </Form.Item>

                    </>

                )}

            </div>

        </SectionCard>

    );

};