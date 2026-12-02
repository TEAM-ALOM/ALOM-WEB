export interface Track {
  id: 'junior' | 'senior';
  name: string;
  description: string;
  courses: readonly string[];
}

export const CURRICULUM_ID = 'curriculum';
export const CURRICULUM_TITLE = '2026학년도 2학기 커리큘럼';

export const TRACKS: readonly Track[] = [
  {
    id: 'junior',
    name: 'Junior',
    description: '개발의 첫걸음을 함께 시작해요',
    courses: ['C언어 기초', '고급 C언어', '파이썬 기초 코딩', '알고리즘'],
  },
  {
    id: 'senior',
    name: 'Senior',
    description: '실전 기술과 팀 프로젝트로 완성해요',
    courses: ['Java', 'Spring', '프론트 기초 (HTML, CSS, JS)', 'React', 'AI - ML', 'AI - DL', '팀 프로젝트반'],
  },
];
