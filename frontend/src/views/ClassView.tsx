import { TopBand } from '@/common/ui/TopBand';
import type { ClassInfo } from '@/features/curriculum/lib/classes';
import { GROUP_INKS } from '@/features/curriculum/lib/inks';
import { ClassHeader } from '@/features/curriculum/ui/ClassHeader';
import { ClassPager } from '@/features/curriculum/ui/ClassPager';
import { ClassSections } from '@/features/curriculum/ui/ClassSections';
import { ClassEmblemLazy } from '@/features/dot-field/ui/ClassEmblemLazy';
import { SiteFooter } from '@/features/site-footer/ui/SiteFooter';

/** 반 상세 페이지. 머리(이름과 메타), 본문 구역들, 꼬리(앞뒤 반과 지원 안내). */
export function ClassView({ info }: { info: ClassInfo }) {
  return (
    <>
      <article
        data-ink={GROUP_INKS[info.group]}
        className="relative flex min-h-svh flex-col px-[5cqw] pt-[16svh] pb-[6svh] wide:px-[2.5cqw] wide:pt-[20svh]"
      >
        <TopBand />
        <div className="wide:grid wide:grid-cols-[minmax(0,1fr)_30cqw] wide:gap-x-[2.5cqw]">
          <ClassHeader info={info} />
          <ClassEmblemLazy
            slug={info.slug}
            className="relative mt-10 h-[60cqw] w-full wide:mt-[-9svh] wide:h-[30cqw]"
          />
        </div>
        <ClassSections info={info} />
        <ClassPager slug={info.slug} />
      </article>
      <SiteFooter />
    </>
  );
}
