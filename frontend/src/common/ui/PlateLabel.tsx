import type { ReactNode } from 'react';

/** 판 왼쪽 위의 작은 이름표. */
export function PlateLabel({ as: Tag = 'h2', children }: { as?: 'h2' | 'p'; children: ReactNode }) {
  return (
    <Tag className="absolute top-[22px] left-[5vw] text-sm font-medium wide:top-[26px] wide:left-[2.5vw] wide:text-base">
      {children}
    </Tag>
  );
}
