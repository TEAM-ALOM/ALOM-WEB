import type { ReactNode } from 'react';

import { Display } from './Display';
import { TopBand } from './TopBand';

/** 하위 페이지의 공통 틀. 큰 제목 하나(h1), 아래에 내용. 워드마크와 내비는 레이아웃이 고정해 둔다. wide면 내용 폭을 좁히지 않는다(사진 격자 등). */
export function PageFrame({ title, wide = false, children }: { title: string; wide?: boolean; children: ReactNode }) {
  return (
    <section className="relative flex min-h-svh flex-col px-[5cqw] pt-[16svh] pb-[6svh] wide:px-[2.5cqw] wide:pt-[20svh]">
      <TopBand />
      <Display as="h1" korean className="print-wipe-load block text-page [--print-delay:160ms] wide:text-page-wide">
        {title}
      </Display>
      <div className={`print-fade-load mt-[6svh] [--print-delay:300ms] ${wide ? '' : 'max-w-4xl'}`}>{children}</div>
    </section>
  );
}
