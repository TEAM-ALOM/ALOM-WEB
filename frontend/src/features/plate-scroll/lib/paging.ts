/** 판 하나를 넘기는 데 걸리는 시간. 빠르게 튀지 않고 천천히 넘어가게 길게 잡았다. */
export const PAGE_DURATION_MS = 1000;

/** 손가락을 뗀 뒤 남은 거리를 가는 시간. 손가락이 이미 움직이고 있었으니 출발은 빠르고 끝만 느리다. */
export const RELEASE_DURATION_MS = 900;

/**
 * 트랙패드로 밀다 휠 이벤트가 이만큼 끊기면 손을 뗀 것으로 본다(ms).
 * GESTURE_GAP_MS보다 길어야 한다. 그래야 그 뒤에 들어온 이벤트가 늘 새 동작으로 읽힌다.
 */
export const REST_MS = 140;
/** 직접 움직이지 않는 스크롤(스크롤바, 화면 크기 변경)이 이만큼 멈춰 있으면 가까운 판으로 데려간다(ms). */
export const SETTLE_IDLE_MS = 160;
/**
 * 트랙패드로 이만큼(쌓인 deltaY, px) 밀어야 판이 넘어간다. 그 전에는 판이 움직이지 않는다.
 * 스치기만 해도 넘어가면 딱딱하고, 관성 끝에 흘러드는 몇 px에도 넘어가 버린다.
 * 넘어가기 전에 판을 조금 끌려오게 했던 적이 있는데(고무줄), 스크롤을 시작할 때마다 튕기는 것처럼 보여서 뺐다.
 */
export const PULL_COMMIT_PX = 40;
/**
 * 메뉴로 판을 건너뛸 때 화면을 흐리게 지우는 시간(ms). 다시 드러나는 데에도 같은 시간이 든다.
 * globals.css의 --duration-plate-jump와 같아야 한다.
 */
export const JUMP_FADE_MS = 220;
/**
 * 판을 건너뛸 때 가는 쪽으로 미끄러지는 거리(화면 높이에 대한 비율).
 * 흐려지면서 이만큼 떠나고, 도착할 자리의 이만큼 앞에서 드러나며 마저 들어온다.
 * 제자리에서 흐려졌다 다른 자리에서 나타나기만 하면 화면이 뚝 바뀌는 것처럼 보였다.
 */
export const JUMP_TRAVEL = 0.3;
/** 도착할 자리로 마저 들어오는 시간(ms). */
export const JUMP_ARRIVE_MS = 560;
/** 판 사이에 멈춘 스크롤을 가까운 판으로 데려가는 시간(ms). */
export const RETURN_DURATION_MS = 380;
/** 넘어가는 중이라도 이만큼 진행됐으면 같은 방향으로 한 판 더 받는다. 그 전의 입력은 삼킨다. */
const QUEUE_AFTER = 0.6;

/** 손가락을 이 속도(px/ms)보다 빠르게 튕기면 거리가 짧아도 넘긴다. */
const FLICK_SPEED = 0.35;
/** 천천히 끌었을 때는 이만큼(px)만 끌어도 넘어간다. 폰에서는 한 번 밀면 무조건 한 판이다. 이보다 짧으면 톡 친 것으로 본다. */
const SWIPE_MIN_PX = 24;

/** 휠 이벤트가 이만큼 끊겼다 오면 새 동작으로 본다. */
const GESTURE_GAP_MS = 120;
/** 새 동작의 첫 이벤트가 이만큼 이상이면 마우스 휠 한 칸이다. 트랙패드는 이보다 작게 시작한다. */
const NOTCH_MIN = 50;
/** 두 이벤트 전보다 이 배율 넘게 커지면 관성이 아니라 새로 민 것이다. */
const SURGE_RATIO = 1.5;
const SURGE_MARGIN = 2;
/** 위치 비교에 쓰는 허용 오차(px) */
export const EPSILON = 1;

export interface PlateSpan {
  /** 판을 담은 상자의 내용 기준 top (px) */
  top: number;
  height: number;
}

export interface WheelSample {
  /** ms */
  time: number;
  /** |deltaY| (px) */
  size: number;
}

/**
 * 판을 넘길 때의 속도 곡선. 멈춘 데서 부드럽게 출발하되 금방 속도가 붙고(가장 빠른 때가 앞쪽 3분의 1), 길게 잦아든다.
 * 앞뒤가 똑같은 곡선은 기계처럼 보이고 출발이 굼떠서 입력을 늦게 받는 것처럼 느껴진다.
 */
export const easePage = (t: number): number => 1 - Math.pow(1 - Math.pow(t, 1.6), 3);

/** 천천히 출발해 점점 빨라진다. 판을 건너뛰려고 떠날 때 쓴다. */
export const easeIn = (t: number): number => t * t;

/** 빠르게 출발해 천천히 멈춘다. 손가락을 뗀 뒤에 쓴다. */
export const easeOut = (t: number): number => 1 - (1 - t) * (1 - t);

