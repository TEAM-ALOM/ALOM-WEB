import Link from 'next/link';
import { ViewTransition } from 'react';

import { PAGE_INKS } from '@/common/lib/ink';
import { RECRUIT } from '@/common/lib/recruit';
import { Display } from '@/common/ui/Display';
import { TopBand } from '@/common/ui/TopBand';
import { EmblemStill } from '@/features/dot-field/ui/EmblemStill';

import type { ClassInfo } from '../lib/classes';
import {
  blurbOf,
  CLASS_GROUPS,
  CLASS_TITLE_SHARE,
  classesOf,
  classHref,
  classTitleTransition,
  CURRICULUM_HINT,
  CURRICULUM_PAGE_TITLE,
  curriculumLede,
} from '../lib/content';
import { GROUP_INKS } from '../lib/inks';

/** 반 하나. 위에 그 반의 점 그림, 아래에 이름과 한 줄 소개. 카드 전체가 상세로 가는 링크다. */
function ClassCard({ info }: { info: ClassInfo }) {
  return (
    <li>
      <Link href={classHref(info.slug)} className="group block -outline-offset-2">
        <EmblemStill
          slug={info.slug}
          className="aspect-square w-full opacity-75 transition-[opacity,scale] duration-300 group-hover:scale-[1.04] group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
        />
        {/* 누르면 이 이름이 상세 페이지의 제목으로 이어지며 커진다. 홈의 반 이름과 같은 전환 이름이다. */}
        <ViewTransition name={classTitleTransition(info.slug)} share={CLASS_TITLE_SHARE} default="none">
          <span className="mt-1 block w-fit text-[17px] leading-[1.3] font-semibold tracking-display-ko underline decoration-transparent underline-offset-4 group-hover:decoration-ink wide:text-[20px]">
            {info.name}
          </span>
        </ViewTransition>
        <span className="mt-1.5 block text-[13px] leading-[1.55] text-ink/65 wide:text-[14px]">{blurbOf(info)}</span>
        {info.format && <span className="mt-2 block text-[12px] text-dim wide:text-[13px]">{info.format}</span>}
      </Link>
    </li>
  );
}

/** 커리큘럼 모음: 세 묶음마다 왼쪽에 묶음 이름, 오른쪽에 점 그림이 달린 반 카드. 아카이브 목록과 같은 짜임이다. */
export function CurriculumIndex() {
  return (
    <section
      data-ink={PAGE_INKS.curriculum}
      className="relative px-[5cqw] pt-[16svh] pb-[4svh] wide:px-[2.5cqw] wide:pt-[20svh]"
    >
      <TopBand />
      <header>
        <Display as="h1" korean className="print-wipe-load block text-page [--print-delay:160ms] wide:text-page-wide">
          {CURRICULUM_PAGE_TITLE}
        </Display>
        <div className="print-fade-load mt-[6svh] [--print-delay:300ms]">
          <p className="max-w-[26rem] text-[18px] leading-[1.6] font-medium wide:max-w-none wide:text-[22px]">
            {curriculumLede(RECRUIT.generation)}
          </p>
          <p className="mt-2 text-[14px] text-dim wide:text-[15px]">{CURRICULUM_HINT}</p>
        </div>
      </header>

      <div className="print-fade-load mt-[7svh] [--print-delay:300ms]">
        {CLASS_GROUPS.map((group) => {
          const classes = classesOf(group.id);
          return (
            <section
              key={group.id}
              aria-labelledby={`group-${group.id}`}
              data-ink={GROUP_INKS[group.id]}
              className="border-t border-rule pt-5 pb-[9svh] wide:grid wide:grid-cols-[18cqw_minmax(0,1fr)] wide:gap-x-[2.5cqw] wide:pt-7"
            >
              <div className="mb-2 wide:sticky wide:top-[12svh] wide:mb-0 wide:self-start">
                <h2 id={`group-${group.id}`} className="text-lg font-semibold wide:text-[22px]">
                  {group.label}
                  <span className="ml-2 font-latin text-sm font-light text-dim tabular-nums">{classes.length}</span>
                </h2>
                <p className="mt-1.5 max-w-[16em] text-[13px] leading-[1.6] text-dim wide:text-[14px]">
                  {group.description}
                </p>
              </div>
              <ol className="grid grid-cols-2 gap-x-[5cqw] gap-y-9 wide:grid-cols-4 wide:gap-x-[2.5cqw] wide:gap-y-12">
                {classes.map((info) => (
                  <ClassCard key={info.slug} info={info} />
                ))}
              </ol>
            </section>
          );
        })}
      </div>
    </section>
  );
}
