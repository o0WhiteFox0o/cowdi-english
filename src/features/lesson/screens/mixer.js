/**
 * Wrapper phía client cho shared/mixer.js — gắn sẵn SCREEN_CATALOG, SCREEN_CONFIG và isPictureLesson.
 */

import { SCREEN_CATALOG } from './catalog.js';
import { SCREEN_CONFIG } from '../../../data/config/screens.js';
import { isPictureLesson } from './pictureAdapter.js';
import { computeMiddleOrder, pickWeighted, mixLessonCore } from '../../../../shared/mixer.js';

export { computeMiddleOrder, pickWeighted };

export function mixLesson({
  lesson,
  group = 'intermediate',
  lastMix = {},
  config = SCREEN_CONFIG,
  isTester = false,
  registry = SCREEN_CATALOG,
  seed = 1,
  avoidOrder = null,
}) {
  return mixLessonCore({
    lesson,
    group,
    lastMix,
    config: config || SCREEN_CONFIG,
    isTester,
    registry,
    seed,
    avoidOrder,
    isPictureLessonFn: isPictureLesson,
  });
}
