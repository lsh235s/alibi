import { ANNIVERSARY } from './anniversary';
import { Episode } from './episode';
import { MONDAY } from './monday';
import { PUDDING } from './pudding';

export type { Episode } from './episode';

/** In title-screen order. */
export const EPISODES: Episode[] = [PUDDING, ANNIVERSARY, MONDAY];
