import type { MetadataRoute } from 'next';

import { SITE_URL } from '@/common/lib/site';

/**
 * 검색 로봇 안내. API는 읽지 않게 한다.
 * 운영진만 쓰는 페이지를 만들면 여기서 막지 말고 그 페이지에 noindex를 준다. 막으면 로봇이 noindex를 읽지 못해 주소만 검색에 남을 수 있다.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/api/'] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
