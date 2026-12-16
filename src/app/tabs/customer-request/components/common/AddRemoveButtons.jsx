import React from 'react';

import { Button } from 'antd';

import PlusCircleOutlined from '@ant-design/icons/es/icons/PlusCircleOutlined';

import MinusCircleOutlined from '@ant-design/icons/es/icons/MinusCircleOutlined';

/**

 * Cặp nút "Thêm …" / "Xoá …" cho danh sách lặp.

 * canAdd/canRemove: làm mờ nút · showAdd/showRemove: ẩn hẳn nút.

 * @param {{ addLabel: string, removeLabel: string, onAdd: () => void, onRemove: () => void, canAdd?: boolean, canRemove?: boolean, showAdd?: boolean, showRemove?: boolean }} props

 * @returns {JSX.Element}

 */

export const AddRemoveButtons = ({

    addLabel,

    removeLabel,

    onAdd,

    onRemove,

    canAdd = true,

    canRemove = true,

    showAdd = true,

    showRemove = true,

}) => (

    <div className="flex flex-wrap gap-3">

        {showAdd && (

            <Button type="primary" ghost icon={<PlusCircleOutlined />} onClick={onAdd} disabled={!canAdd}>

                {addLabel}

            </Button>

        )}

        {showRemove && (

            <Button danger icon={<MinusCircleOutlined />} onClick={onRemove} disabled={!canRemove}>

                {removeLabel}

            </Button>

        )}

    </div>

);