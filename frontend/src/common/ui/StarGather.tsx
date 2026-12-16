'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef } from 'react';

import type { Point } from '../lib/contentStars';
import { contentPoints } from '../lib/contentStars';
import { pixelRatio, REDUCED_MOTION_QUERY } from '../lib/display';
import { leavesTopLevel, plainLinkOf } from '../lib/links';
import { clamp01, easeOutCubic } from '../lib/math';

// 페이지를 옮길 때: 지금 화면에 보이는 것(글자, 사진, 그림)이 그 모양 그대로 별이 되어 흩날려 사라지고,
// 화면이 다 빈 다음에 새 화면이 서서히 나타난다. 홈에 도착할 때의 느낌(다 날려 버리고 새로 나타난다)을 다른 페이지에도 낸다.
// - 별은 내용의 모양에서 뽑는다(lib/contentStars). 상자 넓이에 흩뿌리면 듬성듬성해서 무엇이 날아가는지 읽히지 않는다.
// - 새 화면을 별로 만들지 않는다. 떠난 별을 새 자리로 날려 보내는 것도, 새 별이 둘레에서 모여드는 것도 해 봤는데
//   사용자가 고른 것은 "날리고, 빈 화면에 그냥 나타나기"다(2026-12-03).
// - 날리기와 나타나기를 겹치지 않는다. 옛 별이 남아 있을 때 새 화면이 보이면 무엇이 사라지고 무엇이 생기는지 섞여 보인다.
// - 멀리 날려 보내지 않고, 꼬리도 긋지 않는다(선으로 보였다).
// - 맨 위 단계의 페이지끼리 옮길 때만 한다. 목록에서 상세로 갈 때는 제목이 이어지며 커지는 전환이 있어서 겹치지 않게 뺀다.
/** 별 하나가 맡는 화면 넓이(CSS px²)와 별 수의 범위 */
const AREA_PER_STAR = 160;
const STARS_MIN = 2800;
const STARS_MAX = 8500;
/** 이보다 적게 뽑히면 모양이 읽히지 않으므로 별 없이 넘어간다. */
const STARS_TOO_FEW = 120;
/**
 * 흩날리는 시간, 옅어지기 전에 적어도 흩날리는 시간, 새 화면이 오지 않을 때 기다리는 시간(ms).
 * 새 화면은 흩날림이 끝나야 나타나므로 BLOW_MIN_MS가 곧 기다리는 시간이다. 340에서는 폰에서 느리다는 말을 들었다.
 */
const BLOW_MS = 520;
const BLOW_MIN_MS = 220;
const BLOW_HOLD_MS = 2600;
/** 흩날린 별이 옅어져 화면이 비는 시간(ms) */
const BLOW_FADE_MS = 240;
/** 누른 자리에서 먼 별일수록 늦게 날린다. 그 차이가 흩날리는 시간에서 차지하는 몫 */
const BLOW_WAVE = 0.4;
/** 흩날려 가는 거리(CSS px)와, 그 뒤로 떠가는 빠르기(px/s) */
const BLOW_REACH = 64;
const FLOAT_SPEED = 14;
/** 별이 날리지 않을 때 새 화면이 나타나기 시작하는 시각(ms) */
const PLAIN_REVEAL_MS = 60;
/** 새 화면이 나타나기 시작하는 시각. globals.css의 page-arrive가 쓴다. */
const ARRIVE_DELAY_PROPERTY = '--page-arrive-delay';
/** 별이 떠나는 동안 html에 붙는 표시. 지금 화면의 내용이 감춰진다(globals.css). */
const LEAVE_ATTRIBUTE = 'data-page-leave';

interface Star {
  /** 내용 위의 제자리 */
  x: number;
  y: number;
  /** 날려 가는 거리 */
  dx: number;
  dy: number;
  /** 날려 가는 쪽(길이 1). 날린 뒤에도 이쪽으로 천천히 떠간다. */
  ux: number;
  uy: number;
  delay: number;
  /** 점 한 변(CSS px) */
  size: number;
  glow: number;
  /** 반짝임이 어긋나게 하는 값 */
  twinkle: number;
}

