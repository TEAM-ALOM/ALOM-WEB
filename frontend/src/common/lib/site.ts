export const SITE = {
  name: 'ALOM',
  title: 'ALOM | 함께 성장하는 개발 동아리',
  description: '다 함께 성장하는 개발 동아리 ALOM',
  slogan: '함께 성장하는 개발 동아리',
  /** 한글 이름. 검색에 함께 걸리도록 사이트 정보에 넣는다. */
  koreanName: '아롬',
  organization: '세종대학교 중앙학술동아리 아롬',
  instagram: 'https://www.instagram.com/alomsejong/',
  instagramHandle: '@alomsejong',
  github: 'https://github.com/TEAM-ALOM',
} as const;

/**
 * 공유 미리보기 그림의 기본값: app/opengraph-image.tsx가 만드는 그림.
 * 하위 페이지가 openGraph를 적으면 레이아웃에서 물려받던 그림까지 사라지므로, 제 그림이 없는 페이지는 이것을 다시 적는다.
 */
export const SHARE_IMAGE = { url: '/opengraph-image', width: 1200, height: 630, alt: SITE.title } as const;

/**
 * 사이트가 열리는 주소(끝의 /는 뺀다). 공유 미리보기 그림, sitemap, 대표 주소(canonical)의 절대 주소에 쓴다.
 * 배포할 때 환경변수 NEXT_PUBLIC_SITE_URL로 정한다. 없으면 Vercel이 알려 주는 운영 주소를, 그것도 없으면 개발 서버 주소를 쓴다.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : 'http://localhost:3000')
).replace(/\/$/, '');

export const MAIN_ID = 'main';

/** 홈의 판 하나. 판 넘기기, 점 그림, 판 이름표가 이것으로 판을 찾는다. 판이 있는 페이지는 홈뿐이다. */
export const PLATE_SELECTOR = 'section[data-plate]';
/** 홈에서 판을 담고 스크롤하는 상자(PlateScroller). 홈에서는 문서가 아니라 이 상자가 스크롤한다. */
export const PLATE_SCROLLER_ATTRIBUTE = 'data-plate-scroller';
