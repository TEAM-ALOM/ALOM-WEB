import Image from 'next/image';
import Link from 'next/link';
import { ViewTransition } from 'react';

import { TITLE_SHARE } from '@/common/lib/transitions';

import {
  activityGroups,
  ARCHIVE_LEDE,
  ARCHIVE_SECTION_ID,
  archiveHref,
  archiveTotals,
  firstImage,
  formatDate,
  imageCount,
  KIND_LABEL,
  recordsOf,
  recordTitleTransition,
  summaryOf,
} from '../lib/content';
import type { ArchiveEntry } from '../lib/types';
import { ClubList } from './ClubList';

// 사진은 흑백 포스터에 맞춰 흑백으로 깔고, 가리키면 색이 돌아온다.
const PHOTO =
  'object-cover grayscale contrast-[1.15] transition-[filter,scale] duration-500 group-hover:scale-[1.03] group-hover:grayscale-0 group-focus-visible:grayscale-0';
const CARD_TITLE =
  'mt-3 block w-fit text-[15px] leading-snug font-semibold underline decoration-transparent underline-offset-4 group-hover:decoration-ink wide:text-lg';

/**
 * 머리 아래의 소개와 두 묶음으로 가는 링크. 링크 옆에 실린 기록의 수를 작게 곁들인다.
 * 여기 실린 것이 전부가 아니라서 수 뒤에 +를 붙인다(적어도 이만큼).
 */