function createStarLayer(canvas: HTMLCanvasElement, context: CanvasRenderingContext2D, targetId: string) {
  const color = getComputedStyle(canvas).color;
  const root = document.documentElement;
  /** 떠나는 화면의 별. blowStart에 나타나 흩날리고, blowEnd부터 옅어진다. */
  let stars: Star[] = [];
  let blowStart = 0;
  let blowEnd = 0;
  let frame = 0;
  let width = 0;
  let height = 0;

  /**
   * 캔버스가 실제로 차지한 크기에 그림 크기를 맞춘다. 창 크기(innerHeight)로 잡으면, 주소창이 펼쳐진 폰에서는
   * 창이 캔버스(주소창이 접혔을 때의 높이)보다 낮아서 그림이 세로로 늘어나고 별이 내용보다 아래로 밀린다.
   */
  const fit = () => {
    if (width === canvas.clientWidth && height === canvas.clientHeight) {
      return;
    }
    const ratio = pixelRatio();
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  };

  /** 제자리에서 나타나 날려 가는 쪽으로 빠르게 밀려났다가, 같은 쪽으로 천천히 떠가며 옅어진다. */
  const draw = (now: number) => {
    frame = 0;
    context.clearRect(0, 0, width, height);
    if (now >= blowEnd + BLOW_FADE_MS) {
      stars = [];
      // 다 쓴 그림은 놓아준다(화면 크기의 두 배 해상도라 20MB쯤 된다). 다음에 날릴 때 fit이 다시 잡는다.
      canvas.width = 0;
      canvas.height = 0;
      width = 0;
      height = 0;
      // 새 화면이 끝내 오지 않았으면 감춘 내용을 되돌린다. 왔다면 이미 떼어 냈다.
      root.removeAttribute(LEAVE_ATTRIBUTE);
      return;
    }
    const elapsed = now - blowStart;
    // 실제 내용이 한 번에 감춰지므로(globals.css의 data-page-leave) 별도 처음부터 또렷하게 나타난다.
    const alpha = clamp01(1 - (now - blowEnd) / BLOW_FADE_MS);
    context.fillStyle = color;
    for (const star of stars) {
      const local = elapsed / BLOW_MS - star.delay;
      const t = easeOutCubic(clamp01(local / (1 - BLOW_WAVE)));
      const afloat = (Math.max(0, local * BLOW_MS) / 1000) * FLOAT_SPEED;
      // 날려 갈수록 잘아진다.
      const size = star.size * (1 - 0.35 * t);
      context.globalAlpha = alpha * star.glow * (0.82 + 0.18 * Math.sin(now * 0.006 + star.twinkle));
      context.fillRect(
        star.x + star.dx * t + star.ux * afloat - size / 2,
        star.y + star.dy * t + star.uy * afloat - size / 2,
        size,
        size,
      );
    }
    context.globalAlpha = 1;
    frame = requestAnimationFrame(draw);
  };

  return {
    /** 링크를 눌렀을 때: 지금 화면의 내용이 그 모양 그대로 별이 되어, 누른 자리에서 가까운 것부터 흩날린다. */
    blow(origin: Point) {
      fit();
      const count = Math.min(STARS_MAX, Math.max(STARS_MIN, Math.round((width * height) / AREA_PER_STAR)));
      const points = contentPoints(document.getElementById(targetId), count);
      const far = Math.hypot(Math.max(origin[0], width - origin[0]), Math.max(origin[1], height - origin[1])) || 1;
      stars = (points.length < STARS_TOO_FEW ? [] : points).map(([x, y]) => {
        // 사방으로 흩어지되 조금 위로 뜬다.
        const angle = Math.random() * Math.PI * 2;
        const reach = 6 + Math.random() ** 1.5 * BLOW_REACH;
        const distance = Math.hypot(x - origin[0], y - origin[1]) / far;
        const dx = Math.cos(angle) * reach;
        const dy = Math.sin(angle) * reach * 0.8 - reach * 0.3;
        const length = Math.hypot(dx, dy) || 1;
        return {
          x,
          y,
          dx,
          dy,
          ux: dx / length,
          uy: dy / length,
          delay: distance * BLOW_WAVE * 0.8 + Math.random() * BLOW_WAVE * 0.2,
          size: 1 + Math.random() ** 2 * 1.2,
          glow: 0.72 + Math.random() * 0.28,
          twinkle: Math.random() * Math.PI * 2,
        };
      });
      root.setAttribute(LEAVE_ATTRIBUTE, '');
      blowStart = performance.now();
      blowEnd = blowStart + BLOW_HOLD_MS;
      frame ||= requestAnimationFrame(draw);
    },
    /**
     * 새 화면이 놓였을 때 불러, 새 화면이 나타나기 시작하는 시각을 정한다.
     * afterBlow면 별을 적어도 BLOW_MIN_MS는 날리고, 다 옅어져 화면이 빈 뒤에 나타나게 한다.
     * 아니면(홈, 상세 페이지, 처음 열 때) 날리던 별은 바로 옅어지고 새 화면도 바로 나타난다.
     * 홈은 점 그림이 스스로 모여들어서, 기다리지 않는 쪽이 이어져 보인다.
     */
    arrive(afterBlow: boolean) {
      const now = performance.now();
      root.removeAttribute(LEAVE_ATTRIBUTE);
      if (stars.length === 0 || !afterBlow) {
        blowEnd = Math.min(blowEnd, now);
        root.style.setProperty(ARRIVE_DELAY_PROPERTY, `${PLAIN_REVEAL_MS}ms`);
        return;
      }
      blowEnd = Math.min(blowEnd, Math.max(now, blowStart + BLOW_MIN_MS));
      root.style.setProperty(ARRIVE_DELAY_PROPERTY, `${Math.round(blowEnd + BLOW_FADE_MS - now)}ms`);
    },
    destroy() {
      root.removeAttribute(LEAVE_ATTRIBUTE);
      cancelAnimationFrame(frame);
      context.clearRect(0, 0, width, height);
    },
  };
}

