// 문서의 누름(click)을 캡처 단계에서 받아 링크를 직접 처리하는 곳들이 함께 쓴다:
// 홈의 판 넘기기(plate-scroll), 하위 페이지의 부드러운 앵커(SmoothAnchors), 페이지를 옮길 때의 별(StarGather).
// 판별이 곳마다 따로 있었을 때는 한쪽에만 초점 옮기기가 있어서, 홈에서 건너뛰기 링크가 아무 일도 하지 않았다.

/** 이 창에서 평범하게 여는 링크를 눌렀으면 그 링크. 새 탭으로 여는 누름(보조 키, 가운데 버튼)과 내려받기는 아니다. */
export function plainLinkOf(event: MouseEvent): HTMLAnchorElement | null {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return null;
  }
  const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
  if (!(link instanceof HTMLAnchorElement) || (link.target !== '' && link.target !== '_self')) {
    return null;
  }
  return link.hasAttribute('download') ? null : link;
}

/** 맨 위 단계의 페이지인지(/, /curriculum, /archive …). 상세(/curriculum/spring)는 아니다. */
export const isTopLevel = (path: string): boolean => path.split('/').filter(Boolean).length <= 1;

interface Place {
  origin: string;
  pathname: string;
  search: string;
}

/** 지금 문서 안으로 가는 주소인지(#만 다르거나 같다). */
export const isSamePage = (url: Place, here: Place): boolean =>
  url.origin === here.origin && url.pathname === here.pathname && url.search === here.search;

/** 맨 위 단계의 페이지에서 맨 위 단계의 다른 페이지로 가는지. 이때만 화면이 별로 흩날린다. */
export const leavesTopLevel = (url: Place, here: Place): boolean =>
  url.origin === here.origin && url.pathname !== here.pathname && isTopLevel(url.pathname) && isTopLevel(here.pathname);

/** 주소의 #이 가리키는 요소. #이 없거나 그런 요소가 없으면 null. */
export function hashTargetOf(url: URL): HTMLElement | null {
  return url.hash.length > 1 ? document.getElementById(decodeURIComponent(url.hash.slice(1))) : null;
}

/** 주소 표시줄의 #을 링크의 것으로 바꾼다(뒤로 가기로 돌아올 수 있게 기록에 남긴다). */
export function pushHash(url: URL): void {
  if (url.hash !== window.location.hash) {
    window.history.pushState(null, '', url.pathname + url.search + url.hash);
  }
}

/**
 * 같은 페이지 링크의 도착 자리로 초점을 옮긴다. 스크롤은 부른 쪽이 맡으므로 움직이지 않는다.
 * 초점을 옮기지 않으면 키보드와 화면 낭독기는 누른 링크에 그대로 남아, 화면만 움직이고 읽는 자리는 따라오지 않는다.
 * 초점을 받을 수 없는 요소(판, 구역)는 tabindex="-1"을 붙여 받게 한다. Tab 순서에는 들어가지 않는다.
 */
export function focusTarget(target: HTMLElement): void {
  if (!target.hasAttribute('tabindex') && target.tabIndex < 0) {
    target.setAttribute('tabindex', '-1');
  }
  target.focus({ preventScroll: true });
}
