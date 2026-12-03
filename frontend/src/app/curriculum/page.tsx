import { pageMetadata } from '@/common/lib/metadata';
import { RECRUIT } from '@/common/lib/recruit';
import { PageTransition } from '@/common/ui/PageTransition';
import { CURRICULUM_PAGE_TITLE, curriculumLede } from '@/features/curriculum/lib/content';
import { CurriculumView } from '@/views/CurriculumView';

export const metadata = pageMetadata({
  title: CURRICULUM_PAGE_TITLE,
  description: curriculumLede(RECRUIT.generation),
  path: '/curriculum',
});

export default function Page() {
  return (
    <PageTransition>
      <CurriculumView />
    </PageTransition>
  );
}
