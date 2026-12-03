import type { Metadata } from 'next';

import { SHARE_IMAGE, SITE } from './site';

interface PageInfo {
  title: string;
  description: string;
  /** 사이트 안의 주소. 대표 주소(canonical)와 공유 주소가 된다. */
  path: string;
  type?: 'website' | 'article';
  /**
   * 공유 미리보기 그림. 없으면 사이트의 기본 그림을 쓴다.
   * 같은 폴더에 opengraph-image 파일이 있으면 Next가 그 그림을 앞세우므로 여기에 적지 않아도 된다.
   */
  image?: { url: string; width: number; height: number };
}

/**
 * 하위 페이지의 제목·설명·공유 정보를 한 번에 만든다.
 * 페이지가 openGraph를 적으면 레이아웃의 값을 통째로 덮어쓰므로, 빠뜨리는 항목이 없게 여기서 전부 다시 적는다.
 * title만 적어 두면 공유했을 때 제목과 설명이 모든 페이지에서 홈의 것으로 나온다.
 * 그림도 덮어쓰이는 값에 들어 있어서, 빼먹으면 공유 미리보기에 그림이 뜨지 않는다.
 */
export function pageMetadata({ title, description, path, type = 'website', image }: PageInfo): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type,
      siteName: SITE.name,
      locale: 'ko_KR',
      url: path,
      title: `${title} | ${SITE.name}`,
      description,
      images: [image ?? SHARE_IMAGE],
    },
  };
}
