import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { SITE } from '@/common/lib/site';
import { CLASSES, findClass } from '@/features/curriculum/lib/classes';
import { ClassView } from '@/views/ClassView';

interface PageParams {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return CLASSES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { slug } = await params;
  const info = findClass(slug);
  if (!info) {
    return {};
  }
  const description = info.summary[0] ?? info.process[0];
  // openGraph는 레이아웃의 값을 통째로 덮어쓰므로 전부 다시 적는다. 그림은 같은 폴더의 opengraph-image.tsx가 만든다.
  return {
    title: info.name,
    description,
    openGraph: {
      type: 'website',
      siteName: SITE.name,
      locale: 'ko_KR',
      title: `${info.name} | ${SITE.name}`,
      description,
    },
  };
}

export default async function Page({ params }: PageParams) {
  const { slug } = await params;
  const info = findClass(slug);
  if (!info) {
    notFound();
  }
  return <ClassView info={info} />;
}
