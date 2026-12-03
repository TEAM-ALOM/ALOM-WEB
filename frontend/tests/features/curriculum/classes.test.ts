import { describe, expect, it } from 'vitest';

import { CLASSES, findClass, neighborsOf } from '@/features/curriculum/lib/classes';
import { TRACKS } from '@/features/curriculum/lib/content';
import { REVIEWS } from '@/features/reviews/lib/content';

/** 객체 안의 모든 문자열을 모은다. */
const strings = (value: unknown): string[] => {
  if (typeof value === 'string') {
    return [value];
  }
  if (Array.isArray(value)) {
    return value.flatMap(strings);
  }
  if (value && typeof value === 'object') {
    return Object.values(value).flatMap(strings);
  }
  return [];
};

describe('반 데이터', () => {
  it('반이 11개이고 slug가 겹치지 않으며 영문 소문자와 하이픈뿐이다', () => {
    const slugs = CLASSES.map((info) => info.slug);

    expect(slugs).toHaveLength(11);
    expect(new Set(slugs).size).toBe(11);
    slugs.forEach((slug) => expect(slug).toMatch(/^[a-z]+(-[a-z]+)*$/));
  });

  it('묶음별 개수가 주니어 4, 시니어 개발 4, 시니어 ETC 3이다', () => {
    const count = (group: string) => CLASSES.filter((info) => info.group === group).length;

    expect([count('junior'), count('senior-dev'), count('senior-etc')]).toEqual([4, 4, 3]);
  });

  it('비어 있는 문자열이 없다', () => {
    CLASSES.forEach((info) => {
      strings(info).forEach((text) => expect(text.trim(), `${info.slug}: 빈 문자열`).not.toBe(''));
    });
  });

  it('이모지가 없고 후기 이름은 가려져 있다', () => {
    CLASSES.forEach((info) => {
      strings(info).forEach((text) => expect(text).not.toMatch(/\p{Extended_Pictographic}/u));
      info.reviews.forEach((review) => expect(review.author).toMatch(/O/));
    });
  });

  it('앞뒤 반은 11개 순서대로이고 양 끝에서는 없다', () => {
    expect(neighborsOf('c').prev).toBeNull();
    expect(neighborsOf('c').next?.slug).toBe('advanced-c');
    expect(neighborsOf('project').next).toBeNull();
    expect(neighborsOf('project').prev?.slug).toBe('ai-dl');
    expect(findClass('없는반')).toBeUndefined();
  });

  it('메인의 두 열은 같은 데이터에서 온다(주니어 4, 시니어 7)', () => {
    expect(TRACKS.map((track) => track.courses.length)).toEqual([4, 7]);
    expect(TRACKS.flatMap((track) => track.courses.map((course) => course.slug))).toEqual(
      CLASSES.map((info) => info.slug),
    );
  });

  it('메인 후기는 반 데이터의 후기에서 왔고 key가 겹치지 않는다', () => {
    expect(REVIEWS.length).toBeGreaterThanOrEqual(5);
    expect(new Set(REVIEWS.map((review) => review.key)).size).toBe(REVIEWS.length);
    const all = CLASSES.flatMap((info) => info.reviews.map((review) => review.quote));
    REVIEWS.forEach((review) => expect(all.some((quote) => quote.startsWith(review.quote))).toBe(true));
  });
});
