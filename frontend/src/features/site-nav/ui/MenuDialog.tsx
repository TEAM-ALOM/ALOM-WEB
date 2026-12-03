'use client';

import Link from 'next/link';
import type { CSSProperties } from 'react';
import { useRef } from 'react';

import { REDUCED_MOTION_QUERY } from '@/common/lib/display';

import type { NavLink } from '../lib/links';

// -m-3 p-3: 글자는 제자리에 두고 누르는 넓이만 사방으로 12px 넓힌다. 글자만으로는 25×20px이라 폰에서 잘 눌리지 않는다.
/** 닫는 중에 dialog에 붙는 표시와, 옅어지는 시간(ms). 시간은 아래 data-closing:duration-200과 같아야 한다. */
const CLOSING = 'data-closing';
const CLOSE_MS = 200;

const FIXED_BUTTON =
  'site-chrome print-fade-load fixed [--print-delay:100ms] top-[18px] right-[5vw] z-30 -m-3 p-3 text-sm font-medium mix-blend-difference wide:hidden [view-transition-name:site-menu]';

/**
 * 모바일 메뉴. 네이티브 dialog라 Esc로 닫히고 포커스는 안에 갇힌다.
 * 열고 닫을 때 옅어지며 바뀐다. 바탕이 뒤 페이지와 같은 색이라 옅어지는 것만으로는 폰에서 전환이 없어 보여서,
 * 열 때 메뉴 글자가 한 줄씩 아래에서 떠오른다(globals.css의 .menu-item). dialog는 닫히면 display: none이 되므로, display와 overlay까지 함께 전환해야(transition-discrete)
 * 닫힐 때도 옅어지는 동안 화면에 남는다. 열릴 때의 출발값은 starting:으로 준다. 이 기능이 없는 브라우저에서는 전환 없이 바로 열린다.
 * Safari는 overlay를 전환하지 못해 close()를 부르는 순간 사라진다. 그래서 닫기와 Esc는 data-closing으로 먼저 옅게 한 뒤 close()를 부른다.
 *
 * 높이는 주소창이 펼쳐졌을 때의 화면 높이(svh)라서 글자가 늘 보이는 곳에 놓인다. 대신 폰에서 주소창이 줄어들면 화면이 그보다 길어져
 * 아래로 뒤 페이지가 비친다. 그래서 바탕색을 상자 밖으로 끝없이 칠한다(그림자를 번짐 없이 100vmax만큼 넓힌다).
 *
 * 열면 초점은 상자 자체에 둔다. 브라우저에 맡기면 첫 단추(닫기)에 가는데, 폰에서는 누르지도 않은 닫기에 초점 테두리가 그려진다.
 * 키보드로는 Tab을 한 번 누르면 닫기로 간다.
 */
export function MenuDialog({ links }: { links: readonly NavLink[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  /** 링크를 눌렀을 때는 바로 닫는다. 남겨 두면 옅어지는 메뉴가 페이지 전환 그림에 찍힌다. */
  const closeNow = () => dialogRef.current?.close();
  /** 닫기·Esc: 옅어진 다음에 닫는다. */
  const close = () => {
    const dialog = dialogRef.current;
    if (!dialog?.open || dialog.hasAttribute(CLOSING)) {
      return;
    }
    if (window.matchMedia(REDUCED_MOTION_QUERY).matches) {
      dialog.close();
      return;
    }
    dialog.setAttribute(CLOSING, '');
    window.setTimeout(() => {
      dialog.removeAttribute(CLOSING);
      dialog.close();
    }, CLOSE_MS);
  };
  const open = () => {
    dialogRef.current?.showModal();
    dialogRef.current?.focus();
  };

  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={open} className={FIXED_BUTTON}>
        메뉴
      </button>
      <dialog
        ref={dialogRef}
        aria-label="메뉴"
        tabIndex={-1}
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        className="fixed inset-0 m-0 h-svh max-h-none w-svw max-w-none bg-paper p-[5vw] text-ink opacity-0 shadow-[0_0_0_100vmax_var(--color-paper)] transition-[opacity,display,overlay] transition-discrete duration-300 ease-out outline-none open:flex open:flex-col open:opacity-100 data-closing:opacity-0 data-closing:duration-200 motion-reduce:transition-none starting:open:opacity-0"
      >
        <button type="button" onClick={close} className="-mx-3 -mt-3.5 -mb-3 self-end p-3 text-sm font-medium">
          닫기
        </button>
        <nav aria-label="전체 메뉴" className="my-auto">
          <ul className="flex flex-col gap-4">
            {links.map((link, index) => (
              <li key={link.href} className="menu-item" style={{ '--menu-index': index } as CSSProperties}>
                <Link
                  href={link.href}
                  onClick={closeNow}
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
