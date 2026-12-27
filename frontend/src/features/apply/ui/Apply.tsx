import { PLATE_INKS } from '@/common/lib/ink';
import type { Recruit } from '@/common/lib/recruit';
import { APPLY_ID, isRecruiting, RECRUIT } from '@/common/lib/recruit';
import { Display } from '@/common/ui/Display';
import { PlateLabel } from '@/common/ui/PlateLabel';

const TITLE = '지원 안내';
const BUTTON = 'inline-block bg-accent px-5 py-3 text-[15px] font-semibold text-paper wide:text-base';
const LINK = 'underline decoration-dim underline-offset-4';

/** 지원 판. 모집 중이면 지원 버튼을, 아니면 다음 모집을 어디서 알리는지를 보여 준다. */
export function Apply({ recruit = RECRUIT }: { recruit?: Recruit }) {
  const recruiting = isRecruiting(recruit);
  const [first] = recruit.contacts;

  return (
    <section
      id={APPLY_ID}
      data-plate="apply"
      data-ink={PLATE_INKS.apply}
      data-plate-label={TITLE}
      className="relative min-h-screen-now snap-start snap-always overflow-hidden"
    >
      <PlateLabel>{TITLE}</PlateLabel>
      <p
        aria-hidden="true"
        className="print-wipe absolute top-[9svh] left-[4.5cqw] [--print-from:0.3] [--print-to:0.5] wide:top-[11svh] wide:left-[2.2cqw]"
      >
        {/* inline으로 두면 줄 간격이 다른 망점 그림자가 글자와 어긋나 위로 뜬다. */}
        <Display className="inline-block text-act wide:text-act-wide">
          <b className="font-extrabold">{recruit.generation}</b>
        </Display>
        <Display korean className="inline-block text-[13cqw] wide:text-[7cqw]">
          기
        </Display>
      </p>
      <div className="print-fade absolute top-[calc(9svh_+_var(--text-act)_+_22px)] right-[5cqw] left-[5cqw] [--print-from:0.5] [--print-to:0.72] wide:top-auto wide:right-auto wide:bottom-[8svh] wide:left-[2.5cqw] wide:w-[34em]">
        <p className="w-fit quiet-sky text-[19px] leading-[1.4] font-semibold wide:text-2xl">
          {recruiting ? `아롬 ${recruit.generation}기를 모집하고 있어요.` : '지금은 모집 기간이 아니에요.'}
        </p>
        <dl className="mt-5 grid grid-cols-[5.5em_1fr] gap-y-2 quiet-sky text-[15px] leading-[1.6] wide:text-[17px]">
          <dt className="text-dim">모집 기간</dt>
          <dd>{recruit.period ?? `${recruit.generation}기 일정은 정해지면 알려 드려요.`}</dd>
          <dt className="text-dim">지원 대상</dt>
          {/* 가운뎃점 앞에서는 줄을 바꾸지 않는다(U+2060). 그러지 않으면 다음 줄이 점으로 시작한다. */}
          <dd>{recruit.target.replaceAll('·', '\u2060·')}</dd>
          <dt className="text-dim">문의</dt>
          <dd>
            <ul className="flex flex-wrap gap-x-4">
              {recruit.contacts.map((contact) => (
                <li key={contact.label}>
                  {contact.label}{' '}
                  <a href={contact.href} target="_blank" rel="noreferrer" className={LINK}>
                    {contact.text}
                  </a>
                </li>
              ))}
            </ul>
          </dd>
        </dl>
        <p className="mt-7">
          {recruiting && recruit.formUrl ? (
            <a href={recruit.formUrl} target="_blank" rel="noreferrer" className={BUTTON}>
              지원하기
            </a>
          ) : (
            first && (
              <a href={first.href} target="_blank" rel="noreferrer" className={BUTTON}>
                {first.label}에서 모집 소식 받기
              </a>
            )
          )}
        </p>
      </div>
    </section>
  );
}
