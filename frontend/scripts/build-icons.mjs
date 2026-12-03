// 탭 아이콘과 홈 화면 아이콘을 글자 로고에서 만든다. 결과는 src/app/ 에 커밋한다.
//   npm run icons:build
//
// 아이콘은 글자 로고(ALOM)의 O 자리에 있는 궤도와 네 갈래 별이다. 글자 넷을 16px에 넣으면 읽히지 않는다.
// 원본에서 궤도는 M의 왼쪽 다리 밑으로 지나가며 M과 붙어 있어서, M을 네모로 잘라낸 뒤
// 궤도와 별 위의 한 점에서 각각 번져 나가며(flood fill) 그 둘만 골라낸다.
//   favicon.ico    16, 32, 48px (PNG를 담은 ICO)  검정 둥근 네모 + 흰 표식
//   icon.png       192px                          위와 같다
//   apple-icon.png 180px                          검정이 가장자리까지 찬 네모(iOS가 직접 모서리를 깎는다)
import { writeFile } from 'node:fs/promises';
import path from 'node:path';

import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..');
const SOURCE = path.join(ROOT, 'public', 'images', 'alom_logo2_copy.png');
const OUT_DIR = path.join(ROOT, 'src', 'app');

/** 원본(3061x1706)에서 궤도와 별이 들어 있는 네모 */
const CROP = { left: 1250, top: 375, width: 1000, height: 1000 };
/** CROP 안에서 M이 차지하는 자리. 이 안의 픽셀은 버린다. */
const M_BOX = { left: 688, bottom: 740 };
/** CROP 안에서 궤도와 별 위에 있는 점 */
const SEEDS = [
  [100, 250],
  [562, 250],
];
const ALPHA_ON = 128;
const INK = '#edebe6';
const PAPER = '#000000';
/** 표식이 아이콘 한 변에서 차지하는 비율 */
const MARK_FILL = 0.8;
/** 둥근 네모의 모서리 반지름(한 변에 대한 비율) */
const CORNER = 0.22;
/** 표식을 크게 만들어 두고 아이콘 크기로 줄인다. */
const MASTER = 1024;

/** 궤도와 별만 남긴 알파(0 또는 원본 알파)를 CROP 크기로 준다. */
async function extractMark() {
  const { data, info } = await sharp(SOURCE).extract(CROP).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const alphaAt = (i) => data[i * 4 + 3];
  const blocked = (x, y) => x >= M_BOX.left && y < M_BOX.bottom;
  const keep = new Uint8Array(w * h);
  for (const [sx, sy] of SEEDS) {
    const seed = sy * w + sx;
    if (alphaAt(seed) < ALPHA_ON) {
      throw new Error(`시작점 (${sx}, ${sy})이 로고 위에 있지 않다. 원본이 바뀌었으면 SEEDS를 고친다.`);
    }
    const stack = [seed];
    keep[seed] = 1;
    while (stack.length > 0) {
      const p = stack.pop();
      const x = p % w;
      const y = (p - x) / w;
      for (const [nx, ny] of [
        [x - 1, y],
        [x + 1, y],
        [x, y - 1],
        [x, y + 1],
      ]) {
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || blocked(nx, ny)) {
          continue;
        }
        const q = ny * w + nx;
        // 가장자리의 반투명 픽셀까지 담아야 줄였을 때 테두리가 거칠지 않다.
        if (!keep[q] && alphaAt(q) > 0) {
          keep[q] = 1;
          if (alphaAt(q) >= ALPHA_ON) {
            stack.push(q);
          }
        }
      }
    }
  }
  const alpha = Buffer.alloc(w * h);
  let x0 = w;
  let x1 = -1;
  let y0 = h;
  let y1 = -1;
  for (let i = 0; i < w * h; i++) {
    if (!keep[i]) {
      continue;
    }
    alpha[i] = alphaAt(i);
    const x = i % w;
    const y = (i - x) / w;
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  return sharp(alpha, { raw: { width: w, height: h, channels: 1 } })
    .extract({ left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 })
    .png()
    .toBuffer();
}

/** 검정 바탕 가운데에 흰 표식을 놓은 MASTER 크기의 그림. rounded면 모서리를 둥글게 깎는다. */
async function master(mark, rounded) {
  const side = Math.round(MASTER * MARK_FILL);
  const fitted = await sharp(mark).resize({ width: side, height: side, fit: 'contain', background: '#000' }).toBuffer();
  const inked = await sharp({ create: { width: side, height: side, channels: 3, background: INK } })
    .joinChannel(await sharp(fitted).extractChannel(0).toBuffer())
    .png()
    .toBuffer();
  const radius = rounded ? MASTER * CORNER : 0;
  const plate = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${MASTER}" height="${MASTER}"><rect width="${MASTER}" height="${MASTER}" rx="${radius}" fill="${PAPER}"/></svg>`,
  );
  return sharp(plate)
    .composite([{ input: inked, gravity: 'centre' }])
    .png()
    .toBuffer();
}

const sized = (image, size) => sharp(image).resize({ width: size, height: size, kernel: 'lanczos3' }).png().toBuffer();

/** PNG 여러 장을 ICO 하나로 묶는다(Vista 이후의 PNG-in-ICO). */
function ico(images) {
  const header = Buffer.alloc(6 + images.length * 16);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, png }, index) => {
    const at = 6 + index * 16;
    header.writeUInt8(size, at);
    header.writeUInt8(size, at + 1);
    header.writeUInt16LE(1, at + 4);
    header.writeUInt16LE(32, at + 6);
    header.writeUInt32LE(png.length, at + 8);
    header.writeUInt32LE(offset, at + 12);
    offset += png.length;
  });
  return Buffer.concat([header, ...images.map(({ png }) => png)]);
}

const mark = await extractMark();
const rounded = await master(mark, true);
const square = await master(mark, false);

const icoImages = await Promise.all([16, 32, 48].map(async (size) => ({ size, png: await sized(rounded, size) })));
await writeFile(path.join(OUT_DIR, 'favicon.ico'), ico(icoImages));
await writeFile(path.join(OUT_DIR, 'icon.png'), await sized(rounded, 192));
await writeFile(path.join(OUT_DIR, 'apple-icon.png'), await sized(square, 180));
console.log('favicon.ico (16, 32, 48), icon.png (192), apple-icon.png (180) → src/app/');
