import React, { useState } from 'react';

import { Button, Form, Input } from 'antd';

import { SectionCard } from '@/components/ui/SectionCard.jsx';

import { OTHER_CLAUSES, OTHER_CLAUSE_KEYS } from '../../constants/request-information.config.js';

import { ClauseSelector } from './ClauseSelector.jsx';

import { ApplicantPartyBlock, BeneficiaryPartyBlock } from './PartyBlocks.jsx';

// Cặp Trước / Sau sửa đổi, có tiêu đề nhóm khi có bảo lãnh đối ứng

const BeforeAfterPair = ({ title }) => (

    <div className="space-y-2">

        {title && <div className="text-[12px] font-bold text-slate-800">{title}</div>}

        <div className="grid grid-cols-2 gap-x-6 gap-y-3 max-[768px]:grid-cols-1">

            <Form.Item label="Trước sửa đổi">

                <Input.TextArea rows={3} disabled />

            </Form.Item>

            <Form.Item label="Sau sửa đổi" required>

                <Input.TextArea rows={3} placeholder="Textarea" />

            </Form.Item>

        </div>

    </div>

);

// Điều khoản dạng văn bản: không đối ứng → 1 cặp; có đối ứng → cặp "Bảo lãnh chính" + "Bảo lãnh đối ứng"

const TextClauseBlock = ({ isCounterGuarantee }) =>

    isCounterGuarantee ? (

        <>

            <BeforeAfterPair title="Bảo lãnh chính" />

            <BeforeAfterPair title="Bảo lãnh đối ứng" />

        </>

    ) : (

        <BeforeAfterPair />

    );

// Điều khoản → nội dung khối hiển thị khi được chọn

const CLAUSE_BLOCKS = Object.freeze({

    [OTHER_CLAUSE_KEYS.PERFORMANCE_CONDITION]: TextClauseBlock,

    [OTHER_CLAUSE_KEYS.REDUCTION_CONDITION]: TextClauseBlock,

    [OTHER_CLAUSE_KEYS.OTHER_CONTENT]: TextClauseBlock,

    [OTHER_CLAUSE_KEYS.APPLICANT]: ApplicantPartyBlock,

    [OTHER_CLAUSE_KEYS.BENEFICIARY]: BeneficiaryPartyBlock,

});

// Có bảo lãnh đối ứng → "Bên nhận bảo lãnh" đổi thành "Bên nhận bảo lãnh chính"

const getClauseLabel = (clause, isCounterGuarantee) =>

    isCounterGuarantee && clause.key === OTHER_CLAUSE_KEYS.BENEFICIARY ? 'Bên nhận bảo lãnh chính' : clause.label;

/**

 * Section "Sửa đổi khác": chọn điều khoản → hiện khối nhập tương ứng.

 * @param {{ isCounterGuarantee?: boolean }} props

 * @returns {JSX.Element}

 */

export const OtherModificationSection = ({ isCounterGuarantee = false }) => {

    const [selected, setSelected] = useState(() => new Set());

    const clauses = OTHER_CLAUSES.map((clause) => ({

        ...clause,

        label: getClauseLabel(clause, isCounterGuarantee),

    }));

    const toggle = (key) =>

        setSelected((prev) => {

            const next = new Set(prev);

            if (next.has(key)) next.delete(key);

            else next.add(key);

            return next;

        });

    return (

        <SectionCard title="Sửa đổi khác">

            <div className="space-y-4">

                <ClauseSelector clauses={clauses} selected={selected} onToggle={toggle} />

                {clauses

                    .filter((clause) => selected.has(clause.key))

                    .map((clause) => {

                        const Block = CLAUSE_BLOCKS[clause.key];

                        return (

                            <SectionCard

                                key={clause.key}

                                title={clause.label}

                                variant="sub"

                                actions={

                                    <Button size="small" danger onClick={() => toggle(clause.key)}>

                                        Bỏ chọn

                                    </Button>

                                }

                            >

                                <Block isCounterGuarantee={isCounterGuarantee} />

                            </SectionCard>

                        );

                    })}

            </div>

        </SectionCard>

    );

};