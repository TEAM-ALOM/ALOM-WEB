import type { ReactNode } from 'react';
import { ViewTransition } from 'react';

/**
 * 페이지가 바뀔 때의 움직임. 떠나는 화면은 옅어지며 사라지고 새 화면은 옅은 데서 나타난다(globals.css의 .page-form).
 * 맨 위 단계의 페이지끼리 옮길 때는 그 사이에 떠나는 화면이 별로 흩날린다(StarGather). 워드마크·내비·별 배경은 레이아웃에 있어 그대로 남는다.
 * 각 page.tsx가 내용을 이것으로 감싼다. 레이아웃에 두면 페이지가 바뀌어도 들고 나는 일이 없어 움직이지 않는다.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page-form" exit="page-form" default="none">
      {children}
    </ViewTransition>
  );
}
