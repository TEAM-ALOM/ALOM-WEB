import { NotFound } from '@/features/not-found/ui/NotFound';
import { SiteFooter } from '@/features/site-footer/ui/SiteFooter';

export function NotFoundView() {
  return (
    <>
      <NotFound />
      <SiteFooter />
    </>
  );
}
