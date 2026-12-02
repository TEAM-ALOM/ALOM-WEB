import type { PlateSpan, WheelSample } from '../lib/paging';
import {
  canRetarget,
  easeOut,
  easePage,
  EPSILON,
  glideProgress,
  isFarJump,
  isNotch,
  isSurge,
  JUMP_FADE_MS,
  keyDirection,
  PAGE_DURATION_MS,
  pageTarget,
  plateTopOf,
  PULL_COMMIT_PX,
  RELEASE_DURATION_MS,
  REST_MS,
  restingTop,
  RETURN_DURATION_MS,
  SETTLE_IDLE_MS,
  startsGesture,
  swipeDirection,
} from '../lib/paging';

const PLATE_SELECTOR = 'section[data-plate]';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const LINE_PX = 16;
/** 메뉴로 판을 건너뛰는 동안 html에 붙는 표시. 판과 점 캔버스가 이 동안 투명해진다(globals.css). */
const JUMP_ATTRIBUTE = 'data-plate-jump';
/** 손가락이 이보다 오래 멈췄다 떼면 튕긴 것으로 보지 않는다(ms). */
const STALE_MS = 100;
/** 스페이스로 눌러 쓰는 요소. 여기에 초점이 있으면 스페이스는 판을 넘기지 않는다. */
const PRESSABLE = 'a, button, summary, input, select, textarea, [role="button"], [contenteditable]';
/** 글자를 넣는 요소. 여기에 초점이 있으면 어떤 키도 판을 넘기지 않는다. */
const EDITABLE = 'input, select, textarea, [contenteditable]';

/** 한 손가락으로 끄는 동작. pending은 방향을 아직 모르는 상태, native는 브라우저에 맡긴 상태다. */
interface Drag {
  mode: 'pending' | 'ours' | 'native';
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
 * 삼키는 상태, native는 브라우저 스크롤에 맡긴 상태(끝, 화면보다 긴 판 안)다.
 */
interface WheelGesture {
  state: 'pulling' | 'paged' | 'native';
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
 * - 같은 페이지의 앵커 링크(메뉴): 옆 판이면 넘길 때처럼 흘러가고, 판을 건너뛰면 흐리게 지웠다가 그 자리에서 다시 드러낸다.
 * - 그 밖의 스크롤(스크롤바, 화면 크기 변경, 끝에서의 브라우저 스크롤)이 판 사이에 멈추면 가까운 판으로 데려간다.
 * 넘어갈 판이 없거나 화면보다 긴 판 안에서는 브라우저 스크롤에 맡긴다.
 *
 * 켜져 있는 동안에는 CSS scroll-snap을 꺼 둔다. 넘길 때마다 껐다 켜면, 다시 켜는 순간 브라우저가
 * 제 기준으로 다시 맞추면서 방금 떠나온 판으로 되돌리는 일이 있었다. 위치를 정하는 것이 둘이면 서로 싸운다.
 * 움직임 줄이기 설정이면 아무것도 하지 않고 CSS scroll-snap에 맡긴다. 돌려주는 함수는 정리용이다.
 */
export function startPlateScroll(): () => void {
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

  const readPlates = (): PlateSpan[] =>
    Array.from(document.querySelectorAll<HTMLElement>(PLATE_SELECTOR), (plate) => {
      const rect = plate.getBoundingClientRect();
      return { top: rect.top + window.scrollY, height: rect.height };
    });

  const within = (target: EventTarget | null, selector: string): boolean =>
    target instanceof Element && target.closest(selector) !== null;

  const holdSnap = () => root.style.setProperty('scroll-snap-type', 'none');
  const releaseSnap = () => root.style.removeProperty('scroll-snap-type');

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
    const current: Glide = { kind, from: window.scrollY, goal: target, startedAt: performance.now(), duration };
    glide = current;
    const step = (now: number) => {
      const progress = glideProgress(current.startedAt, now, duration);
      window.scrollTo(0, current.from + (target - current.from) * ease(progress));
      if (progress < 1) {
        raf = requestAnimationFrame(step);
        return;
      }
      raf = 0;
      glide = null;
      // 넘어가는 동안 조금 밀다 만 것은 도착한 판에서 새로 센다. 손을 뗐으면 곧 정리된다.
      if (gesture?.state === 'pulling') {
        gesture.start = target;
        gesture.pulled = 0;
        window.clearTimeout(restTimer);
        restTimer = window.setTimeout(endGesture, REST_MS);
      }
    };
    raf = requestAnimationFrame(step);
  }

