'use client';

import Image from 'next/image';
import type { CSSProperties, TouchEvent } from 'react';
import { useRef, useState } from 'react';

import type { Photo } from '../lib/types';

const CLOSE = 'flex size-11 items-center justify-center text-sm font-medium';
// 사진 옆의 화살표. 폰에서는 사진 위에 얹히므로 뒤에 옅은 바탕을 둔다.
// 끝에서는 disabled가 아니라 aria-disabled로 감춘다: disabled가 되면 누르던 버튼에서 초점이 빠져나가
// 방향키가 dialog에 닿지 않는다(키보드로 마지막 사진까지 간 뒤 되돌아갈 수 없었다).
const ARROW =
  'absolute top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-paper/55 text-ink transition-opacity aria-disabled:pointer-events-none aria-disabled:opacity-0 wide:size-14 wide:bg-transparent';
/** 이만큼(px) 옆으로 밀고 떼면 넘긴다. */
const SWIPE_PX = 48;
/** 넘길 사진이 없는 쪽으로 밀 때 손가락을 따라가는 비율 */
const EDGE_PULL = 0.3;

function Chevron({ direction }: { direction: 'prev' | 'next' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`size-6 fill-none stroke-current stroke-[1.5] wide:size-8 ${direction === 'prev' ? '' : 'rotate-180'}`}
    >
      <path d="M15 4 7 12l8 8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * 사진 묶음. 한 장이면 크게 한 장, 여럿이면 엇갈린 줄(폰 2줄, 넓은 화면 4줄)로 놓는다.
 * 누르면 화면 가득 크게 보고, 사진 옆의 화살표, 좌우 화살표 키, 옆으로 밀기로 넘긴다. 네이티브 dialog라 Esc로 닫힌다.
 */
export function PhotoGallery({ photos, title }: { photos: readonly Photo[]; title: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number; sideways: boolean | null } | null>(null);
  const [open, setOpen] = useState(0);
  /** 방금 넘긴 방향. 새 사진이 그쪽에서 들어온다. */
  const [from, setFrom] = useState<1 | -1>(1);
  const current = photos[open];
  const last = photos.length - 1;
  const alt = (photo: Photo, index: number) =>
    photo.caption?.map((part) => part.t).join('') ?? `${title} 사진 ${index + 1}`;

  const show = (index: number) => {
    setOpen(index);
    dialogRef.current?.showModal();
  };
  const step = (delta: 1 | -1) => {
    setFrom(delta);
    setOpen((index) => Math.min(Math.max(index + delta, 0), last));
  };

  /** 미는 동안 사진이 손가락을 따라가게 한다. 상태로 두면 손가락이 움직일 때마다 다시 그리므로 스타일을 직접 옮긴다. */
  const drag = (offset: number, release = false) => {
    const frame = frameRef.current;
    if (frame) {
      frame.style.transition = release ? 'translate 220ms cubic-bezier(0.2, 0.7, 0.2, 1)' : 'none';
      frame.style.translate = `${offset}px 0`;
    }
  };
  const onTouchStart = (event: TouchEvent) => {
    const point = event.touches[0];
    touch.current = event.touches.length === 1 && point ? { x: point.clientX, y: point.clientY, sideways: null } : null;
  };
  const onTouchMove = (event: TouchEvent) => {
    const point = event.touches[0];
    const started = touch.current;
    if (!started || !point) {
      return;
    }
    const dx = point.clientX - started.x;
    const dy = point.clientY - started.y;
    // 처음 움직인 쪽으로 정한다. 위아래로 민 것은 넘기지 않는다.
    started.sideways ??= Math.abs(dx) > 6 || Math.abs(dy) > 6 ? Math.abs(dx) > Math.abs(dy) : null;
    if (started.sideways) {
      const blocked = (dx > 0 && open === 0) || (dx < 0 && open === last);
      drag(blocked ? dx * EDGE_PULL : dx);
    }
  };
  const onTouchEnd = (event: TouchEvent) => {
    const started = touch.current;
    const point = event.changedTouches[0];
    touch.current = null;
    drag(0, true);
    if (!started?.sideways || !point) {
      return;
    }
    const dx = point.clientX - started.x;
    if (Math.abs(dx) >= SWIPE_PX) {
      step(dx < 0 ? 1 : -1);
    }
  };

  const single = photos.length === 1;

  return (
    <>
      <ul className={single ? 'wide:max-w-[62cqw]' : 'columns-2 gap-2 wide:columns-4 wide:gap-3'}>
        {photos.map((photo, index) => (
          <li key={photo.src} className={single ? '' : 'mb-2 break-inside-avoid wide:mb-3'}>
            <button
              type="button"
              onClick={() => show(index)}
              aria-label={`${alt(photo, index)} 크게 보기`}
              className="group block w-full cursor-zoom-in overflow-hidden bg-rule"
            >
              <Image
                src={photo.src}
                alt=""
                width={photo.width}
                height={photo.height}
                sizes={single ? '(min-width: 900px) 62vw, 90vw' : '(min-width: 900px) 24vw, 45vw'}
                className="h-auto w-full transition-[scale] duration-500 group-hover:scale-[1.02]"
              />
            </button>
          </li>
        ))}
      </ul>
      <dialog
        ref={dialogRef}
        aria-label={`${title} 사진`}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') {
            step(1);
          } else if (event.key === 'ArrowLeft') {
            step(-1);
          }
        }}
        onClick={(event) => {
          // 사진 바깥(바탕)을 누르면 닫는다.
          if (event.target === event.currentTarget) {
            dialogRef.current?.close();
          }
        }}
        className="backdrop:bg-black/60 fixed inset-0 m-0 h-svh max-h-none w-svw max-w-none bg-paper p-0 text-ink open:flex open:flex-col"
      >
        <div className="flex items-center justify-between px-[5vw] pt-3">
          <span className="text-sm text-dim tabular-nums" aria-live="polite">
            {open + 1} / {photos.length}
          </span>
          <button type="button" onClick={() => dialogRef.current?.close()} className={CLOSE}>
            닫기
          </button>
        </div>
        {current && (
          <figure
            className="relative flex min-h-0 flex-1 touch-pan-y flex-col items-center justify-center overflow-hidden px-[5vw] pt-3 pb-[max(20px,env(safe-area-inset-bottom))] wide:px-[84px]"
            onTouchStart={single ? undefined : onTouchStart}
            onTouchMove={single ? undefined : onTouchMove}
            onTouchEnd={single ? undefined : onTouchEnd}
            onTouchCancel={single ? undefined : onTouchEnd}
            onClick={(event) => {
              if (event.target === event.currentTarget || event.target === frameRef.current) {
                dialogRef.current?.close();
              }
            }}
          >
            {!single && (
              <button
                type="button"
                aria-label="이전 사진"
                onClick={() => step(-1)}
                aria-disabled={open === 0}
                className={`${ARROW} left-2 wide:left-3`}
              >
                <Chevron direction="prev" />
              </button>
            )}
            <div ref={frameRef} className="flex min-h-0 w-full flex-1 items-center justify-center">
              <Image
                key={current.src}
                src={current.src}
                alt={alt(current, open)}
                width={current.width}
                height={current.height}
                sizes="100vw"
                style={{ '--photo-from': `${from * 28}px` } as CSSProperties}
                className="max-h-full w-auto object-contain motion-safe:animate-[photo-in_260ms_cubic-bezier(0.2,0.7,0.2,1)]"
              />
            </div>
            {!single && (
              <button
                type="button"
                aria-label="다음 사진"
                onClick={() => step(1)}
                aria-disabled={open === last}
                className={`${ARROW} right-2 wide:right-3`}
              >
                <Chevron direction="next" />
              </button>
            )}
          </figure>
        )}
      </dialog>
    </>
  );
}
