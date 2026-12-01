import { z } from 'astro/zod';
import { base, description, repeated } from './diagram-base';
import { idSchema, textSchema } from './problem-schema';

/**
 * Blocks: boxes in rows, with the parts each one holds and arrows between neighbours (diagram spec,
 * Blocks). A drawing is a list of `tiers`, top to bottom, and each tier is one row of boxes. Nesting
 * stops at a part inside a box, because a box inside a box has no approved drawing. `steps` is a chain
 * instead: boxes of one shape, each leading to the next. A panel may hold a test `report` instead of tiers.
 */

const part = z.strictObject({
  name: textSchema,
  items: z.array(textSchema).min(1).optional(),
  strong: z.literal(true).optional(),
});

const box = z.strictObject({
  /** Needed only by a box that another box links to. */
  id: idSchema.optional(),
  title: textSchema,
  strong: z.literal(true).optional(),
  parts: z.array(part).min(1).optional(),
  /** An arrow to the next box in the row or to the box below. A screen reader hears `label`, then the target's title. */
  linkTo: z.strictObject({ label: textSchema, target: idSchema }).optional(),
});

/** One step of a chain: `where` it lives or who does it, what it `shows` there, and that in other `words`. */
const step = z.strictObject({ name: textSchema, where: textSchema, shows: textSchema, words: textSchema });

/** One line of a test report: a test's title and how it ended. */
const reportLine = z.strictObject({ name: textSchema, result: z.enum(['Passed', 'Failed']) });

/** The spec draws two or three boxes side by side, down to 320 px. */
const maxAcross = 3;
const tiers = z.array(z.array(box).min(1).max(maxAcross)).min(1);

const shape = z.strictObject({
  ...base,
  type: z.literal('blocks'),
  description,
  /** One drawing. Give this, `panels` or `steps`. */
  tiers: tiers.optional(),
  /** Before and after, in that order. `result` is what the panel comes to, such as "3 edits". */
  panels: z.array(z.strictObject({
    name: textSchema,
    tiers: tiers.optional(),
    report: z.array(reportLine).min(1).optional(),
    result: textSchema,
  })).length(2).optional(),
  /** A chain, in order. The spec draws three or four. */
  steps: z.array(step).min(3).max(4).optional(),
  /** With `steps`: a text every step holds, drawn as a filled box. */
  mark: textSchema.optional(),
});

type Blocks = z.infer<typeof shape>;
export type Tiers = z.infer<typeof tiers>;
export type Box = z.infer<typeof box>;
export type Step = z.infer<typeof step>;
type Path = Array<string | number>;

/** The box a link points to, in the same drawing. */
export const linkTarget = (drawing: Tiers, target: string) => drawing.flat().find(({ id }) => id === target);

/** Which way a box's arrow points: `across` to the next box in its row, or `down` to the only box of the row below. */
export function linkDirection(drawing: Tiers, tier: number, column: number): 'across' | 'down' | undefined {
  const target = drawing[tier][column].linkTo?.target;
  if (!target) return undefined;
  if (drawing[tier][column + 1]?.id === target) return 'across';
  const below = drawing[tier + 1] ?? [];
  return below.length === 1 && below[0].id === target ? 'down' : undefined;
}

/** How many of a box's parts stand side by side: all of them, when the box has its row to itself and they fit in one. */
export const partsAcross = (count: number, alone: boolean) => (alone && count <= maxAcross ? count : 1);

/**
 * A step's text cut around its mark, so that each mark is a piece of its own. A mark is a whole token: 42 is
 * not in 142, 42.5, 12:42 or -42, but it is in /reports/42, "id":42 and at the end of a sentence.
 */
export const splitMark = (text: string, mark?: string) => (mark
  ? text.split(new RegExp(`(?<![\\p{L}\\p{N}_.-]|[\\p{L}\\p{N}][,:])(${mark.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?![\\p{L}\\p{N}_]|[.,:-][\\p{L}\\p{N}])`, 'u'))
  : [text]).filter(Boolean);

/** What makes a chain wrong. Every step holds the mark once, because the mark says that one thing runs through them all. */
function stepProblems({ steps = [], mark }: Blocks): Array<{ message: string; path: Path }> {
  const found = repeated(steps.map(({ name }) => name)).map((name) => ({ message: `the step "${name}" is listed twice`, path: ['steps'] as Path }));
  if (!mark) return found;
  if (!steps.length) return [{ message: 'only steps hold a mark', path: ['mark'] }];
  steps.forEach(({ name, shows, words }, index) => {
    const count = [shows, words].flatMap((text) => splitMark(text, mark)).filter((piece) => piece === mark).length;
    if (count !== 1) found.push({ message: `"${name}" holds the mark "${mark}" ${count} times. Write it once in shows or words of every step`, path: ['steps', index] });
  });
  return found;
}

/** Data that would draw a wrong picture: each message names the part and the fix. */
function problems(data: Blocks): Array<{ message: string; path: Path }> {
  const { tiers: single, panels = [], steps } = data;
  const found = stepProblems(data);
  const add = (path: Path, message: string) => found.push({ message, path });
  if ([single, panels.length, steps].filter(Boolean).length !== 1) add(['tiers'], 'give tiers for one drawing, or two panels for before and after, or steps for a chain');
  panels.forEach(({ name, tiers: drawing, report = [] }, index) => {
    if (Boolean(drawing) === report.length > 0) add(['panels', index], `give the panel "${name}" tiers or a report`);
    for (const line of repeated(report.map((each) => each.name))) add(['panels', index, 'report'], `the line "${line}" is listed twice`);
  });
  if (new Set(panels.map(({ report }) => Boolean(report))).size > 1) add(['panels'], 'give both panels tiers, or both a report');
  const drawings: Array<[Path, Tiers]> = [
    ...(single ? [[['tiers'], single] as [Path, Tiers]] : []),
    ...panels.map((panel, index): [Path, Tiers] => [['panels', index, 'tiers'], panel.tiers ?? []]),
  ];
  for (const [at, drawing] of drawings) {
    const ids = drawing.flat().flatMap(({ id }) => id ?? []);
    for (const id of new Set(ids.filter((value, index) => ids.indexOf(value) !== index))) add(at, `two boxes have the id "${id}"`);
    drawing.forEach((row, tier) => {
      row.forEach(({ title, linkTo }, column) => {
        if (!linkTo) return;
        const path = [...at, tier, column, 'linkTo'];
        if (!linkTarget(drawing, linkTo.target)) add(path, `"${title}" links to "${linkTo.target}", which is not a box in this drawing`);
        else if (!linkDirection(drawing, tier, column)) add(path, `"${title}" links to "${linkTo.target}", which is not the next box in its row or the one box of the row below`);
      });
      // With enlarged text on a phone a row stacks, and the arrows down stand under its last box.
      const directions = row.map((_, column) => linkDirection(drawing, tier, column));
      if (row.some(({ linkTo }, column) => linkTo && !directions[column])) return;
      const down = directions.map((direction) => direction === 'down');
      if (down.includes(true) && !down.every(Boolean) && down.indexOf(true) !== row.length - 1) {
        add([...at, tier], 'link down from every box of a row, or only from its last one');
      }
    });
  }
  const boxes = drawings.flatMap(([, drawing]) => drawing.flat());
  if (boxes.some(({ strong }) => strong) && boxes.some(({ parts = [] }) => parts.some(({ strong }) => strong))) {
    add([], 'make one kind of thing strong in a figure, boxes or parts');
  }
  return found;
}

export const blocks = shape.superRefine((data, context) => {
  for (const { message, path } of problems(data)) context.addIssue({ code: 'custom', message, path });
});