  /** 새 휠 동작을 연다. 기준은 늘 판의 자리다: 넘어가는 중이면 가고 있는 판, 아니면 지금 자리. */
  function openGesture(notch: boolean): WheelGesture {
    let start = window.scrollY;
    if (glide?.kind === 'settle') {
      stopGlide();
    } else if (glide) {
      start = glide.goal;
    }
    return { state: 'pulling', start, pulled: 0, threshold: notch ? 0 : PULL_COMMIT_PX };
  }

  function onWheel(event: WheelEvent): void {
    if (jumpTimer) {
      // 흐리게 지우는 동안에는 곧 다른 자리로 간다. 그 사이의 입력은 버린다.
      swallow(event);
      return;
    }
    // 확대(ctrl)와 메뉴 안에서는 그대로 둔다.
    if (motionQuery.matches || event.ctrlKey || within(event.target, 'dialog')) {
      return;
    }
    const unit =
      event.deltaMode === WheelEvent.DOM_DELTA_LINE
        ? LINE_PX
        : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
          ? window.innerHeight
          : 1;
    const sample: WheelSample = { time: event.timeStamp, size: Math.abs(event.deltaY) * unit };
    if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) {
      // 가로 스크롤과 delta 0은 넘기지 않는다. 다만 세로 동작이 이어지는 중에 섞여 든 것은 삼킨다.
      // 하나라도 그냥 보내면 브라우저가 그 동작의 나머지 이벤트를 취소할 수 없게 만들 수 있고, 그러면 관성이 직접 스크롤한다.
      if (gesture && gesture.state !== 'native' && previous && !startsGesture(previous, sample)) {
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
    // 이미 넘긴 동작의 관성 도중에 손으로 다시 밀면 새 동작으로 센다.
    if (first || !gesture || (surge && gesture.state === 'paged')) {
      // 휠 한 칸인지는 한참 쉬었다 온 첫 이벤트로만 가린다. 관성 도중의 큰 이벤트는 한 칸이 아니다.
      const notch = first && (event.deltaMode !== WheelEvent.DOM_DELTA_PIXEL || isNotch(sample));
      gesture = openGesture(notch);
    }
    const current = gesture;
    if (current.state === 'native') {
      return;
    }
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
      const progress = glideProgress(glide.startedAt, performance.now(), glide.duration);
      const turned = direction !== (glide.goal >= glide.from ? 1 : -1);
      const target = canRetarget(progress, turned)
        ? pageTarget(readPlates(), glide.goal, window.innerHeight, direction)
        : null;
      if (target !== null) {
        glideTo(target, PAGE_DURATION_MS, easePage, 'page');
      }
      return;
    }

    const target = pageTarget(readPlates(), current.start, window.innerHeight, direction);
    if (target === null) {
      // 넘어갈 판이 없는 끝이거나 화면보다 긴 판 안이다. 멈춘 뒤의 자리는 onScroll이 살핀다.
      current.state = 'native';
      window.clearTimeout(restTimer);
      restTimer = 0;
      return;
    }
    swallow(event);
    window.clearTimeout(restTimer);
    restTimer = 0;
    if (enough) {
      current.state = 'paged';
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
    if (motionQuery.matches || event.touches.length !== 1 || !touch || within(event.target, 'dialog')) {
      drag = null;
      return;
    }
    drag = {
      mode: 'pending',
      startX: touch.clientX,
      startY: touch.clientY,
      startScroll: window.scrollY,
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
    if (event.touches.length !== 1) {
      // 두 손가락(확대)으로 바뀌면 손을 뗀 것처럼 마무리한다.
      settle(0);
      return;
    }
    const dy = drag.startY - touch.clientY;
    if (drag.mode === 'pending') {
      const vertical = Math.abs(dy) > Math.abs(drag.startX - touch.clientX);
      const target = vertical ? pageTarget(readPlates(), drag.startScroll, window.innerHeight, dy > 0 ? 1 : -1) : null;
      // 가로로 끄는 것, 넘어갈 판이 없는 끝, 화면보다 긴 판 안은 브라우저에 맡긴다.
      if (target === null || !event.cancelable) {
        drag.mode = 'native';
        return;
      }
      drag.mode = 'ours';
      stopGlide();
    }
    event.preventDefault();
    const elapsed = event.timeStamp - drag.lastTime;
    if (elapsed > 0) {
      drag.velocity = 0.6 * ((drag.lastY - touch.clientY) / elapsed) + 0.4 * drag.velocity;
    }
    drag.lastY = touch.clientY;
    drag.lastTime = event.timeStamp;
    // 끄는 동안에는 손가락을 그대로 따라간다.
    window.scrollTo(0, drag.startScroll + dy);
  }

  /** 손가락을 뗀 뒤: 충분히 끌었거나 튕겼으면 그쪽 판으로, 아니면 가까운 판으로 천천히 간다. */
  function settle(velocity: number): void {
    const current = drag;
    drag = null;
    if (current?.mode !== 'ours') {
      // 브라우저에 맡긴 스크롤은 멈춘 뒤에 자리를 살핀다.
      scheduleSettle();
      return;
    }
    const plates = readPlates();
    const direction = swipeDirection(window.scrollY - current.startScroll, velocity, window.innerHeight);
    const target = direction === 0 ? null : pageTarget(plates, current.startScroll, window.innerHeight, direction);
    glideTo(
      target ?? restingTop(plates, window.scrollY, window.innerHeight),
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
    if (motionQuery.matches || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }
    const direction = keyDirection(event.key, event.shiftKey);
    const blocked = event.key === ' ' ? PRESSABLE : EDITABLE;
    if (direction === 0 || within(event.target, 'dialog') || within(event.target, blocked)) {
      return;
    }
    const paging = glide?.kind === 'page' ? glide : null;
    const target = pageTarget(readPlates(), paging ? paging.goal : window.scrollY, window.innerHeight, direction);
    if (target === null) {
      // 넘어갈 판이 없거나 긴 판 안이다. 브라우저가 스크롤하고, 멈춘 뒤의 자리는 onScroll이 살핀다.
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

  /** 화면을 흐리게 지운 뒤 target으로 한 번에 옮기고 다시 드러낸다. */
  function jumpTo(target: number): void {
    stopGlide();
    window.clearTimeout(restTimer);
    window.clearTimeout(settleTimer);
    window.clearTimeout(jumpTimer);
    gesture = null;
    root.setAttribute(JUMP_ATTRIBUTE, '');
    jumpTimer = window.setTimeout(() => {
      window.scrollTo(0, target);
      cancelJump();
    }, JUMP_FADE_MS);
  }

  /**
   * 같은 페이지 안으로 가는 링크(앵커, 로고). 브라우저에 맡기면 그 자리로 한 번에 튀거나 아예 움직이지 않아서, 직접 옮긴다.
   * 캡처 단계에서 받는다: next/link가 먼저 처리하면 라우터가 스크롤해 버린다(취소된 누름은 next/link가 넘긴다).
   */
  function onClick(event: MouseEvent): void {
    if (motionQuery.matches || event.defaultPrevented || event.button !== 0) {
      return;
    }
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!(link instanceof HTMLAnchorElement) || (link.target !== '' && link.target !== '_self')) {
      return;
    }
    const url = new URL(link.href);
    const here = window.location;
    if (url.origin !== here.origin || url.pathname !== here.pathname || url.search !== here.search) {
      return;
    }
    const plates = readPlates();
    let target: number | null;
    if (url.hash.length > 1) {
      const anchor = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      target = anchor ? plateTopOf(plates, anchor.getBoundingClientRect().top + window.scrollY) : null;
    } else {
      // 해시 없이 지금 페이지로 가는 링크(로고)는 맨 위로 간다.
      target = plates[0]?.top ?? null;
    }
    if (target === null) {
      return;
    }
    event.preventDefault();
    if (url.hash !== here.hash) {
      window.history.pushState(null, '', url.pathname + url.search + url.hash);
    }
    if (isFarJump(window.scrollY, target, window.innerHeight)) {
      jumpTo(target);
    } else if (Math.abs(target - window.scrollY) > EPSILON) {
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
    if (motionQuery.matches || glide || drag || jumpTimer) {
      return;
    }
    const target = restingTop(readPlates(), window.scrollY, window.innerHeight);
    if (Math.abs(target - window.scrollY) > EPSILON) {
      glideTo(target, RETURN_DURATION_MS, easeOut, 'settle');
    }
  }

  const onScroll = () => {
    if (!glide && !motionQuery.matches) {
      scheduleSettle();
    }
  };

  /** 움직임 줄이기를 켜면 손을 떼고 CSS scroll-snap에 맡긴다. 끄면 다시 맡는다. */
  const onMotionChange = () => {
    if (motionQuery.matches) {
      window.clearTimeout(restTimer);
      window.clearTimeout(settleTimer);
      cancelJump();
      stopGlide();
      gesture = null;
      releaseSnap();
    } else {
      holdSnap();
      scheduleSettle();
    }
  };

  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('touchstart', onTouchStart, { passive: true });
  window.addEventListener('touchmove', onTouchMove, { passive: false });
  window.addEventListener('touchend', onTouchEnd);
  window.addEventListener('touchcancel', onTouchCancel);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('click', onClick, { capture: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', scheduleSettle);
  motionQuery.addEventListener('change', onMotionChange);
  if (!motionQuery.matches) {
    holdSnap();
    // 새로 고침으로 판 사이에서 시작했을 수 있다.
    scheduleSettle();
  }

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
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', scheduleSettle);
    motionQuery.removeEventListener('change', onMotionChange);
  };
}
