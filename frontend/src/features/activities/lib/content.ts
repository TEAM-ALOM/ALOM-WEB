export interface Activity {
  /** 판의 앵커 id */
  id: string;
  /** 오른쪽 위 목록과 화면읽기에 쓰는 온전한 이름 */
  name: string;
  /** 큰 글자로 나눠 놓는 조각. 첫 조각은 왼쪽 위, 둘째는 오른쪽 아래. */
  titleParts: readonly string[];
  description: string;
}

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
    id: 'mentor-mentee',
    name: '멘토멘티',
    titleParts: ['멘토', '멘티'],
    description:
      '실력 있는 멘토가 멘티들을 코칭합니다. 막막했던 개념도 눈높이에 맞는 설명과 피드백으로 확실하게 내 것으로 만들 수 있어요.',
  },
  {
    id: 'study',
    name: '스터디',
    titleParts: ['스터디'],
    description:
      '같은 목표를 가진 부원들이 모여 자율적으로 학습합니다. 혼자라면 미뤘을 공부도 함께라면 끝까지 해낼 수 있어요.',
  },
  {
    id: 'seminar',
    name: '세미나',
    titleParts: ['세미나'],
    description:
      '최신 기술 트렌드와 실전 경험을 발표로 공유합니다. 발표자는 설명하는 힘을, 청중은 새로운 인사이트를 얻어갑니다.',
  },
  {
    id: 'external',
    name: '대외활동',
    titleParts: ['대외', '활동'],
    description:
      '해커톤과 공모전에 팀으로 도전합니다. 아이디어를 실제 서비스로 만들어보는 짧고 굵은 몰입의 시간이에요.',
  },
];
