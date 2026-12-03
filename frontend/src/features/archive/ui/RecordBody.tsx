import { Fragment } from 'react';

import type { Block, Inline, Photo } from '../lib/types';
import { PhotoGallery } from './PhotoGallery';

// 글은 한 줄이 40자 안팎이 되게 좁히고, 사진만 넓게 쓴다.
const BODY = 'max-w-[42rem] text-[17px] leading-[1.75] wide:text-[18px]';

type Text = Exclude<Block, Photo | { type: 'columns' }>;
type Segment = { kind: 'text'; block: Text } | { kind: 'photos'; photos: Photo[] };

/**
 * 노션의 나란히 놓기는 풀고, 이어진 사진들은 한 묶음으로 모은다.
 * 노션에서는 사진을 한 장씩 세로로 쌓거나 칸을 나눠 붙여 둔 페이지가 많아, 그대로 그리면 사진만 한참 이어진다.
 */
export function segmentsOf(blocks: readonly Block[]): Segment[] {
  const out: Segment[] = [];
  const push = (block: Block) => {
    if (block.type === 'columns') {
      block.columns.forEach((column) => column.forEach(push));
      return;
    }
    if (block.type === 'image') {
      const last = out.at(-1);
      if (last?.kind === 'photos') {
        last.photos.push(block);
      } else {
        out.push({ kind: 'photos', photos: [block] });
      }
      return;
    }
    out.push({ kind: 'text', block });
  };
  blocks.forEach(push);
  return out;
}

function Text({ parts }: { parts: readonly Inline[] }) {
  return parts.map((part, index) => {
    // 노션에서 한 칸 안에 줄을 바꿔 쓴 글이 있어 줄바꿈을 살린다.
    const content = part.t.split('\n').map((line, i) => (
      <Fragment key={i}>
        {i > 0 && <br />}
        {line}
      </Fragment>
    ));
    const styled = part.b ? <b className="font-semibold">{content}</b> : content;
    return part.href ? (
      <a
        key={index}
        href={part.href}
        target="_blank"
        rel="noopener noreferrer"
        className="underline decoration-dim underline-offset-4 hover:decoration-ink"
      >
        {styled}
        <span className="sr-only">(새 탭)</span>
      </a>
    ) : (
      <Fragment key={index}>{styled}</Fragment>
    );
  });
}

function TextBlock({ block }: { block: Text }) {
  switch (block.type) {
    case 'heading':
      return block.level === 2 ? (
        <h2 className="max-w-[42rem] pt-6 text-[22px] leading-[1.4] font-semibold wide:text-[26px]">
          <Text parts={block.text} />
        </h2>
      ) : (
        <h3 className="max-w-[42rem] pt-3 text-lg font-semibold">
          <Text parts={block.text} />
        </h3>
      );
    case 'paragraph':
      return (
        <p className={BODY}>
          <Text parts={block.text} />
        </p>
      );
    case 'list': {
      const List = block.ordered ? 'ol' : 'ul';
      return (
        <List className={`${BODY} ${block.ordered ? 'list-decimal' : 'list-disc'} space-y-1.5 pl-5`}>
          {block.items.map((item, i) => (
            <li key={i}>
              <Text parts={item} />
            </li>
          ))}
        </List>
      );
    }
  }
}

/** 노션에서 옮겨 온 본문 */
export function RecordBody({ blocks, title }: { blocks: readonly Block[]; title: string }) {
  return (
    <div className="space-y-5">
      {segmentsOf(blocks).map((segment, index) =>
        segment.kind === 'text' ? (
          <TextBlock key={index} block={segment.block} />
        ) : (
          <div key={index} className="py-3">
            <PhotoGallery photos={segment.photos} title={title} />
          </div>
        ),
      )}
    </div>
  );
}
