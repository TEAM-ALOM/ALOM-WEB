import type { Metadata } from 'next';

import { PageTransition } from '@/common/ui/PageTransition';
import { NOT_FOUND } from '@/features/not-found/lib/content';
import { NotFoundView } from '@/views/NotFoundView';

export const metadata: Metadata = { title: NOT_FOUND.title, robots: { index: false } };

export default function NotFoundPage() {
  return (
    <PageTransition>
      <NotFoundView />
    </PageTransition>
  );
}
