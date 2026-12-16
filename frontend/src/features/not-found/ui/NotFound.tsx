import Link from 'next/link';

import { PAGE_INKS } from '@/common/lib/ink';
import { OpenMark } from '@/common/ui/OpenMark';
import { NotFoundMark } from '@/features/dot-field/ui/EmblemStill';

import { NOT_FOUND } from '../lib/content';

/**
 * 없는 주소로 왔을 때의 화면. 점으로 찍은 404가 모여든다(0의 자리에는 고리 행성).
 * 길을 잃은 자리라는 것을 한눈에 알리고, 돌아갈 길(홈, 주요 페이지)을 바로 아래에 둔다.
 */
export function NotFound() {
  return (
    <section
      data-ink={PAGE_INKS.notFound}
      className="flex min-h-[78svh] flex-col justify-center px-[5cqw] pt-[16svh] pb-[4svh] wide:px-[2.5cqw]"
    >
      <h1 className="-ml-[1cqw]">
        <span className="sr-only">{NOT_FOUND.title}</span>
        <NotFoundMark className="w-full wide:w-[58cqw]" />
      </h1>
      <div className="print-fade-load mt-[4svh] [--print-delay:320ms]">
        <p className="text-[22px] leading-[1.3] font-semibold wide:text-[32px]">{NOT_FOUND.message}</p>
        <p className="mt-2 max-w-[26em] text-[15px] leading-[1.6] text-dim wide:text-[17px]">{NOT_FOUND.detail}</p>
        <Link
          href={NOT_FOUND.home.href}
          className="mt-6 inline-block bg-accent px-4 py-2.5 text-sm font-semibold text-paper wide:text-base"
        >
          {NOT_FOUND.home.label}
        </Link>
        <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-rule pt-4 text-[15px] font-medium wide:text-base">
          {NOT_FOUND.links.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="group inline-flex items-center gap-1.5 py-1 underline decoration-transparent underline-offset-4 hover:decoration-ink"
              >
                {link.label}
                <OpenMark />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
