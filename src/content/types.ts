/**
 * Where a caption comes in, stands, starts to leave and is gone, 0..1 inside its scene. A time
 * above 1 keeps the last caption on until the end titles cover it.
 */
type CaptionTiming = [enter: number, stand: number, leave: number, gone: number];

type Side = 'left' | 'right';

/** The id of a YouTube video and the words on its button. */
type VideoLink = [id: string, label: string];

/** A line at the bottom, as in a film with subtitles. */
export interface Subtitle {
  kind: 'subtitle';
  at: CaptionTiming;
  text: string;
}

/** A title with a text at the side. */
export interface Card {
  kind: 'card';
  at: CaptionTiming;
  side: Side;
  /** small line above the title */
  label: string;
  title: string;
  text: string;
  /** where the text is quoted from */
  source?: string;
  credits?: [role: string, names: string][];
  videos?: VideoLink[];
  /** words on a button that starts the action of the scene */
  action?: string;
}

/** A small fact at the side. */
export interface Note {
  kind: 'note';
  at: CaptionTiming;
  side: Side;
  /** a number or a word in big letters, and what it means */
  headline?: [big: string, meaning: string];
  awards?: [title: string, details: string][];
  text?: string;
}

/**
 * The texts go into the page as HTML, so < and & are written as &lt; and &amp;. A no-break space
 * (\u00a0) keeps two words on one line.
 */
export type Caption = Subtitle | Card | Note;

export interface Chapter {
  /** the scene it belongs to */
  id: string;
  /** stands before the name in the film strip */
  years?: string;
  name: string;
  accent: string;
  captions: Caption[];
}
