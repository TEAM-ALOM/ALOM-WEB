import { describe, expect, it } from 'vitest';

import robots from '@/app/robots';
import sitemap from '@/app/sitemap';
import { pageMetadata } from '@/common/lib/metadata';
import { SHARE_IMAGE, SITE, SITE_URL } from '@/common/lib/site';
import { RECORDS } from '@/features/archive/lib/records';
import { CLASSES } from '@/features/curriculum/lib/classes';
import { SHARE_SIZE } from '@/features/share-image/lib/dots';

describe('sitemap', () => {
  const urls = sitemap().map((entry) => entry.url);

  it('모든 주소가 사이트 주소로 시작하는 절대 주소이고 겹치지 않는다', () => {
    expect(urls.every((url) => url.startsWith(`${SITE_URL}/`))).toBe(true);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it('반과 기록의 상세 페이지를 전부 싣고, 로그인은 싣지 않는다', () => {
    CLASSES.forEach(({ slug }) => expect(urls).toContain(`${SITE_URL}/curriculum/${slug}`));
    RECORDS.forEach(({ slug }) => expect(urls).toContain(`${SITE_URL}/archive/${slug}`));
    ['/', '/curriculum', '/archive', '/question', '/terms', '/privacy'].forEach((path) =>
      expect(urls).toContain(`${SITE_URL}${path}`),
    );
    expect(urls.some((url) => url.includes('/login'))).toBe(false);
  });
});

describe('robots', () => {
  it('로그인과 API는 막고 sitemap을 알린다', () => {
    const { rules, sitemap: map } = robots();

    expect(rules).toEqual([{ userAgent: '*', allow: '/', disallow: ['/api/'] }]);
    expect(map).toBe(`${SITE_URL}/sitemap.xml`);
  });
});

describe('pageMetadata', () => {
  it('공유 정보를 빠짐없이 다시 적는다(openGraph는 레이아웃의 값을 통째로 덮어쓴다)', () => {
    const metadata = pageMetadata({ title: '아카이브', description: '지난 기록', path: '/archive' });

    expect(metadata).toEqual({
      title: '아카이브',
      description: '지난 기록',
      alternates: { canonical: '/archive' },
      openGraph: {
        type: 'website',
        siteName: SITE.name,
        locale: 'ko_KR',
        url: '/archive',
        title: `아카이브 | ${SITE.name}`,
        description: '지난 기록',
        images: [SHARE_IMAGE],
      },
    });
  });

  it('기본 그림의 크기는 opengraph-image가 만드는 그림과 같다', () => {
    expect({ width: SHARE_IMAGE.width, height: SHARE_IMAGE.height }).toEqual(SHARE_SIZE);
  });

  it('같은 폴더의 그림 파일을 쓰는 페이지는 images를 적지 않는다(적으면 파일의 그림이 밀려난다)', () => {
    const metadata = pageMetadata({ title: 't', description: 'd', path: '/p', image: 'file' });

    expect(metadata.openGraph).not.toHaveProperty('images');
  });

  it('그림을 주면 공유 미리보기 그림으로 쓴다', () => {
    const image = { url: '/a.jpg', width: 1200, height: 630 };

    expect(pageMetadata({ title: 't', description: 'd', path: '/p', type: 'article', image }).openGraph).toMatchObject({
      type: 'article',
      images: [image],
    });
  });
});
