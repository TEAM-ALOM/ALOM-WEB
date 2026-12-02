import { Display } from '@/common/ui/Display';
import { PlateLabel } from '@/common/ui/PlateLabel';

import type { Activity } from '../lib/content';
import { ACTIVITIES } from '../lib/content';

const SECTION_TITLE = '아롬의 활동';

export function ActivityPlate({ activity, index }: { activity: Activity; index: number }) {
  const [first, second] = activity.titleParts;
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
      className="relative min-h-svh snap-start overflow-hidden"
    >
      <PlateLabel as="p">{SECTION_TITLE}</PlateLabel>
      <h2>
        <span className="sr-only">{activity.name}</span>
        <span aria-hidden="true">
          {first && (
            <Display
              korean
              className={`absolute top-[9svh] left-[4.5vw] ${size} wide:top-[11svh] wide:left-[2.2vw] wide:text-act-wide`}
            >
              {first}
            </Display>
          )}
          {second && (
            <Display
              korean
              className={`absolute right-[4.5vw] bottom-[5svh] ${size} wide:right-[2.2vw] wide:text-act-wide`}
            >
              {second}
            </Display>
          )}
        </span>
      </h2>
      <nav
        aria-label={SECTION_TITLE}
        className="absolute top-[9.6svh] right-[5vw] text-right text-[13px] leading-[1.75] wide:top-[12svh] wide:right-[2.5vw] wide:text-[15px]"
      >
        <ul>
          {ACTIVITIES.map((other) => (
            <li key={other.id}>
              <a
                href={`#${other.id}`}
                aria-current={other.id === activity.id ? 'true' : undefined}
                className="text-dim aria-[current=true]:font-semibold aria-[current=true]:text-ink"
              >
                {other.name}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <p
        className={`absolute right-[5vw] left-[5vw] max-w-[30em] text-[15px] leading-[1.6] ${descTop} wide:top-auto wide:right-auto wide:bottom-[7svh] wide:left-[2.5vw] wide:max-w-[24em] wide:text-[19px]`}
      >
        {activity.description}
      </p>
    </section>
  );
}
