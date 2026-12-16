import React from 'react';

import { Checkbox } from 'antd';

import { SectionCard } from '@/components/ui/SectionCard.jsx';

/**

 * Khối "Chọn các điều khoản để sửa đổi".

 * @param {{ clauses: Array<{ key: string, label: string }>, selected: Set<string>, onToggle: (key: string) => void }} props

 * @returns {JSX.Element}

 */

export const ClauseSelector = ({ clauses, selected, onToggle }) => (

    <SectionCard title="Chọn các điều khoản để sửa đổi" variant="sub" collapsible={false}>

        <div className="grid grid-cols-3 gap-x-6 gap-y-2 max-[1200px]:grid-cols-2 max-[768px]:grid-cols-1">

            {clauses.map((clause) => (

                <Checkbox key={clause.key} checked={selected.has(clause.key)} onChange={() => onToggle(clause.key)}>

                    {clause.label}

                </Checkbox>

            ))}

        </div>

    </SectionCard>

);