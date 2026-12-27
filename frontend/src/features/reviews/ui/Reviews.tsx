'use client';

import type { FocusEvent, PointerEvent } from 'react';
import { useEffect, useRef, useState } from 'react';

import { REDUCED_MOTION_QUERY } from '@/common/lib/display';
import { PLATE_INKS } from '@/common/lib/ink';
import { PlateLabel } from '@/common/ui/PlateLabel';

import { AVATAR_BOX, avatarPath, fineAvatarPath, seedOf } from '../lib/avatar';
import { REVIEW_INTERVAL_MS, REVIEWS, REVIEWS_ID, REVIEWS_TITLE } from '../lib/content';

/** 후기 순서대로의 얼굴 그림. 사람마다 모습이 다르다. 한 번만 만든다. */
const AVATARS = REVIEWS.map((review, index) => avatarPath(seedOf(review.key), index));

/**
 * 후기를 한 번에 하나씩 크게 보여 준다. 아래의 이름을 누르면 그 사람의 후기로 바뀐다.
 * 후기는 모두 같은 자리에 겹쳐 두어서 가장 긴 후기가 높이를 정한다. 바꿔도 자리가 움직이지 않는다.
 * 바뀔 때는 앞의 후기가 먼저 스르르 빠지고(0.3초) 다음 후기가 천천히 올라온다(0.7초). 두 글이 겹쳐 보이지 않는다.
 *
 * 가만히 두면 REVIEW_INTERVAL_MS마다 다음 후기로 넘어가고, 고른 이름 위의 줄이 남은 시간을 보여 준다.
 * 아래의 이름에 마우스를 올려 두었거나 키보드 초점이 있을 때만 멈추고, 떠나면 남은 시간부터 이어서 간다.
 * 후기 글에 올린 것으로는 멈추지 않는다. 화면의 절반이라 마우스를 가만히 두기만 해도 멈췄다. 판이 화면에 없을 때와
 * 움직임 줄이기 설정에서도 넘어가지 않는다. 저절로 바뀐 후기는 화면 낭독기가 읽지 않는다(직접 고른 것만 읽는다).
 */
