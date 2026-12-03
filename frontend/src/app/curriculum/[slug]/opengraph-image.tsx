import { ImageResponse } from 'next/og';

import { RECRUIT } from '@/common/lib/recruit';
import { SITE } from '@/common/lib/site';
import { CLASSES, findClass, GROUP_LABEL } from '@/features/curriculum/lib/classes';
import { EMBLEM_SEED, isEmblemName } from '@/features/dot-field/lib/config';
import { buildEmblem } from '@/features/dot-field/lib/emblems';
import { loadShareFonts, loadWordmark, SHARE_FONT, svgDataUri } from '@/features/share-image/lib/assets';
import { dotsSvg, placePoints, scatterPoints, SHARE_COLORS, SHARE_SIZE } from '@/features/share-image/lib/dots';

export const alt = `${SITE.name} 커리큘럼`;
export const size = SHARE_SIZE;
export const contentType = 'image/png';

const STAR_COUNT = 220;
const STAR_SEED = 211;
const EMBLEM_POINTS = 3200;
/** 점 그림이 놓이는 자리: 오른쪽 가운데 */
const EMBLEM = { cx: 900, cy: 315, scale: 440 } as const;
const HANGUL = /[가-힣]/;

// 이름이 길수록 작게 쓴다. 왼쪽 절반(약 640px)을 넘지 않게 한다.
const nameSize = (name: string): number => (name.length <= 6 ? 148 : name.length <= 12 ? 92 : 64);

export function generateStaticParams() {
  return CLASSES.map(({ slug }) => ({ slug }));
}

/** 반 상세 페이지를 공유할 때 뜨는 그림. 반 이름과 그 반의 점 그림을 함께 싣는다. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const info = findClass(slug);
  const name = info?.name ?? SITE.name;
  const [fonts, wordmark] = await Promise.all([loadShareFonts(), loadWordmark()]);
  const points = [
    ...scatterPoints(STAR_COUNT, size.width, size.height, STAR_SEED),
    ...(isEmblemName(slug)
      ? placePoints(buildEmblem(slug, EMBLEM_POINTS, EMBLEM_SEED), EMBLEM.cx, EMBLEM.cy, EMBLEM.scale)
      : []),
  ];
  const dots = svgDataUri(dotsSvg(points, size.width, size.height, 2.6));

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        position: 'relative',
        background: SHARE_COLORS.paper,
        color: SHARE_COLORS.ink,
        fontFamily: SHARE_FONT,
      }}
    >
      <img
        src={dots}
        alt=""
        width={size.width}
        height={size.height}
        style={{ position: 'absolute', top: 0, left: 0 }}
      />
      <img src={wordmark} alt="" width={180} height={100} style={{ position: 'absolute', top: 28, left: 40 }} />
      <div
        style={{
          position: 'absolute',
          left: 56,
          bottom: 60,
          width: 640,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div style={{ display: 'flex', fontSize: 30, fontWeight: 300, color: SHARE_COLORS.dim }}>
          {`${RECRUIT.generation}기 ${info ? GROUP_LABEL[info.group] : '커리큘럼'}`}
        </div>
        <div
          style={{
            display: 'flex',
            marginTop: 14,
            fontSize: nameSize(name),
            lineHeight: 1.08,
            fontWeight: HANGUL.test(name) ? 800 : 300,
            letterSpacing: HANGUL.test(name) ? -2 : -5,
          }}
        >
          {name}
        </div>
      </div>
    </div>,
    { ...size, fonts },
  );
}
