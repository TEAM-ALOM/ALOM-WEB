import { REDUCED_MOTION_QUERY, wheelUnit } from '@/common/lib/display';
import { focusTarget, hashTargetOf, isSamePage, plainLinkOf, pushHash } from '@/common/lib/links';
import { PLATE_SELECTOR } from '@/common/lib/site';

import type { Place, PlateSpan, WheelSample } from '../lib/paging';
import {
  canRetarget,
  easeIn,
  easeOut,
  easePage,
  EPSILON,
  focusRest,
  glideProgress,
  isFarJump,
  isNotch,
  isSurge,
  JUMP_ARRIVE_MS,
  JUMP_FADE_MS,
  JUMP_TRAVEL,
  keyDirection,
  PAGE_DURATION_MS,
  pageTarget,
  placeOf,
  plateTopOf,
  PULL_COMMIT_PX,
  RELEASE_DURATION_MS,
  REST_MS,
  restingTop,
  RETURN_DURATION_MS,
  SETTLE_IDLE_MS,
  startsGesture,
  swipeDirection,
  topOfPlace,
} from '../lib/paging';
import { savePlace, takeReturnPlace } from '../lib/returnPlace';

/** 메뉴로 판을 건너뛰는 동안 html에 붙는 표시. 판과 점 캔버스가 이 동안 투명해진다(globals.css). */
const JUMP_ATTRIBUTE = 'data-plate-jump';
/** 손가락이 이보다 오래 멈췄다 떼면 튕긴 것으로 보지 않는다(ms). */
const STALE_MS = 100;
/** 세로 터치를 막아 둔 동안, 손가락이 이만큼(px) 움직인 뒤에 가로인지 세로인지 정한다. */
const DECIDE_PX = 6;
/** 스페이스로 눌러 쓰는 요소. 여기에 초점이 있으면 스페이스는 판을 넘기지 않는다. */
const PRESSABLE = 'a, button, summary, input, select, textarea, [role="button"], [contenteditable]';
/** 글자를 넣는 요소. 여기에 초점이 있으면 어떤 키도 판을 넘기지 않는다. */
const EDITABLE = 'input, select, textarea, [contenteditable]';

/**
 * 한 손가락으로 끄는 동작. pending은 방향을 아직 모르는 상태, native는 브라우저에 맡긴 상태다.
 * queued는 판이 넘어가는 도중에 다시 민 것이다. 화면은 붙잡지 않고, 손을 떼면 가던 판에서 한 판 더 간다.
 * ignored는 메뉴로 판을 건너뛰는 도중의 터치다. 받으면 지나가는 자리를 기준으로 다음 판을 골라, 도착할 판을 덮어쓴다.
 */
interface Drag {
  mode: 'pending' | 'ours' | 'native' | 'queued' | 'ignored';
  startX: number;
  startY: number;
  startScroll: number;
  lastY: number;
  lastTime: number;
  /** px/ms, 아래로 스크롤하는 쪽이 + */
  velocity: number;
}

/**
 * 휠 동작 하나. pulling은 아직 넘길 만큼 밀지 않은 상태(판은 움직이지 않는다), paged는 이미 넘겨서 남은 관성을
 * 삼키는 상태다. 넘어갈 판이 없는 끝에서 민 것도 paged로 두고 삼킨다(상자 밖으로 넘기면 문서가 끌린다).
 */
interface WheelGesture {
  state: 'pulling' | 'paged';
  /** 넘긴 방향(1 아래, -1 위). 아직 넘기지 않았으면 0. 관성 도중에 반대로 밀면 새 동작으로 센다. */
  direction: 1 | -1 | 0;
  /** 기준이 되는 판의 자리(scrollY). 여기서 다음 판을 고른다. */
  start: number;
  /** 쌓인 deltaY(px) */
  pulled: number;
  /** 이만큼 쌓이면 넘긴다. 마우스 휠 한 칸은 0이다. */
  threshold: number;
}

