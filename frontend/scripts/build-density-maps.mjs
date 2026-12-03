// 점 캔버스가 쓰는 밀도 지도를 원본 이미지에서 만든다. 결과는 public/dots/ 에 커밋한다.
//   npm run dots:build
//
// 지도는 단일 채널(회색조) 8비트 이미지다. 픽셀 값이 클수록 그 자리에 점이 많이 떨어진다.
// 알파가 있는 부분의 경계 상자로 잘라 두므로 런타임은 지도 전체를 형상의 경계 상자로 본다.
// 가중치 식은 승인된 시안(poster-v4)과 같다.
//   로고   : a * (0.035 + lum^1.35)
//   마스코트: a * (0.05 + lum^1.1) + edge * 0.35   (edge: 알파 경계 3px 안쪽)
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT_DIR = path.join(ROOT, 'public', 'dots');
const ALPHA_CUTOFF = 0.1;
const EDGE_REACH = 3;

const logoWeight = (lum, a) => a * (0.035 + Math.pow(lum, 1.35));
const mascotWeight = (lum, a, edge) => a * (0.05 + Math.pow(lum, 1.1)) + edge * 0.35;

const SOURCES = [
  { name: 'logo', file: 'images/alom_logo_wide.png', width: 520, weightOf: logoWeight },
  { name: 'alomi', file: 'images/alomi.png', width: 300, weightOf: mascotWeight },
  { name: 'dalomi', file: 'images/dalomi.png', width: 300, weightOf: mascotWeight },
];

async function buildMap({ file, width, weightOf }) {
  const { data, info } = await sharp(path.join(ROOT, file))
    .resize({ width, kernel: 'lanczos3' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const alphaAt = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : data[(y * w + x) * 4 + 3] / 255);

  const weights = new Float64Array(w * h);
  let max = 0;
  let x0 = w;
  let x1 = -1;
  let y0 = h;
  let y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const a = data[i + 3] / 255;
      if (a <= ALPHA_CUTOFF) {
        continue;
      }
      const lum = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
      const edge =
        Math.min(
          alphaAt(x - EDGE_REACH, y),
          alphaAt(x + EDGE_REACH, y),
          alphaAt(x, y - EDGE_REACH),
          alphaAt(x, y + EDGE_REACH),
        ) < 0.5
          ? 1
          : 0;
      const weight = weightOf(lum, a, edge);
      weights[y * w + x] = weight;
      max = Math.max(max, weight);
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  }
  if (x1 < 0) {
    throw new Error(`${file}: 알파가 있는 픽셀이 없다`);
  }

  const cropW = x1 - x0 + 1;
  const cropH = y1 - y0 + 1;
  const gray = Buffer.alloc(cropW * cropH);
  for (let y = 0; y < cropH; y++) {
    for (let x = 0; x < cropW; x++) {
      gray[y * cropW + x] = Math.round(((weights[(y + y0) * w + (x + x0)] ?? 0) / max) * 255);
    }
  }
  return { gray, width: cropW, height: cropH };
}

async function encodeSmaller({ gray, width, height }) {
  const raw = { raw: { width, height, channels: 1 } };
  const webp = await sharp(gray, raw).webp({ lossless: true, effort: 6 }).toBuffer();
  const png = await sharp(gray, raw).png({ compressionLevel: 9, palette: false }).toBuffer();
  return webp.length <= png.length
    ? { ext: 'webp', bytes: webp, other: png.length }
    : { ext: 'png', bytes: png, other: webp.length };
}

await mkdir(OUT_DIR, { recursive: true });
for (const source of SOURCES) {
  const map = await buildMap(source);
  const { ext, bytes, other } = await encodeSmaller(map);
  await writeFile(path.join(OUT_DIR, `${source.name}.${ext}`), bytes);
  console.log(`${source.name}.${ext}  ${map.width}x${map.height}  ${bytes.length} B (다른 형식 ${other} B)`);
}
