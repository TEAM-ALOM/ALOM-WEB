'use client';

import Link from 'next/link';
import { useRef } from 'react';

import type { NavLink } from '../lib/links';

// -m-3 p-3: 글자는 제자리에 두고 누르는 넓이만 사방으로 12px 넓힌다. 글자만으로는 25×20px이라 폰에서 잘 눌리지 않는다.
const FIXED_BUTTON =
  'site-chrome print-fade-load fixed [--print-delay:100ms] top-[18px] right-[5vw] z-30 -m-3 p-3 text-sm font-medium mix-blend-difference wide:hidden [view-transition-name:site-menu]';

/**
 * 모바일 메뉴. 네이티브 dialog라 Esc로 닫히고 포커스는 안에 갇힌다.
 * 열고 닫을 때 옅어지며 바뀐다. dialog는 닫히면 display: none이 되므로, display와 overlay까지 함께 전환해야(transition-discrete)
 * 닫힐 때도 옅어지는 동안 화면에 남는다. 열릴 때의 출발값은 starting:으로 준다. 이 기능이 없는 브라우저에서는 전환 없이 바로 열린다.
 */
export function MenuDialog({ links }: { links: readonly NavLink[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const close = () => dialogRef.current?.close();

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
        className={FIXED_BUTTON}
      >
        메뉴
      </button>
      <dialog
        ref={dialogRef}
        aria-label="메뉴"
        className="fixed inset-0 m-0 h-svh max-h-none w-svw max-w-none bg-paper p-[5vw] text-ink opacity-0 transition-[opacity,display,overlay] transition-discrete duration-200 ease-out open:flex open:flex-col open:opacity-100 motion-reduce:transition-none starting:open:opacity-0"
      >
        <button type="button" onClick={close} className="-mx-3 -mt-3.5 -mb-3 self-end p-3 text-sm font-medium">
          닫기
        </button>
        <nav aria-label="전체 메뉴" className="my-auto">
          <ul className="flex flex-col gap-4">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={close}
                  className="font-sans text-4xl leading-tight font-extrabold tracking-display-ko"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </dialog>
    </>
  );
}
