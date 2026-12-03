import { APPLY_ID, isRecruiting, RECRUIT } from '@/common/lib/recruit';
import { Display } from '@/common/ui/Display';
import { Lines } from '@/common/ui/Lines';

import { HERO_CONTENT } from '../lib/content';

// AL과 OM이 먼저 읽혀 ALOM으로 이어지도록, 나머지 글자(pha, ega)는 흐리게 두고 조금 늦게 찍는다.
const REST = 'print-fade-load text-ink/30 [--print-delay:900ms]';

export function Hero() {
  const { alpha, omega, organization, tagline } = HERO_CONTENT;

  return (
    <section data-plate="hero" className="relative min-h-svh snap-start overflow-hidden">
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
      {/* 좁은 화면에서 로고 점 그림이 놓일 자리: 위 제목과 아래 문구 사이. 화면 높이가 달라도 글자와 겹치지 않게 한다. */}
      <div
        data-dot-room
        aria-hidden="true"
        className="absolute inset-x-0 top-[calc(10.5svh_+_var(--text-hero)_*_0.8_+_8px)] bottom-[calc(6svh_+_var(--text-hero)_*_0.8_+_146px)] wide:hidden"
      />
      <p className="print-fade-load absolute top-[11svh] right-[2.5cqw] hidden text-right text-[15px] leading-[1.4] [--print-delay:330ms] wide:block">
        <Lines lines={organization} />
      </p>
      <div className="print-fade-load absolute bottom-[calc(6svh_+_var(--text-hero)_*_0.8_+_22px)] left-[5cqw] [--print-delay:380ms] wide:bottom-[6svh] wide:left-[2.5cqw]">
        <p className="text-[19px] leading-[1.35] font-semibold wide:text-2xl">
          <Lines lines={tagline} />
        </p>
        <a
          href={`#${APPLY_ID}`}
          className="mt-4 inline-block bg-ink px-4 py-2.5 text-sm font-semibold text-paper wide:mt-5 wide:text-base"
        >
          {isRecruiting(RECRUIT) ? '지금 지원하기' : '모집 안내'}
        </a>
      </div>
    </section>
  );
}
