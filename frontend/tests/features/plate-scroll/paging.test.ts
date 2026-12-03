import { describe, expect, it } from 'vitest';

import type { PlateSpan } from '@/features/plate-scroll/lib/paging';
import {
  canRetarget,
  easeOut,
  easePage,
  focusRest,
  glideProgress,
  isFarJump,
  isNotch,
  isSurge,
  keyDirection,
  pageTarget,
  placeOf,
  plateTopOf,
  restingTop,
  startsGesture,
  swipeDirection,
  topOfPlace,
} from '@/features/plate-scroll/lib/paging';

const VIEW = 900;
const PLATES: PlateSpan[] = [
  { top: 0, height: 900 },
  { top: 900, height: 900 },
  { top: 1800, height: 1500 },
  { top: 3300, height: 900 },
];

describe('pageTarget', () => {
  it('아래로 굴리면 다음 판, 위로 굴리면 앞 판으로 간다', () => {
    expect(pageTarget(PLATES, 900, VIEW, 1)).toBe(1800);
    expect(pageTarget(PLATES, 900, VIEW, -1)).toBe(0);
  });

  it('처음에서 위로, 끝에서 아래로는 맡기지 않는다', () => {
    expect(pageTarget(PLATES, 0, VIEW, -1)).toBeNull();
    expect(pageTarget(PLATES, 3300, VIEW, 1)).toBeNull();
  });

  it('판 중간에 멈춰 있으면 아래로는 다음 판, 위로는 그 판의 처음으로 간다', () => {
    expect(pageTarget(PLATES, 300, VIEW, 1)).toBe(900);
    expect(pageTarget(PLATES, 300, VIEW, -1)).toBe(0);
  });

  it('화면보다 긴 판 안에서는 남은 내용을 먼저 보이고, 끝이 보인 뒤에 다음 판으로 간다', () => {
    // 긴 판(1800~3300)의 끝이 보이는 자리는 2400이다. 남은 것이 한 화면 안이면 거기까지 간다.
    expect(pageTarget(PLATES, 1800, VIEW, 1)).toBe(2400);
    expect(pageTarget(PLATES, 2100, VIEW, 1)).toBe(2400);
    expect(pageTarget(PLATES, 2400, VIEW, 1)).toBe(3300);
    // 위로는 판의 처음으로 돌아간다.
    expect(pageTarget(PLATES, 2100, VIEW, -1)).toBe(1800);
    expect(pageTarget(PLATES, 2400, VIEW, -1)).toBe(1800);
  });

  it('남은 내용이 한 화면을 넘으면 화면의 85%씩 간다(앞 화면의 끝이 남아 이어 읽는다)', () => {
    const tall: PlateSpan[] = [
      { top: 0, height: 900 },
      { top: 900, height: 3000 },
      { top: 3900, height: 900 },
    ];
    expect(pageTarget(tall, 900, VIEW, 1)).toBe(900 + 765);
    expect(pageTarget(tall, 900 + 765, VIEW, 1)).toBe(900 + 1530);
    // 끝이 보이는 자리(3000)까지 남은 것이 한 화면 안이면 끝으로 간다.
    expect(pageTarget(tall, 900 + 1530, VIEW, 1)).toBe(3000);
    expect(pageTarget(tall, 3000, VIEW, -1)).toBe(3000 - 765);
  });

  it('화면보다 몇 px만 긴 판은 긴 판으로 보지 않는다(그 몇 px을 움직이는 데 한 번을 쓰지 않는다)', () => {
    const snug: PlateSpan[] = [
      { top: 0, height: 900 },
      { top: 900, height: 910 },
      { top: 1810, height: 900 },
    ];
    expect(pageTarget(snug, 900, VIEW, 1)).toBe(1810);
    // 거슬러 올라올 때도 판의 처음으로 간다.
    expect(pageTarget(snug, 1810, VIEW, -1)).toBe(900);
    // 13px부터는 긴 판이다.
    const longer: PlateSpan[] = [
      { top: 0, height: 913 },
      { top: 913, height: 900 },
    ];
    expect(pageTarget(longer, 0, VIEW, 1)).toBe(13);
    expect(pageTarget(longer, 913, VIEW, -1)).toBe(13);
  });

  it('긴 판으로 거슬러 올라갈 때는 그 판의 끝이 보이는 자리로 간다', () => {
    expect(pageTarget(PLATES, 3300, VIEW, -1)).toBe(2400);
  });

  it('소수점 스크롤 위치에서도 지금 판을 제대로 고른다', () => {
    expect(pageTarget(PLATES, 899.6, VIEW, 1)).toBe(1800);
  });

  it('판이 없으면 null', () => {
    expect(pageTarget([], 0, VIEW, 1)).toBeNull();
  });
});

