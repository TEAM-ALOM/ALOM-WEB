import { pageMetadata } from '@/common/lib/metadata';
import { PageTransition } from '@/common/ui/PageTransition';
import { QUESTION_LEDE, QUESTION_TITLE } from '@/features/question/lib/content';
import { QuestionView } from '@/views/QuestionView';

export const metadata = pageMetadata({ title: QUESTION_TITLE, description: QUESTION_LEDE, path: '/question' });

export default function Page() {
  return (
    <PageTransition>
      <QuestionView />
    </PageTransition>
  );
}
