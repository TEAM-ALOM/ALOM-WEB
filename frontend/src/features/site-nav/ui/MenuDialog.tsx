'use client';

import Link from 'next/link';
import { useRef } from 'react';

import type { NavLink } from '../lib/links';

const FIXED_BUTTON =
  'site-chrome print-fade-load fixed [--print-delay:100ms] top-[18px] right-[5vw] z-30 text-sm font-medium mix-blend-difference wide:hidden [view-transition-name:site-menu]';

/** 모바일 메뉴. 네이티브 dialog라 Esc로 닫히고 포커스는 안에 갇힌다. */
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
        className="fixed inset-0 m-0 h-svh max-h-none w-svw max-w-none bg-paper p-[5vw] text-ink open:flex open:flex-col"
      >
        <button type="button" onClick={close} className="-mt-0.5 self-end text-sm font-medium">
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
