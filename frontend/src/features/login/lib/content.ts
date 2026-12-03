// backend/schemas.py 의 Pydantic 모델과 1:1로 대응한다.
export interface ManagerInfo {
  id: string;
  email: string;
}

export const LOGIN_PATH = '/login';
export const LOGIN_TITLE = '로그인';
export const LOGIN_FALLBACK_ERROR = '로그인에 실패했습니다.';
/** 백엔드 입력 검증(minLength, maxLength)과 같은 범위 */
export const CREDENTIAL_LENGTH = { min: 5, max: 30 } as const;
