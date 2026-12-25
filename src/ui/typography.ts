const NO_BREAK_SPACE = '\u00a0';

/** What reads as one word: a date, an ordinal, an amount, a compound, a short name in quotes. */
const UNBREAKABLE = [
  /\d{4}-yil \d+-[a-zʻʼ]+/,
  /\d+-[a-zʻʼ]+/,
  /\d+(?:,\d+)? (?:mln|ming)/,
  /[a-zʻʼ]+-[a-zʻʼ]+/,
  /«[^«»<]{1,22}»/,
];
const OUTSIDE_TAGS = '(?![^<]*>)';
const WHOLE = new RegExp(
  `(${UNBREAKABLE.map(({ source }) => source).join('|')})${OUTSIDE_TAGS}`,
  'g',
);

/** First names in the running text. Each stays on the line of its surname. */
const FIRST_NAME = /(Sarvar|Lazizxon|Yevgeniy|Ochilbek) (?=[A-Z])/g;

/**
 * Keeps short units whole, and the first word of a sentence from hanging at the end of a line. The
 * units stand in a <bdi>, because the captions have rules of their own for a <span>.
 */
export const setLineBreaks = (html: string) =>
  html
    .replace(/([.?!] [^\s<]+) (?=[^\s<])/g, `$1${NO_BREAK_SPACE}`)
    .replace(FIRST_NAME, `$1${NO_BREAK_SPACE}`)
    .replace(WHOLE, '<bdi class="nowrap">$1</bdi>');

/** Puts every sentence into its own element, so that lines break between sentences first. */
export const splitSentences = (text: string) =>
  `<span>${text.replace(/([.!?]) (?=\S)/g, '$1</span> <span>')}</span>`;

/** Lines in a list of names break only after a comma. */
export const keepNamesWhole = (names: string) => names.split(', ').map(joinWords).join(', ');

const joinWords = (words: string) => words.replace(/ /g, NO_BREAK_SPACE);
