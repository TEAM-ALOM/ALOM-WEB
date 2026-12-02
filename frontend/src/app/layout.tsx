import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import '@/common/styles/globals.css';

import type { Metadata, Viewport } from 'next';
import { Inter_Tight } from 'next/font/google';
import type { ReactNode } from 'react';

import { MAIN_ID, SITE } from '@/common/lib/site';
import { SkipLink } from '@/common/ui/SkipLink';
import { Wordmark } from '@/common/ui/Wordmark';
import { SiteNav } from '@/features/site-nav/ui/SiteNav';

// 큰 영문 서체. 가변 글꼴이라 굵기 300과 800을 한 파일에서 쓴다.
const interTight = Inter_Tight({ subsets: ['latin'], display: 'swap', variable: '--font-inter-tight' });

export const metadata: Metadata = {
  title: { default: SITE.title, template: `%s | ${SITE.name}` },
  description: SITE.description,
  // 공유 미리보기 그림은 opengraph-image.tsx가 만든다. 배포 주소가 정해지면 metadataBase를 그 주소로 둔다.
  openGraph: {
    type: 'website',
    siteName: SITE.name,
    locale: 'ko_KR',
    title: SITE.title,
    description: SITE.description,
  },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = { colorScheme: 'dark' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" className={interTight.variable}>
      <body>
        <SkipLink targetId={MAIN_ID} />
        <Wordmark />
        <SiteNav />
        <main id={MAIN_ID} tabIndex={-1} className="@container relative z-10 outline-none">
          {children}
        </main>
      </body>
    </html>
  );
}
