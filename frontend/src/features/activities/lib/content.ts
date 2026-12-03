export interface Activity {
  /** 판의 앵커 id */
  id: string;
  /** 오른쪽 위 목록과 화면읽기에 쓰는 온전한 이름 */
  name: string;
  /** 워드마크 옆에 뜨는 작은 이름표. 이 활동이 어떤 것인지 한마디로. */
  label: string;
  /** 큰 글자로 나눠 놓는 조각. 첫 조각은 왼쪽 위, 둘째는 오른쪽 아래. */
  titleParts: readonly string[];
  description: string;
  /** 지난 기록 목록. 없는 활동은 설명만 그린다. */
  records?: ActivityRecords;
  /**
   * 좁은 화면에서 제목 조각을 한 줄로 이어 왼쪽 위에 놓는다(넓은 화면에서는 그대로 두 곳에 나눠 놓는다).
   * 아래쪽 큰 글자가 없어지므로 기록 줄 아래의 빈자리 전체가 점 그림의 자리가 된다. 기록 목록이 있는 판에서만 쓴다.
   */
  narrowOneLine?: boolean;
  /** 기록 목록이 없는 활동에서 설명 아래에 붙는 아카이브 링크 */
  more?: ActivityLink;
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

/** 아카이브 목록의 두 묶음. 기록 목록의 "모두 보기"가 여기로 간다. */
const ALL_PROJECTS = '/archive#projects';
const ALL_ACTIVITIES = '/archive#activities';

/** 첫 활동 판부터 마지막 판까지를 감싸는 앵커 id */
export const ACTIVITIES_ID = 'activities';

export const ACTIVITIES: readonly Activity[] = [
  {
    id: 'arom-darom',
    name: '아롬다롬',
    label: '선후배 멘토링',
    titleParts: ['아롬', '다롬'],
    description:
      '선배(아롬이)와 후배(다롬이)가 짝을 이루어 학기 내내 소통합니다. 전공 공부부터 진로 고민까지, 편하게 물어보고 함께 답을 찾아가는 시간이에요.',
    more: { label: '지난 활동 보기', href: ALL_ACTIVITIES },
  },
  {
    id: 'demo-day',
    name: '데모데이',
    label: '프로젝트 발표회',
    titleParts: ['데모', '데이'],
    narrowOneLine: true,
    description:
      '한 학기 동안 갈고 닦은 프로젝트를 직접 발표하고 뽐내는 시간이에요. “동아리 했어요”가 아니라 “이거 제가 만든 거예요”라고 말할 수 있게요.',
    records: {
      title: '지난 데모데이와 프로젝트',
      items: [
        { label: '2026 데모데이', href: '/archive/744172c0' },
        {
          label: 'PASSTIME',
          note: 'iOS · Android · Node',
          href: '/archive/f3454851',
        },
        {
          label: '전:록',
          note: 'iOS · Android',
          href: '/archive/45380681',
        },
        {
          label: '헬스미',
          note: 'Spring · Android',
          href: '/archive/70be49c6',
        },
      ],
      more: { label: '프로젝트 모두 보기', href: ALL_PROJECTS },
    },
  },
  {
    id: 'mt',
    name: 'MT',
    label: '엠티와 총회',
    titleParts: ['MT'],
    description: '다 같이 떠나는 여행이에요. 개강총회와 종강총회로 학기의 시작과 끝도 함께 즐겨요.',
    records: {
      title: '지난 기록',
      items: [
        { label: '17기 아롬 MT', href: '/archive/5e07c6c6' },
        { label: '2025 엠티 모음', href: '/archive/ba6037b3' },
        { label: '2025 오티 모음', href: '/archive/fc8cfc53' },
      ],
      more: { label: '지난 활동 모두 보기', href: ALL_ACTIVITIES },
    },
  },
  {
    id: 'small-groups',
    name: '소모임',
    label: '관심사별 모임',
    titleParts: ['소모임'],
    description: '관심사 맞는 사람들끼리 모여 자유롭게 활동해요. 축제와 해커톤도 함께해요.',
    records: {
      title: '지난 기록',
      items: [
        { label: '소모임', href: '/archive/6745b0db' },
        { label: '2026 세동제', href: '/archive/17cc0885' },
        { label: '2026 대동제', href: '/archive/8ec56d9b' },
        { label: '해커톤', href: '/archive/a561185d' },
      ],
      more: { label: '지난 활동 모두 보기', href: ALL_ACTIVITIES },
    },
  },
];
