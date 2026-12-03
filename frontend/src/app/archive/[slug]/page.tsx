import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { pageMetadata } from '@/common/lib/metadata';
import { SITE } from '@/common/lib/site';
import { PageTransition } from '@/common/ui/PageTransition';
import { findRecord, firstImage, summaryOf } from '@/features/archive/lib/content';
import { RECORDS } from '@/features/archive/lib/records';
import { RecordView } from '@/views/RecordView';

interface PageParams {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return RECORDS.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { slug } = await params;
  const entry = findRecord(slug);
  if (!entry) {
    return {};
  }
  const description = summaryOf(entry) ?? `${SITE.name}의 지난 기록`;
  const cover = firstImage(entry.blocks);
  return pageMetadata({
    title: entry.title,
    description,
    path: `/archive/${entry.slug}`,
    type: 'article',
    ...(cover && { image: { url: cover.src, width: cover.width, height: cover.height } }),
  });
}

export default async function Page({ params }: PageParams) {
  const { slug } = await params;
  const entry = findRecord(slug);
  if (!entry) {
    notFound();
  }
  return (
    <PageTransition>
      <RecordView entry={entry} />
    </PageTransition>
  );
}