/**
 * 움직이기 시작한 뒤 지난 시간의 비율(0~1).
 * requestAnimationFrame이 넘겨주는 시각은 프레임이 시작된 때라서, 같은 프레임 안에서 받은 입력의 시각보다 이를 수 있다.
 * 그대로 빼면 음수가 되고, 음수를 easePage에 넣으면 NaN이 되어 scrollTo가 페이지를 맨 위로 보낸다.
 */
export const glideProgress = (startedAt: number, now: number, duration: number): number =>
  Math.min(Math.max((now - startedAt) / duration, 0), 1);

/**
 * 손가락을 뗐을 때 어느 쪽으로 넘길지 정한다. 1 아래, -1 위, 0은 제자리로 돌아간다.
 * moved는 끈 거리(px, 아래로 스크롤하는 쪽이 +), velocity는 뗄 때의 속도(px/ms, 아래가 +)다.
 */
export function swipeDirection(moved: number, velocity: number): 1 | -1 | 0 {
  if (Math.abs(velocity) > FLICK_SPEED) {
    return velocity > 0 ? 1 : -1;
  }
  if (Math.abs(moved) > SWIPE_MIN_PX) {
    return moved > 0 ? 1 : -1;
  }
  return 0;
}

/** 앞 이벤트와 한참 떨어져 있으면 새 동작의 첫 이벤트다. */
export function startsGesture(previous: WheelSample | null, current: WheelSample): boolean {
  return !previous || current.time - previous.time > GESTURE_GAP_MS;
}

/**
 * 새 동작의 첫 이벤트가 마우스 휠 한 칸인지 본다. 트랙패드는 작게 시작해 커지므로 첫 이벤트가 이만큼 크지 않다.
 * 한 칸씩 굴리는 휠은 바로 넘기고, 트랙패드는 조금 버티다가 넘긴다.
 */
export const isNotch = (first: WheelSample): boolean => first.size >= NOTCH_MIN;

/**
 * 이어지는 휠 이벤트 가운데 손으로 다시 민 것. 관성은 잦아들기만 하므로, 두 번 잇달아 커졌다면 새로 민 것이다.
 * 한 번만 커진 것은 믿지 않는다: 브라우저가 한 프레임에 이벤트 둘을 합쳐 보내면 관성 가운데 하나가 두 배로 들어온다.
 * 크기만으로도 가르지 않는다: 세게 튕긴 트랙패드의 관성은 한동안 마우스 휠 한 칸만큼 크다.
 */
export function isSurge(before: WheelSample | null, previous: WheelSample | null, current: WheelSample): boolean {
  return (
    before !== null &&
    previous !== null &&
    previous.size > before.size &&
    current.size > previous.size &&
    current.size > before.size * SURGE_RATIO + SURGE_MARGIN
  );
}

/**
 * 초점을 받은 요소(상자의 내용 기준 top, 높이 height)가 보이도록 멈출 자리.
 * rest(가까운 판의 자리)에서 요소가 다 보이면 rest 그대로다. 아니면 요소가 든 판으로 간다:
 * 판이 화면보다 길면 그 안에서 요소가 가운데 오도록 하되 판을 벗어나지 않는다.
 */
export function focusRest(
  plates: readonly PlateSpan[],
  rest: number,
  top: number,
  height: number,
  viewportHeight: number,
): number {
  if (top >= rest && top + height <= rest + viewportHeight) {
    return rest;
  }
  const plate = plates.find((span) => top >= span.top - EPSILON && top < span.top + span.height);
  if (!plate) {
    return rest;
  }
  const last = Math.max(plate.top, plate.top + plate.height - viewportHeight);
  return Math.min(Math.max(top - (viewportHeight - height) / 2, plate.top), last);
}

/**
 * 스크롤 위치가 머물러도 되는 가장 가까운 자리. 판의 처음이거나, 화면보다 긴 판의 안쪽이다.
 * 이미 그런 자리에 있으면 scrollY 그대로다.
 */
export function restingTop(plates: readonly PlateSpan[], scrollY: number, viewportHeight: number): number {
  let best = scrollY;
  let distance = Infinity;
  for (const plate of plates) {
    const last = Math.max(plate.top, plate.top + plate.height - viewportHeight);
    if (scrollY >= plate.top - EPSILON && scrollY <= last + EPSILON) {
      return scrollY;
    }
    for (const candidate of [plate.top, last]) {
      if (Math.abs(candidate - scrollY) < distance) {
        distance = Math.abs(candidate - scrollY);
        best = candidate;
      }
    }
  }
  return best;
}

/** 판을 넘기는 키. 1 아래, -1 위, 0은 넘기는 키가 아니다. */
export function keyDirection(key: string, shiftKey: boolean): 1 | -1 | 0 {
  if (key === ' ') {
    return shiftKey ? -1 : 1;
  }
  if (key === 'PageDown' || key === 'ArrowDown') {
    return 1;
  }
  if (key === 'PageUp' || key === 'ArrowUp') {
    return -1;
  }
  return 0;
}