/** 직접 움직이고 있는 스크롤. page는 판을 넘기는 중, settle은 판 사이에 멈춘 것을 가까운 판으로 데려가는 중이다. */
interface Glide {
  kind: 'page' | 'settle';
  from: number;
  goal: number;
  startedAt: number;
  duration: number;
}

/**
 * 휠·트랙패드·터치·키보드로 판을 한 번에 한 장씩 천천히 넘긴다. 판과 판 사이에 멈추는 일은 없다.
 * - 마우스 휠 한 칸: 바로 넘긴다.
 * - 트랙패드: 조금 밀어서는 움직이지 않고, 충분히 밀면 멈춘 자리에서 부드럽게 출발해 넘어간다.
 * - 넘어가는 중에 반대로 밀면 되돌아가고, 거의 다 넘어간 뒤 다시 밀면 이어서 한 판 더 간다.
 * - 터치: 손가락을 따라가다 뗀 뒤 한 판.
 * - 스페이스, PageDown/PageUp, 화살표: 한 판.
 * - 같은 페이지의 앵커 링크(메뉴): 옆 판이면 넘길 때처럼 흘러가고, 판을 건너뛰면 가는 쪽으로 미끄러지며 흐려졌다가 도착할 자리로 들어오며 드러난다.
 * - 그 밖의 스크롤(초점 이동, 페이지에서 찾기, 화면 크기 변경)이 판 사이에 멈추면 가까운 판으로 데려간다. 스크롤바는 감춰 둔다(PlateScroller).
 * 화면보다 긴 판 안에서는 남은 내용만큼 먼저 움직이고, 넘어갈 판이 없는 끝에서는 입력을 삼킨다(상자 밖으로 넘기면 문서가 끌린다).
 *
 * 켜져 있는 동안에는 CSS scroll-snap을 꺼 둔다. 넘길 때마다 껐다 켜면, 다시 켜는 순간 브라우저가
 * 제 기준으로 다시 맞추면서 방금 떠나온 판으로 되돌리는 일이 있었다. 위치를 정하는 것이 둘이면 서로 싸운다.
 * 움직임 줄이기 설정에서도 한 장씩 넘긴다. 미끄러지는 움직임만 빼고 그 자리에 바로 놓는다.
 * CSS scroll-snap에 맡기던 적이 있는데, 폰에서는 판 사이에서 자유롭게 스크롤되고 끝 판에서 스크롤이 문서로 넘어갔다.
 * CSS scroll-snap은 이 코드가 켜지기 전(페이지가 막 떴을 때)에만 쓰인다. 돌려주는 함수는 정리용이다.
 */
