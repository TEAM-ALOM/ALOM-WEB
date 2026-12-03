import Link from 'next/link';

import { MENU_LINKS, NAV_LINKS } from '../lib/links';
import { MenuDialog } from './MenuDialog';

/**
 * 화면 오른쪽 위에 고정. mix-blend-mode: difference라 흰 판 위에서도 읽힌다.
 * 데스크톱은 글자 링크 줄, 모바일은 메뉴 버튼과 전체 화면 dialog.
 * dialog는 blend가 걸린 요소의 안에 두지 않는다(각각 따로 고정).
 */
export function SiteNav() {
  return (
    <>
      <nav
        aria-label="주요 메뉴"
        className="site-chrome print-fade-load fixed top-[22px] right-[2.5vw] z-30 hidden text-[15px] font-medium mix-blend-difference [--print-delay:100ms] [view-transition-name:site-nav] wide:block"
      >
        <ul className="flex gap-[30px]">
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <Link href={link.href}>{link.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
      <MenuDialog links={MENU_LINKS} />
    </>
  );
}
