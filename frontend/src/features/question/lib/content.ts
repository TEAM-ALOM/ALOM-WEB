// backend/schemas.py 의 Pydantic 모델과 1:1로 대응한다.
export interface FaqItem {
  question: string;
  answer: string;
}

export interface QuestionPageData {
  faqs: FaqItem[];
}

export const QUESTION_PATH = '/question';
export const QUESTION_TITLE = '자주 묻는 질문';
export const QUESTION_EMPTY = '등록된 질문이 없습니다.';
