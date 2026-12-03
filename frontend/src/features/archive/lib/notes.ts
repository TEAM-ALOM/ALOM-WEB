// 옮겨 온 기록에 사람이 덧붙인 것: 한두 줄 소개와 활동 묶음.
// 노션에는 사진만 있고 글이 없는 활동이 많아, 사진에 찍힌 현수막·상장·부스에서 확인되는 것만 적었다.
// 프로젝트 소개는 각 페이지 본문의 첫 소개 글을 줄인 것이다.

export type ActivityGroup = 'awards' | 'stage' | 'festival' | 'together' | 'club';

export interface ActivityGroupInfo {
  id: ActivityGroup;
  label: string;
  blurb: string;
}

/** 활동 목록을 나누는 묶음. 이 순서대로 보인다. */
export const ACTIVITY_GROUPS: readonly ActivityGroupInfo[] = [
  { id: 'awards', label: '대회와 수상', blurb: '학교 안팎의 해커톤과 경진대회에 나가 상을 받아 왔어요.' },
  { id: 'stage', label: '발표', blurb: '한 학기 동안 만든 것을 사람들 앞에서 보여 주는 자리예요.' },
  { id: 'festival', label: '축제 부스', blurb: '세동제와 대동제마다 부스를 열고 학생들과 만나요.' },
  { id: 'together', label: '함께 노는 날', blurb: '오티, 엠티, 소모임. 공부만 하는 동아리는 아니에요.' },
  { id: 'club', label: '동아리 운영', blurb: '정기모임과 강의, 동아리방, 기록 관리처럼 매주 이어지는 일이에요.' },
];

export interface RecordNote {
  /** 목록 카드와 상세 머리에 쓰는 한두 줄 소개 */
  summary: string;
  /** 활동만 있다 */
  group?: ActivityGroup;
}

