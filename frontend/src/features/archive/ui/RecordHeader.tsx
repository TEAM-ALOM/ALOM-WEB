import Link from 'next/link';
import { ViewTransition } from 'react';

import { TITLE_SHARE } from '@/common/lib/transitions';
import { Display } from '@/common/ui/Display';

import {
  ARCHIVE_SECTION_ID,
  formatDate,
  groupLabel,
  groupOf,
  imageCount,
  KIND_LABEL,
  recordTitleTransition,
  summaryOf,
} from '../lib/content';
import type { ArchiveEntry } from '../lib/types';

const LINK = 'underline decoration-dim underline-offset-4';

/** 기록 머리. 경로, 이름(h1), 한두 줄 소개, 묶음·날짜·기술·사진 수. */
export function RecordHeader({ entry }: { entry: ArchiveEntry }) {
  const group = groupOf(entry.slug);
  const summary = summaryOf(entry);
  const meta = [
    { label: '묶음', value: group ? groupLabel(group) : KIND_LABEL[entry.kind] },
    ...(entry.date ? [{ label: '날짜', value: formatDate(entry.date) }] : []),
    ...(entry.tags ? [{ label: '기술', value: entry.tags.join(' · ') }] : []),
    { label: '사진', value: `${imageCount(entry.blocks)}장` },
  ];

  return (
    <header className="max-w-5xl">
      <nav
        aria-label="현재 위치"
        className="print-fade-load mb-5 text-sm text-dim [--print-delay:100ms] wide:text-base"
      >
        <ol className="flex flex-wrap gap-x-2">
          <li>
            <Link href="/archive" className={LINK}>
              아카이브
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href={`/archive#${ARCHIVE_SECTION_ID[entry.kind]}`} className={LINK}>
              {KIND_LABEL[entry.kind]}
            </Link>
          </li>
        </ol>
      </nav>
      {/* 목록의 기록 이름에서 이어져 커지는 제목이라, 열릴 때 따로 찍히는 연출은 두지 않는다. */}
      <ViewTransition name={recordTitleTransition(entry.slug)} share={TITLE_SHARE} default="none">
        <Display as="h1" korean className="block w-fit text-[11cqw] [overflow-wrap:anywhere] wide:text-[5.5cqw]">
          {entry.title}
        </Display>
      </ViewTransition>
      {summary && (
        <p className="print-fade-load mt-6 max-w-[34rem] text-[19px] leading-[1.6] font-medium [--print-delay:240ms] wide:mt-8 wide:text-[24px]">
          {summary}
        </p>
      )}
      <dl className="print-fade-load mt-7 flex flex-wrap gap-x-9 gap-y-3 text-[15px] [--print-delay:300ms] wide:mt-10 wide:text-[17px]">
        {meta.map((item) => (
          <div key={item.label}>
            <dt className="text-sm text-dim">{item.label}</dt>
            <dd className="mt-0.5 font-semibold tabular-nums">{item.value}</dd>
          </div>
        ))}
      </dl>
    </header>
  );
}
