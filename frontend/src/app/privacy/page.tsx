import { pageMetadata } from '@/common/lib/metadata';
import { PageTransition } from '@/common/ui/PageTransition';
import { PRIVACY } from '@/features/legal/lib/content';
import { LegalView } from '@/views/LegalView';

export const metadata = pageMetadata(PRIVACY);

export default function Page() {
  return (
    <PageTransition>
      <LegalView document={PRIVACY} />
    </PageTransition>
  );
}
