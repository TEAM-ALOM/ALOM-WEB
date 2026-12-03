/** 움직임 줄이기 설정을 묻는 미디어 쿼리 */
export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/** 캔버스 해상도 배율의 상한. 3배 화면에서 그대로 그리면 픽셀이 2.25배 늘어나는데 점 그림에서는 차이가 보이지 않는다. */
export const MAX_DPR = 2;

/** 캔버스를 그릴 때 쓰는 해상도 배율 */
export const pixelRatio = (): number => Math.min(window.devicePixelRatio || 1, MAX_DPR);

const LINE_PX = 16;

/** 휠 이벤트의 delta를 px로 바꾸는 배율. 마우스 휠은 줄이나 쪽 단위로 알려 주기도 한다. */
export function wheelUnit(event: WheelEvent): number {
  if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) {
    return LINE_PX;
  }
  return event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? window.innerHeight : 1;
}
