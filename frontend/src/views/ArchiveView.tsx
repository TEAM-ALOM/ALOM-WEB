import { PageFrame } from '@/common/ui/PageFrame';
import { ARCHIVE_TITLE } from '@/features/archive/lib/content';
import { ArchiveList } from '@/features/archive/ui/ArchiveList';
import { SiteFooter } from '@/features/site-footer/ui/SiteFooter';

export function ArchiveView() {
  return (
    <>
      <PageFrame title={ARCHIVE_TITLE} wide>
        <ArchiveList />
      </PageFrame>
      <SiteFooter />
    </>
  );
}
