'use client';

import { useEffect } from 'react';

import { REDUCED_MOTION_QUERY } from '../lib/display';
import { focusTarget, hashTargetOf, isSamePage, plainLinkOf, pushHash } from '../lib/links';
import { PLATE_SELECTOR } from '../lib/site';

/**
 * 하위 페이지에서 같은 페이지 안으로 가는 링크(#활동, #프로젝트)를 부드럽게 스크롤한다.
 * 브라우저에 맡기면 그 자리로 한 번에 튄다. CSS scroll-behavior로 켜지 않는 까닭은,
 * 홈의 판 넘기기가 프레임마다 window.scrollTo로 자리를 정하는데 그 호출까지 부드럽게 바뀌어 서로 싸우기 때문이다.
 * 홈(판이 있는 페이지)은 plate-scroll이 직접 옮기므로 여기서는 건드리지 않는다.
 * 캡처 단계에서 받는다: next/link가 먼저 처리하면 라우터가 한 번에 옮겨 버린다.
 */
export function SmoothAnchors() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || window.matchMedia(REDUCED_MOTION_QUERY).matches) {
        return;
      }
      const link = document.querySelector(PLATE_SELECTOR) ? null : plainLinkOf(event);
      const url = link ? new URL(link.href) : null;
      const target = url && isSamePage(url, window.location) ? hashTargetOf(url) : null;
      if (!url || !target) {
        return;
      }
      event.preventDefault();
      pushHash(url);
      // scroll-margin-top(고정 내비 높이)은 scrollIntoView가 지킨다.
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      // 초점도 도착한 자리로 옮긴다. 키보드와 화면 낭독기가 거기서부터 이어서 읽는다.
      focusTarget(target);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  return null;
}
