import { Activities } from '@/features/activities/ui/Activities';
import { Apply } from '@/features/apply/ui/Apply';
import { Curriculum } from '@/features/curriculum/ui/Curriculum';
import { DotFieldLazy } from '@/features/dot-field/ui/DotFieldLazy';
import { Hero } from '@/features/hero/ui/Hero';
import { PlateLabelBar } from '@/features/plate-scroll/ui/PlateLabelBar';
import { PlateScroller } from '@/features/plate-scroll/ui/PlateScroller';
import { Reviews } from '@/features/reviews/ui/Reviews';
import { SiteFooter } from '@/features/site-footer/ui/SiteFooter';

/** 메인 페이지: 판 아홉 장(hero, curriculum, activity-1..4, reviews, apply, end). */
export function HomeView() {
  return (
    <>
      <PlateScroller>
        <Hero />
        <Curriculum />
        <Activities />
        <Reviews />
        <Apply />
        <SiteFooter plate />
      </PlateScroller>
      <DotFieldLazy />
      <PlateLabelBar />
    </>
  );
}
