import type { Metadata } from 'next';

import { MemberView } from '@/views/MemberView';

export const metadata: Metadata = { title: '아롬인들' };

export default function Page() {
  return <MemberView />;
}
