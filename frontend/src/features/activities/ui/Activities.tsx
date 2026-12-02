import { ACTIVITIES, ACTIVITIES_ID } from '../lib/content';
import { ActivityPlate } from './ActivityPlate';

/** 활동 판 다섯 장. 바깥 div의 id가 `#activities` 앵커가 되어 첫 판으로 데려간다. */
export function Activities() {
  return (
    <div id={ACTIVITIES_ID}>
      {ACTIVITIES.map((activity, index) => (
        <ActivityPlate key={activity.id} activity={activity} index={index} />
      ))}
    </div>
  );
}
