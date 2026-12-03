import Link from 'next/link';
import type { ReactNode } from 'react';

import { Display } from '@/common/ui/Display';
import { OpenMark } from '@/common/ui/OpenMark';

import type { Activity } from '../lib/content';
import { ACTIVITIES } from '../lib/content';

const SECTION_TITLE = '아롬의 활동';

export function ActivityPlate({ activity, index }: { activity: Activity; index: number }) {
  const [first, second] = activity.titleParts;
  const { records } = activity;
  // 세 글자 제목은 두 글자 크기로는 오른쪽 위 목록과 겹치므로 모바일에서 작게 쓴다.
  const isLong = activity.titleParts.some((part) => part.length > 2);
  const size = isLong ? 'text-act-long' : 'text-act';
  const descTop = isLong
    ? 'top-[calc(9svh_+_var(--text-act-long)_+_18px)]'
    : 'top-[calc(9svh_+_var(--text-act)_+_18px)]';

  return (
    <section
      id={activity.id}
      data-plate={`activity-${index + 1}`}
      data-plate-label={activity.label}
      className="relative min-h-svh snap-start overflow-hidden"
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
            </Display>
          )}
          {second && (
            <Display
              korean
              className={`print-wipe absolute right-[4.5cqw] bottom-[5svh] [--print-from:0.5] [--print-to:0.74] ${size} wide:right-[2.2cqw] wide:text-act-wide`}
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
          className={`print-fade absolute right-[5cqw] left-[5cqw] max-w-[30em] [--print-from:0.56] [--print-to:0.76] ${descTop} wide:top-auto wide:right-auto wide:bottom-[7svh] wide:left-[2.5cqw] wide:w-[30cqw] wide:max-w-none`}
        >
          <p className="text-[15px] leading-[1.6] wide:text-[17px]">{activity.description}</p>
          <h3 id={`${activity.id}-records`} className="mt-3 mb-1 text-[13px] text-dim wide:mt-4 wide:text-sm">
            {records.title}
          </h3>
          {/* 한 줄은 화면 오른쪽 끝까지 이어지고, 끝이 옅어져서 더 있다는 것을 알린다. */}
          <div className="-mr-[5cqw] flex [scrollbar-width:none] overflow-x-auto border-t border-rule [mask-image:linear-gradient(to_right,black_82%,transparent)] pr-[12cqw] wide:mr-0 wide:block wide:overflow-visible wide:border-0 wide:[mask-image:none] wide:pr-0">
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
        </div>
      ) : (
        <div
          className={`print-fade absolute right-[5cqw] left-[5cqw] max-w-[30em] [--print-from:0.56] [--print-to:0.76] ${descTop} wide:top-auto wide:right-auto wide:bottom-[7svh] wide:left-[2.5cqw] wide:max-w-[24em]`}
        >
          <p className="text-[15px] leading-[1.6] wide:text-[19px]">{activity.description}</p>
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
