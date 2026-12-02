'use client';

import { useEffect, useRef, useState } from 'react';

import { startDotField } from './controller';

/**
 * 글자 위에 겹쳐 찍는 점 층. 화면 전체에 고정되고 입력을 받지 않는다.
 * mix-blend-mode: difference라 흰 글자 위의 점은 검게 뒤집혀 보인다.
 * z-20: 글자 위, 고정 내비(z-30) 아래.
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
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 h-full w-full mix-blend-difference"
    />
  );
}