/** 화면보다 긴 판 안에서 한 번에 넘기는 거리(화면 높이에 대한 비율). 앞 화면의 끝이 조금 남아서 이어 읽을 수 있다. */
const LONG_PLATE_STEP = 0.85;
/**
 * 판이 화면보다 이만큼(px)까지 긴 것은 긴 판으로 보지 않는다. 넘치는 것은 판 아래쪽 여백의 일부라 가려져도 잃는 것이 없다.
 * 긴 판으로 보면 그 몇 px을 움직이는 데 한 번을 쓰게 돼서, 밀었는데 넘어가지 않은 것처럼 보인다.
 */
const LONG_PLATE_SLACK = 12;

/**
 * 지금 위치에서 direction(1 아래, -1 위)으로 넘어갈 자리를 준다. null이면 넘어갈 판이 없는 끝이다.
 * 화면보다 긴 판(작은 폰의 커리큘럼 판) 안에서는 그 판의 남은 내용을 먼저 보인다. 남은 것이 한 화면 안이면
 * 판의 끝(또는 처음)으로, 더 길면 LONG_PLATE_STEP만큼 간다. 예전에는 긴 판을 브라우저 스크롤에 맡겼는데,
 * 폰에서는 그 판에서만 걸리지 않고 자유롭게 스크롤돼서 고장으로 보였다.
 */
export function pageTarget(
  plates: readonly PlateSpan[],
  scrollY: number,
  viewportHeight: number,
  direction: 1 | -1,
): number | null {
  let index = -1;
  for (let i = 0; i < plates.length; i++) {
    if ((plates[i]?.top ?? Infinity) <= scrollY + EPSILON) {
      index = i;
    }
  }
  const current = plates[index];
  if (!current) {
    return null;
  }
  const step = viewportHeight * LONG_PLATE_STEP;
  if (direction === 1) {
    // 판의 끝이 화면 아래에 닿는 자리까지 남은 거리
    const rest = current.top + current.height - viewportHeight - scrollY;
    if (rest > LONG_PLATE_SLACK) {
      return scrollY + (rest <= viewportHeight ? rest : step);
    }
    return plates[index + 1]?.top ?? null;
  }
  // 판 중간에 있으면 그 판의 처음 쪽으로, 처음에 있으면 앞 판으로 간다.
  const passed = scrollY - current.top;
  if (passed > EPSILON) {
    return scrollY - (passed <= viewportHeight ? passed : step);
  }
  const before = plates[index - 1];
  if (!before) {
    return null;
  }
  // 앞 판이 화면보다 길면 그 판의 끝이 보이는 자리로 간다.
  const over = before.height - viewportHeight;
  return over > LONG_PLATE_SLACK ? before.top + over : before.top;
}

/**
 * 판이 넘어가는 중에 들어온 새 입력을 받을지 정한다. 받으면 지금 가는 판을 기준으로 한 판 더(또는 되돌아) 간다.
 * 반대 방향이면 바로 받고, 같은 방향이면 거의 다 넘어간 뒤에만 받는다.
 */
export function canRetarget(progress: number, turned: boolean): boolean {
  return turned || progress >= QUEUE_AFTER;
}

/** 놓인 자리: 몇 번째 판에서 얼마나 내려갔는지(px). 화면 크기가 바뀌면 판의 top이 달라지므로 scrollY 대신 이것으로 기억한다. */
export interface Place {
  plate: number;
  offset: number;
}

/** scrollY가 놓인 자리. 판이 없으면 null. 첫 판보다 위면 첫 판의 처음으로 본다. */
export function placeOf(plates: readonly PlateSpan[], scrollY: number): Place | null {
  let index = plates.length > 0 ? 0 : -1;
  for (let i = 1; i < plates.length; i++) {
    if ((plates[i]?.top ?? Infinity) <= scrollY + EPSILON) {
      index = i;
    }
  }
  const plate = plates[index];
  return plate ? { plate: index, offset: Math.max(0, scrollY - plate.top) } : null;
}

/** 기억해 둔 자리의 scrollY. 그 판이 없으면 null. 판이 짧아졌으면 판의 끝이 보이는 자리를 넘지 않는다. */
export function topOfPlace(plates: readonly PlateSpan[], place: Place, viewportHeight: number): number | null {
  const plate = plates[place.plate];
  if (!plate) {
    return null;
  }
  const last = Math.max(plate.top, plate.top + plate.height - viewportHeight);
  return Math.min(plate.top + place.offset, last);
}

/** scrollY가 들어 있는 판의 top. 어느 판에도 들어 있지 않으면 null. */
export function plateTopOf(plates: readonly PlateSpan[], scrollY: number): number | null {
  const plate = plates.find((item) => scrollY >= item.top - EPSILON && scrollY < item.top + item.height - EPSILON);
  return plate ? plate.top : null;
}

/**
 * 판을 건너뛰는 이동인지. 옆 판까지는 넘길 때처럼 흘러가면 되지만, 여러 판을 한 번에 지나가면
 * 글자와 점이 휙 스쳐서 어지럽다. 그럴 때는 흐리게 지웠다가 도착한 자리에서 다시 드러낸다.
 */
export const isFarJump = (from: number, to: number, viewportHeight: number): boolean =>
  Math.abs(to - from) > viewportHeight * 1.5;
