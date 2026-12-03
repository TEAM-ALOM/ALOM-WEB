import { PageTransition } from '@/common/ui/PageTransition';
import { HomeView } from '@/views/HomeView';

export default function Page() {
  return (
    <PageTransition>
      <HomeView />
    </PageTransition>
  );
}
