import type { Frame } from '../../engine/types';
import { cuesAt, type Cues } from './cues';

export interface Moment extends Frame, Cues {}

export const momentOf = (frame: Frame): Moment => ({ ...frame, ...cuesAt(frame.t, frame.time) });
