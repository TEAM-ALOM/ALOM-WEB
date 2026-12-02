export interface Activity {
  /** 판의 앵커 id */
  id: string;
  /** 오른쪽 위 목록과 화면읽기에 쓰는 온전한 이름 */
  name: string;
  /** 큰 글자로 나눠 놓는 조각. 첫 조각은 왼쪽 위, 둘째는 오른쪽 아래. */
  titleParts: readonly string[];
  description: string;
  /** 지난 기록 목록. 없는 활동은 설명만 그린다. */
  records?: ActivityRecords;
}

export interface ActivityLink {
  label: string;
  href: string;
}

export interface ActivityRecord extends ActivityLink {
  /** 이름 옆에 흐리게 붙는 덧말 */
  note?: string;
}

export interface ActivityRecords {
  title: string;
  items: readonly ActivityRecord[];
  more: ActivityLink;
}

/** 18기 모집 페이지. 기록 목록의 "모두 보기"가 모두 여기로 간다. */
export const RECRUIT_URL = 'https://alom.notion.site/18-recruiting';

/** 첫 활동 판부터 마지막 판까지를 감싸는 앵커 id */
export const ACTIVITIES_ID = 'activities';

export const ACTIVITIES: readonly Activity[] = [
  {
    id: 'arom-darom',
    name: '아롬다롬',
    titleParts: ['아롬', '다롬'],
    description:
      '후배(아롬)와 선배(다롬)가 짝을 이루어 학기 내내 소통합니다. 전공 공부부터 진로 고민까지, 편하게 물어보고 함께 답을 찾아가는 시간이에요.',
  },
  {
    id: 'demo-day',
    name: '데모데이',
    titleParts: ['데모', '데이'],
    description:
      '한 학기 동안 갈고 닦은 프로젝트를 직접 발표하고 뽐내는 시간이에요. “동아리 했어요”가 아니라 “이거 제가 만든 거예요”라고 말할 수 있게요.',
    records: {
      title: '지난 데모데이와 프로젝트',
      items: [
        { label: '2026 데모데이', href: 'https://alom.notion.site/2026-3af00201d4ac80e68337c16a3dd7582f' },
        {
          label: 'PASSTIME',
          note: 'iOS · Android · Node',
          href: 'https://alom.notion.site/PASSTIME-3b800201d4ac8037bb9bc247ad27a600',
        },
        {
          label: '전:록',
          note: 'iOS · Android',
          href: 'https://alom.notion.site/3b800201d4ac80afaba6c28b43f37b0f',
        },
        {
          label: '헬스미',
          note: 'Spring · Android',
          href: 'https://alom.notion.site/fbe00201d4ac833487e401f17008de7b',
        },
      ],
      more: { label: '프로젝트 모두 보기', href: RECRUIT_URL },
    },
  },
  {
    id: 'mt',
    name: 'MT',
    titleParts: ['MT'],
    description: '다 같이 떠나는 여행이에요. 개강총회와 종강총회로 학기의 시작과 끝도 함께 즐겨요.',
    records: {
      title: '지난 기록',
      items: [
        { label: '17기 아롬 MT', href: 'https://alom.notion.site/17-MT-3b000201d4ac80a38b00fae86df62c6a' },
        { label: '2025 엠티 모음', href: 'https://alom.notion.site/2025-ed200201d4ac8334b56b01916c236983' },
        { label: '2025 오티 모음', href: 'https://alom.notion.site/2025-59a00201d4ac8325adff8143966694af' },
      ],
      more: { label: '지난 활동 모두 보기', href: RECRUIT_URL },
    },
  },
  {
    id: 'small-groups',
    name: '소모임',
    titleParts: ['소모임'],
    description: '관심사 맞는 사람들끼리 모여 자유롭게 활동해요. 축제와 해커톤도 함께해요.',
    records: {
      title: '지난 기록',
      items: [
        { label: '소모임', href: 'https://alom.notion.site/cdd00201d4ac83f398700144685f2296' },
        { label: '2026 세동제', href: 'https://alom.notion.site/2026-3b000201d4ac80aa837cf2014e423f1e' },
        { label: '2026 대동제', href: 'https://alom.notion.site/2026-3b000201d4ac80ee9ba6d66d27a528cc' },
        { label: '해커톤', href: 'https://alom.notion.site/9f600201d4ac8339aadb81f155f4ec72' },
      ],
      more: { label: '지난 활동 모두 보기', href: RECRUIT_URL },
    },
  },
];
