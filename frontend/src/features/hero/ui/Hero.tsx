import { PLATE_INKS } from '@/common/lib/ink';
import { APPLY_ID, isRecruiting, RECRUIT } from '@/common/lib/recruit';
import { Display } from '@/common/ui/Display';
import { Lines } from '@/common/ui/Lines';

import { HERO_CONTENT } from '../lib/content';

// AL과 OM이 먼저 읽혀 ALOM으로 이어지도록, 나머지 글자(pha, ega)는 흐리게 두고 조금 늦게 찍는다.
// hero-rest는 망점 그림자(.halftone) 안에서 감춰져 AL·OM에만 별색 망점이 찍히게 한다(globals.css).
const REST = 'hero-rest print-fade-load text-ink/30 [--print-delay:900ms]';

export function Hero() {
  const { alpha, omega, organization, tagline } = HERO_CONTENT;

  return (
    <section
      data-plate="hero"
      data-ink={PLATE_INKS.hero}
      data-plate-label={organization.join(' ')}
      className="relative min-h-screen-now snap-start snap-always overflow-hidden"
    >
      <h1>
        <Display className="print-wipe-load absolute top-[10.5svh] left-[4.5cqw] text-hero [--print-delay:190ms] wide:top-[9.5svh] wide:left-[2.2cqw] wide:text-hero-wide">
          <b className="font-extrabold">{alpha.strong}</b>
          <span className={REST}>{alpha.rest}</span>
        </Display>{' '}
        <Display className="print-wipe-load absolute right-[4.5cqw] bottom-[6svh] text-hero [--print-delay:470ms] wide:right-[2.2cqw] wide:bottom-[5svh] wide:text-hero-wide">
          <b className="font-extrabold">{omega.strong}</b>
          <span className={REST}>{omega.rest}</span>
        </Display>
      </h1>
      {/*
        좁은 화면에서 로고 점 그림이 놓일 자리. 위는 제목 글자의 가운데 높이까지 올라가서, 그림 끝이 넓은 화면처럼 글자 뒤로 지나간다.
        아래는 문구 줄 위에서 멈춘다. 작은 글자 뒤로 점이 지나가면 읽기 어렵다. 화면이 낮으면 그림이 이 자리에 맞게 줄어든다.
      */}
      <div
        data-dot-room
        aria-hidden="true"
        className="absolute inset-x-0 top-[calc(10.5svh_+_var(--text-hero)_*_0.45)] bottom-[calc(6svh_+_var(--text-hero)_*_0.8_+_86px)] wide:hidden"
      />
      {/* 좁은 화면에서는 문구와 버튼이 한 줄에 마주 놓인다(문구 왼쪽, 버튼 오른쪽). 위아래로 쌓으면 그림 자리가 그만큼 줄어든다. */}
      <div className="print-fade-load absolute right-[5cqw] bottom-[calc(6svh_+_var(--text-hero)_*_0.8_+_22px)] left-[5cqw] flex items-end justify-between gap-4 [--print-delay:380ms] wide:right-auto wide:bottom-[6svh] wide:left-[2.5cqw] wide:block">
        <p data-dot-clear="" className="text-[19px] leading-[1.35] font-semibold wide:w-fit wide:text-2xl">
          <Lines lines={tagline} />
        </p>
        {/* 첫 화면은 제목 망점과 엠블럼에 별색이 크게 들어가므로 버튼은 흰 바탕(bg-ink)으로 눌러 둔다. */}
        <a
          href={`#${APPLY_ID}`}
          className="inline-block shrink-0 bg-ink px-4 py-2.5 text-sm font-semibold text-paper wide:mt-5 wide:text-base"
        >
          {isRecruiting(RECRUIT) ? '지금 지원하기' : '모집 안내'}
        </a>
      </div>
    </section>
  );
}
