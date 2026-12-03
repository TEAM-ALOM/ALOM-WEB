import { HOME_METADATA } from '@/common/lib/metadata';
import { PageTransition } from '@/common/ui/PageTransition';
import { HomeView } from '@/views/HomeView';

export const metadata = HOME_METADATA;

export default function Page() {
  return (
    <PageTransition>
      <HomeView />
    </PageTransition>
  );
}
