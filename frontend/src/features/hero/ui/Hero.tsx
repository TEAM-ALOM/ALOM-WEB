import { Display } from '@/common/ui/Display';
import { Lines } from '@/common/ui/Lines';
import { Wordmark } from '@/common/ui/Wordmark';

import { HERO_CONTENT } from '../lib/content';

export function Hero() {
  const { alpha, omega, organization, tagline } = HERO_CONTENT;

  return (
    <section data-plate="hero" className="relative min-h-svh snap-start overflow-hidden">
      <Wordmark />
      <h1>
        <Display className="absolute top-[10.5svh] left-[4.5vw] text-hero wide:top-[9.5svh] wide:left-[2.2vw] wide:text-hero-wide">
          <b className="font-extrabold">{alpha.strong}</b>
          {alpha.rest}
        </Display>{' '}
        <Display className="absolute right-[4.5vw] bottom-[6svh] text-hero wide:right-[2.2vw] wide:bottom-[5svh] wide:text-hero-wide">
          <b className="font-extrabold">{omega.strong}</b>
          {omega.rest}
        </Display>
      </h1>
      <p className="absolute top-[11svh] right-[2.5vw] hidden text-right text-[15px] leading-[1.4] wide:block">
        <Lines lines={organization} />
      </p>
      <p className="absolute bottom-[calc(6svh_+_var(--text-hero)_*_0.8_+_22px)] left-[5vw] text-[19px] leading-[1.35] font-semibold wide:bottom-[6svh] wide:left-[2.5vw] wide:text-2xl">
        <Lines lines={tagline} />
      </p>
    </section>
  );
}
