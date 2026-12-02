import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import '@/common/styles/globals.css';

import type { Metadata, Viewport } from 'next';
import { Inter_Tight } from 'next/font/google';
import type { ReactNode } from 'react';

import { MAIN_ID, SITE } from '@/common/lib/site';
import { SkipLink } from '@/common/ui/SkipLink';
import { SiteNav } from '@/features/site-nav/ui/SiteNav';

// 큰 영문 서체. 가변 글꼴이라 굵기 300과 800을 한 파일에서 쓴다.
const interTight = Inter_Tight({ subsets: ['latin'], display: 'swap', variable: '--font-inter-tight' });

export const metadata: Metadata = {
  title: { default: SITE.title, template: `%s | ${SITE.name}` },
  description: SITE.description,
};

export const viewport: Viewport = { colorScheme: 'dark' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" className={interTight.variable}>
      <body>
        <SkipLink targetId={MAIN_ID} />
        <SiteNav />
        <main id={MAIN_ID} tabIndex={-1} className="outline-none">
          {children}
        </main>
      </body>
    </html>
  );
}