export const NOTES: Readonly<Record<string, RecordNote>> = {
  // 대회와 수상
  '9428f58e': {
    group: 'awards',
    summary:
      '제주에서 열린 2026 In-JEJU CHALLENGE에서 아롬 팀이 대상을 받았어요. 제주특별자치도지사상이고, 상금은 400만 원이에요.',
  },
  'a561185d': {
    group: 'awards',
    summary: '2024 세종대학교 SW·AI 해커톤에 아롬 팀들이 나가 대상과 은상을 받았어요.',
  },
  '0dae6c53': {
    group: 'awards',
    summary: '2024 소프트웨어융합대학 학술제에서 아롬 팀들이 프로젝트를 발표하고 상을 받았어요.',
  },
  '8bfa2761': {
    group: 'awards',
    summary: '2024 빛아리 선발제에 부스와 발표를 준비해 나가 1등을 했어요.',
  },
  '1e80ff30': {
    group: 'awards',
    summary:
      'SW·AI 해커톤 대상, 창업 아이디어 경진대회와 창업아이템 경진대회 우수상처럼 아롬인들이 따로 받아 온 상이에요.',
  },
  // 발표
  '744172c0': {
    group: 'stage',
    summary:
      '한 학기 동안 만든 프로젝트를 팀마다 강당 무대에서 발표했어요. PASSTIME, 전:록, 헬스미가 이 자리에 섰어요.',
  },
  'a243e557': {
    group: 'stage',
    summary: '한 학기 동안 진행한 팀 프로젝트를 강당에서 최종 발표했어요.',
  },
  '4b66075a': {
    group: 'stage',
    summary: '팀 프로젝트 중간 점검을 온라인으로 모여 발표했어요.',
  },
  '18785d0a': {
    group: 'stage',
    summary: '다 같이 오랜 시간 모여 피자도 먹고, 팀마다 아이디어를 짜서 나눠 본 아이디어톤이에요.',
  },
  '4f50c602': {
    group: 'stage',
    summary: '취업 강연을 듣고, 한 학기 동안 거둔 성과를 함께 발표했어요.',
  },
  // 축제 부스
  '17cc0885': {
    group: 'festival',
    summary: '세동제에 아롬 부스를 열고 그동안 받은 상과 만든 프로젝트를 직접 시연했어요.',
  },
  '8ec56d9b': {
    group: 'festival',
    summary: '대동제에서 아롬표 매칭 부스를 열었어요. 비가 와도 줄이 길었어요.',
  },
  '1ab07987': {
    group: 'festival',
    summary: '외계인 콘셉트로 꾸민 세동제 부스. 흰 가운을 입고 손님을 맞았어요.',
  },
  '0c88ed3f': {
    group: 'festival',
    summary: '외계인 콘셉트 게임 부스와 별자리 매칭 부스를 열었어요. 게임으로 모은 점수는 경품으로 바꿔 갔어요.',
  },
  // 함께 노는 날
  '5e07c6c6': {
    group: 'together',
    summary: '17기가 함께 떠난 엠티. 바비큐를 굽고 밤새 이야기했어요.',
  },
  'ba6037b3': {
    group: 'together',
    summary: '하하호호 웃고 떠들며 밤새 함께한 2025 아롬 엠티예요.',
  },
  'b496969b': {
    group: 'together',
    summary: '2023년 겨울 방학에 떠난 엠티. 크리스마스트리 아래 피자를 나눠 먹고 밤새 놀았어요.',
  },
  'fc8cfc53': {
    group: 'together',
    summary: '처음 만나 반가웠던 날. 오리엔테이션을 마치고 다 같이 뒤풀이까지 갔어요.',
  },
  '6745b0db': {
    group: 'together',
    summary: '축구, 농구, 클라이밍, 피크닉까지. 관심사 맞는 사람끼리 모이는 소모임이에요.',
  },
  // 동아리 운영
  '46798a49': {
    group: 'club',
    summary: '매주 강의실에 모여 반별 강의와 정기모임을 열어요.',
  },
  '6dc6d4f4': {
    group: 'club',
    summary: '동아리방에 전자칠판과 TV, 공기청정기를 들이고 쉬기 좋게 고쳤어요.',
  },
  'e46c064b': {
    group: 'club',
    summary: '반별 과제 제출, 출석, 팀 프로젝트 할 일을 한곳에서 관리하던 기록 체계예요.',
  },

  // 프로젝트
  'f3454851': { summary: '종이 티켓 없이 학번과 비밀번호만으로 입장하는 세종대학교 행사 입장권 앱.' },
  '45380681': { summary: '본 전시를 기록하고, 취향에 맞는 전시를 추천받는 플랫폼.' },
  '70be49c6': { summary: '운동 초보자를 위한 운동 루틴과 식단 기록 앱.' },
  '81b6bd84': { summary: '술자리 게임 규칙을 배우고, 새 게임을 만들어 나누는 앱.' },
  '841ddb3d': { summary: 'AI가 특정 작가의 스타일을 흉내 내 사진 구도를 제안하는 앱.' },
  '93eafd4e': { summary: '중간 지점 찾기, 조장 정하기, 익명 요청으로 팀 프로젝트를 돕는 앱.' },
  'f60bfe06': { summary: '같은 도시, 같은 기간에 여행할 동행을 찾는 앱.' },
  '8de54cf7': { summary: '친구와 통화하며 감정과 말버릇을 분석해 보여 주는 보이스 채팅 앱.' },
  '1c3eec0f': { summary: '세종대 학생끼리 멘토와 멘티를 이어 주는 앱.' },
  '642786bd': { summary: '출석, 공지, 부원 소개를 담은 아롬 공식 앱.' },
  'a919900f': { summary: '취미가 맞는 사람끼리 소모임을 만들고 찾는 서비스.' },
  '163da7a0': { summary: '감정과 생각을 기록하면 AI가 분석해 주는 캐릭터 육성 일기.' },
  '9a7b971c': { summary: '장소마다 지금 얼마나 붐비는지 보여 주는 지도 서비스.' },
  '97bd997d': { summary: '냉장고 속 재료로 만들 수 있는 레시피를 추천하는 앱.' },
  '531aa396': { summary: '서울 핫플을 골라 나만의 데이트 코스를 짜고 나누는 앱.' },
  'cb371e62': { summary: '흩어진 뮤지컬 티켓팅 일정을 모아 알려 주는 서비스.' },
  'f4e0af9c': { summary: '집 근처에서 같이 밥 먹을 친구를 찾는 앱.' },
  '69429a3b': { summary: '데이트 고민이 될 때 소라고동이 대신 정해 주는 앱.' },
  '7961aa73': { summary: '카테고리를 고르면 메뉴 하나를 골라 주는 메뉴 추천 앱.' },
  'e14f466b': { summary: '연인이 함께 쓰는 캘린더와 추억 다이어리.' },
  '212b7ba2': { summary: '아이폰 위젯과 라이브 액티비티로 목적지까지 경로를 바로 보는 앱.' },
  '073217a0': { summary: '인터벌 운동을 애플워치와 연동해 쓰는 앱.' },
  'b0443a85': { summary: '함께 운동할 사람을 찾고 운동장 대관까지 대신해 주는 앱.' },
};
