import type { DensityMapName } from '../lib/config';
import { DENSITY_MAP_URLS } from '../lib/config';
import type { DensityMap } from '../lib/density';

async function loadOne(name: DensityMapName): Promise<DensityMap> {
  const url = DENSITY_MAP_URLS[name];
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`${url}: HTTP ${response.status}`);
  }
  const bitmap = await createImageBitmap(await response.blob(), { colorSpaceConversion: 'none' });
  try {
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) {
      throw new Error('2D 캔버스를 만들지 못했다');
    }
    context.drawImage(bitmap, 0, 0);
    const rgba = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
    // 단일 채널 지도라 R 채널만 읽는다.
    const data = new Uint8Array(bitmap.width * bitmap.height);
    for (let i = 0; i < data.length; i++) {
      data[i] = rgba[i * 4] ?? 0;
    }
    return { width: bitmap.width, height: bitmap.height, data };
  } finally {
    bitmap.close();
  }
}

/** 밀도 지도 셋을 불러온다. 하나라도 실패하면 어느 파일인지 담아 던진다. */
export async function loadDensityMaps(): Promise<Record<DensityMapName, DensityMap>> {
  const names = Object.keys(DENSITY_MAP_URLS) as DensityMapName[];
  const maps = await Promise.all(names.map(loadOne));
  return Object.fromEntries(names.map((name, i) => [name, maps[i]])) as Record<DensityMapName, DensityMap>;
}
