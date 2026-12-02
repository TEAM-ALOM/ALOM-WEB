import type { Metadata } from 'next';

import { ArchiveView } from '@/views/ArchiveView';

export const metadata: Metadata = { title: '아카이브' };

export default function Page() {
  return <ArchiveView />;
}
