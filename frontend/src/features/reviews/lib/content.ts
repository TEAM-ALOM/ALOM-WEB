import { CLASSES } from '@/features/curriculum/lib/classes';

interface Review {
  /** 목록에서 겹치지 않는 값: 반 slug와 가린 이름 */
  key: string;
  quote: string;
  /** 노션에 가려진 그대로의 이름. 예: 최O석 */
  author: string;
  department: string;
  /** 수강한 반 이름 */
  course: string;
}

export const REVIEWS_ID = 'reviews';
export const REVIEWS_TITLE = '아롬 부원들의 이야기';
/** 후기 하나를 보여 주는 시간(ms). 지나면 다음 후기로 저절로 넘어간다. 다 읽기보다 훑어보는 빠르기다. 더 읽으려면 이름 줄에 마우스를 올려 멈춘다. */
export const REVIEW_INTERVAL_MS = 3000;

/**
 * 한 화면에 읽히도록 후기의 앞쪽 몇 문장만 쓴다(뜻을 바꾸지 않게 문장 단위로 자른다).
 * 후기 원문은 반 데이터(classes.ts)에 있고, 여기서는 어느 후기를 몇 문장 쓸지만 정한다.
 */
const PICKS: readonly { slug: string; author: string; sentences: number }[] = [
  { slug: 'react', author: '지O구', sentences: 2 },
  { slug: 'spring', author: '김O균', sentences: 1 },
  { slug: 'python', author: '정O호', sentences: 1 },
  { slug: 'spring', author: '홍O기', sentences: 2 },
  { slug: 'java', author: '강O윤', sentences: 2 },
];

const firstSentences = (text: string, count: number): string =>
  text
    .split(/(?<=[.!?])\s+/)
    .slice(0, count)
    .join(' ');

export const REVIEWS: readonly Review[] = PICKS.flatMap(({ slug, author, sentences }) => {
  const info = CLASSES.find((item) => item.slug === slug);
  const review = info?.reviews.find((item) => item.author === author);
  if (!info || !review) {
    return [];
  }
  return [
    {
      key: `${slug}-${author}`,
      quote: firstSentences(review.quote, sentences),
      author: review.author,
      department: review.department,
      course: info.name,
    },
  ];
});
