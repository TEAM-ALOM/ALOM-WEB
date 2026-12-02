import type { ReactNode } from 'react';

import { Display } from './Display';
import { Wordmark } from './Wordmark';

/** 하위 페이지의 공통 틀. 왼쪽 위 워드마크, 큰 제목 하나(h1), 아래에 내용. */
export function PageFrame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="relative flex min-h-svh flex-col px-[5vw] pt-[16svh] pb-[6svh] wide:px-[2.5vw] wide:pt-[20svh]">
      <Wordmark />
      <Display as="h1" korean className="block text-page wide:text-page-wide">
        {title}
      </Display>
      <div className="mt-[6svh] max-w-4xl">{children}</div>
    </section>
  );
}