/** 화면 전체에 고정된 별 층. 맨 위 단계의 페이지를 옮길 때마다 화면의 내용이 별로 흩날려 사라지고, 빈 화면에 새 화면이 나타난다. */
export function StarGather({ targetId }: { targetId: string }) {
  const pathname = usePathname();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const layerRef = useRef<ReturnType<typeof createStarLayer> | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context || window.matchMedia(REDUCED_MOTION_QUERY).matches) {
      return undefined;
    }
    const layer = createStarLayer(canvas, context, targetId);
    layerRef.current = layer;
    // React가 링크를 처리하기 전에 받아야 해서 capture로 듣는다.
    const onClick = (event: MouseEvent) => {
      // 맨 위 단계의 페이지끼리 옮기는 평범한 누름일 때만 날린다.
      const link = plainLinkOf(event);
      if (link && leavesTopLevel(link, window.location)) {
        layer.blow([event.clientX, event.clientY]);
      }
    };
    document.addEventListener('click', onClick, true);
    return () => {
      document.removeEventListener('click', onClick, true);
      layer.destroy();
      layerRef.current = null;
    };
  }, [targetId]);

  // 새 화면이 그려지기 전에 불려야 드러나는 시각(--page-arrive-delay)이 이번 전환에 쓰인다.
  useLayoutEffect(() => {
    layerRef.current?.arrive(pathname !== '/');
  }, [pathname]);

  // .site-chrome: 화면 전환 중에도 페이지 위에 그대로 그려진다(globals.css).
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="site-chrome pointer-events-none fixed top-0 left-0 z-40 h-screen-tall w-full text-ink [view-transition-name:star-gather]"
    />
  );
}
