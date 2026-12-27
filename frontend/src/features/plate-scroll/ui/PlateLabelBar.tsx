'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

import { onPageScroll } from '@/common/lib/scroller';
import { PLATE_SELECTOR } from '@/common/lib/site';

interface LabelState {
  /** 판들이 가진 이름표(겹치는 것은 하나로) */
  labels: readonly string[];
  /** 지금 화면 가운데에 있는 판의 이름표. 없으면 빈 문자열. */
  current: string;
}

/**
 * 워드마크 옆의 작은 이름표. 판과 함께 스크롤되지 않고 늘 같은 자리에 있으며,
 * 화면 가운데를 차지한 판이 바뀌면 앞의 이름이 흐려진 뒤 새 이름이 떠오른다.
 * 이름은 각 판의 data-plate-label에서 읽는다. 이름표가 없는 판(마지막 판)에서는 비운다. 첫 화면의 이름표는 학교와 동아리 구분(세종대학교 중앙학술동아리)이다.
 * main이 container라 그 안의 fixed는 화면 기준이 아니다. 그래서 body 바로 아래로 옮겨 그린다.
 */
export function PlateLabelBar() {
  const [state, setState] = useState<LabelState | null>(null);

  useEffect(() => {
    const plates = Array.from(document.querySelectorAll<HTMLElement>(PLATE_SELECTOR));
    const labels = [...new Set(plates.map((plate) => plate.dataset.plateLabel ?? '').filter(Boolean))];
    let frame = 0;
    const read = () => {
      frame = 0;
      const middle = window.innerHeight / 2;
      const plate = plates.find((candidate) => {
        const rect = candidate.getBoundingClientRect();
        return rect.top <= middle && rect.bottom > middle;
      });
      const current = plate?.dataset.plateLabel ?? '';
      setState((previous) => (previous?.current === current ? previous : { labels, current }));
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(read);
    };
    schedule();
    const offScroll = onPageScroll(schedule);
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      offScroll();
      window.removeEventListener('resize', schedule);
    };
  }, []);

  if (!state) {
    return null;
  }
  // 워드마크의 바로 오른쪽(워드마크 폭 + 틈). 구역 제목은 판 안에 따로 있으므로(PlateLabel) 여기는 꾸밈이다.
  return createPortal(
    <p
      aria-hidden="true"
      data-plate-label-bar=""
      className="pointer-events-none fixed top-[18px] left-[calc(5vw_+_76px)] z-30 text-sm font-medium text-dim wide:top-[22px] wide:left-[calc(2.5vw_+_94px)] wide:text-base"
    >
      {state.labels.map((label) => (
        <span
          key={label}
          data-current={label === state.current}
          className="absolute top-0 left-0 quiet-sky whitespace-nowrap opacity-0 transition-opacity duration-200 data-[current=true]:opacity-100 data-[current=true]:delay-200 data-[current=true]:duration-300 motion-reduce:transition-none"
        >
          {label}
        </span>
      ))}
    </p>,
    document.body,
  );
}
