// Shape of one episode. Episode 1 (the pudding) still lives in core/script.ts;
// the two episodes in this folder are written and illustrated but not wired into
// the game yet. See docs/JUNIE_TASKS.md for the integration steps.
import { Ending, EndingId, Question } from '../core/script';

export interface Episode {
  id: string;
  title: string;
  /** Two lines shown on the title screen. */
  pitch: [string, string];
  /** Folder under public/assets that holds this episode's art. */
  assets: string;
  /** Y of the table's far edge in this episode's bg.jpg, in 1280x720 space. */
  tableY: number;
  /** Id of the opening question. */
  first: string;
  /** Number of the evidence photo each question drops on the table is in Question.evidence (0 = none). */
  questions: Record<string, Question>;
  endings: Record<EndingId, Ending>;
}
