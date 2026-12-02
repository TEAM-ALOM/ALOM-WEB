import { CLASSES, TRACK_OF_GROUP } from './classes';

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

/** 반 상세 페이지 주소 */
export const classHref = (slug: string): string => `/curriculum/${slug}`;

/** 메인의 반 이름과 상세 페이지 제목을 한 물체로 잇는 전환 이름. 두 곳이 같은 값을 써야 이어진다. */
export const classTitleTransition = (slug: string): string => `class-title-${slug}`;
/** 그 전환에 붙는 CSS 클래스(globals.css의 ::view-transition-*(.class-title)) */
export const CLASS_TITLE_SHARE = 'class-title';
