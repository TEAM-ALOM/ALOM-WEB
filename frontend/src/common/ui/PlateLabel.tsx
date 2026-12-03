import type { ReactNode } from 'react';

/**
 * 판의 이름(구역 제목). 화면에는 보이지 않고 화면읽기와 문서 구조에만 남는다.
 * 눈에 보이는 이름표는 판의 data-plate-label을 읽어 PlateLabelBar가 워드마크 옆 한자리에 띄운다.
 */
export function PlateLabel({ children }: { children: ReactNode }) {
  return <h2 className="sr-only">{children}</h2>;
}
