// 자주 묻는 질문. 학기마다 이 파일만 고친다.
// 답은 아롬 노션의 "아롬 16기 FAQ"와 18기 모집 글(2026년 8월)에 적힌 내용으로 썼다. 적혀 있지 않은 것은 답하지 않는다.
import { RECRUIT } from '@/common/lib/recruit';

export interface Faq {
  question: string;
  /** 문단마다 한 줄 */
  answer: readonly string[];
  /** 답 아래에 붙는 링크 */
  link?: { label: string; href: string };
}

export interface FaqGroup {
  id: string;
  label: string;
  items: readonly Faq[];
}

export const QUESTION_TITLE = '자주 묻는 질문';
export const QUESTION_LEDE = '지원하기 전에 많이 물어보는 것들을 모았어요.';
export const QUESTION_MORE = {
  text: '여기에 없는 질문은 인스타그램으로 물어봐 주세요.',
  label: '@alomsejong',
  href: 'https://www.instagram.com/alomsejong/',
} as const;

const CURRICULUM_LINK = { label: '커리큘럼 보기', href: '/curriculum' } as const;
const ARCHIVE_LINK = { label: '지난 활동 보기', href: '/archive' } as const;
const APPLY_LINK = { label: '지원 안내 보기', href: '/#apply' } as const;

export const FAQ_GROUPS: readonly FaqGroup[] = [
  {
    id: 'who',
    label: '지원 자격',
    items: [
      {
        question: '전공이 달라도 지원할 수 있나요?',
        answer: ['네. 전공과 상관없이 세종대학교 재학생, 복학생, 휴학생이면 누구나 지원할 수 있어요.'],
      },
      {
        question: '코딩을 해 본 적이 없는데 따라갈 수 있을까요?',
        answer: [
          '그럼요. 처음 시작하는 분은 주니어반에서 멘토와 함께 하나부터 열까지 배워요.',
          'C언어, 파이썬처럼 기초 과목부터 차근차근 실력을 쌓을 수 있어요. 열정만 잔뜩 가지고 오세요.',
        ],
        link: CURRICULUM_LINK,
      },
      {
        question: '이미 개발을 하고 있는데 지원해도 되나요?',
        answer: [
          '물론이에요. 시니어반에서 파트별 스터디나 프로젝트반에 들어가 심화 학습과 실전 경험을 쌓을 수 있어요.',
        ],
        link: CURRICULUM_LINK,
      },
    ],
  },
  {
    id: 'study',
    label: '공부와 활동',
    items: [
      {
        question: '반은 어떻게 나뉘나요?',
        answer: [
          '학년과 개발 실력에 따라 주니어반과 시니어반으로 나뉘어요.',
          '주니어반은 멘토-멘티제로 기초를 배우고, 시니어반은 개발 파트별 스터디나 프로젝트반에서 한 단계 더 나아가요.',
        ],
        link: CURRICULUM_LINK,
      },
      {
        question: '공부만 하는 동아리인가요?',
        answer: [
          '아니에요. 놀 때는 신나게, 공부할 때는 진지하게 하는 동아리예요.',
          '한 학기 프로젝트를 발표하는 데모데이, 선후배가 어울리는 아롬다롬, MT, 개강총회와 종강총회, 관심사가 맞는 사람끼리 모이는 소모임이 있어요.',
        ],
        link: ARCHIVE_LINK,
      },
    ],
  },
  {
    id: 'apply',
    label: '지원과 회비',
    items: [
      {
        question: '지원하면 어떤 순서로 뽑나요?',
        answer: [
          '모집 기간에 지원서를 내면 서류를 보고, 서류에 합격한 분과 면접을 봐요. 면접 일정은 문자로 따로 알려 드려요.',
          RECRUIT.period
            ? `${RECRUIT.generation}기 모집 기간: ${RECRUIT.period}`
            : `${RECRUIT.generation}기 모집 일정은 아직 정해지지 않았어요.`,
        ],
        link: APPLY_LINK,
      },
      {
        question: '회비가 있나요?',
        answer: [`네. ${RECRUIT.generation}기 회비는 25,000원이었어요. 회비는 동아리 운영에 투명하게 써요.`],
      },
    ],
  },
];

export const FAQ_COUNT = FAQ_GROUPS.reduce((sum, group) => sum + group.items.length, 0);