export function Reviews() {
  const sectionRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  // 서버가 그린 것과 같도록 처음에는 멈춰 있다. 판이 화면에 들어온 것을 본 뒤에 넘기기 시작한다.
  const [inView, setInView] = useState(false);
  const [announce, setAnnounce] = useState(false);
  // 넓은 화면의 큰 얼굴. 점이 많아 HTML에 싣지 않고, 판을 처음 볼 때 브라우저에서 만든다.
  const [fineAvatars, setFineAvatars] = useState<readonly string[] | null>(null);
  const remaining = useRef(REVIEW_INTERVAL_MS);
  const running = inView && !hovered && !focused;

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === 'undefined') {
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        const seen = entry?.isIntersecting ?? false;
        setInView(seen);
        if (seen) {
          setFineAvatars((made) => made ?? REVIEWS.map((review, index) => fineAvatarPath(seedOf(review.key), index)));
        }
      },
      { threshold: 0.5 },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  // 다른 후기로 바뀌거나 판을 떠났다 오면 시간을 처음부터 센다. 멈췄다 풀린 것뿐이면 남은 시간부터 이어서 센다.
  useEffect(() => {
    remaining.current = REVIEW_INTERVAL_MS;
  }, [active, inView]);

  useEffect(() => {
    if (!running || window.matchMedia(REDUCED_MOTION_QUERY).matches) {
      return;
    }
    const startedAt = Date.now();
    const timer = window.setTimeout(() => {
      setAnnounce(false);
      setActive((index) => (index + 1) % REVIEWS.length);
    }, remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current = Math.max(0, remaining.current - (Date.now() - startedAt));
    };
  }, [active, running]);

  const choose = (index: number) => {
    setAnnounce(true);
    setActive(index);
  };
  const hold = {
    // 마우스일 때만 멈춘다. iOS는 누를 때 mouseenter를 함께 보내고, 다른 곳을 누를 때까지 mouseleave를 보내지 않아서
    // 이름을 한 번 누르면 넘김이 계속 멈춰 있었다.
    onPointerEnter: (event: PointerEvent<HTMLElement>) => event.pointerType === 'mouse' && setHovered(true),
    onPointerLeave: () => setHovered(false),
    // 키보드로 옮겨 온 초점일 때만 멈춘다. 마우스로 이름을 누르면 초점이 계속 남아, 다른 곳을 누를 때까지 넘어가지 않았다.
    onFocus: (event: FocusEvent<HTMLElement>) => event.target.matches(':focus-visible') && setFocused(true),
    onBlur: (event: FocusEvent<HTMLElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget)) {
        setFocused(false);
      }
    },
  };

  return (
    <section
      ref={sectionRef}
      id={REVIEWS_ID}
      data-plate="reviews"
      data-ink={PLATE_INKS.reviews}
      data-plate-label={REVIEWS_TITLE}
      className="relative flex min-h-screen-now snap-start snap-always flex-col justify-end overflow-hidden px-[5cqw] pt-[16svh] pb-[6svh] wide:px-[2.5cqw] wide:pb-[8svh]"
    >
      <PlateLabel>{REVIEWS_TITLE}</PlateLabel>
      <div aria-live={announce ? 'polite' : 'off'} className="print-wipe grid [--print-from:0.42] [--print-to:0.7]">
        {REVIEWS.map((review, index) => {
          const shown = index === active;
          return (
            <figure
              key={review.key}
              aria-hidden={!shown}
              className={`col-start-1 row-start-1 self-end transition-[opacity,visibility] ease-out wide:flex wide:flex-row-reverse wide:items-end wide:justify-between wide:gap-[4cqw] ${shown ? 'delay-200 duration-700' : 'invisible opacity-0 duration-300'}`}
            >
              {fineAvatars && (
                <Avatar
                  path={fineAvatars[index] ?? ''}
                  className="hidden size-[min(27cqw,52svh)] shrink-0 transition-opacity duration-700 wide:block starting:opacity-0"
                />
              )}
              <div className="max-w-[62rem]">
                <Avatar path={AVATARS[index] ?? ''} className="mb-4 size-20 wide:hidden short:mb-3 short:size-16" />
                <blockquote className="text-quote leading-[1.45] font-semibold wide:text-quote-wide">
                  <p>&ldquo;{review.quote}&rdquo;</p>
                </blockquote>
                <figcaption className="mt-5 w-fit quiet-sky text-sm wide:mt-7 wide:text-base">
                  <span>{review.author}</span>{' '}
                  <span className="text-dim">
                    {review.department} {review.course}
                  </span>
                </figcaption>
              </div>
            </figure>
          );
        })}
      </div>
      <ul
        {...hold}
        aria-label="후기 고르기"
        className="print-fade mt-[5svh] grid grid-cols-5 gap-x-2 [--print-from:0.54] [--print-to:0.74] wide:mt-[7svh] wide:gap-x-[2.5cqw]"
      >
        {REVIEWS.map((review, index) => {
          const shown = index === active;
          return (
            <li key={review.key}>
              <button
                type="button"
                aria-pressed={shown}
                onClick={() => choose(index)}
                className={`relative block w-full cursor-pointer border-t pt-3 pb-3 text-left text-sm -outline-offset-2 transition-colors duration-200 wide:pt-4 wide:pb-0 wide:text-base ${shown ? 'border-dim text-ink' : 'border-rule text-dim hover:border-dim hover:text-ink'}`}
              >
                {shown && (
                  <span
                    aria-hidden="true"
                    style={{
                      animationDuration: `${REVIEW_INTERVAL_MS}ms`,
                      animationPlayState: running ? 'running' : 'paused',
                    }}
                    className={`absolute -top-px left-0 h-px w-full origin-left bg-accent ${inView ? 'motion-safe:animate-[review-progress_linear_both]' : ''}`}
                  />
                )}
                <span className="block w-fit quiet-sky font-medium">{review.author}</span>
                <span className="mt-0.5 hidden w-fit quiet-sky text-sm wide:block">{review.course}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** 멘트 위에 놓는 점으로 찍은 익명 얼굴. 꾸밈이라 화면 낭독기에는 감춘다. 색은 판의 별색(accent)이다. */
function Avatar({ path, className }: { path: string; className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${AVATAR_BOX} ${AVATAR_BOX}`}
      className={`block fill-current text-accent ${className}`}
    >
      <path d={path} />
    </svg>
  );
}
