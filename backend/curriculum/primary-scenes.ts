import extra from './primary-scenes-v1.json';
import { patio, type SceneRegion } from './patio-scene';
export function lessonScene(resource: string): SceneRegion[] {
  if (resource === 'patio') return patio;
  if (resource === 'garden') return extra.garden;
  if (resource === 'market') return extra.market;
  if (resource === 'classroom') return extra.classroom;
  return [];
}
