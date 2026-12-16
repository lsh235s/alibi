// Shape of one episode. The list the game offers is in ./index.ts.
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
  questions: Record<string, Question>;
  endings: Record<EndingId, Ending>;
}
