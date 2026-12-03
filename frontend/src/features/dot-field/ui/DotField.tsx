'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { startDotField } from './controller';

/**
 * 글자 뒤에 깔리는 점 층. 화면 전체에 고정되고 입력을 받지 않는다.
 * z-0: 검정 바탕 위, 글자(main, z-10)와 고정 내비(z-30) 아래. 글자가 늘 맨 앞에서 또렷하게 읽힌다.
 * 쓸 수 없으면(WebGL2 없음, 지도 실패) 캔버스를 떼고 글자만 남긴다.
 */
export function DotField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [available, setAvailable] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return undefined;
    }
    const controller = startDotField(canvas, () => setAvailable(false));
    return controller.stop;
  }, []);

  if (!available) {
    return null;
  }
  // main이 container(inline-size containment)라 그 안의 fixed는 viewport가 아니라 main 기준이 된다.
  // 그래서 body 바로 아래로 옮겨 그린다.
  return createPortal(
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-dot-field=""
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />,
    document.body,
  );
}
