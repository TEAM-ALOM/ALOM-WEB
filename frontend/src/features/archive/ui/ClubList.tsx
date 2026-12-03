import { CLUBS, CLUBS_LEDE, CLUBS_TITLE } from '../lib/clubs';

/** 소모임 목록. 사진이 거의 없어 상세 없이 이름과 하는 일, 연도만 짧게 보인다. */
export function ClubList() {
  return (
    <div className="mt-12 wide:col-start-2 wide:mt-14">
      <h4 className="text-[17px] font-semibold wide:text-lg">{CLUBS_TITLE}</h4>
      <p className="mt-1 text-[15px] leading-[1.6] text-dim">{CLUBS_LEDE}</p>
      <ul className="mt-5 grid grid-cols-2 gap-x-3 wide:grid-cols-4 wide:gap-x-[1.6cqw]">
        {CLUBS.map((club) => (
          <li key={club.name} className="border-t border-rule py-3.5 wide:py-4">
            <span className="block text-[16px] font-semibold wide:text-[18px]">{club.name}</span>
            <span className="mt-0.5 block text-[14px] text-ink/80 wide:text-[15px]">{club.what}</span>
            <span className="mt-1 block text-[13px] text-dim tabular-nums">{club.years.join(' · ')}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
