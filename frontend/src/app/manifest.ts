import type { MetadataRoute } from 'next';

import { SITE } from '@/common/lib/site';

/** 홈 화면에 추가했을 때의 이름과 색. 아이콘은 app/icon.png와 apple-icon.png를 쓴다. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE.title,
    short_name: SITE.name,
    description: SITE.description,
    lang: 'ko',
    start_url: '/',
    display: 'standalone',
    background_color: '#000000',
    theme_color: '#000000',
    icons: [
      { src: '/icon.png', type: 'image/png', sizes: '192x192' },
      { src: '/apple-icon.png', type: 'image/png', sizes: '180x180' },
    ],
  };
}
