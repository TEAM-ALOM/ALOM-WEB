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
/** 스페이스로 눌러 쓰는 요소. 여기에 초점이 있으면 스페이스는 판을 넘기지 않는다. */
const PRESSABLE = 'a, button, summary, input, select, textarea, [role="button"], [contenteditable]';
/** 글자를 넣는 요소. 여기에 초점이 있으면 어떤 키도 판을 넘기지 않는다. */
const EDITABLE = 'input, select, textarea, [contenteditable]';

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
 * 휠·트랙패드·키보드로 판을 한 번에 한 장씩 천천히 넘긴다. 판과 판 사이에 멈추는 일은 없다.
 * - 마우스 휠 한 칸: 바로 넘긴다.
 * - 트랙패드: 조금 밀어서는 움직이지 않고, 충분히 밀면 멈춘 자리에서 부드럽게 출발해 넘어간다.
 * - 넘어가는 중에 반대로 밀면 되돌아가고, 거의 다 넘어간 뒤 다시 밀면 이어서 한 판 더 간다.
 * - 터치: 끄는 동안은 브라우저가 옮기고, 손을 뗀 뒤 한 판을 이 코드가 천천히 넘긴다(아래에 까닭이 있다).
 * - 스페이스, PageDown/PageUp, 화살표: 한 판.
 * - 같은 페이지의 앵커 링크(메뉴): 옆 판이면 넘길 때처럼 흘러가고, 판을 건너뛰면 가는 쪽으로 미끄러지며 흐려졌다가 도착할 자리로 들어오며 드러난다.
 * - 그 밖의 스크롤(초점 이동, 페이지에서 찾기, 화면 크기 변경)이 판 사이에 멈추면 가까운 판으로 데려간다. 스크롤바는 감춰 둔다(PlateScroller).
 * 화면보다 긴 판 안에서는 남은 내용만큼 먼저 움직이고, 넘어갈 판이 없는 끝에서는 입력을 삼킨다(상자 밖으로 넘기면 문서가 끌린다).
 *
 * 끄는 동안을 브라우저에 맡기는 까닭: 스크립트가 화면을 고쳐 그리는 횟수는 초당 60번으로 묶여 있다(아이폰 Safari에서 잰 값. 화면은 120Hz다).
 * 손가락을 따라가는 것을 이 코드가 하면 끊겨 보였다. 뗀 뒤 넘어가는 것까지 브라우저(관성과 CSS scroll-snap)에 맡기면 부드럽지만 판이
 * 빠르게 툭 맞춰져 촐싹거렸다. 그래서 뗀 뒤에는 관성을 끊고 이 코드가 천천히 넘긴다. 천천히 움직이는 것은 60번이어도 끊겨 보이지 않는다.
 * 끝 판에서 더 미는 스크롤이 문서로 넘어가는 것은 상자의 overscroll-behavior가 막는다(PlateScroller).
 *
 * 켜져 있는 동안에는 CSS scroll-snap을 꺼 둔다. 켠 채로 scrollTop을 고치면 브라우저가 제 기준으로 다시 맞추면서
 * 방금 떠나온 판으로 되돌린다. 위치를 정하는 것이 둘이면 서로 싸운다. CSS scroll-snap은 이 코드가 켜지기 전(자바스크립트를 받는 동안)에만 쓰인다.
 * 움직임 줄이기 설정에서도 한 장씩 넘긴다. 미끄러지는 움직임만 빼고 그 자리에 바로 놓는다. 돌려주는 함수는 정리용이다.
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
  /**
   * 손가락이 닿아 있는 동안의 기록. 이때는 브라우저가 스크롤하므로 자리를 정리하지 않는다.
   * base는 다음 판을 고르는 기준(넘어가던 도중이면 가던 판), goal은 넘어가던 판(없으면 null), start는 닿은 자리다.
   */
  let touch: {
    base: number;
    goal: number | null;
    start: number;
    lastTop: number;
    lastTime: number;
    velocity: number;
  } | null = null;
  /** 판을 건너뛰는 중이면 도착할 자리 */
  let jumpGoal: number | null = null;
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
    if (!place || glide || touch || jumpTimer) {
      scheduleSettle();
      return;
    }
    const top = topOfPlace(readPlates(), place, viewHeight());
    if (top !== null && Math.abs(top - scrollTop()) > EPSILON) {
      scrollTo(top);
    }
  }

  /** CSS scroll-snap을 꺼 두고 이 코드가 판을 옮기는 중 */
  let snapHeld = false;
  const holdSnap = () => {
    if (!snapHeld) {
      snapHeld = true;
      scroller.style.setProperty('scroll-snap-type', 'none');
    }
  };
  const releaseSnap = () => {
    if (snapHeld) {
      snapHeld = false;
      scroller.style.removeProperty('scroll-snap-type');
    }
  };

  /**
   * 맨 위 판에서만 스크롤이 상자 밖으로 넘어가게 둔다: 아래로 당겨 새로고침하는 것은 브라우저의 일이다.
   * 그 밖에서는 CSS(PlateScroller의 overscroll-y-none)가 막는다. 끝 판에서 더 내리려는 터치가 문서로 넘어가면
   * 문서가 끌리며 주소창과 앱의 위아래 띠가 움직이고, 화면 높이가 바뀌어 그 뒤로 판이 맞지 않는다(아이폰).
   */
  let overscrollOpen = false;
  function syncOverscroll(): void {
    const open = scrollTop() <= EPSILON;
    if (open === overscrollOpen) {
      return;
    }
    overscrollOpen = open;
    if (open) {
      scroller.style.setProperty('overscroll-behavior-y', 'auto');
    } else {
      scroller.style.removeProperty('overscroll-behavior-y');
    }
  }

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
    holdSnap();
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

  /**
   * 손가락이 닿으면 끄는 동안은 브라우저가 상자를 옮긴다(스크롤과 같은 박자로 그린다). 미끄러지던 것은 그 자리에 멈춘다.
   * 판이 넘어가는 도중이었으면 가던 판을 기준으로 삼는다. 지나가는 자리에서 다시 고르면 판 사이에 서거나 두 판을 건너뛴다.
   */
  function onTouchStart(event: TouchEvent): void {
    if (within(event.target, 'dialog')) {
      return;
    }
    const goal = jumpGoal ?? (glide?.kind === 'page' ? glide.goal : null);
    cancelJump();
    stopGlide();
    window.clearTimeout(restTimer);
    window.clearTimeout(settleTimer);
    gesture = null;
    touch = {
      base: goal ?? scrollTop(),
      goal,
      start: scrollTop(),
      lastTop: scrollTop(),
      lastTime: performance.now(),
      velocity: 0,
    };
  }

  /** 끄는 동안 상자가 움직인 빠르기를 잰다(px/ms, 아래로 스크롤하는 쪽이 +). */
  function trackTouch(): void {
    if (!touch) {
      return;
    }
    const now = performance.now();
    const elapsed = now - touch.lastTime;
    if (elapsed > 0) {
      touch.velocity = 0.6 * ((scrollTop() - touch.lastTop) / elapsed) + 0.4 * touch.velocity;
    }
    touch.lastTop = scrollTop();
    touch.lastTime = now;
  }

  /**
   * 손가락을 다 떼면 브라우저의 관성을 끊고, 끈 쪽으로 한 판을 이 코드가 천천히 넘긴다. 톡 친 정도면 제자리로 간다.
   * 관성과 CSS scroll-snap에 맡기면 판이 빠르게 툭 맞춰져서 촐싹거렸다.
   */
  const onTouchEnd = (event: TouchEvent) => {
    if (event.touches.length > 0 || !touch) {
      return;
    }
    const current = touch;
    touch = null;
    const stale = performance.now() - current.lastTime > STALE_MS;
    const direction = swipeDirection(scrollTop() - current.start, stale ? 0 : current.velocity);
    // 관성을 끊는다. overflow를 잠깐 막으면 브라우저가 미끄러지던 스크롤을 멈춘다.
    scroller.style.setProperty('overflow-y', 'hidden');
    window.requestAnimationFrame(() => scroller.style.removeProperty('overflow-y'));
    const plates = readPlates();
    const next = direction === 0 ? null : pageTarget(plates, current.base, viewHeight(), direction);
    const target = next ?? current.goal ?? restingTop(plates, scrollTop(), viewHeight());
    if (Math.abs(target - scrollTop()) > EPSILON) {
      glideTo(target, RELEASE_DURATION_MS, easeOut, next === null ? 'settle' : 'page');
    } else {
      remember();
    }
  };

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
    jumpGoal = null;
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
    jumpGoal = target;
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
    if (glide || touch || jumpTimer) {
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
    syncOverscroll();
    trackTouch();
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
  window.addEventListener('touchend', onTouchEnd);
  window.addEventListener('touchcancel', onTouchEnd);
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
  syncOverscroll();
  holdSnap();
  // 주소의 자리(#apply)로 열렸으면 판 사이에서 시작했을 수 있다.
  scheduleSettle();

  return () => {
    window.clearTimeout(restTimer);
    window.clearTimeout(settleTimer);
    cancelJump();
    stopGlide();
    releaseSnap();
    scroller.style.removeProperty('overscroll-behavior-y');
    window.removeEventListener('wheel', onWheel);
    window.removeEventListener('touchstart', onTouchStart);
    window.removeEventListener('touchend', onTouchEnd);
    window.removeEventListener('touchcancel', onTouchEnd);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('click', onClick, { capture: true });
    scroller.removeEventListener('scroll', onScroll);
    window.removeEventListener('focusin', onFocusIn);
    resizeObserver?.disconnect();
    motionQuery.removeEventListener('change', onMotionChange);
  };
}
