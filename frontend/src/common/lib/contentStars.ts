/** 화면 좌표(CSS px)의 점 */
export type Point = readonly [number, number];

/** 이 크기(px)보다 큰 글자는 넓이만큼 별을 다 주지 않는다. 그러지 않으면 큰 제목이 별을 다 가져가 본문이 빈다. */
const TEXT_FULL_SIZE = 18;
const TEXT_MIN_WEIGHT = 0.2;
/** 사진과 그림(캔버스)이 별을 받는 몫. 사진은 밝은 곳에 별이 모여 망점 사진처럼 보인다. */
const PHOTO_WEIGHT = 0.14;
const DRAWING_WEIGHT = 0.7;
/** 아직 불러오지 못했거나 읽을 수 없는 사진은 자리만 옅게 채운다. */
const BLOCK_WEIGHT = 0.035;
const PICTURE_MIN_SIDE = 24;
/** 재는 캔버스의 가장 큰 폭(px). 이보다 넓은 화면은 줄여서 잰다. */
const MASK_MAX_WIDTH = 1600;
const SELECTOR_PICTURE = 'img, canvas:not([data-dot-field])';

interface TextLook {
  font: string;
  spacing: string;
  color: string;
  weight: number;
  upper: boolean;
}

/** 화면 좌표의 상자 */
interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface Frame {
  context: CanvasRenderingContext2D;
  /** 재는 범위의 뿌리. 잘림을 따질 때 여기까지만 올라간다. */
  root: HTMLElement;
  /** 요소마다 한 번 구해 둔 잘림 상자 */
  clips: Map<Element, Box | null>;
  width: number;
  height: number;
}

const isShown = (element: Element): boolean =>
  typeof element.checkVisibility !== 'function' ||
  element.checkVisibility({ opacityProperty: true, visibilityProperty: true });

/**
 * 조상이 넘치는 부분을 잘라 낼 때(overflow가 visible이 아닐 때) 이 요소가 보일 수 있는 상자. 자르는 조상이 없으면 null이다.
 * 접어 둔 답변이나 옆으로 넘기는 목록처럼, 자리는 있지만 가려진 내용을 별로 만들지 않으려고 쓴다.
 */
function clipOf(element: Element | null, root: HTMLElement, clips: Map<Element, Box | null>): Box | null {
  if (!element || !root.contains(element)) {
    return null;
  }
  const known = clips.get(element);
  if (known !== undefined) {
    return known;
  }
  let box = element === root ? null : clipOf(element.parentElement, root, clips);
  const style = getComputedStyle(element);
  if (style.overflowX !== 'visible' || style.overflowY !== 'visible') {
    const rect = element.getBoundingClientRect();
    box = {
      left: Math.max(rect.left, box?.left ?? -Infinity),
      top: Math.max(rect.top, box?.top ?? -Infinity),
      right: Math.min(rect.right, box?.right ?? Infinity),
      bottom: Math.min(rect.bottom, box?.bottom ?? Infinity),
    };
  }
  clips.set(element, box);
  return box;
}

/** 잘림 상자 안에서만 그린다. 보일 자리가 없으면 그리지 않는다. */
function drawClipped(frame: Frame, element: Element, paint: () => void): void {
  const box = clipOf(element, frame.root, frame.clips);
  if (!box) {
    paint();
    return;
  }
  if (box.right - box.left < 1 || box.bottom - box.top < 1) {
    return;
  }
  const { context } = frame;
  context.save();
  context.beginPath();
  context.rect(box.left, box.top, box.right - box.left, box.bottom - box.top);
  context.clip();
  paint();
  context.restore();
}

function textLook(element: Element): TextLook | null {
  if (!isShown(element)) {
    return null;
  }
  const style = getComputedStyle(element);
  const size = parseFloat(style.fontSize);
  if (!(size > 0)) {
    return null;
  }
  return {
    font: `${style.fontStyle} ${style.fontWeight} ${size}px ${style.fontFamily}`,
    spacing: `${parseFloat(style.letterSpacing) || 0}px`,
    color: style.color,
    weight: Math.min(1, Math.max(TEXT_MIN_WEIGHT, TEXT_FULL_SIZE / size)),
    upper: style.textTransform === 'uppercase',
  };
}

