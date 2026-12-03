import type { MetadataRoute } from 'next';

import { SITE_URL } from '@/common/lib/site';

/** 검색 로봇 안내. 운영진 로그인과 API는 검색에 올리지 않는다. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/login', '/api/'] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
