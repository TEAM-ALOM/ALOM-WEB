import type { Metadata } from 'next';

import { PageTransition } from '@/common/ui/PageTransition';
import { LoginView } from '@/views/LoginView';

// 운영진만 쓰는 화면이라 검색에 올리지 않는다.
export const metadata: Metadata = { title: '로그인', robots: { index: false } };

export default function Page() {
  return (
    <PageTransition>
      <LoginView />
    </PageTransition>
  );
}
