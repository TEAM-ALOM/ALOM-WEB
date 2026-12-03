import { Fragment } from 'react';

/** 줄바꿈 위치가 정해진 짧은 글. */
export function Lines({ lines }: { lines: readonly string[] }) {
  return lines.map((line, index) => (
    <Fragment key={line}>
      {index > 0 && <br />}
      {line}
    </Fragment>
  ));
}
