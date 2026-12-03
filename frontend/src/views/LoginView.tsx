import { PageFrame } from '@/common/ui/PageFrame';
import { LOGIN_TITLE } from '@/features/login/lib/content';
import { LoginForm } from '@/features/login/ui/LoginForm';
import { SiteFooter } from '@/features/site-footer/ui/SiteFooter';

export function LoginView() {
  return (
    <>
      <PageFrame title={LOGIN_TITLE}>
        <LoginForm />
      </PageFrame>
      <SiteFooter />
    </>
  );
}
