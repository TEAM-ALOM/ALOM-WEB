import { PlateLabel } from '@/common/ui/PlateLabel';

import { REVIEWS, REVIEWS_ID, REVIEWS_TITLE } from '../lib/content';

/**
 * 후기를 한 화면에 하나씩 보여 주는 가로 스크롤 스냅 목록(CSS만).
 * 다음 후기가 오른쪽에 조금 보이고, 목록에 포커스가 가면 방향키로 넘긴다.
 */
export function Reviews() {
  return (
    <section
      id={REVIEWS_ID}
      data-plate="reviews"
      className="relative flex min-h-svh snap-start flex-col justify-center overflow-hidden"
    >
      <PlateLabel>{REVIEWS_TITLE}</PlateLabel>
      <div
        role="region"
        aria-label={REVIEWS_TITLE}
        tabIndex={0}
        className="snap-x snap-mandatory scroll-px-[5vw] scrollbar-quiet overflow-x-auto py-8 -outline-offset-4 wide:scroll-px-[2.5vw]"
      >
        <ul className="flex w-max gap-[5vw] px-[5vw] wide:gap-[2.5vw] wide:px-[2.5vw]">
          {REVIEWS.map((review) => (
            <li key={review.author} className="w-[82vw] snap-start wide:w-[62vw]">
              <figure>
                <blockquote className="text-quote leading-[1.45] font-semibold wide:text-quote-wide">
                  <p>&ldquo;{review.quote}&rdquo;</p>
                </blockquote>
                <figcaption className="mt-6 text-sm wide:text-base">
                  <span>{review.author}</span> <span className="text-dim">{review.meta}</span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
