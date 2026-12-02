'use client';

import { useEffect } from 'react';

import { startPlateScroll } from './controller';

/** 메인 페이지에서 휠·트랙패드·터치 스크롤을 판에 천천히 맞춘다. 그리는 것은 없다. */
export function PlateScroll() {
  useEffect(() => startPlateScroll(), []);
  return null;
}
