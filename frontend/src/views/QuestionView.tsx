import { PageFrame } from '@/common/ui/PageFrame';
import { QUESTION_TITLE } from '@/features/question/lib/content';
import { FaqList } from '@/features/question/ui/FaqList';
import { SiteFooter } from '@/features/site-footer/ui/SiteFooter';

export function QuestionView() {
  return (
    <>
      <PageFrame title={QUESTION_TITLE} wide>
        <FaqList />
      </PageFrame>
      <SiteFooter />
    </>
  );
}
