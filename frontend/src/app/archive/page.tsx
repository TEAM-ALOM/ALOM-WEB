import { pageMetadata } from '@/common/lib/metadata';
import { PageTransition } from '@/common/ui/PageTransition';
import { ARCHIVE_LEDE } from '@/features/archive/lib/content';
import { ArchiveView } from '@/views/ArchiveView';

export const metadata = pageMetadata({ title: '아카이브', description: ARCHIVE_LEDE, path: '/archive' });

export default function Page() {
  return (
    <PageTransition>
      <ArchiveView />
    </PageTransition>
  );
}
