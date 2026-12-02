import { Display } from '@/common/ui/Display';
import { PlateLabel } from '@/common/ui/PlateLabel';

import { CURRICULUM_ID, CURRICULUM_TITLE, TRACKS } from '../lib/content';

export function Curriculum() {
  return (
    <section
      id={CURRICULUM_ID}
      data-plate="curriculum"
      className="relative flex min-h-svh snap-start flex-col overflow-hidden px-[5vw] pt-[8.5svh] pb-[4.5svh] wide:flex-row wide:justify-between wide:px-[2.5vw] wide:pt-[15svh] wide:pb-[8svh]"
    >
      <PlateLabel>{CURRICULUM_TITLE}</PlateLabel>
      {TRACKS.map((track) => (
        <div key={track.id} className="last:mt-auto last:text-right wide:w-[27vw] wide:last:mt-0 wide:last:self-end">
          <Display as="h3" id={`${track.id}-title`} className="block text-track wide:text-track-wide">
            {track.name}
          </Display>
          <p className="mt-3 mb-2.5 text-sm text-dim wide:mt-[18px] wide:mb-3.5 wide:text-base">{track.description}</p>
          <ol aria-labelledby={`${track.id}-title`}>
            {track.courses.map((course) => (
              <li
                key={course}
                className="border-t border-rule py-2 text-base leading-[1.35] font-medium wide:py-3 wide:text-[19px]"
              >
                {course}
              </li>
            ))}
          </ol>
        </div>
      ))}
    </section>
  );
}
