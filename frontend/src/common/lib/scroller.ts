import { PLATE_SCROLLER_ATTRIBUTE } from './site';

/**
 * 페이지를 스크롤하는 것이 둘이다. 하위 페이지는 문서가 스크롤하고, 홈은 판을 담은 상자가 스크롤한다(PlateScroller).
 * 홈에서 문서를 스크롤하지 않는 까닭: 폰 브라우저와 앱 안 브라우저는 문서가 스크롤되면 주소창과 위아래 띠를 접었다 펴서
 * 화면 높이가 바뀌고, 문서의 내용을 상태바 밑까지 그린다. 화면 하나에 딱 맞춘 판은 그때마다 어긋난다.
 */
export const plateScroller = (): HTMLElement | null =>
  document.querySelector<HTMLElement>(`[${PLATE_SCROLLER_ATTRIBUTE}]`);

/** 지금 스크롤된 거리(px). 홈에서는 상자의 것, 다른 페이지에서는 문서의 것이다. */
export const pageScrollTop = (): number => plateScroller()?.scrollTop ?? window.scrollY;

/**
 * 문서와 상자 어느 쪽이 스크롤되든 부른다. 돌려주는 함수는 정리용이다.
 * 스크롤 이벤트는 위로 퍼지지 않아서 잡는 단계(capture)로 듣는다.
 */
export function onPageScroll(listener: () => void): () => void {
  window.addEventListener('scroll', listener, { capture: true, passive: true });
  return () => window.removeEventListener('scroll', listener, { capture: true });
}
