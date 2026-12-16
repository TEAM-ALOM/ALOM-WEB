import type { SpotInk } from '@/common/lib/ink';

import type { ClassGroup } from './classes';

/**
 * 커리큘럼 하위 페이지에서 반 묶음마다 쓰는 별색(common/lib/ink.ts). 반 목록의 묶음, 그 안의 엠블럼, 반 상세 페이지가 이 색이다.
 * 홈의 커리큘럼 판은 판 하나에 한 색(PLATE_INKS.curriculum)이라 여기를 따르지 않는다.
 */
export const GROUP_INKS: Readonly<Record<ClassGroup, SpotInk>> = {
  'junior': 'green',
  'senior-dev': 'blue',
  'senior-etc': 'yellow',
};
