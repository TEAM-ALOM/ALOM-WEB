import { INTRO_WAIT_MAX_MS } from '../lib/config';

/**
 * element 안의 시간 기준 움직임(첫 화면 글자가 찍히는 print-wipe-load 등)이 모두 끝나는 시각(performance.now 기준).
 * 점 그림을 준비하는 데 걸리는 시간은 기기와 연결마다 달라서, 고정된 지연만 두면 점이 글자보다 먼저 오거나 한참 늦었다.
 * 스크롤에 묶인 움직임은 세지 않는다. 움직임 줄이기 설정이거나 아직 시작하지 않은 움직임만 있으면 지금이다.
 * 늦어도 지금부터 INTRO_WAIT_MAX_MS 뒤다.
 */
export function printedAt(element: Element | null): number {
  const now = performance.now();
  if (!element || typeof element.getAnimations !== 'function') {
    return now;
  }
  let end = now;
  for (const animation of element.getAnimations({ subtree: true })) {
    const start = animation.startTime;
    const finish = animation.effect?.getComputedTiming().endTime;
    if (animation.timeline !== document.timeline || typeof start !== 'number' || typeof finish !== 'number') {
      continue;
    }
    end = Math.max(end, start + finish);
  }
  return Math.min(end, now + INTRO_WAIT_MAX_MS);
}
