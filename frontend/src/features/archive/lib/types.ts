/** 글 한 조각. 굵게나 링크가 붙을 수 있다. */
export interface Inline {
  t: string;
  href?: string;
  b?: boolean;
}

export interface Photo {
  type: 'image';
  src: string;
  width: number;
  height: number;
  caption?: readonly Inline[];
}

export type Block =
  | { type: 'heading'; level: 2 | 3; text: readonly Inline[] }
  | { type: 'paragraph'; text: readonly Inline[] }
  | { type: 'list'; ordered: boolean; items: readonly (readonly Inline[])[] }
  | Photo
  /** 노션에서 나란히 놓았던 묶음. 넓은 화면에서만 나란히 두고, 폰에서는 위아래로 쌓는다. */
  | { type: 'columns'; columns: readonly (readonly Block[])[] };

export type ArchiveKind = 'activity' | 'project';

export interface ArchiveEntry {
  /** 주소에 쓰는 이름. 노션 페이지 id의 끝 8자리다. */
  slug: string;
  kind: ArchiveKind;
  title: string;
  /** 노션에 날짜가 적혀 있던 활동만 있다. YYYY-MM-DD */
  date?: string;
  /** 프로젝트에 쓴 기술 */
  tags?: readonly string[];
  blocks: readonly Block[];
}
