import { PAGE_INKS } from '@/common/lib/ink';
import { TopBand } from '@/common/ui/TopBand';
import type { ArchiveEntry } from '@/features/archive/lib/types';
import { RecordBody } from '@/features/archive/ui/RecordBody';
import { RecordHeader } from '@/features/archive/ui/RecordHeader';
import { RecordPager } from '@/features/archive/ui/RecordPager';
import { SiteFooter } from '@/features/site-footer/ui/SiteFooter';

/** 지난 활동이나 프로젝트 하나. 머리, 노션에서 옮겨 온 본문, 앞뒤 기록. */
export function RecordView({ entry }: { entry: ArchiveEntry }) {
  return (
    <>
      <article
        data-ink={PAGE_INKS.archive}
        className="relative flex min-h-svh flex-col px-[5cqw] pt-[16svh] pb-[6svh] wide:px-[2.5cqw] wide:pt-[20svh]"
      >
        <TopBand />
        <RecordHeader entry={entry} />
        <div className="print-fade-load mt-[7svh] [--print-delay:300ms] wide:mt-[9svh]">
          <RecordBody blocks={entry.blocks} title={entry.title} />
        </div>
        <RecordPager slug={entry.slug} />
      </article>
      <SiteFooter />
    </>
  );
}
