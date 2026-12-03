'use client';

import dynamic from 'next/dynamic';

// 점 코드는 메인 번들과 따로 늦게 받는다. 검정 바탕과 글자가 먼저 보이고 점이 뒤따르는 것이 연출이다.
const DotField = dynamic(() => import('./DotField').then((module) => module.DotField), { ssr: false });

/** 서버 컴포넌트(홈 view)에서 점 층을 붙이는 자리. */
export function DotFieldLazy() {
  return <DotField />;
}
