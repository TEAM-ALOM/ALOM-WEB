// backend/schemas.py 의 Pydantic 모델과 1:1로 대응한다.
export interface MemberInfo {
  name: string;
  role: string;
}

export interface MemberPageData {
  members: MemberInfo[];
}

export const MEMBER_PATH = '/member';
export const MEMBER_TITLE = '아롬인들';
export const MEMBER_EMPTY = '등록된 멤버가 없습니다.';