describe('isSurge', () => {
  const at = (size: number) => ({ time: 0, size });

  it('잦아드는 관성과 같은 크기로 이어지는 휠은 다시 민 것이 아니다', () => {
    expect(isSurge(at(44), at(40), at(36))).toBe(false);
    expect(isSurge(at(100), at(100), at(100))).toBe(false);
  });

  it('두 번 잇달아 뚜렷이 커지면 다시 민 것이다', () => {
    expect(isSurge(at(2), at(4), at(8))).toBe(true);
    expect(isSurge(at(8), at(1), at(3))).toBe(false);
  });

  it('한 번만 튄 것(합쳐져 두 배로 들어온 이벤트)은 다시 민 것이 아니다', () => {
    expect(isSurge(at(40), at(38), at(76))).toBe(false);
    expect(isSurge(at(38), at(76), at(36))).toBe(false);
  });

  it('앞의 두 이벤트가 없으면 견줄 것이 없다', () => {
    expect(isSurge(null, null, at(120))).toBe(false);
    expect(isSurge(null, at(6), at(120))).toBe(false);
  });
});

describe('restingTop', () => {
  it('판의 처음과 긴 판의 안쪽에서는 그대로 머문다', () => {
    expect(restingTop(PLATES, 900, VIEW)).toBe(900);
    expect(restingTop(PLATES, 2000, VIEW)).toBe(2000);
    expect(restingTop(PLATES, 2400, VIEW)).toBe(2400);
  });

  it('판 사이에 있으면 가까운 쪽 자리로 간다', () => {
    expect(restingTop(PLATES, 300, VIEW)).toBe(0);
    expect(restingTop(PLATES, 600, VIEW)).toBe(900);
    // 긴 판(1800~3300)의 끝이 보이는 자리는 2400이다.
    expect(restingTop(PLATES, 2700, VIEW)).toBe(2400);
    expect(restingTop(PLATES, 3100, VIEW)).toBe(3300);
  });

  it('판이 없으면 그대로다', () => {
    expect(restingTop([], 420, VIEW)).toBe(420);
  });
});

describe('keyDirection', () => {
  it('스페이스, PageDown, 아래 화살표는 아래로, shift+스페이스, PageUp, 위 화살표는 위로 넘긴다', () => {
    expect([' ', 'PageDown', 'ArrowDown'].map((key) => keyDirection(key, false))).toEqual([1, 1, 1]);
    expect(keyDirection(' ', true)).toBe(-1);
    expect(['PageUp', 'ArrowUp'].map((key) => keyDirection(key, false))).toEqual([-1, -1]);
  });

  it('다른 키는 넘기는 키가 아니다', () => {
    expect(['a', 'Enter', 'Tab', 'Home', 'End'].map((key) => keyDirection(key, false))).toEqual([0, 0, 0, 0, 0]);
  });
});

describe('easePage', () => {
  it('0에서 1까지 단조 증가하고 양 끝에서 멈춰 있다', () => {
    expect(easePage(0)).toBe(0);
    expect(easePage(1)).toBe(1);
    let before = 0;
    for (let i = 1; i <= 100; i++) {
      const value = easePage(i / 100);
      expect(value).toBeGreaterThanOrEqual(before);
      before = value;
    }
    expect(easePage(0.01)).toBeLessThan(0.01);
    expect(1 - easePage(0.99)).toBeLessThan(0.01);
  });

  it('앞쪽에서 속도가 붙어 절반 시간에 이미 3분의 2를 넘게 간다', () => {
    expect(easePage(0.5)).toBeGreaterThan(0.66);
  });
});

describe('glideProgress', () => {
  it('지난 시간의 비율을 0과 1 사이로 준다', () => {
    expect(glideProgress(1000, 1250, 1000)).toBe(0.25);
    expect(glideProgress(1000, 2600, 1000)).toBe(1);
  });

  it('프레임 시각이 시작 시각보다 앞서도 0이다(음수를 곡선에 넣으면 NaN이 된다)', () => {
    expect(glideProgress(1000, 992, 1000)).toBe(0);
    expect(easePage(glideProgress(1000, 992, 1000))).toBe(0);
  });
});

describe('swipeDirection', () => {
  it('톡 친 정도(24px 이하)는 제자리로 돌아간다', () => {
    expect(swipeDirection(12, 0.1)).toBe(0);
    expect(swipeDirection(-12, -0.1)).toBe(0);
  });

  it('천천히라도 끌어서 놓으면 그쪽으로 한 판 넘긴다', () => {
    expect(swipeDirection(40, 0.05)).toBe(1);
    expect(swipeDirection(-40, -0.05)).toBe(-1);
  });

  it('짧아도 빠르게 튕기면 넘긴다', () => {
    expect(swipeDirection(10, 0.8)).toBe(1);
    expect(swipeDirection(-10, -0.8)).toBe(-1);
  });

  it('많이 끌었어도 마지막에 반대로 튕기면 튕긴 쪽을 따른다', () => {
    expect(swipeDirection(300, -0.8)).toBe(-1);
  });
});

describe('easeOut', () => {
  it('0에서 1까지 단조 증가하고 처음이 가장 빠르다', () => {
    expect(easeOut(0)).toBe(0);
    expect(easeOut(1)).toBe(1);
    expect(easeOut(0.1) - easeOut(0)).toBeGreaterThan(easeOut(1) - easeOut(0.9));
    let previous = 0;
    for (let i = 1; i <= 100; i++) {
      expect(easeOut(i / 100)).toBeGreaterThanOrEqual(previous);
      previous = easeOut(i / 100);
    }
  });
});

