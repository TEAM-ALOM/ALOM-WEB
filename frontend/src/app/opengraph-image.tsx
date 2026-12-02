import { ImageResponse } from 'next/og';

import { SITE } from '@/common/lib/site';
import { loadShareFonts, loadWordmark, SHARE_FONT, svgDataUri } from '@/features/share-image/lib/assets';
import { dotsSvg, scatterPoints, SHARE_COLORS, SHARE_SIZE } from '@/features/share-image/lib/dots';

export const alt = SITE.title;
export const size = SHARE_SIZE;
export const contentType = 'image/png';

const STAR_COUNT = 300;
const STAR_SEED = 211;
/** 글자 로고가 놓이는 자리: 가운데에서 조금 위. 원본 그림의 비율(3061:1706)을 따른다. */
const WORDMARK = { left: 220, top: 70, width: 760, height: 424 } as const;

/** 링크를 공유할 때 뜨는 그림. 별이 흩어진 검정 바탕 가운데에 글자 로고를 크게 두고 아래에 한 줄 소개를 쓴다. */
export default async function Image() {
  const [fonts, wordmark] = await Promise.all([loadShareFonts(), loadWordmark()]);
  const stars = svgDataUri(
    dotsSvg(scatterPoints(STAR_COUNT, size.width, size.height, STAR_SEED), size.width, size.height, 2.4),
  );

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
        src={stars}
        alt=""
        width={size.width}
        height={size.height}
        style={{ position: 'absolute', top: 0, left: 0 }}
      />
      <img
        src={wordmark}
        alt=""
        width={WORDMARK.width}
        height={WORDMARK.height}
        style={{ position: 'absolute', top: WORDMARK.top, left: WORDMARK.left }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: 84,
          left: 0,
          width: size.width,
          display: 'flex',
          justifyContent: 'center',
          fontSize: 34,
          fontWeight: 300,
        }}
      >
        {SITE.slogan}
      </div>
    </div>,
    { ...size, fonts },
  );
}
