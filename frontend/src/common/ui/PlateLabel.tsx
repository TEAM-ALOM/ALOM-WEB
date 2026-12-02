import type { ReactNode } from 'react';

/** 판 위쪽의 작은 이름표. 왼쪽 위에 고정된 워드마크의 바로 오른쪽에 놓인다(워드마크 폭 + 틈만큼 띄운다). */
export function PlateLabel({ as: Tag = 'h2', children }: { as?: 'h2' | 'p'; children: ReactNode }) {
  return (
    <Tag className="print-fade absolute top-[18px] left-[calc(5cqw_+_76px)] text-sm font-medium text-dim [--print-from:0.3] [--print-to:0.4] wide:top-[22px] wide:left-[calc(2.5cqw_+_94px)] wide:text-base">
      {children}
    </Tag>
  );
}
