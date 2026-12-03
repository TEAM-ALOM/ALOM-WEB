import { TITLE_SHARE } from '@/common/lib/transitions';

import type { ClassGroup, ClassInfo } from './classes';
import { CLASSES, GROUP_LABEL, TRACK_OF_GROUP } from './classes';

export interface TrackCourse {
  slug: string;
  name: string;
}

export interface Track {
  id: 'junior' | 'senior';
  name: string;
  description: string;
  courses: readonly TrackCourse[];
}

export const CURRICULUM_ID = 'curriculum';
export const CURRICULUM_TITLE = '2026학년도 2학기 커리큘럼';
/** 반 이름이 눌러서 여는 것임을 알리는 한 줄 */
export const CURRICULUM_HINT = '반을 누르면 주차별 커리큘럼과 수강 후기를 볼 수 있어요';

/** 반 목록은 classes.ts 하나에서 온다. 여기에는 두 열의 제목과 설명만 둔다. */
const coursesOf = (track: Track['id']): TrackCourse[] =>
  CLASSES.filter((info) => TRACK_OF_GROUP[info.group] === track).map(({ slug, name }) => ({ slug, name }));

export const TRACKS: readonly Track[] = [
  {
    id: 'junior',
    name: 'Junior',
    description: '개발의 첫걸음을 함께 시작해요',
    courses: coursesOf('junior'),
  },
  {
    id: 'senior',
    name: 'Senior',
    description: '실전 기술과 팀 프로젝트로 완성해요',
    courses: coursesOf('senior'),
  },
];

/** 반을 모두 모은 페이지 */
export const CURRICULUM_HREF = '/curriculum';
export const CURRICULUM_PAGE_TITLE = '커리큘럼';
export const CURRICULUM_ALL_LABEL = '커리큘럼 전체 보기';

/** 모음 페이지의 묶음. 이 순서대로 보인다. */
export const CLASS_GROUPS: readonly { id: ClassGroup; label: string; description: string }[] = [
  { id: 'junior', label: GROUP_LABEL.junior, description: '개발의 첫걸음을 함께 시작해요' },
  { id: 'senior-dev', label: GROUP_LABEL['senior-dev'], description: '웹과 서버를 만드는 실전 기술을 익혀요' },
  { id: 'senior-etc', label: GROUP_LABEL['senior-etc'], description: 'AI를 깊게 파거나, 팀을 꾸려 서비스를 만들어요' },
];

export const classesOf = (group: ClassGroup): ClassInfo[] => CLASSES.filter((info) => info.group === group);

// 노션 소개의 첫 줄이 비었거나 한 줄 소개로 쓰기에 길고 어색한 반만 노션 본문을 줄여 따로 적는다.
const BLURB: Partial<Record<string, string>> = {
  'advanced-c': '포인터, 문자열, 구조체로 C언어를 한 단계 깊게 다져요.',
  'frontend-basics': '사용자가 만나는 웹 화면의 디자인과 상호작용을 만드는 기초를 배워요.',
  'ai-dl': '지금 LLM의 바탕이 된 transformer를 이론으로 뜯어보고 직접 코드로 구현해요.',
};

/** 모음 페이지에 쓰는 반 한 줄 소개 */
export const blurbOf = (info: ClassInfo): string | undefined => BLURB[info.slug] ?? info.summary[0];

/** 모음 페이지 머리 소개. 반 수는 데이터에서 센다. */
export const curriculumLede = (generation: number): string =>
  `2026학년도 2학기, ${generation}기는 ${CLASSES.length}개 반에서 함께 배워요.`;

/** 반 상세 페이지 주소 */
export const classHref = (slug: string): string => `/curriculum/${slug}`;

/** 메인의 반 이름과 상세 페이지 제목을 한 물체로 잇는 전환 이름. 두 곳이 같은 값을 써야 이어진다. */
export const classTitleTransition = (slug: string): string => `class-title-${slug}`;
/** 그 전환에 붙는 CSS 클래스(globals.css의 ::view-transition-*(.class-title)) */
export const CLASS_TITLE_SHARE = TITLE_SHARE;
