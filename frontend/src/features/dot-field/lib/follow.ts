import { FOLLOW_MAX_LEAD, FOLLOW_MAX_STEP, FOLLOW_REST, FOLLOW_SMOOTH_TIME } from './config';

/** 화면에 그리는 흐름 위치. 판 번호에 진행(0..1)을 더한 값이다. */
export interface Follower {
  value: number;
  /** 초당 변화량 */
  velocity: number;
}

export const followerAt = (value: number): Follower => ({ value, velocity: 0 });

/**
 * 그리는 위치를 스크롤이 가리키는 위치(goal)로 dt초만큼 부드럽게 끌고 간다.
 * 스크롤이 판에 걸리며 빠르게 넘어가도 점은 제 속도로 따라와 모인다.
 * 임계 감쇠 스프링의 정확한 해를 쓰기 때문에 넘치거나 되튀지 않고 프레임 간격에 흔들리지 않는다.
 * 판을 건너뛸 만큼 뒤처지면(메뉴로 건너뛴 경우) 흐르지 않고 바로 그 자리에 놓는다.
 */
export function follow(state: Follower, goal: number, dt: number): Follower {
  const { value, velocity } = state;
  if (Math.abs(goal - value) > FOLLOW_MAX_LEAD) {
    return followerAt(goal);
  }
  const step = Math.min(Math.max(dt, 0), FOLLOW_MAX_STEP);
  const omega = 2 / FOLLOW_SMOOTH_TIME;
  const offset = value - goal;
  const drive = velocity + omega * offset;
  const decay = Math.exp(-omega * step);
  const next = { value: goal + (offset + drive * step) * decay, velocity: (velocity - omega * drive * step) * decay };
  const resting = Math.abs(next.value - goal) < FOLLOW_REST && Math.abs(next.velocity) < FOLLOW_REST;
  return resting ? followerAt(goal) : next;
}