function Intro() {
  const { activities, projects } = archiveTotals();
  const jumps = [
    { label: KIND_LABEL.activity, count: activities, href: `#${ARCHIVE_SECTION_ID.activity}` },
    { label: KIND_LABEL.project, count: projects, href: `#${ARCHIVE_SECTION_ID.project}` },
  ];
  return (
    <div className="border-b border-rule pb-[6svh]">
      <p className="max-w-[30rem] text-[18px] leading-[1.6] font-medium wide:max-w-none wide:text-[22px]">
        {ARCHIVE_LEDE}
      </p>
      <ul className="mt-[3svh] flex flex-wrap gap-x-8 gap-y-2">
        {jumps.map((jump) => (
          <li key={jump.href}>
            <a
              href={jump.href}
              className="group inline-flex items-baseline gap-2 text-[16px] font-semibold wide:text-[18px]"
            >
              <span className="border-b border-ink pb-0.5">{jump.label}</span>
              <span className="font-latin text-[15px] font-light text-dim tabular-nums wide:text-[17px]">
                {jump.count}+
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** 카드의 기록 이름. 누르면 이 이름이 상세 페이지의 제목으로 이어지며 커진다(커리큘럼의 반 이름과 같은 전환). */
function CardTitle({ entry }: { entry: ArchiveEntry }) {
  return (
    <ViewTransition name={recordTitleTransition(entry.slug)} share={TITLE_SHARE} default="none">
      <span className={CARD_TITLE}>{entry.title}</span>
    </ViewTransition>
  );
}

function ActivityCard({ entry }: { entry: ArchiveEntry }) {
  const cover = firstImage(entry.blocks);
  const summary = summaryOf(entry);
  return (
    <li>
      <Link href={archiveHref(entry.slug)} className="group block -outline-offset-2">
        <span className="relative block aspect-[4/3] overflow-hidden bg-rule">
          {cover && <Image src={cover.src} alt="" fill sizes="(min-width: 900px) 22vw, 45vw" className={PHOTO} />}
        </span>
        <CardTitle entry={entry} />
        <span className="mt-1 block text-[13px] text-dim tabular-nums">
          {entry.date ? `${formatDate(entry.date)} · ` : ''}사진 {imageCount(entry.blocks)}장
        </span>
        {summary && (
          <span className="mt-2 hidden text-[15px] leading-[1.6] text-ink/80 wide:line-clamp-2">{summary}</span>
        )}
      </Link>
    </li>
  );
}

function ProjectCard({ entry }: { entry: ArchiveEntry }) {
  const cover = firstImage(entry.blocks);
  const summary = summaryOf(entry);
  return (
    <li>
      <Link href={archiveHref(entry.slug)} className="group block -outline-offset-2">
        <span className="relative block aspect-square overflow-hidden bg-rule">
          {cover && <Image src={cover.src} alt="" fill sizes="(min-width: 900px) 22vw, 45vw" className={PHOTO} />}
        </span>
        <CardTitle entry={entry} />
        {entry.tags && <span className="mt-1 block text-[13px] text-dim">{entry.tags.join(' · ')}</span>}
        {summary && (
          <span className="mt-2 line-clamp-3 text-[14px] leading-[1.55] text-ink/80 wide:text-[15px]">{summary}</span>
        )}
      </Link>
    </li>
  );
}

/**
 * 큰 묶음의 머리. 페이지 제목(Display)보다 한 단 낮은 중간 크기로 둔다.
 * 페이지 제목과 크기가 비슷하면 제목이 둘처럼 읽혀서 크기만 낮춘다. 위아래에 이미 가는 줄이 있어 줄은 더하지 않는다.
 */
function SectionTitle({ id, children }: { id: string; children: string }) {
  return (
    <h2
      id={id}
      className="font-sans text-[7.5cqw] leading-display-ko font-extrabold tracking-display-ko text-ink wide:text-[2.6cqw]"
    >
      {children}
    </h2>
  );
}

/** 아카이브 목록: 소개와 수, 묶음별 활동 카드, 프로젝트 카드. */
export function ArchiveList() {
  return (
    <div>
      <Intro />

      <section
        id={ARCHIVE_SECTION_ID.activity}
        aria-labelledby="archive-activities"
        className="scroll-mt-[60px] pt-[9svh] wide:scroll-mt-[68px]"
      >
        <SectionTitle id="archive-activities">{KIND_LABEL.activity}</SectionTitle>
        {activityGroups().map(({ group, entries }) => (
          <section
            key={group.id}
            aria-labelledby={`group-${group.id}`}
            className="mt-[6svh] border-t border-rule pt-5 wide:grid wide:grid-cols-[18cqw_minmax(0,1fr)] wide:gap-x-[2.5cqw] wide:pt-7"
          >
            <div className="sticky top-[60px] z-10 -mx-[5cqw] mb-4 bg-paper px-[5cqw] py-2 wide:top-[12svh] wide:mx-0 wide:mb-0 wide:self-start wide:bg-transparent wide:p-0">
              <h3 id={`group-${group.id}`} className="text-lg font-semibold wide:text-[22px]">
                {group.label}
              </h3>
              <p className="mt-2 hidden max-w-[16rem] text-[15px] leading-[1.6] text-dim wide:block">{group.blurb}</p>
            </div>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-7 wide:grid-cols-3 wide:gap-x-[1.6cqw] wide:gap-y-10">
              {entries.map((entry) => (
                <ActivityCard key={entry.slug} entry={entry} />
              ))}
            </ul>
            {group.id === 'together' && <ClubList />}
          </section>
        ))}
      </section>

      <section
        id={ARCHIVE_SECTION_ID.project}
        aria-labelledby="archive-projects"
        className="scroll-mt-[60px] pt-[12svh] wide:scroll-mt-[68px]"
      >
        <SectionTitle id="archive-projects">{KIND_LABEL.project}</SectionTitle>
        <p className="mt-4 max-w-[32rem] text-[15px] leading-[1.6] text-dim wide:text-[17px]">
          데모데이와 팀 프로젝트에서 아롬인들이 직접 기획하고 개발한 서비스예요.
        </p>
        <ul className="mt-[6svh] grid grid-cols-2 gap-x-3 gap-y-8 border-t border-rule pt-7 wide:grid-cols-4 wide:gap-x-[1.6cqw] wide:gap-y-12">
          {recordsOf('project').map((entry) => (
            <ProjectCard key={entry.slug} entry={entry} />
          ))}
        </ul>
      </section>
    </div>
  );
}
