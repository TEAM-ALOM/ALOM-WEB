import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { pageMetadata } from '@/common/lib/metadata';
import { SITE } from '@/common/lib/site';
import { PageTransition } from '@/common/ui/PageTransition';
import { CLASSES, findClass } from '@/features/curriculum/lib/classes';
import { blurbOf, classHref } from '@/features/curriculum/lib/content';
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
  // 공유 미리보기 그림은 같은 폴더의 opengraph-image.tsx가 만든다.
  return pageMetadata({
    title: info.name,
    description: blurbOf(info) ?? info.process[0] ?? SITE.description,
    path: classHref(info.slug),
  });
}

export default async function Page({ params }: PageParams) {
  const { slug } = await params;
  const info = findClass(slug);
  if (!info) {
    notFound();
  }
  return (
    <PageTransition>
      <ClassView info={info} />
    </PageTransition>
  );
}
