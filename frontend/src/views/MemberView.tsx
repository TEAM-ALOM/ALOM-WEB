import { PageFrame } from '@/common/ui/PageFrame';
import { MEMBER_TITLE } from '@/features/member/lib/content';
import { MemberList } from '@/features/member/ui/MemberList';

export function MemberView() {
  return (
    <PageFrame title={MEMBER_TITLE}>
      <MemberList />
    </PageFrame>
  );
}
