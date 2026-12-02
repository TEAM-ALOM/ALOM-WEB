import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const FONT_DIR = join(process.cwd(), 'node_modules/pretendard/dist/public/static');
const WORDMARK_PATH = join(process.cwd(), 'public/images/alom_logo2_copy.png');

export const SHARE_FONT = 'Pretendard';

/**
 * 공유 이미지에 넣을 글꼴. 사이트의 가변 글꼴(woff2)은 이미지 생성기가 읽지 못해서
 * 같은 Pretendard의 굵기별 파일(가는 300, 굵은 800)을 쓴다. 빌드할 때만 읽는다.
 */
export async function loadShareFonts() {
  const [light, heavy] = await Promise.all([
    readFile(join(FONT_DIR, 'Pretendard-Light.otf')),
    readFile(join(FONT_DIR, 'Pretendard-ExtraBold.otf')),
  ]);
  return [
    { name: SHARE_FONT, data: light, weight: 300 as const, style: 'normal' as const },
    { name: SHARE_FONT, data: heavy, weight: 800 as const, style: 'normal' as const },
  ];
}

/** 흰색 ALOM 로고(투명 배경)를 <img src>에 넣을 수 있는 data URI로 준다. */
export async function loadWordmark(): Promise<string> {
  return `data:image/png;base64,${await readFile(WORDMARK_PATH, 'base64')}`;
}

/** SVG 문자열을 <img src>에 넣을 수 있는 data URI로 바꾼다. */
export const svgDataUri = (svg: string): string => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
