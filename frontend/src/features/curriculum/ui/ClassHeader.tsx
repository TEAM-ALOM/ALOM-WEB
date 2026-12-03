import Link from 'next/link';
import { ViewTransition } from 'react';

import { RECRUIT } from '@/common/lib/recruit';

import type { ClassInfo } from '../lib/classes';
import { GROUP_LABEL } from '../lib/classes';
import { CLASS_TITLE_SHARE, classTitleTransition, CURRICULUM_HREF, CURRICULUM_PAGE_TITLE } from '../lib/content';
import { ClassName, heroSize } from './ClassName';

const LINK = 'underline decoration-dim underline-offset-4';

/** 상세 머리. 경로, 반 이름(h1), 묶음·진행 방식·기수 메타. */
export function ClassHeader({ info }: { info: ClassInfo }) {
  const meta = [
    { label: '묶음', value: GROUP_LABEL[info.group] },
    ...(info.format ? [{ label: '진행 방식', value: info.format }] : []),
    { label: '기수', value: `${RECRUIT.generation}기` },
  ];

  return (
    <header>
      <nav
        aria-label="현재 위치"
        className="print-fade-load mb-5 text-sm text-dim [--print-delay:100ms] wide:text-base"
      >
        <ol className="flex flex-wrap gap-x-2">
          <li>
            <Link href={CURRICULUM_HREF} className={LINK}>
              {CURRICULUM_PAGE_TITLE}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page">{GROUP_LABEL[info.group]}</li>
        </ol>
      </nav>
      {/* 메인의 반 이름에서 이어져 커지는 제목이라, 열릴 때 따로 찍히는 연출은 두지 않는다. */}
      <ViewTransition name={classTitleTransition(info.slug)} share={CLASS_TITLE_SHARE} default="none">
        <ClassName as="h1" name={info.name} className={`w-fit pb-[0.1em] ${heroSize(info.name)}`} />
      </ViewTransition>
      <dl className="print-fade-load mt-7 flex flex-wrap gap-x-9 gap-y-3 text-[15px] [--print-delay:300ms] wide:mt-10 wide:text-[17px]">
        {meta.map((item) => (
          <div key={item.label}>
            <dt className="text-sm text-dim">{item.label}</dt>
            <dd className="mt-0.5 font-semibold">{item.value}</dd>
          </div>
        ))}
      </dl>
    </header>
  );
}
