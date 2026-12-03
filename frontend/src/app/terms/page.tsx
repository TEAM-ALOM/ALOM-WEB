import { pageMetadata } from '@/common/lib/metadata';
import { PageTransition } from '@/common/ui/PageTransition';
import { TERMS } from '@/features/legal/lib/content';
import { LegalView } from '@/views/LegalView';

export const metadata = pageMetadata(TERMS);

export default function Page() {
  return (
    <PageTransition>
      <LegalView document={TERMS} />
    </PageTransition>
  );
}
