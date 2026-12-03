import type { MetadataRoute } from 'next';

import { SITE_URL } from '@/common/lib/site';

/**
 * 검색 로봇 안내. API는 읽지 않게 한다.
 * 로그인 페이지는 여기서 막지 않는다. 막으면 로봇이 페이지를 열지 못해 그 안의 noindex를 읽지 못하고, 주소만 검색에 남을 수 있다.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/api/'] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
