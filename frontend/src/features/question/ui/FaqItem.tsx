'use client';

import Link from 'next/link';
import { useId, useState } from 'react';

import { OpenMark } from '@/common/ui/OpenMark';

import type { Faq } from '../lib/content';

// 답이 펼쳐지는 움직임. 높이는 격자 행(0fr → 1fr)으로 늘려 답의 길이를 재지 않아도 되고,
// 글은 높이가 열리는 동안 조금 늦게 떠오른다. 닫을 때는 글이 먼저 빠진다.
const EASE = 'ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none';

/** 질문 하나. 누르면 답이 부드럽게 펼쳐진다. 끝의 십자는 세로줄이 누워 가로줄만 남는다. */
export function FaqItem({ faq }: { faq: Faq }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <li className="border-t border-rule">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className="flex w-full cursor-pointer items-baseline justify-between gap-6 py-5 text-left -outline-offset-2 wide:py-6"
        >
          <span className="text-[19px] leading-[1.4] font-semibold tracking-display-ko wide:text-[clamp(20px,1.7cqw,25px)]">
            {faq.question}
          </span>
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            className="size-4 shrink-0 translate-y-0.5 wide:size-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          >
            <path d="M1 8h14" />
            <path
              d="M8 1v14"
              className={`origin-center transition-transform duration-[380ms] ${EASE} ${open ? 'rotate-90' : ''}`}
            />
          </svg>
        </button>
      </h3>
      {/* 닫힌 답은 inert라 탭으로 들어가지 않고 읽어 주지도 않는다. */}
      <div
        id={panelId}
        inert={!open}
        className={`grid transition-[grid-template-rows] duration-[380ms] ${EASE} ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
      >
        <div className="min-h-0 overflow-hidden">
          <div
            className={`max-w-[40rem] pb-7 transition-[opacity,translate] ${EASE} wide:pb-9 ${
              open ? 'opacity-100 delay-75 duration-[380ms]' : '-translate-y-2 opacity-0 duration-150'
            }`}
          >
            {faq.answer.map((paragraph) => (
              <p key={paragraph} className="mt-2 text-[15px] leading-[1.75] text-ink/80 first:mt-0 wide:text-[17px]">
                {paragraph}
              </p>
            ))}
            {faq.link && (
              <Link
                href={faq.link.href}
                className="group mt-4 inline-flex items-center gap-2 border-b border-ink pb-0.5 text-[15px] font-medium wide:text-base"
              >
                {faq.link.label}
                <OpenMark />
              </Link>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}
