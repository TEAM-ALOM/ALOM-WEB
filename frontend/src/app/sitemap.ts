import type { MetadataRoute } from 'next';

import { SITE_URL } from '@/common/lib/site';
import { RECORDS } from '@/features/archive/lib/records';
import { CLASSES } from '@/features/curriculum/lib/classes';
import { LEGAL_PATHS } from '@/features/legal/lib/content';

/** 검색 엔진에 알리는 페이지 목록. 반과 기록은 데이터에서 그대로 뽑는다. 로그인은 넣지 않는다. */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    '/',
    '/curriculum',
    ...CLASSES.map(({ slug }) => `/curriculum/${slug}`),
    '/archive',
    ...RECORDS.map(({ slug }) => `/archive/${slug}`),
    '/question',
    ...LEGAL_PATHS,
  ];
  return paths.map((path) => ({ url: `${SITE_URL}${path}`, priority: path === '/' ? 1 : 0.6 }));
}
