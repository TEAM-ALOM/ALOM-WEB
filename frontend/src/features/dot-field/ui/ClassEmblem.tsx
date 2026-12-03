'use client';

import { useEffect, useRef, useState } from 'react';

import type { EmblemName } from '../lib/config';
import { startEmblem } from './emblemController';

/**
 * 반의 점 그림. 부모가 크기를 정한 자리를 채우고 입력을 받지 않는다.
 * 쓸 수 없으면(WebGL2 없음 등) 캔버스를 떼고 아무것도 보이지 않게 한다.
 */
export function ClassEmblem({ name }: { name: EmblemName }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [available, setAvailable] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return undefined;
    }
    const controller = startEmblem(canvas, name, () => setAvailable(false));
    return () => controller.stop();
  }, [name]);

  if (!available) {
    return null;
  }
  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none block h-full w-full" />;
}
