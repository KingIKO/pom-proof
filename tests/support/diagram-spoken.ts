import { expect, type Locator } from '@playwright/test';
import { stringify } from 'yaml';
import type { BlocksData, BoxData, Caption, ExamplesData, MatrixData } from './diagram-drawing';

/**
 * The accessibility tree of a figure as its data says it, for toMatchAriaSnapshot. Text that a page holds
 * but hides from a screen reader is not in that tree. Hidden commas stand in spans of their own, so the tree
 * writes " , ".
 */
export type Tree = Array<string | { [node: string]: string | Tree }>;

const named = (role: string, name: string) => `${role} ${JSON.stringify(name)}`;
const items = (texts: string[]): Tree => texts.map((text) => ({ listitem: text }));

/** A list, named when the drawing names it. */
export const list = (texts: string[], name?: string): Tree[number] => ({ [name ? named('list', name) : 'list']: items(texts) });

/** The whole figure and nothing else: its caption, its description and its drawing. */
export function figureTree({ title, note, description }: Caption, drawing: Tree) {
  const caption = [title, note].filter(Boolean).join(' ');
  const figure = [{ '/children': 'deep-equal' }, { text: caption }, ...[description ?? []].flat().map((text) => ({ paragraph: text })), ...drawing];
  return stringify([{ [named('figure', caption)]: figure }], { lineWidth: 0 });
}

/** Boxes with their links and parts, a chain of steps, or two panels with their results. */
export function blocksTree(figure: BlocksData) {
  const { title, tiers, panels = [], steps = [] } = figure;
  /** An item's own text, and under it the list it holds. */
  const item = (text: string, held?: Tree): Tree[number] => ({ listitem: held ? [{ text }, { list: held }] : text });
  const boxes = (drawing: BoxData[][]): Tree => drawing.map((row) => ({
    list: row.map(({ title: box, parts, linkTo }) => {
      const target = drawing.flat().find(({ id }) => id !== undefined && id === linkTo?.target);
      return item(linkTo ? `${box} , ${linkTo.label} ${target?.title}` : box, parts?.map(({ name, items: inside }) => item(name, inside && items(inside))));
    }),
  }));
  return figureTree(figure, [
    ...boxes(tiers ?? []),
    ...(steps.length ? [list(steps.map(({ name, where, shows, words }) => `${name} , ${where} ${shows} ${words}`), title)] : []),
    ...panels.map(({ name, tiers: drawing, report = [], result }) => ({
      [named('group', name)]: [{ text: name }, ...(drawing ? boxes(drawing) : [list(report.map((line) => `${line.name} , ${line.result}`))]), { text: result }],
    })),
  ]);
}

/** A table in its box. A cell of a levels matrix holds its level and what is placed there. `turned` is an answers matrix in a narrow figure. */
export function matrixTree(figure: MatrixData | ExamplesData, turned = false) {
  const { title, kind, columns, columnAxis, rowAxis } = figure;
  const { placed = [] } = figure as Partial<MatrixData>;
  const entries = figure.entries.map(({ head, cells }) => ({
    head,
    cells: cells.map((cell, index) => (typeof cell === 'string'
      ? [cell, ...placed.filter(({ row, column }) => row === head && column === columns[index]).map(({ label }) => label)].join(' ')
      : `${cell.name} ${cell.words}`)),
  }));
  const [blank, heads] = ['cell', columns.map((column) => named('columnheader', column))];
  const line = (head: string, cells: string[]) => [named('rowheader', head), ...cells.map((cell) => named('cell', cell))];
  const body = entries.map(({ head, cells }) => line(head, cells));
  const answers = turned
    ? [[entries.map(({ head }) => named('columnheader', head))], ...columns.map((column, index) => [line(column, []), entries.map(({ cells }) => named('cell', cells[index]))])]
    : [[[blank, ...heads]], body];
  const axes = [[[blank, named('columnheader', columnAxis)], [blank, ...heads]], [[named('rowheader', rowAxis), ...body[0]], ...body.slice(1)]];
  const groups = (kind === 'answers' ? answers : axes).map((rows) => ({ rowgroup: rows.map((row) => ({ row })) }));
  return figureTree(figure, [{ [named('group', title)]: [{ [named('table', title)]: groups }] }]);
}

/** Hides the figure's texts from a screen reader one at a time, and expects the tree to miss each of them. */
export async function expectEveryTextMissed(figure: Locator, tree: string) {
  const texts = await figure.evaluate((root) => [...root.querySelectorAll('*')]
    .filter((part) => part.checkVisibility() && !part.closest('[aria-hidden="true"]') && [...part.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent!.trim()))
    .map((part, index) => { part.setAttribute('data-text', String(index)); return part.textContent!; }));
  expect(texts.length, 'texts to hide').toBeGreaterThan(5);
  for (const [index, text] of texts.entries()) {
    const part = figure.locator(`[data-text="${index}"]`);
    await part.evaluate((element) => element.setAttribute('aria-hidden', 'true'));
    await expect(figure, `"${text.trim()}" is hidden`).not.toMatchAriaSnapshot(tree);
    await part.evaluate((element) => element.removeAttribute('aria-hidden'));
  }
  await expect(figure).toMatchAriaSnapshot(tree);
}
