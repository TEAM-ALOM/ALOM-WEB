import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import '@/common/styles/globals.css';

import type { Metadata, Viewport } from 'next';
import { Inter_Tight } from 'next/font/google';
import type { ReactNode } from 'react';

import { MAIN_ID, SITE, SITE_URL } from '@/common/lib/site';
import { SkipLink } from '@/common/ui/SkipLink';
import { SmoothAnchors } from '@/common/ui/SmoothAnchors';
import { SmoothWheel } from '@/common/ui/SmoothWheel';
import { SpaceBackdrop } from '@/common/ui/SpaceBackdrop';
import { StarGather } from '@/common/ui/StarGather';
import { Wordmark } from '@/common/ui/Wordmark';
import { ReloadTop } from '@/features/plate-scroll/ui/ReloadTop';
import { SiteNav } from '@/features/site-nav/ui/SiteNav';

// 큰 영문 서체. 가변 글꼴이라 굵기 300과 800을 한 파일에서 쓴다.
const interTight = Inter_Tight({ subsets: ['latin'], display: 'swap', variable: '--font-inter-tight' });

export const metadata: Metadata = {
  // 공유 미리보기 그림과 대표 주소를 절대 주소로 만드는 기준. 주소는 환경변수로 정한다(common/lib/site.ts).
  metadataBase: new URL(SITE_URL),
  title: { default: SITE.title, template: `%s | ${SITE.name}` },
  description: SITE.description,
  applicationName: SITE.name,
  // 대표 주소(canonical)와 og:url은 여기에 적지 않는다. 물려받은 페이지가 제 주소를 홈이라고 알리게 된다. 페이지마다 정한다(common/lib/metadata.ts).
  // 공유 미리보기 그림은 opengraph-image.tsx가 만든다.
  openGraph: {
    type: 'website',
    siteName: SITE.name,
    locale: 'ko_KR',
    title: SITE.title,
    description: SITE.description,
  },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = { colorScheme: 'dark', themeColor: '#000000' };

/** 검색 엔진에 알리는 동아리 정보(schema.org). 이름, 주소, 공식 계정만 넣는다. */
const ORGANIZATION = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  'name': SITE.name,
  'alternateName': SITE.koreanName,
  'description': SITE.organization,
  'url': SITE_URL,
  'logo': `${SITE_URL}/icon.png`,
  'sameAs': [SITE.instagram, SITE.github],
});

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // suppressHydrationWarning: ReloadTop의 스크립트가 hydration 전에 html에 data-plate-jump를 붙였다 뗀다(이 요소의 속성에만 적용된다).
    <html lang="ko" className={interTight.variable} suppressHydrationWarning>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ORGANIZATION }} />
        <ReloadTop />
        <SmoothAnchors />
        <SmoothWheel />
        <SkipLink targetId={MAIN_ID} />
        <SpaceBackdrop />
        <Wordmark />
        <SiteNav />
        <StarGather targetId={MAIN_ID} />
        <main id={MAIN_ID} tabIndex={-1} className="@container relative z-10 outline-none">
          {children}
        </main>
      </body>
    </html>
  );
}