describe('startsGesture와 isNotch', () => {
  it('첫 이벤트와 한참 뒤의 이벤트만 동작의 시작이다', () => {
    expect(startsGesture(null, { time: 0, size: 4 })).toBe(true);
    expect(startsGesture({ time: 0, size: 4 }, { time: 16, size: 90 })).toBe(false);
    expect(startsGesture({ time: 0, size: 4 }, { time: 400, size: 4 })).toBe(true);
  });

  it('마우스 휠 한 칸은 크게, 트랙패드는 작게 시작한다', () => {
    expect(isNotch({ time: 0, size: 100 })).toBe(true);
    expect(isNotch({ time: 0, size: 6 })).toBe(false);
  });
});

describe('canRetarget', () => {
  it('같은 방향의 새 입력은 거의 다 넘어간 뒤에만 받는다', () => {
    expect(canRetarget(0.3, false)).toBe(false);
    expect(canRetarget(0.6, false)).toBe(true);
  });

  it('반대 방향은 바로 받는다', () => {
    expect(canRetarget(0.1, true)).toBe(true);
  });
});

describe('plateTopOf', () => {
  it('그 자리가 들어 있는 판의 top을 준다', () => {
    expect(plateTopOf(PLATES, 900)).toBe(900);
    expect(plateTopOf(PLATES, 2500)).toBe(1800);
    expect(plateTopOf(PLATES, 899.6)).toBe(900);
  });

  it('어느 판에도 들어 있지 않으면 null', () => {
    expect(plateTopOf(PLATES, 5000)).toBeNull();
    expect(plateTopOf([], 0)).toBeNull();
  });
});

describe('focusRest', () => {
  it('가까운 판의 자리에서 초점이 다 보이면 그 자리 그대로다', () => {
    expect(focusRest(PLATES, 900, 1200, 40, VIEW)).toBe(900);
  });

  it('초점이 다음 판에 있으면 앞 판이 아니라 그 판으로 간다', () => {
    // 브라우저가 링크가 겨우 보일 만큼만 스크롤해서 가까운 판은 앞 판(0)이다.
    expect(focusRest(PLATES, 0, 1000, 40, VIEW)).toBe(900);
  });

  it('화면보다 긴 판 안에서는 초점이 가운데 오게 하되 판을 벗어나지 않는다', () => {
    const tall: PlateSpan[] = [
      { top: 0, height: 900 },
      { top: 900, height: 2000 },
    ];
    expect(focusRest(tall, 900, 2300, 40, VIEW)).toBe(1870);
    expect(focusRest(tall, 900, 2860, 40, VIEW)).toBe(2000);
  });

  it('어느 판에도 들지 않은 요소면 가까운 판의 자리를 쓴다', () => {
    expect(focusRest(PLATES, 900, 99000, 40, VIEW)).toBe(900);
  });
});

describe('placeOf와 topOfPlace', () => {
  it('놓인 자리를 판 번호와 그 안에서 내려간 거리로 적는다', () => {
    expect(placeOf(PLATES, 900)).toEqual({ plate: 1, offset: 0 });
    expect(placeOf(PLATES, 2100)).toEqual({ plate: 2, offset: 300 });
    expect(placeOf(PLATES, 899.6)).toEqual({ plate: 1, offset: 0 });
    expect(placeOf([], 0)).toBeNull();
  });

  it('화면 높이가 바뀌어 판의 자리가 달라져도 같은 판으로 돌아온다', () => {
    const place = placeOf(PLATES, 900);
    const shorter: PlateSpan[] = PLATES.map((_, index) => ({ top: index * 700, height: 700 }));
    expect(place && topOfPlace(shorter, place, 700)).toBe(700);
  });

  it('긴 판 안에서 내려간 거리는 그 판의 끝이 보이는 자리를 넘지 않는다', () => {
    expect(topOfPlace(PLATES, { plate: 2, offset: 300 }, VIEW)).toBe(2100);
    expect(topOfPlace(PLATES, { plate: 2, offset: 900 }, VIEW)).toBe(2400);
    // 판이 더는 길지 않으면 판의 처음이다.
    expect(topOfPlace(PLATES, { plate: 1, offset: 300 }, VIEW)).toBe(900);
  });

  it('그 판이 없으면 null', () => {
    expect(topOfPlace(PLATES, { plate: 9, offset: 0 }, VIEW)).toBeNull();
  });
});

describe('isFarJump', () => {
  it('옆 판까지는 가깝고, 판을 건너뛰면 멀다', () => {
    expect(isFarJump(900, 1800, VIEW)).toBe(false);
    expect(isFarJump(1800, 900, VIEW)).toBe(false);
    expect(isFarJump(900, 2700, VIEW)).toBe(true);
    expect(isFarJump(3300, 0, VIEW)).toBe(true);
  });
});
