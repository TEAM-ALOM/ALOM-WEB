// backend/schemas.py 의 Pydantic 모델과 1:1로 대응한다.
export interface ArchiveItem {
  title: string;
  url: string;
}

export interface ArchivePageData {
  items: ArchiveItem[];
}

export const ARCHIVE_PATH = '/archive';
export const ARCHIVE_TITLE = '아카이브';
export const ARCHIVE_EMPTY = '등록된 아카이브가 없습니다.';