/** 화면에 보이는 글자를 제자리에 그린다. 줄이 바뀌어도 자리가 맞도록 낱말마다 자리를 잰다. */
function drawText(frame: Frame): void {
  const { context, root, width, height } = frame;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const looks = new Map<Element, TextLook | null>();
  const inView = (rect: DOMRect) =>
    rect.width >= 1 && rect.bottom > 0 && rect.top < height && rect.right > 0 && rect.left < width;

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.nodeValue ?? '';
    const parent = node.parentElement;
    if (!parent || !text.trim()) {
      continue;
    }
    range.selectNodeContents(node);
    if (!inView(range.getBoundingClientRect())) {
      continue;
    }
    if (!looks.has(parent)) {
      looks.set(parent, textLook(parent));
    }
    const look = looks.get(parent);
    if (!look) {
      continue;
    }
    drawClipped(frame, parent, () => {
      context.font = look.font;
      context.letterSpacing = look.spacing;
      context.fillStyle = look.color;
      context.globalAlpha = look.weight;
      const metrics = context.measureText('가');
      const ascent = metrics.fontBoundingBoxAscent;
      const descent = metrics.fontBoundingBoxDescent;

      const draw = (from: number, to: number): boolean => {
        range.setStart(node, from);
        range.setEnd(node, to);
        const rects = range.getClientRects();
        const rect = rects[0];
        if (rects.length !== 1 || !rect) {
          return rects.length === 0;
        }
        if (inView(rect)) {
          const piece = text.slice(from, to);
          const baseline = rect.top + (rect.height - (ascent + descent)) / 2 + ascent;
          context.fillText(look.upper ? piece.toUpperCase() : piece, rect.left, baseline);
        }
        return true;
      };

      for (const word of text.matchAll(/\S+/g)) {
        const end = word.index + word[0].length;
        // 낱말 안에서 줄이 바뀌었으면 글자 하나씩 그린다.
        if (!draw(word.index, end)) {
          for (let at = word.index; at < end; at++) {
            draw(at, at + 1);
          }
        }
      }
    });
  }
}

/** 사진과 그림을 제자리에 그린다. 사진은 object-fit: cover로 잘린 모양 그대로다. */
function drawPictures(frame: Frame, ink: string): void {
  const { context, root, width, height } = frame;
  root.querySelectorAll<HTMLImageElement | HTMLCanvasElement>(SELECTOR_PICTURE).forEach((picture) => {
    const rect = picture.getBoundingClientRect();
    const { top } = rect;
    const visible = rect.bottom > 0 && top < height && rect.right > 0 && rect.left < width;
    if (!visible || Math.min(rect.width, rect.height) < PICTURE_MIN_SIDE || !isShown(picture)) {
      return;
    }
    const block = () => {
      context.globalAlpha = BLOCK_WEIGHT;
      context.fillStyle = ink;
      context.fillRect(rect.left, top, rect.width, rect.height);
    };
    drawClipped(frame, picture.parentElement ?? picture, () => {
      if (picture instanceof HTMLCanvasElement) {
        if (picture.width > 0 && picture.height > 0) {
          context.globalAlpha = DRAWING_WEIGHT;
          context.drawImage(picture, rect.left, top, rect.width, rect.height);
        }
        return;
      }
      const sameOrigin = picture.currentSrc.startsWith('data:')
        ? false
        : new URL(picture.currentSrc || picture.src, window.location.href).origin === window.location.origin;
      if (!picture.complete || picture.naturalWidth === 0 || !sameOrigin) {
        block();
        return;
      }
      // 가운데를 맞춰 자른다(object-fit: cover). 다른 맞춤은 드물어서 같은 식으로 다룬다.
      const ratio = Math.max(rect.width / picture.naturalWidth, rect.height / picture.naturalHeight);
      const cropWidth = rect.width / ratio;
      const cropHeight = rect.height / ratio;
      context.globalAlpha = PHOTO_WEIGHT;
      context.drawImage(
        picture,
        (picture.naturalWidth - cropWidth) / 2,
        (picture.naturalHeight - cropHeight) / 2,
        cropWidth,
        cropHeight,
        rect.left,
        top,
        rect.width,
        rect.height,
      );
    });
  });
}

