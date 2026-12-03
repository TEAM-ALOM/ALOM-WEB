import type { ActivityGroup, ActivityGroupInfo } from './notes';
import { ACTIVITY_GROUPS, NOTES } from './notes';
import { RECORDS } from './records';
import type { ArchiveEntry, ArchiveKind, Block, Photo } from './types';

export const ARCHIVE_TITLE = '아카이브';
export const ARCHIVE_LEDE = '아롬이 지나온 활동과 직접 만든 프로젝트를 모았어요.';

/** 목록 페이지에서 두 묶음의 앵커 id. 홈의 "모두 보기"가 이리로 온다. */
export const ARCHIVE_SECTION_ID: Record<ArchiveKind, string> = {
  activity: 'activities',
  project: 'projects',
};

export const KIND_LABEL: Record<ArchiveKind, string> = {
  activity: '지난 활동',
  project: '아롬 프로젝트',
};

/** 목록의 기록 이름과 상세 페이지 제목을 잇는 전환 이름 */
export const recordTitleTransition = (slug: string): string => `record-title-${slug}`;

export const archiveHref = (slug: string): string => `/archive/${slug}`;

export const findRecord = (slug: string): ArchiveEntry | undefined => RECORDS.find((entry) => entry.slug === slug);

export const recordsOf = (kind: ArchiveKind): readonly ArchiveEntry[] => RECORDS.filter((entry) => entry.kind === kind);

/** 활동을 묶음 순서대로 나눈다. 묶음이 없는 활동은 맨 뒤 묶음으로 간다. */
export function activityGroups(): { group: ActivityGroupInfo; entries: ArchiveEntry[] }[] {
  const last = ACTIVITY_GROUPS.at(-1)?.id;
  return ACTIVITY_GROUPS.map((group) => ({
    group,
    entries: recordsOf('activity').filter((entry) => (NOTES[entry.slug]?.group ?? last) === group.id),
  })).filter(({ entries }) => entries.length > 0);
}

export const groupOf = (slug: string): ActivityGroup | undefined => NOTES[slug]?.group;

export const groupLabel = (id: ActivityGroup): string => ACTIVITY_GROUPS.find((group) => group.id === id)?.label ?? '';

/** 같은 묶음 안에서 앞뒤 기록. 활동은 목록에 보이는 순서(묶음 순)를 따른다. */
export function neighborsOf(slug: string): { prev: ArchiveEntry | null; next: ArchiveEntry | null } {
  const entry = findRecord(slug);
  if (!entry) {
    return { prev: null, next: null };
  }
  const list = entry.kind === 'activity' ? activityGroups().flatMap(({ entries }) => entries) : recordsOf('project');
  const index = list.indexOf(entry);
  return { prev: list[index - 1] ?? null, next: list[index + 1] ?? null };
}

export const formatDate = (date: string): string => date.replaceAll('-', '. ');

/** 기록에 든 사진을 나온 순서대로 모두 */
export const photosOf = (blocks: readonly Block[]): Photo[] =>
  blocks.flatMap((block) =>
    block.type === 'image' ? [block] : block.type === 'columns' ? block.columns.flatMap(photosOf) : [],
  );

export const firstImage = (blocks: readonly Block[]): Photo | undefined => photosOf(blocks)[0];

export const imageCount = (blocks: readonly Block[]): number => photosOf(blocks).length;

/** 처음 나오는 글 한 줄 */
export function firstParagraph(blocks: readonly Block[]): string | undefined {
  for (const block of blocks) {
    if (block.type === 'paragraph') {
      return block.text
        .map((part) => part.t)
        .join('')
        .replace(/\s+/g, ' ')
        .slice(0, 120);
    }
    if (block.type === 'columns') {
      const found = block.columns.map(firstParagraph).find(Boolean);
      if (found) {
        return found;
      }
    }
  }
  return undefined;
}

/** 카드와 머리, 공유 미리보기에 쓰는 소개. 덧붙인 소개가 없으면 본문 첫 줄. */
export const summaryOf = (entry: ArchiveEntry): string | undefined =>
  NOTES[entry.slug]?.summary ?? firstParagraph(entry.blocks);

/** 목록 머리의 링크 옆에 곁들이는 수. 실린 기록만 센 것이라 화면에서는 뒤에 +를 붙인다. */
export const archiveTotals = () => ({
  activities: recordsOf('activity').length,
  projects: recordsOf('project').length,
});
