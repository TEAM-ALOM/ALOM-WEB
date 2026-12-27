import Link from 'next/link';
import type { ReactNode } from 'react';

import { PLATE_INKS } from '@/common/lib/ink';
import { Display } from '@/common/ui/Display';
import { OpenMark } from '@/common/ui/OpenMark';

import type { Activity } from '../lib/content';
import { ACTIVITIES } from '../lib/content';

const SECTION_TITLE = '아롬의 활동';

/** 좁은 화면에서 한 줄의 글자 수(2, 3, 4 이상)에 따른 제목 크기와, 그 아래 설명이 시작하는 높이 */
const NARROW_TITLE = {
  2: { size: 'text-act', descTop: 'top-[calc(9svh_+_var(--text-act)_+_18px)]' },
  3: { size: 'text-act-long', descTop: 'top-[calc(9svh_+_var(--text-act-long)_+_18px)]' },
  4: { size: 'text-act-four', descTop: 'top-[calc(9svh_+_var(--text-act-four)_+_18px)]' },
} as const;

export function ActivityPlate({ activity, index }: { activity: Activity; index: number }) {
  const [first, second] = activity.titleParts;
  const { records } = activity;
  const oneLine = Boolean(activity.narrowOneLine && second);
  // 좁은 화면의 제목 크기는 한 줄에 놓이는 글자 수로 정한다. 세 글자부터는 두 글자 크기로는 오른쪽 위 목록과 겹친다.
  const longest = oneLine
    ? activity.titleParts.join('').length
    : Math.max(...activity.titleParts.map((part) => part.length));
  const { size, descTop } = NARROW_TITLE[Math.min(4, Math.max(2, longest)) as 2 | 3 | 4];
  // 한 줄 제목인 판은 기록 묶음을 판 바닥 가까이까지 늘이고, 남는 높이를 그림 자리로 알린다(data-dot-room).
  // 그림은 그 자리의 한가운데에 놓이고 자리에 맞게 줄어든다. 화면 높이가 달라도 기록 줄과 겹치지 않는다.
  const roomed = oneLine ? 'bottom-[6svh] flex flex-col' : '';

  return (
    <section
      id={activity.id}
      data-plate={`activity-${index + 1}`}
      data-ink={PLATE_INKS.activities[index]}
      data-plate-label={activity.label}
      className="relative min-h-screen-now snap-start snap-always overflow-hidden"
    >
      <h2>
        <span className="sr-only">{activity.name}</span>
        <span aria-hidden="true">
          {first && (
            <Display
              korean
              className={`print-wipe absolute top-[9svh] left-[4.5cqw] [--print-from:0.3] [--print-to:0.5] ${size} wide:top-[11svh] wide:left-[2.2cqw] wide:text-act-wide`}
            >
              {first}
              {oneLine && <span className="wide:hidden">{second}</span>}
            </Display>
          )}
          {second && (
            <Display
              korean
              className={`print-wipe absolute right-[4.5cqw] bottom-[5svh] [--print-from:0.5] [--print-to:0.74] ${size} ${oneLine ? 'hidden wide:block' : ''} wide:right-[2.2cqw] wide:text-act-wide`}
            >
              {second}
            </Display>
          )}
        </span>
      </h2>
      <nav
        aria-label={SECTION_TITLE}
        className="print-fade absolute top-[9.6svh] right-[5cqw] text-right text-[13px] leading-[1.75] [--print-from:0.4] [--print-to:0.55] wide:top-[12svh] wide:right-[2.5cqw] wide:text-[15px]"
      >
        <ul>
          {ACTIVITIES.map((other) => (
            <li key={other.id}>
              <a
                href={`#${other.id}`}
                aria-current={other.id === activity.id ? 'true' : undefined}
                className="block pl-6 text-dim aria-[current=true]:font-semibold aria-[current=true]:text-ink"
              >
                {other.name}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {records ? (
        // 모바일에서는 기록을 가로로 넘기는 한 줄로 둔다. 세로로 쌓으면 화면 가운데를 다 차지해서 점 그림이 놓일 자리가 없다.
        // 넓은 화면에서는 왼쪽 아래에 세로로 쌓는다.
        <div
          className={`print-fade absolute right-[5cqw] left-[5cqw] max-w-[30em] [--print-from:0.56] [--print-to:0.76] ${descTop} ${roomed} wide:top-auto wide:right-auto wide:bottom-[7svh] wide:left-[2.5cqw] wide:block wide:w-[30cqw] wide:max-w-none`}
        >
          <p className="quiet-sky text-[15px] leading-[1.6] wide:text-[17px]">{activity.description}</p>
          <h3 id={`${activity.id}-records`} className="mt-3 mb-1 quiet-sky text-[13px] text-dim wide:mt-4 wide:text-sm">
            {records.title}
          </h3>
          {/* 한 줄은 화면 오른쪽 끝까지 이어지고, 끝이 옅어져서 더 있다는 것을 알린다. */}
          <div className="-mr-[5cqw] flex [scrollbar-width:none] overflow-x-auto border-t border-rule quiet-sky [mask-image:linear-gradient(to_right,black_82%,transparent)] pr-[12cqw] wide:mr-0 wide:block wide:overflow-visible wide:border-0 wide:[mask-image:none] wide:pr-0">
            <ul aria-labelledby={`${activity.id}-records`} className="flex shrink-0 wide:block">
              {records.items.map((item) => (
                <li key={item.href} className="shrink-0 wide:border-t wide:border-rule">
                  <RecordRow href={item.href}>
                    <span className="min-w-0 underline decoration-transparent underline-offset-4 group-hover:decoration-ink">
                      {item.label}
                      {item.note && (
                        <span className="ml-2 hidden text-[13px] font-normal text-dim wide:inline">{item.note}</span>
                      )}
                    </span>
                  </RecordRow>
                </li>
              ))}
            </ul>
            <div className="shrink-0 wide:border-t wide:border-rule">
              <RecordRow href={records.more.href} className="text-dim hover:text-ink">
                <span>{records.more.label}</span>
              </RecordRow>
            </div>
          </div>
          {oneLine && <div data-dot-room aria-hidden="true" className="min-h-0 flex-1 wide:hidden" />}
        </div>
      ) : (
        <div
          className={`print-fade absolute right-[5cqw] left-[5cqw] max-w-[30em] [--print-from:0.56] [--print-to:0.76] ${descTop} wide:top-auto wide:right-auto wide:bottom-[7svh] wide:left-[2.5cqw] wide:max-w-[24em]`}
        >
          <p className="quiet-sky text-[15px] leading-[1.6] wide:text-[19px]">{activity.description}</p>
          {activity.more && (
            <Link
              href={activity.more.href}
              className="group mt-3 inline-flex min-h-11 items-center gap-1.5 text-[15px] font-medium underline decoration-dim underline-offset-4 -outline-offset-2 hover:decoration-ink wide:mt-4 wide:min-h-0 wide:text-[17px]"
            >
              {activity.more.label}
              <OpenMark />
            </Link>
          )}
        </div>
      )}
    </section>
  );
}

/** 아카이브의 기록으로 가는 줄. 줄 전체가 링크이고 화살표가 끝에 붙는다. 모바일에서는 옆으로 나란히 놓이는 낱개다. */
function RecordRow({ href, className = '', children }: { href: string; className?: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={`group flex min-h-11 items-center gap-1.5 pr-5 text-[15px] leading-[1.35] font-medium whitespace-nowrap -outline-offset-2 wide:min-h-0 wide:justify-between wide:gap-3 wide:py-2 wide:pr-0 wide:whitespace-normal ${className}`}
    >
      {children}
      <OpenMark />
    </Link>
  );
}
