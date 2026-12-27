import Link from 'next/link';
import { ViewTransition } from 'react';

import { PLATE_INKS } from '@/common/lib/ink';
import { Display } from '@/common/ui/Display';
import { OpenMark } from '@/common/ui/OpenMark';
import { PlateLabel } from '@/common/ui/PlateLabel';

import {
  CLASS_TITLE_SHARE,
  classHref,
  classTitleTransition,
  CURRICULUM_ALL_LABEL,
  CURRICULUM_HINT,
  CURRICULUM_HREF,
  CURRICULUM_ID,
  CURRICULUM_TITLE,
  TRACKS,
} from '../lib/content';

// 판이 들어오는 진행(100svh 비율)에서 글자가 찍히는 구간. 두 번째 갈래는 조금 늦게 찍힌다.
const PRINT_WINDOWS = [
  { title: '[--print-from:0.3] [--print-to:0.5]', body: '[--print-from:0.42] [--print-to:0.6]' },
  { title: '[--print-from:0.42] [--print-to:0.62]', body: '[--print-from:0.54] [--print-to:0.72]' },
] as const;

export function Curriculum() {
  return (
    <section
      id={CURRICULUM_ID}
      data-plate="curriculum"
      data-ink={PLATE_INKS.curriculum}
      data-plate-label={CURRICULUM_TITLE}
      className="relative flex min-h-screen-now snap-start snap-always flex-col overflow-hidden px-[5cqw] pt-[8.5svh] pb-[4.5svh] wide:flex-row wide:justify-between wide:px-[2.5cqw] wide:pt-[15svh] wide:pb-[8svh] short:pb-[2.5svh]"
    >
      <PlateLabel>{CURRICULUM_TITLE}</PlateLabel>
      {/* 갈래 묶음보다 앞에 둔다. 뒤에 두면 마지막 갈래에 거는 last: 규칙이 어긋난다. */}
      <p className="print-fade absolute bottom-[8svh] left-[2.5cqw] hidden text-sm text-dim [--print-from:0.54] [--print-to:0.72] wide:block">
        {CURRICULUM_HINT}
      </p>
      {TRACKS.map((track, index) => {
        const windows = PRINT_WINDOWS[index] ?? PRINT_WINDOWS[0];
        return (
          <div
            key={track.id}

            className="last:mt-auto last:text-right wide:w-[27cqw] wide:last:mt-0 wide:last:self-end"
          >
            <Display
              as="h3"
              id={`${track.id}-title`}
              className={`print-wipe block text-track wide:text-track-wide ${windows.title}`}
            >
              {track.name}
            </Display>
            <p
              className={`print-fade mt-3 mb-2.5 text-sm text-dim wide:mt-[18px] wide:mb-3.5 wide:text-base short:mt-2 short:mb-2 ${windows.body}`}
            >
              <span data-dot-clear="">{track.description}</span>
            </p>
            <ol aria-labelledby={`${track.id}-title`} className={`print-fade ${windows.body}`}>
              {track.courses.map((course) => (
                <li key={course.slug} className="border-t border-rule">
                  <Link
                    href={classHref(course.slug)}
                    className={`group flex items-center gap-3 py-2 text-base leading-[1.35] font-medium -outline-offset-2 wide:py-3 wide:text-[19px] short:py-1.5 short:text-[15px] ${index === 0 ? 'justify-between' : 'justify-end'}`}
                  >
                    {/* 누르면 이 글자가 상세 페이지의 제목으로 이어지며 커진다. */}
                    <ViewTransition name={classTitleTransition(course.slug)} share={CLASS_TITLE_SHARE} default="none">
                      <span className="underline decoration-transparent underline-offset-4 group-hover:decoration-ink">
                        {course.name}
                      </span>
                    </ViewTransition>
                    <OpenMark />
                  </Link>
                </li>
              ))}
            </ol>
            {/* 첫 갈래 아래에만 둔다. 반을 모두 모은 페이지로 간다. */}
            {index === 0 && (
              <Link
                href={CURRICULUM_HREF}
                className={`print-fade flex items-center justify-between gap-3 border-t border-rule py-2 text-base leading-[1.35] text-dim -outline-offset-2 hover:text-ink wide:py-3 wide:text-[19px] short:py-1.5 short:text-[15px] ${windows.body}`}
              >
                <span data-dot-clear="">{CURRICULUM_ALL_LABEL}</span>
                <span data-dot-clear="">
                  <OpenMark />
                </span>
              </Link>
            )}
          </div>
        );
      })}
    </section>
  );
}
