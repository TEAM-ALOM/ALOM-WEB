import { PAGE_INKS } from '@/common/lib/ink';
import { PageFrame } from '@/common/ui/PageFrame';
import { QUESTION_TITLE } from '@/features/question/lib/content';
import { FaqList } from '@/features/question/ui/FaqList';
import { SiteFooter } from '@/features/site-footer/ui/SiteFooter';

export function QuestionView() {
  return (
    <>
      <PageFrame title={QUESTION_TITLE} wide ink={PAGE_INKS.question}>
        <FaqList />
      </PageFrame>
      <SiteFooter />
    </>
  );
}
