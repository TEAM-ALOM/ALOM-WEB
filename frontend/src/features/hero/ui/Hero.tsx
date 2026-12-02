import { APPLY_ID, isRecruiting, RECRUIT } from '@/common/lib/recruit';
import { Display } from '@/common/ui/Display';
import { Lines } from '@/common/ui/Lines';

import { HERO_CONTENT } from '../lib/content';

export function Hero() {
  const { alpha, omega, organization, tagline } = HERO_CONTENT;

  return (
    <section data-plate="hero" className="relative min-h-svh snap-start overflow-hidden">
      <h1>
        <Display className="print-wipe-load absolute top-[10.5svh] left-[4.5cqw] text-hero [--print-delay:190ms] wide:top-[9.5svh] wide:left-[2.2cqw] wide:text-hero-wide">
          <b className="font-extrabold">{alpha.strong}</b>
          {alpha.rest}
        </Display>{' '}
        <Display className="print-wipe-load absolute right-[4.5cqw] bottom-[6svh] text-hero [--print-delay:470ms] wide:right-[2.2cqw] wide:bottom-[5svh] wide:text-hero-wide">
          <b className="font-extrabold">{omega.strong}</b>
          {omega.rest}
        </Display>
      </h1>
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
