import Link from 'next/link';

import { PLATE_INKS } from '@/common/lib/ink';
import { Halftone } from '@/common/ui/Halftone';
import { Lines } from '@/common/ui/Lines';

import type { FooterColumn } from '../lib/content';
import { FOOTER, FOOTER_CONTACT, FOOTER_LEGAL, FOOTER_NAV } from '../lib/content';

const TITLE = 'text-[13px] text-dim wide:text-sm';
// 줄 간격은 그대로 두고 누르는 높이만 줄 높이만큼 채운다(위아래 2px씩).
const LINK = 'inline-block py-0.5 underline decoration-transparent underline-offset-4 hover:decoration-ink';

function Column({ id, column }: { id: string; column: FooterColumn }) {
  return (
    <nav aria-labelledby={id} className="quiet-sky">
      <p id={id} className={TITLE}>
        {column.title}
      </p>
      <ul className="mt-1.5 text-[15px] font-medium wide:mt-2.5 wide:text-base">
        {column.links.map((link) => (
          <li key={link.href}>
            {link.external ? (
              <a href={link.href} target="_blank" rel="noreferrer" className={LINK}>
                {link.label}
              </a>
            ) : (
              <Link href={link.href} className={LINK}>
                {link.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * 약관·방침 링크와 저작권 표시. 넓은 화면에서는 이름 아래에 함께 놓인다.
 * 좁은 화면에서는 링크는 동아리방 옆 칸에, 저작권 표시는 그 아래 한 줄에 놓인다. 옆 칸은 좁아서 저작권 표시가 두 줄로 꺾인다.
 */
function LegalLinks({ className }: { className: string }) {
  return (
    <ul className={`flex flex-wrap gap-x-3 quiet-sky text-xs text-dim ${className}`}>
      {FOOTER_LEGAL.map((link) => (
        <li key={link.href}>
          <Link href={link.href} className={LINK}>
            {link.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Copyright({ className }: { className: string }) {
  return <p className={`quiet-sky text-xs whitespace-nowrap text-dim ${className}`}>{FOOTER.copyright}</p>;
}

/**
 * 사이트의 마지막 화면. 왼쪽에 이름과 둘러보기, 오른쪽에 연락처와 동아리방, 바닥에 화면 폭 ALOM.
 * 홈과 하위 페이지가 같은 푸터로 끝난다. 가운데를 비워 두는 것은 홈에서 그 자리에 별 점 그림이 놓이기 때문이다.
 * plate: 홈의 마지막 판으로 쓸 때. 화면 하나를 채우고, 판 넘기기와 점 그림이 이 표시를 본다.
 * 하위 페이지에서는 판이 아니라서 스냅하지 않고 위에 가는 줄로 본문과 나눈다. 글자가 찍히는 기준만 건다(data-print-scope).
 */
export function SiteFooter({ plate = false }: { plate?: boolean }) {
  const scope = plate ? { 'data-plate': 'end', 'data-ink': PLATE_INKS.end } : { 'data-print-scope': '' };
  // 판은 화면 높이의 절반쯤 들어왔을 때 찍히고, 낮은 푸터는 들어오자마자 찍힌다(끝까지 내려도 판만큼 들어오지 않는다).
  const fade = plate ? '[--print-from:0.5] [--print-to:0.72]' : '[--print-from:0.06] [--print-to:0.24]';
  const wipe = plate ? '[--print-from:0.58] [--print-to:0.8]' : '[--print-from:0.1] [--print-to:0.34]';
  return (
    <section
      {...scope}
      className={`relative flex flex-col justify-end overflow-hidden ${plate ? 'min-h-screen-now snap-start snap-always' : 'mt-[10svh]'}`}
    >
      {/*
        좁은 화면에서 별 점 그림이 놓일 자리. 내용 위의 남는 높이를 차지하고, 화면이 낮아도(앱 안 브라우저) 별이 들어갈 만큼은 남긴다.
        넓은 화면에서는 내용이 좌우로 갈라져 가운데가 비므로 자리를 따로 잡지 않는다(별은 판 높이의 비율로 놓인다).
      */}
      {plate && (
        <div data-dot-room aria-hidden="true" className="mt-14 mb-4 min-h-[30cqw] flex-1 wide:hidden short:mt-8" />
      )}
      <footer
        className={`print-fade mx-[5cqw] grid gap-y-8 wide:mx-[2.5cqw] wide:grid-cols-2 wide:items-start ${fade} ${
          plate ? '' : 'border-t border-rule pt-10 wide:pt-12'
        }`}
      >
        <div className="grid grid-cols-2 gap-x-[5cqw] gap-y-8 wide:flex wide:gap-x-[5cqw]">
          <div className="col-span-2">
            <p className="text-[19px] leading-[1.3] font-semibold wide:text-[22px]">{FOOTER.slogan}</p>
            <p className="mt-1.5 quiet-sky text-[13px] text-dim wide:text-sm">{FOOTER.organization}</p>
            <LegalLinks className="mt-4 hidden wide:flex" />
            <Copyright className="mt-0.5 hidden wide:block" />
          </div>
          <Column id="footer-nav" column={FOOTER_NAV} />
          <div className="wide:hidden">
            <Column id="footer-contact-narrow" column={FOOTER_CONTACT} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-x-[5cqw] wide:flex wide:justify-end wide:gap-x-[5cqw]">
          <div className="hidden wide:block">
            <Column id="footer-contact" column={FOOTER_CONTACT} />
          </div>
          {/* 좁은 화면에서 옆 칸의 약관 링크와 마지막 줄의 글자 밑선을 맞춘다. 칸 바닥에 맞추면 글자 크기가 달라 1px 어긋난다. */}
          <div className="self-baseline-last quiet-sky wide:self-auto">
            <p className={TITLE}>{FOOTER.roomTitle}</p>
            <address className="mt-2 text-[15px] leading-[1.6] font-medium not-italic wide:mt-3 wide:text-base">
              <Lines lines={FOOTER.room} />
            </address>
          </div>
          <LegalLinks className="self-baseline-last wide:hidden" />
          <Copyright className="col-span-2 mt-3 wide:hidden" />
        </div>
      </footer>
      {/*
        홈에서는 마지막 판의 별색이 그림자를 찍는다. 하위 페이지에서는 판이 아니라 별색이 없어서 회색 망점을 건다(밋밋해지지 않게).
        하위 페이지에서는 그림자 아랫줄이 푸터 밖으로 잘리지 않게 아래를 조금 띄운다. 홈은 화면 아래 끝에 걸치는 것이 의도라 그대로 둔다.
      */}
      <p
        aria-hidden="true"
        data-ink={plate ? undefined : 'mix'}
        className={`print-wipe relative isolate mt-[4svh] mb-[1svh] text-center font-latin text-closing leading-display font-extrabold tracking-closing text-ink wide:mt-[5svh] ${wipe} ${plate ? '' : 'pb-[0.06em]'}`}
      >
        ALOM
        <Halftone>ALOM</Halftone>
      </p>
    </section>
  );
}
