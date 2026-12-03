import Image from 'next/image';

import type { ClassInfo } from '../lib/classes';
import { ClassSection } from './ClassSection';

const BODY = 'text-[17px] leading-[1.75] wide:text-[18px]';
// 이 길이를 넘는 줄은 큰 문장으로 쓰면 글 덩어리가 되어 본문 크기로 쓴다.
const LONG_LINE = 90;
const ROW = 'border-t border-rule py-3.5';

/** 반 데이터를 구역으로 풀어 놓는다. 내용이 없는 구역은 제목째 그리지 않는다. */
export function ClassSections({ info }: { info: ClassInfo }) {
  const { summary, process, steps, weeks, reasons, recommended, reviews, photos, format } = info;

  return (
    <div className="mt-[9svh] wide:mt-[12svh]">
      {summary.length > 0 && (
        <ClassSection id="summary" title="무엇을 배우나">
          <ul className="space-y-6 wide:space-y-8">
            {summary.map((line) => (
              <li
                key={line}
                className={
                  line.length > LONG_LINE
                    ? 'text-[17px] leading-[1.75] font-medium wide:text-[19px]'
                    : 'text-[22px] leading-[1.45] font-semibold wide:text-[30px]'
                }
              >
                {line}
              </li>
            ))}
          </ul>
        </ClassSection>
      )}

      {(process.length > 0 || steps.length > 0 || format) && (
        <ClassSection id="process" title="어떻게 진행되나">
          {format && (
            <p className="mb-6 text-[15px]">
              <span className="text-dim">진행 방식</span> <b className="font-semibold">{format}</b>
            </p>
          )}
          {steps.length > 0 && (
            <ol aria-label="진행 순서" className="mb-8 flex flex-col wide:flex-row wide:gap-4">
              {steps.map((step, index) => (
                <li key={step} className={`${ROW} wide:flex-1`}>
                  <span className="block text-sm text-dim tabular-nums">{String(index + 1).padStart(2, '0')}</span>
                  <span className="mt-1 block text-lg font-semibold">{step}</span>
                </li>
              ))}
            </ol>
          )}
          <div className="space-y-4">
            {process.map((paragraph) => (
              <p key={paragraph} className={BODY}>
                {paragraph}
              </p>
            ))}
          </div>
        </ClassSection>
      )}

      {weeks.length > 0 && (
        <ClassSection id="weeks" title="주차별 커리큘럼">
          <ol>
            {weeks.map((item, index) => (
              <li
                key={`${item.week}-${index}`}
                className={`${ROW} grid grid-cols-[6.5em_minmax(0,1fr)] gap-x-4 text-[16px] wide:text-[18px]`}
              >
                <span className="text-dim tabular-nums">{item.week}</span>
                <span>
                  {item.title}
                  {item.detail && <span className="block text-sm text-dim">{item.detail}</span>}
                </span>
              </li>
            ))}
          </ol>
        </ClassSection>
      )}

      {reasons.length > 0 && (
        <ClassSection id="reasons" title="왜 들어야 하나">
          <div className="space-y-4">
            {reasons.map((paragraph) => (
              <p key={paragraph} className={BODY}>
                {paragraph}
              </p>
            ))}
          </div>
        </ClassSection>
      )}

      {recommended.length > 0 && (
        <ClassSection id="recommended" title="이런 분께 추천">
          <ul>
            {recommended.map((item) => (
              <li key={`${item.lead ?? ''}${item.text}`} className={`${ROW} ${BODY}`}>
                {item.lead && <strong className="block font-bold text-ink">{item.lead}</strong>}
                {item.text}
              </li>
            ))}
          </ul>
        </ClassSection>
      )}

      {reviews.length > 0 && (
        <ClassSection id="reviews" title="수강 후기">
          <ul className="space-y-12">
            {reviews.map((review) => (
              <li key={`${review.department}-${review.author}`}>
                <figure>
                  <blockquote className="text-[20px] leading-[1.6] font-semibold wide:text-[24px]">
                    <p>&ldquo;{review.quote}&rdquo;</p>
                  </blockquote>
                  <figcaption className="mt-5 text-sm wide:text-base">
                    <span className="text-dim">{review.department}</span> <span>{review.author}</span>
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </ClassSection>
      )}

      {photos.length > 0 && (
        <ClassSection id="photos" title="활동 사진">
          <ul className="grid gap-4 wide:grid-cols-2">
            {photos.map((photo) => (
              <li key={photo.src} className="relative aspect-[4/3]">
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  sizes="(min-width: 900px) 40vw, 90vw"
                  className="object-cover"
                />
              </li>
            ))}
          </ul>
        </ClassSection>
      )}
    </div>
  );
}