/** 한 번 푼 색의 밝기. 바탕색은 바뀌지 않으므로 누를 때마다 다시 풀지 않는다. */
const LUMA = new Map<string, number>();

/** CSS 색을 캔버스로 풀어 밝기(0..255)를 얻는다. oklch처럼 직접 읽기 어려운 표기도 된다. */
function lumaOf(color: string): number {
  const known = LUMA.get(color);
  if (known !== undefined) {
    return known;
  }
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  // willReadFrequently: 바로 읽을 것이라 GPU에 올리지 않는다. 올리면 읽을 때마다 GPU를 기다린다.
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) {
    return 0;
  }
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0] = context.getImageData(0, 0, 1, 1).data;
  const luma = red * 0.299 + green * 0.587 + blue * 0.114;
  LUMA.set(color, luma);
  return luma;
}

/**
 * 지금 화면에 보이는 내용(글자, 사진, 그림)의 모양에서 별이 놓일 자리를 count개쯤 뽑는다.
 * 내용을 화면 크기의 캔버스에 제자리 그대로 다시 그린 다음, 바탕과 다른 만큼(밝기 차이 × 진하기)에 비례해 고르게 고른다.
 * 그래서 별만 봐도 글줄과 사진이 읽힌다. 뽑을 것이 없으면 빈 배열이다.
 */
export function contentPoints(root: HTMLElement | null, count: number): Point[] {
  if (!root || count <= 0) {
    return [];
  }
  const width = window.innerWidth;
  const height = window.innerHeight;
  const scale = Math.min(1, MASK_MAX_WIDTH / width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width * scale);
  canvas.height = Math.ceil(height * scale);
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) {
    return [];
  }
  context.scale(scale, scale);
  const frame: Frame = {
    context,
    root,
    clips: new Map(),
    width,
    height,
  };
  const body = getComputedStyle(document.body);
  drawPictures(frame, body.color);
  drawText(frame);

  let data: Uint8ClampedArray;
  try {
    ({ data } = context.getImageData(0, 0, canvas.width, canvas.height));
  } catch {
    // 다른 출처의 그림이 섞여 읽을 수 없다. 별 없이 넘어간다.
    return [];
  }
  return pickPoints(data, canvas.width, count, lumaOf(body.backgroundColor)).map(([x, y]) => [x / scale, y / scale]);
}

/**
 * 그림(RGBA, 가로 width px)에서 바탕(paper: 밝기 0..255)과 다른 만큼(밝기 차이 × 진하기)에 비례해 점을 count개쯤 고른다.
 * 쌓인 무게가 한 걸음을 넘을 때마다 하나씩 놓는다. 무작위로 뽑는 것보다 고르게 퍼져 글자 획이 덜 끊긴다.
 * 고를 것이 없으면 빈 배열이다. 좌표는 그림의 px이다.
 */
export function pickPoints(data: Uint8ClampedArray, width: number, count: number, paper: number): Point[] {
  const weightAt = (offset: number): number => {
    const alpha = data[offset + 3] ?? 0;
    if (alpha === 0) {
      return 0;
    }
    const luma = (data[offset] ?? 0) * 0.299 + (data[offset + 1] ?? 0) * 0.587 + (data[offset + 2] ?? 0) * 0.114;
    return (alpha * Math.abs(luma - paper)) / 65025;
  };
  let total = 0;
  for (let offset = 0; offset < data.length; offset += 4) {
    total += weightAt(offset);
  }
  if (total < 1 || count <= 0) {
    return [];
  }
  const step = total / count;
  const points: Point[] = [];
  let reach = Math.random() * step;
  let sum = 0;
  for (let offset = 0; offset < data.length; offset += 4) {
    sum += weightAt(offset);
    while (sum >= reach) {
      const pixel = offset / 4;
      points.push([(pixel % width) + Math.random(), Math.floor(pixel / width) + Math.random()]);
      // 걸음을 조금씩 달리한다. 똑같은 걸음이면 사진처럼 고른 면에서 별이 빗금으로 줄을 선다.
      reach += step * (0.4 + Math.random() * 1.2);
    }
  }
  return points;
}
