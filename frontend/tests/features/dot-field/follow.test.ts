import { describe, expect, it } from 'vitest';

import { FOLLOW_MAX_LEAD, FOLLOW_MAX_STEP, FOLLOW_SMOOTH_TIME } from '@/features/dot-field/lib/config';
import type { Follower } from '@/features/dot-field/lib/follow';
import { follow, followerAt } from '@/features/dot-field/lib/follow';

const FRAME = 1 / 60;

function run(start: Follower, goal: number, seconds: number, dt = FRAME): Follower[] {
  const steps: Follower[] = [];
  let state = start;
  for (let elapsed = 0; elapsed < seconds; elapsed += dt) {
    state = follow(state, goal, dt);
    steps.push(state);
  }
  return steps;
}

describe('follow', () => {
  it('목표에 있으면 그대로 머문다', () => {
    expect(follow(followerAt(2), 2, FRAME)).toEqual({ value: 2, velocity: 0 });
  });

  it('스크롤이 한 번에 한 판을 넘어가도 점은 바로 따라붙지 않는다', () => {
    // 시간 상수의 절반이 지났을 때 아직 절반도 가지 않았다(이론값 1 - 2/e = 0.26).
    const steps = run(followerAt(0), 1, FOLLOW_SMOOTH_TIME / 2);
    expect(steps.at(-1)?.value).toBeLessThan(0.5);
    expect(steps.at(-1)?.value).toBeGreaterThan(0.1);
  });

  it('넘치지 않고 한쪽으로만 다가가 1.5초에 99%를 지나고 3초 안에 멈춘다', () => {
    const steps = run(followerAt(0), 1, 3);
    let previous = 0;
    for (const step of steps) {
      expect(step.value).toBeGreaterThanOrEqual(previous);
      expect(step.value).toBeLessThanOrEqual(1);
      previous = step.value;
    }
    expect(steps[Math.round(1.5 / FRAME)]?.value).toBeGreaterThan(0.99);
    expect(steps.at(-1)).toEqual({ value: 1, velocity: 0 });
  });

  it('천천히 출발한다: 첫 프레임에 간 거리가 가장 빠른 프레임보다 훨씬 짧다', () => {
    const steps = run(followerAt(0), 1, 1);
    const moved = steps.map((step, index) => step.value - (steps[index - 1]?.value ?? 0));
    expect(moved[0] ?? 1).toBeLessThan(Math.max(...moved) * 0.25);
  });

  it('프레임 간격이 달라도 같은 시각에 같은 곳에 있다', () => {
    const fine = run(followerAt(0), 1, 0.6, 1 / 120).at(-1)?.value ?? 0;
    const coarse = run(followerAt(0), 1, 0.6, 1 / 30).at(-1)?.value ?? 0;
    expect(coarse).toBeCloseTo(fine, 6);
  });

  it('도중에 목표가 바뀌면 속도를 이어받아 되돌아간다', () => {
    const moving = run(followerAt(0), 1, FOLLOW_SMOOTH_TIME).at(-1) ?? followerAt(0);
    const back = follow(moving, 0, FRAME);
    expect(back.velocity).toBeLessThan(moving.velocity);
    expect(back.value).toBeGreaterThan(moving.value - 0.05);
  });

  it('판을 건너뛸 만큼 뒤처지면(메뉴로 건너뜀) 흐르지 않고 바로 그 자리에 있다', () => {
    expect(follow(followerAt(0), 5, FRAME)).toEqual(followerAt(5));
    expect(follow({ value: 6, velocity: -2 }, 1, FRAME)).toEqual(followerAt(1));
  });

  it('옆 판까지는 건너뛴 것이 아니라서 흘러간다', () => {
    const next = follow(followerAt(0), FOLLOW_MAX_LEAD, FRAME);
    expect(next.value).toBeGreaterThan(0);
    expect(next.value).toBeLessThan(0.2);
  });

  it('탭을 떠났다 돌아와 간격이 길어도 튀지 않는다', () => {
    // 30초를 건너뛰어도 한 번에 계산하는 시간(FOLLOW_MAX_STEP)만큼만 간다.
    const next = follow(followerAt(0), 1, 30);
    expect(next).toEqual(follow(followerAt(0), 1, FOLLOW_MAX_STEP));
    expect(next.value).toBeLessThan(0.15);
  });
});
