import { PageFrame } from '@/common/ui/PageFrame';
import { QUESTION_TITLE } from '@/features/question/lib/content';
import { FaqList } from '@/features/question/ui/FaqList';

export function QuestionView() {
  return (
    <PageFrame title={QUESTION_TITLE}>
      <FaqList />
    </PageFrame>
  );
}