export function startPlateScroll(scroller: HTMLElement): () => void {
  const root = document.documentElement;
  const motionQuery = window.matchMedia(REDUCED_MOTION_QUERY);
  let raf = 0;
  let glide: Glide | null = null;
  /** 직전과 그 앞의 휠 이벤트 */
  let previous: WheelSample | null = null;
  let before: WheelSample | null = null;
  let gesture: WheelGesture | null = null;
  let restTimer = 0;
  let settleTimer = 0;
  let jumpTimer = 0;
  let drag: Drag | null = null;
  /** 방금 초점을 받은 판 안의 요소. 그 초점 때문에 브라우저가 스크롤한 자리를 정리할 때만 본다. */
  let focused: HTMLElement | null = null;
  /** 마지막으로 멈춘 자리. 화면 크기가 바뀌면 여기로 다시 맞추고, 홈을 떠났다 돌아오면 여기서 다시 연다. */
  let place: Place | null = null;
  /** 마지막으로 맞춘 상자 크기(폭x높이). 크기 감시가 불려도 이것과 같으면 다시 맞추지 않는다. */
  let lastSize = '';

  // 스크롤하는 것은 문서가 아니라 판을 담은 상자다(common/lib/scroller.ts에 까닭이 있다).
  const scrollTop = (): number => scroller.scrollTop;
  const scrollTo = (top: number): void => {
    scroller.scrollTop = top;
    if (snapHeld) {
      syncTouchLock();
    }
  };
  const viewHeight = (): number => scroller.clientHeight;
  /** 요소의 윗변이 상자의 내용 안에서 놓인 자리(px). scrollTop과 같은 기준이다. */
  const topOf = (element: Element): number =>
    element.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;

  const readPlates = (): PlateSpan[] =>
    Array.from(scroller.querySelectorAll<HTMLElement>(PLATE_SELECTOR), (plate) => ({
      top: topOf(plate),
      height: plate.getBoundingClientRect().height,
    }));

  const within = (target: EventTarget | null, selector: string): boolean =>
    target instanceof Element && target.closest(selector) !== null;

  /** 멈춘 자리를 기억한다. */
  function remember(): void {
    place = placeOf(readPlates(), scrollTop());
    if (place) {
      savePlace(place);
    }
  }

  /**
   * 화면 크기가 바뀌면 판의 높이가 달라져 같은 scrollTop이 판 사이가 된다(폰을 돌릴 때, 주소창이 접히거나 펴질 때).
   * 미끄러져 돌아가는 것을 보이지 않고 보던 판에 바로 다시 맞춘다. 움직이는 중이면 끝난 뒤 scheduleSettle이 정리한다.
   */
  function reanchor(): void {
    // 크기 감시는 시작할 때 크기가 그대로여도 한 번 불린다. WebKit은 그 첫 호출을 라우터가 주소의 자리(#apply)로 상자를
    // 옮긴 뒤에 보내서, 그대로 맞추면 시작할 때 적어 둔 맨 위 판으로 되돌렸다(다른 페이지에서 메뉴의 지원을 누르면 홈 맨 위).
    // 크기가 실제로 바뀌었을 때만 맞춘다. 크기가 그대로면 옮겨 간 자리는 스크롤 이벤트 쪽(scheduleSettle)이 정리한다.
    const size = `${scroller.clientWidth}x${viewHeight()}`;
    if (size === lastSize) {
      return;
    }
    lastSize = size;
    if (!place || glide || drag || jumpTimer) {
      scheduleSettle();
      return;
    }
    const top = topOfPlace(readPlates(), place, viewHeight());
    if (top !== null && Math.abs(top - scrollTop()) > EPSILON) {
      scrollTo(top);
    }
  }

  /** CSS scroll-snap을 꺼 두고 이 코드가 판을 맞추는 중(켜져 있는 동안) */
  let snapHeld = false;
  /** 브라우저가 세로 터치를 스크롤로 쓰지 못하게 막아 둔 상태 */
  let touchLocked = false;

  /**
   * 맨 위 판을 벗어나 있는 동안에는 브라우저가 세로 터치로 상자를 끌지 못하게 한다(touch-action). 상자를 옮기는 것은 이 코드뿐이다.
   * 막지 않으면 첫 움직임이 조금 옆으로 치우친 터치나 취소할 수 없는 터치가 브라우저 스크롤로 넘어간다. 끝 판에서는 그 스크롤이
   * 상자 밖의 문서로 넘어가서, 문서가 끌리고 그 뒤로는 판이 한 장씩 걸리지 않았다(아이폰).
   * 맨 위에서는 풀어 둔다: 아래로 당겨 새로고침하는 것은 브라우저의 일이다. 가로로 넘기는 줄(기록)과 두 손가락 확대는 늘 된다.
   */
  function syncTouchLock(): void {
    const lock = snapHeld && scrollTop() > EPSILON;
    if (lock === touchLocked) {
      return;
    }
    touchLocked = lock;
    if (lock) {
      scroller.style.setProperty('touch-action', 'pan-x pinch-zoom');
    } else {
      scroller.style.removeProperty('touch-action');
    }
  }

  const holdSnap = () => {
    snapHeld = true;
    scroller.style.setProperty('scroll-snap-type', 'none');
    syncTouchLock();
  };
  const releaseSnap = () => {
    snapHeld = false;
    scroller.style.removeProperty('scroll-snap-type');
    syncTouchLock();
  };

  /** 이벤트를 삼킨다. 브라우저가 취소를 받아 주지 않는 이벤트는 그대로 둔다. */
  function swallow(event: Event): void {
    if (event.cancelable) {
      event.preventDefault();
    }
  }

  function stopGlide(): void {
    cancelAnimationFrame(raf);
    raf = 0;
    glide = null;
  }

  function glideTo(target: number, duration: number, ease: (t: number) => number, kind: Glide['kind']): void {
    stopGlide();
    window.clearTimeout(settleTimer);
    focused = null;
    const arrive = () => {
      raf = 0;
      glide = null;
      remember();
      // 넘어가는 동안 조금 밀다 만 것은 도착한 판에서 새로 센다. 손을 뗐으면 곧 정리된다.
      if (gesture?.state === 'pulling') {
        gesture.start = target;
        gesture.pulled = 0;
        window.clearTimeout(restTimer);
        restTimer = window.setTimeout(endGesture, REST_MS);
      }
    };
    if (motionQuery.matches) {
      // 움직임 줄이기: 미끄러지지 않고 그 자리에 바로 놓는다. 한 장씩 넘어가는 것은 그대로다.
      scrollTo(target);
      arrive();
      return;
    }
    const current: Glide = { kind, from: scrollTop(), goal: target, startedAt: performance.now(), duration };
    glide = current;
    const step = (now: number) => {
      const progress = glideProgress(current.startedAt, now, duration);
      scrollTo(current.from + (target - current.from) * ease(progress));
      if (progress < 1) {
        raf = requestAnimationFrame(step);
        return;
      }
      arrive();
    };
    raf = requestAnimationFrame(step);
  }

  /** 새 휠 동작을 연다. 기준은 늘 판의 자리다: 넘어가는 중이면 가고 있는 판, 아니면 지금 자리. */
  function openGesture(notch: boolean): WheelGesture {
    let start = scrollTop();
    if (glide?.kind === 'settle') {
      stopGlide();
    } else if (glide) {
      start = glide.goal;
    }
    return { state: 'pulling', direction: 0, start, pulled: 0, threshold: notch ? 0 : PULL_COMMIT_PX };
  }

  function onWheel(event: WheelEvent): void {
    if (jumpTimer) {
      // 흐리게 지우는 동안에는 곧 다른 자리로 간다. 그 사이의 입력은 버린다.
      swallow(event);
      return;
    }
    // 확대(ctrl)와 메뉴 안에서는 그대로 둔다.
    if (event.ctrlKey || within(event.target, 'dialog')) {
      return;
    }
    const unit = wheelUnit(event);
    const sample: WheelSample = { time: event.timeStamp, size: Math.abs(event.deltaY) * unit };
    if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) {
      // 가로 스크롤과 delta 0은 넘기지 않는다. 다만 세로 동작이 이어지는 중에 섞여 든 것은 삼킨다.
      // 하나라도 그냥 보내면 브라우저가 그 동작의 나머지 이벤트를 취소할 수 없게 만들 수 있고, 그러면 관성이 직접 스크롤한다.
      if (gesture && previous && !startsGesture(previous, sample)) {
        swallow(event);
        // 시각만 잇는다. 이 이벤트 때문에 동작이 끊긴 것으로 읽히면 안 된다.
        previous = { time: sample.time, size: previous.size };
      }
      return;
    }
    const first = startsGesture(previous, sample);
    const surge = !first && isSurge(before, previous, sample);
    before = first ? null : previous;
    previous = sample;
    // 관성은 방향을 바꾸지 않는다. 넘긴 뒤(또는 끝에서 민 뒤)에 반대로 들어오면 손으로 되돌린 것이다.
    // 이것을 앞 동작의 관성으로 삼키면, 맨 아래에서 더 내리다가 곧바로 올릴 때 아무 일도 일어나지 않는다.
    const turned = gesture?.state === 'paged' && gesture.direction === (event.deltaY > 0 ? -1 : 1);
    // 이미 넘긴 동작의 관성 도중에 손으로 다시 밀면 새 동작으로 센다.
    if (first || !gesture || turned || (surge && gesture.state === 'paged')) {
      // 휠 한 칸인지는 한참 쉬었다 온 첫 이벤트로만 가린다. 관성 도중의 큰 이벤트는 한 칸이 아니다.
      const notch = first && (event.deltaMode !== WheelEvent.DOM_DELTA_PIXEL || isNotch(sample));
      gesture = openGesture(notch);
    }
    const current = gesture;
    if (current.state === 'paged') {
      // 넘긴 뒤에 이어지는 관성은 삼킨다. 그러지 않으면 한 번 밀었는데 여러 판이 넘어간다.
      swallow(event);
      return;
    }
    current.pulled += event.deltaY * unit;
    const direction = current.pulled > 0 ? 1 : -1;
    const enough = Math.abs(current.pulled) >= current.threshold;

    if (glide) {
      swallow(event);
      if (!enough) {
        return;
      }
      current.state = 'paged';
      current.direction = direction;
      const progress = glideProgress(glide.startedAt, performance.now(), glide.duration);
      const reversed = direction !== (glide.goal >= glide.from ? 1 : -1);
      const target = canRetarget(progress, reversed)
        ? pageTarget(readPlates(), glide.goal, viewHeight(), direction)
        : null;
      if (target !== null) {
        glideTo(target, PAGE_DURATION_MS, easePage, 'page');
      }
      return;
    }

    const target = pageTarget(readPlates(), current.start, viewHeight(), direction);
    swallow(event);
    window.clearTimeout(restTimer);
    restTimer = 0;
    if (target === null) {
      // 넘어갈 판이 없는 끝이다. 남은 관성까지 삼킨다.
      current.state = 'paged';
      current.direction = direction;
      return;
    }
    if (enough) {
      current.state = 'paged';
      current.direction = direction;
      glideTo(target, PAGE_DURATION_MS, easePage, 'page');
      return;
    }
    // 아직 넘길 만큼 밀지 않았다. 판은 그대로 두고, 손을 떼면 센 것을 버린다.
    restTimer = window.setTimeout(endGesture, REST_MS);
  }

  function endGesture(): void {
    restTimer = 0;
    gesture = null;
  }

  function onTouchStart(event: TouchEvent): void {
    const touch = event.touches[0];
    if (event.touches.length !== 1 || !touch || within(event.target, 'dialog')) {
      drag = null;
      return;
    }
    // 판이 넘어가는 중이면 가던 판을 기준으로 삼는다. 지나가는 자리에서 다시 고르면 판 사이에 서거나 두 판을 건너뛴다.
    const moving = glide?.kind === 'page';
    drag = {
      mode: jumpTimer ? 'ignored' : moving ? 'queued' : 'pending',
      startX: touch.clientX,
      startY: touch.clientY,
      startScroll: moving && glide ? glide.goal : scrollTop(),
      lastY: touch.clientY,
      lastTime: event.timeStamp,
      velocity: 0,
    };
  }

  function onTouchMove(event: TouchEvent): void {
    const touch = event.touches[0];
    if (!drag || drag.mode === 'native' || !touch) {
      return;
    }
    if (drag.mode === 'ignored') {
      swallow(event);
      return;
    }
    if (event.touches.length !== 1) {
      // 두 손가락(확대)으로 바뀌면 손을 뗀 것처럼 마무리한다.
      settle(0);
      return;
    }
    const dy = drag.startY - touch.clientY;
    if (drag.mode === 'queued') {
      if (event.cancelable) {
        event.preventDefault();
      }
      track(touch.clientY, event.timeStamp);
      return;
    }
    if (drag.mode === 'pending') {
      const dx = drag.startX - touch.clientX;
      // 세로 터치를 막아 둔 동안에는 방향을 서둘러 정하지 않는다. 손가락이 닿으며 생긴 작은 떨림이 옆으로 치우치면
      // 가로 끌기로 잘못 읽어 한 번 민 것을 버리게 된다. 막아 두지 않은 맨 위 판에서는 첫 움직임에 정해야 한다:
      // 늦으면 브라우저가 먼저 스크롤을 시작한다.
      if (touchLocked && Math.max(Math.abs(dx), Math.abs(dy)) < DECIDE_PX) {
        return;
      }
      const vertical = Math.abs(dy) > Math.abs(dx);
      const target = vertical ? pageTarget(readPlates(), drag.startScroll, viewHeight(), dy > 0 ? 1 : -1) : null;
      if (vertical && target === null && dy > 0) {
        // 마지막 판에서 더 내리려는 것이다. 브라우저에 넘기면 문서가 끌려 올라가며 주소창과 앱의 위아래 띠가 움직이고,
        // 화면 높이가 바뀌어 그 뒤로 판이 맞지 않는다. 받지 않고 버린다.
        drag.mode = 'ignored';
        swallow(event);
        return;
      }
      // 가로로 끄는 것(기록 줄)과 첫 판에서 아래로 당기는 것(당겨서 새로고침)은 브라우저에 맡긴다.
      // 취소할 수 없는 터치도 맡기지만, 세로 터치를 막아 둔 동안에는 브라우저가 끌지 못하므로 직접 옮긴다.
      if (target === null || (!event.cancelable && !touchLocked)) {
        drag.mode = 'native';
        return;
      }
      drag.mode = 'ours';
      stopGlide();
    }
    swallow(event);
    track(touch.clientY, event.timeStamp);
    // 끄는 동안에는 손가락을 그대로 따라간다.
    scrollTo(drag.startScroll + dy);
  }

  /** 끄는 속도를 잰다(px/ms, 아래로 스크롤하는 쪽이 +). */
  function track(y: number, time: number): void {
    if (!drag) {
      return;
    }
    const elapsed = time - drag.lastTime;
    if (elapsed > 0) {
      drag.velocity = 0.6 * ((drag.lastY - y) / elapsed) + 0.4 * drag.velocity;
    }
    drag.lastY = y;
    drag.lastTime = time;
  }

  /** 손가락을 뗀 뒤: 끌었거나 튕겼으면 그쪽으로 한 판, 톡 친 정도면 가까운 판으로 천천히 간다. */
  function settle(velocity: number): void {
    const current = drag;
    drag = null;
    if (current?.mode === 'ignored') {
      return;
    }
    if (current?.mode === 'queued') {
      const direction = swipeDirection(current.startY - current.lastY, velocity);
      const target = direction === 0 ? null : pageTarget(readPlates(), current.startScroll, viewHeight(), direction);
      // 톡 친 것이면 가던 판으로 그대로 간다.
      if (target !== null && Math.abs(target - current.startScroll) > EPSILON) {
        glideTo(target, PAGE_DURATION_MS, easePage, 'page');
      }
      return;
    }
    if (current?.mode !== 'ours') {
      // 브라우저에 맡긴 스크롤은 멈춘 뒤에 자리를 살핀다.
      scheduleSettle();
      return;
    }
    const plates = readPlates();
    const direction = swipeDirection(scrollTop() - current.startScroll, velocity);
    const target = direction === 0 ? null : pageTarget(plates, current.startScroll, viewHeight(), direction);
    glideTo(
      target ?? restingTop(plates, scrollTop(), viewHeight()),
      RELEASE_DURATION_MS,
      easeOut,
      target === null ? 'settle' : 'page',
    );
  }

  const onTouchEnd = (event: TouchEvent) => {
    const stale = drag ? event.timeStamp - drag.lastTime > STALE_MS : true;
    settle(stale || !drag ? 0 : drag.velocity);
  };
  const onTouchCancel = () => settle(0);

  function onKeyDown(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }
    const direction = keyDirection(event.key, event.shiftKey);
    const blocked = event.key === ' ' ? PRESSABLE : EDITABLE;
    if (direction === 0 || within(event.target, 'dialog') || within(event.target, blocked)) {
      return;
    }
    if (jumpTimer) {
      // 건너뛰는 동안의 키는 버린다. 휠과 같다.
      event.preventDefault();
      return;
    }
    const paging = glide?.kind === 'page' ? glide : null;
    const target = pageTarget(readPlates(), paging ? paging.goal : scrollTop(), viewHeight(), direction);
    if (target === null) {
      // 넘어갈 판이 없는 끝이다.
      return;
    }
    event.preventDefault();
    if (paging) {
      // 키를 누르고 있으면 반복해서 들어온다. 거의 다 넘어간 뒤의 것만 다음 판으로 받는다.
      const progress = glideProgress(paging.startedAt, performance.now(), paging.duration);
      const turned = direction !== (paging.goal >= paging.from ? 1 : -1);
      if (!canRetarget(progress, turned)) {
        return;
      }
    }
    gesture = null;
    glideTo(target, PAGE_DURATION_MS, easePage, 'page');
  }

  function cancelJump(): void {
    window.clearTimeout(jumpTimer);
    jumpTimer = 0;
    root.removeAttribute(JUMP_ATTRIBUTE);
  }

  /**
   * 판을 건너뛴다. 가는 쪽으로 미끄러지며 흐려지고, 도착할 자리 조금 앞에서 드러나며 마저 들어온다.
   * 사이의 판들은 보여 주지 않는다(여러 판이 한꺼번에 스치면 글자와 점이 어지럽다).
   */
  function jumpTo(target: number): void {
    stopGlide();
    window.clearTimeout(restTimer);
    window.clearTimeout(settleTimer);
    window.clearTimeout(jumpTimer);
    gesture = null;
    if (motionQuery.matches) {
      // 움직임 줄이기: 흐려졌다 드러나는 것 없이 바로 놓는다.
      glideTo(target, 0, easeOut, 'page');
      return;
    }
    const travel = (target > scrollTop() ? 1 : -1) * viewHeight() * JUMP_TRAVEL;
    root.setAttribute(JUMP_ATTRIBUTE, '');
    glideTo(scrollTop() + travel, JUMP_FADE_MS, easeIn, 'page');
    jumpTimer = window.setTimeout(() => {
      stopGlide();
      scrollTo(target - travel);
      cancelJump();
      glideTo(target, JUMP_ARRIVE_MS, easeOut, 'page');
    }, JUMP_FADE_MS);
  }

  /**
   * 같은 페이지 안으로 가는 링크(앵커, 로고). 브라우저에 맡기면 그 자리로 한 번에 튀거나 아예 움직이지 않아서, 직접 옮긴다.
   * 캡처 단계에서 받는다: next/link가 먼저 처리하면 라우터가 스크롤해 버린다(취소된 누름은 next/link가 넘긴다).
   */
  function onClick(event: MouseEvent): void {
    const link = event.defaultPrevented ? null : plainLinkOf(event);
    const url = link ? new URL(link.href) : null;
    if (!url || !isSamePage(url, window.location)) {
      return;
    }
    const plates = readPlates();
    const anchor = hashTargetOf(url);
    let target: number | null;
    if (url.hash.length > 1) {
      target = anchor ? plateTopOf(plates, topOf(anchor)) : null;
    } else {
      // 해시 없이 지금 페이지로 가는 링크(로고)는 맨 위로 간다.
      target = plates[0]?.top ?? null;
    }
    if (target === null) {
      return;
    }
    event.preventDefault();
    pushHash(url);
    if (anchor) {
      // 초점도 도착한 자리로 옮긴다(본문으로 건너뛰기, 메뉴의 지원). 화면만 옮기면 키보드는 누른 링크에 남는다.
      // 한 박자 늦춘다: 메뉴(dialog)는 닫히면서 초점을 메뉴 버튼으로 되돌리므로, 그 뒤에 옮겨야 남는다.
      window.requestAnimationFrame(() => focusTarget(anchor));
    }
    if (isFarJump(scrollTop(), target, viewHeight())) {
      jumpTo(target);
    } else if (Math.abs(target - scrollTop()) > EPSILON) {
      cancelJump();
      gesture = null;
      glideTo(target, PAGE_DURATION_MS, easePage, 'page');
    }
  }

  /** 직접 움직이지 않는 스크롤이 멈추면 자리를 살핀다. */
  function scheduleSettle(): void {
    window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(settleIdle, SETTLE_IDLE_MS);
  }

  function settleIdle(): void {
    settleTimer = 0;
    if (glide || drag || jumpTimer) {
      return;
    }
    const plates = readPlates();
    let target = restingTop(plates, scrollTop(), viewHeight());
    // Tab으로 다음 판의 링크에 초점이 가면 브라우저는 그 링크가 겨우 보일 만큼만 스크롤한다.
    // 그 자리에서 가까운 판은 앞 판이라, 그대로 돌려보내면 초점이 화면 밖에 남는다. 초점이 든 판으로 간다.
    if (focused && focused === document.activeElement) {
      target = focusRest(plates, target, topOf(focused), focused.getBoundingClientRect().height, viewHeight());
    }
    focused = null;
    if (Math.abs(target - scrollTop()) > EPSILON) {
      glideTo(target, RETURN_DURATION_MS, easeOut, 'settle');
    } else {
      remember();
    }
  }

  const onScroll = () => {
    syncTouchLock();
    if (!glide) {
      scheduleSettle();
    }
  };

  const onFocusIn = (event: FocusEvent) => {
    const target = event.target;
    focused =
      target instanceof HTMLElement && !within(target, 'dialog') && within(target, PLATE_SELECTOR) ? target : null;
  };

  /** 움직임 줄이기를 켜면 미끄러지던 것을 멈추고 가던 자리에 바로 놓는다. 그 뒤로는 glideTo가 바로 놓는다. */
  const onMotionChange = () => {
    if (!motionQuery.matches) {
      return;
    }
    cancelJump();
    const goal = glide?.goal;
    stopGlide();
    if (goal !== undefined) {
      scrollTo(goal);
      remember();
    }
    scheduleSettle();
  };

  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('touchstart', onTouchStart, { passive: true });
  window.addEventListener('touchmove', onTouchMove, { passive: false });
  window.addEventListener('touchend', onTouchEnd);
  window.addEventListener('touchcancel', onTouchCancel);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('click', onClick, { capture: true });
  scroller.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('focusin', onFocusIn);
  // 테스트 환경(jsdom)에는 ResizeObserver가 없다.
  const resizeObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(reanchor);
  resizeObserver?.observe(scroller);
  motionQuery.addEventListener('change', onMotionChange);
  // 뒤로 가기로 돌아온 것이면 보던 판에서 연다. 주소에 메뉴로 갔던 자리(#apply)가 남아 있어도 마지막에 보던 판이 먼저다.
  const returned = takeReturnPlace();
  const returnTop = returned ? topOfPlace(readPlates(), returned, viewHeight()) : null;
  if (returnTop !== null) {
    scrollTo(returnTop);
  }
  remember();
  lastSize = `${scroller.clientWidth}x${viewHeight()}`;
  holdSnap();
  // 주소의 자리(#apply)로 열렸으면 판 사이에서 시작했을 수 있다.
  scheduleSettle();

  return () => {
    window.clearTimeout(restTimer);
    window.clearTimeout(settleTimer);
    cancelJump();
    stopGlide();
    releaseSnap();
    window.removeEventListener('wheel', onWheel);
    window.removeEventListener('touchstart', onTouchStart);
    window.removeEventListener('touchmove', onTouchMove);
    window.removeEventListener('touchend', onTouchEnd);
    window.removeEventListener('touchcancel', onTouchCancel);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('click', onClick, { capture: true });
    scroller.removeEventListener('scroll', onScroll);
    window.removeEventListener('focusin', onFocusIn);
    resizeObserver?.disconnect();
    motionQuery.removeEventListener('change', onMotionChange);
  };
}
