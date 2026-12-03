'use client';

import type { ReactNode } from 'react';
import { useLayoutEffect, useRef } from 'react';

import { PLATE_SCROLLER_ATTRIBUTE } from '@/common/lib/site';

import { startPlateScroll } from './controller';

/**
 * 홈의 판을 담고 스크롤하는 상자. 화면 하나 높이이고, 문서 대신 이 상자가 스크롤한다(까닭은 common/lib/scroller.ts).
 * 휠·트랙패드·터치·키보드 스크롤을 판에 천천히 맞추는 일도 여기서 시작한다(controller.ts).
 * 높이는 dvh다: 지금 보이는 화면 높이와 늘 같다. dvh를 모르는 오래된 브라우저에서는 vh를 쓴다(globals.css의 h-screen-now).
 * 스크롤바는 감춘다. 판은 한 장씩 넘기는 것이라, 스크롤바를 잡고 끌면 판 사이 아무 데서나 멈춘다.
 * 화면이 그려지기 전에(useLayoutEffect) 시작한다: 뒤로 가기로 돌아왔을 때 맨 위 판이 한 번 비쳤다가 보던 판으로 튀지 않는다.
 */
export function PlateScroller({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => (box.current ? startPlateScroll(box.current) : undefined), []);
  return (
    <div
      ref={box}
      {...{ [PLATE_SCROLLER_ATTRIBUTE]: '' }}
      className="h-screen-now snap-y snap-mandatory [scrollbar-width:none] overflow-x-hidden overflow-y-auto overscroll-y-none [&::-webkit-scrollbar]:hidden"
    >
      {children}
    </div>
  );
}
