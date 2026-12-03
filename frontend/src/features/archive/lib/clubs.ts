// 아롬 소모임. 아롬 노션의 2025 "아롬 소모임 DATABASE"와 2026 "소모임" 데이터베이스를 합쳐 2026-12-03에 옮겼다.
// 이름과 하는 일은 노션의 모임 설명을 그대로 줄였고, 연도는 그 해 데이터베이스에 올라 있던 것만 적었다.
// 소모임장·참여자 이름과 카톡방 주소는 옮기지 않는다.

export interface Club {
  name: string;
  /** 무엇을 하는 모임인지 한두 낱말 */
  what: string;
  years: readonly number[];
}

export const CLUBS_TITLE = '소모임';
export const CLUBS_LEDE = '관심사가 맞는 아롬인끼리 따로 모여요. 운동부터 뜨개질까지.';

/** 운동, 문화, 공부 순 */
export const CLUBS: readonly Club[] = [
  { name: '아로밍', what: '클라이밍', years: [2025, 2026] },
  { name: 'NET워크', what: '배드민턴, 테니스', years: [2025, 2026] },
  { name: '아롬 fc', what: '풋살과 축구', years: [2025] },
  { name: '아롬덩크', what: '농구', years: [2025] },
  { name: '야발롬', what: '야구 직관', years: [2025, 2026] },
  { name: '귤락', what: '음악, 밴드', years: [2025, 2026] },
  { name: '아로므파티', what: '게임 내전과 미니 대회', years: [2026] },
  { name: '뮤롬들', what: '뮤지컬', years: [2025] },
  { name: '아로롱세카이', what: '일본 문화 탐구', years: [2025] },
  { name: '한올', what: '뜨개질 같은 바늘 취미', years: [2025] },
  { name: '아롬의 서재', what: '독서', years: [2025] },
  { name: '아롬답다', what: '보드게임', years: [2025] },
  { name: 'Job아롬', what: '취업 스터디', years: [2025] },
  { name: '금융공학 스터디', what: '금융공학 공부', years: [2025] },
];
