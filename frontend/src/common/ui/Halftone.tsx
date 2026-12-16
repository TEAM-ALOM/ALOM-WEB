import type { ReactNode } from 'react';

/**
 * 큰 글자 뒤의 망점 그림자. 같은 글자를 한 벌 더 그려 오른쪽 아래로 비켜 놓는다(모양은 globals.css의 .halftone).
 * 별색이 걸린 곳([data-ink]) 안에서만 보인다. 감싸는 글자 상자는 position이 있어야 하고(relative 또는 absolute)
 * 그림자가 그 뒤로 가도록 isolate여야 한다. Display는 알아서 붙인다.
 * 화면 읽기 프로그램이 글자를 두 번 읽지 않도록 감추고(aria-hidden), 검색 결과의 요약에도 넣지 않는다(data-nosnippet).
 */
export function Halftone({ children }: { children: ReactNode }) {
  return (
    <span aria-hidden="true" data-nosnippet="" className="halftone">
      {children}
    </span>
  );
}
