'use client';

import { useEffect } from 'react';

import { REDUCED_MOTION_QUERY, wheelUnit } from '../lib/display';
import { PLATE_SELECTOR } from '../lib/site';

// 하위 페이지의 휠 스크롤을 쫀득하게 만든다: 휠을 굴린 만큼을 목표로 잡고, 화면은 그 목표를 부드럽게 따라붙는다.
// 실제 스크롤 위치를 옮기는 것이라 고정된 머리(sticky)나 스크롤에 맞춰 찍히는 글자는 그대로 동작한다.
// 홈은 판 넘기기(plate-scroll)가 스크롤을 맡으므로 건드리지 않는다. 터치는 기기가 이미 관성으로 굴려 주므로 그대로 둔다.
/** 목표까지 남은 거리가 1/e로 줄어드는 시간(ms). 클수록 느긋하게 따라붙는다. */
const FOLLOW_MS = 230;
/** 한 프레임에 계산하는 가장 긴 시간(ms). 탭이 멈췄다 돌아와도 한 번에 튀지 않는다. */
const MAX_STEP_MS = 64;
const DONE_PX = 0.4;
const STOPPERS = ['pointerdown', 'touchstart', 'keydown'] as const;

/** 휠이 놓인 자리에 스스로 스크롤되는 상자가 있는지. 있으면 그 상자가 굴러야 한다. */
function hasOwnScroller(target: EventTarget | null): boolean {
  for (
    let node = target instanceof Element ? target : null;
    node && node !== document.body;
    node = node.parentElement
  ) {
    if (node === document.documentElement) {
      return false;
    }
    if (node instanceof HTMLDialogElement) {
      return true;
    }
    if (node.scrollHeight > node.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(node).overflowY)) {
      return true;
    }
  }
  return false;
}

/** 레이아웃에 한 번 둔다. 그리는 것은 없다. */
export function SmoothWheel() {
  useEffect(() => {
    const still = window.matchMedia(REDUCED_MOTION_QUERY);
    let frame = 0;
    let goal = 0;
    let current = 0;
    let last = 0;

    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    const step = (now: number) => {
      const elapsed = Math.min(MAX_STEP_MS, Math.max(0, now - last));
      last = now;
      current += (goal - current) * (1 - Math.exp(-elapsed / FOLLOW_MS));
      const done = Math.abs(goal - current) < DONE_PX;
      window.scrollTo(0, done ? goal : current);
      frame = done ? 0 : requestAnimationFrame(step);
    };

    const onWheel = (event: WheelEvent) => {
      // 확대(ctrl), 가로 스크롤, 이미 다른 곳에서 처리한 것, 홈, 안쪽에 스크롤 상자가 있는 자리는 그대로 둔다.
      if (event.defaultPrevented || event.ctrlKey || still.matches || !event.cancelable) {
        return;
      }
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX) || hasOwnScroller(event.target)) {
        return;
      }
      if (document.querySelector(PLATE_SELECTOR)) {
        return;
      }
      event.preventDefault();
      const unit = wheelUnit(event);
      if (!frame) {
        // 그사이 다른 방법(키보드, 스크롤바, 앵커)으로 움직였을 수 있다. 지금 자리에서 다시 시작한다.
        goal = window.scrollY;
        current = goal;
        last = performance.now();
      }
      const limit = document.documentElement.scrollHeight - window.innerHeight;
      goal = Math.min(Math.max(0, limit), Math.max(0, goal + event.deltaY * unit));
      frame ||= requestAnimationFrame(step);
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    // 다른 입력이 들어오면 손을 뗀다. 링크를 눌러 페이지를 옮길 때도 누름이 먼저 온다.
    STOPPERS.forEach((type) => window.addEventListener(type, stop, { capture: true, passive: true }));
    window.addEventListener('popstate', stop);
    return () => {
      stop();
      window.removeEventListener('wheel', onWheel);
      STOPPERS.forEach((type) => window.removeEventListener(type, stop, { capture: true }));
      window.removeEventListener('popstate', stop);
    };
  }, []);

  return null;
}
