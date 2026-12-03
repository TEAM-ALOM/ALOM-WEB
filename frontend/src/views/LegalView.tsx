import { PageFrame } from '@/common/ui/PageFrame';
import type { LegalDocument } from '@/features/legal/lib/content';
import { LegalText } from '@/features/legal/ui/LegalText';
import { SiteFooter } from '@/features/site-footer/ui/SiteFooter';

/** 이용약관과 개인정보 처리방침이 같이 쓰는 화면 */
export function LegalView({ document }: { document: LegalDocument }) {
  return (
    <>
      <PageFrame title={document.title}>
        <LegalText document={document} />
      </PageFrame>
      <SiteFooter />
    </>
  );
}
