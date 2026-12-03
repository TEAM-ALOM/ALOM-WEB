'use client';

import dynamic from 'next/dynamic';

import { isEmblemName } from '../lib/config';

// 점 코드는 따로 늦게 받는다. 자리는 서버에서 먼저 잡혀 있어 캔버스가 붙어도 글자가 밀리지 않는다.
const ClassEmblem = dynamic(() => import('./ClassEmblem').then((module) => module.ClassEmblem), { ssr: false });

/**
 * slug에 해당하는 엠블럼 자리. 형상이 없는 slug면 아무것도 그리지 않는다.
 * className으로 자리와 크기를 정한다. 글자 뒤에 깔려야 해서 음수 z-index를 준다.
 */
export function ClassEmblemLazy({ slug, className = '' }: { slug: string; className?: string }) {
  if (!isEmblemName(slug)) {
    return null;
  }
  return (
    <div aria-hidden="true" className={`pointer-events-none -z-10 ${className}`}>
      <ClassEmblem name={slug} />
    </div>
  );
}
