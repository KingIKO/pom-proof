import { splitMark } from '../../../lib/diagram-blocks';
import { inline } from '../study';

/** A label's HTML, with each hyphenated word such as End-to-end kept on one line. */
export const label = (text: string) => inline(text)
  .replace(/[^\s<>]*\p{L}-\p{L}[^\s<>]*/gu, (word) => `<span class="dg-word">${word}</span>`);

/** Where a path may break: after a slash inside it. A zero-width space stands there until the text is HTML. */
const pathBreaks = (text: string) => text.replace(/(?<=[\p{L}\p{N}]\/)(?=\S)/gu, '\u200b');

/** A step's text as HTML: a path may break after a slash, and the mark is drawn as a filled box. */
export const stepText = (text: string, mark?: string) => splitMark(pathBreaks(text), mark)
  .map((part) => (part === mark ? `<b class="dg-chain-mark">${label(part)}</b>` : label(part)))
  .join('').replaceAll('\u200b', '<wbr>');
