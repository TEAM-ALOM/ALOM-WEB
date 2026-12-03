import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  activityGroups,
  firstImage,
  firstParagraph,
  imageCount,
  neighborsOf,
  photosOf,
  summaryOf,
} from '@/features/archive/lib/content';
import { ACTIVITY_GROUPS, NOTES } from '@/features/archive/lib/notes';
import { RECORDS } from '@/features/archive/lib/records';
import type { Block } from '@/features/archive/lib/types';
import { segmentsOf } from '@/features/archive/ui/RecordBody';

describe('옮겨 온 기록', () => {
  it('slug가 겹치지 않고 주소에 쓸 수 있는 글자다', () => {
    const slugs = RECORDS.map((entry) => entry.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    slugs.forEach((slug) => expect(slug).toMatch(/^[0-9a-f]{8}$/));
  });

  it('본문의 사진 파일이 모두 public에 있다', () => {
    const all = RECORDS.flatMap((entry) => photosOf(entry.blocks).map((photo) => photo.src));
    expect(all).toHaveLength(198);
    all.forEach((src) => expect(existsSync(join(process.cwd(), 'public', src)), src).toBe(true));
  });

  it('노션 주소, 전화번호, 개인 인스타그램 계정이 들어 있지 않다', () => {
    const text = JSON.stringify(RECORDS) + JSON.stringify(NOTES);
    expect(text).not.toMatch(/notion\.(so|site)/);
    expect(text).not.toMatch(/01[016789][-. ]?\d{3,4}[-. ]?\d{4}/);
    expect(text).not.toMatch(/@[a-z0-9_.]{3,}/i);
  });

  it('모든 기록에 소개가 있고, 활동은 모두 묶음에 들어간다', () => {
    RECORDS.forEach((entry) => expect(summaryOf(entry), entry.title).toBeTruthy());
    Object.keys(NOTES).forEach((slug) =>
      expect(
        RECORDS.some((entry) => entry.slug === slug),
        slug,
      ).toBe(true),
    );
    const grouped = activityGroups().flatMap(({ entries }) => entries);
    expect(grouped).toHaveLength(22);
    expect(activityGroups().map(({ group }) => group.id)).toEqual(ACTIVITY_GROUPS.map(({ id }) => id));
  });

  it('활동의 앞뒤는 목록에 보이는 순서를 따른다', () => {
    const order = activityGroups().flatMap(({ entries }) => entries);
    const [first, second] = order;
    if (!first || !second) throw new Error('활동이 없다');
    expect(neighborsOf(first.slug)).toEqual({ prev: null, next: second });
    expect(neighborsOf('없는기록')).toEqual({ prev: null, next: null });
  });

  it('도우미는 첫 사진, 사진 수, 첫 문장을 찾고, 본문은 이어진 사진을 한 묶음으로 모은다', () => {
    const blocks: Block[] = [
      { type: 'heading', level: 2, text: [{ t: '제목' }] },
      {
        type: 'columns',
        columns: [
          [{ type: 'image', src: '/a.webp', width: 10, height: 10 }],
          [{ type: 'image', src: '/b.webp', width: 10, height: 10 }],
        ],
      },
      { type: 'image', src: '/c.webp', width: 10, height: 10 },
      { type: 'paragraph', text: [{ t: '첫  문장' }] },
      { type: 'image', src: '/d.webp', width: 10, height: 10 },
    ];
    expect(firstImage(blocks)?.src).toBe('/a.webp');
    expect(imageCount(blocks)).toBe(4);
    expect(firstParagraph(blocks)).toBe('첫 문장');
    expect(
      segmentsOf(blocks).map((segment) =>
        segment.kind === 'photos' ? segment.photos.map((photo) => photo.src).join(',') : segment.block.type,
      ),
    ).toEqual(['heading', '/a.webp,/b.webp,/c.webp', 'paragraph', '/d.webp']);
  });
});
