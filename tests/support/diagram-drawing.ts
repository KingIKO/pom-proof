import type { Page } from '@playwright/test';
import { lineValues } from '../../src/lib/diagram-number-line';

/**
 * Checks that a timeline, blocks, number line, levels or two-axis matrix figure is drawn where its data puts
 * things (diagram spec, Parts per diagram). Each check runs in the browser, so it uses nothing from this
 * module.
 */

interface Span { from: number; to: number }

/** What every figure says above its drawing. */
export interface Caption { title: string; note?: string; description?: string | string[] }

export interface TimelineData extends Caption {
  id: string;
  type: string;
  steps?: number;
  ticks?: { name: string; labels: string[] };
  states?: { name: string; labels: string[] };
  groups?: Array<Span & { label: string }>;
  lanes: Array<{
    name?: string;
    mark?: { label: string; at: number };
    entries: Array<{ name: string; detail?: string; spans: Span[]; strong?: boolean; outcome?: string; words?: string; result?: string }>;
  }>;
}

export interface LevelsData {
  id: string;
  type: string;
  app: { title: string; first: string; second: { label: string; value: string }; button: string };
  other: { title: string; message: string };
  entries: Array<{ name: string; words: string; shows: string }>;
  apart: { name: string; words: string; person: string; question: string };
}

export interface MatrixData extends Caption {
  id: string;
  type: string;
  kind: string;
  columnAxis: string;
  rowAxis: string;
  columns: string[];
  entries: Array<{ head: string; cells: string[] }>;
  placed: Array<{ label: string; row: string; column: string }>;
}

export interface ExamplesData extends Omit<MatrixData, 'entries' | 'placed'> {
  entries: Array<{ head: string; cells: Array<{ name: string; words: string; strong?: boolean }> }>;
}

export interface BoxData {
  id?: string;
  title: string;
  strong?: boolean;
  parts?: Array<{ name: string; items?: string[]; strong?: boolean }>;
  linkTo?: { label: string; target: string };
}

export interface BlocksData extends Caption {
  id: string;
  type: string;
  tiers?: BoxData[][];
  panels?: Array<{ name: string; tiers?: BoxData[][]; report?: Array<{ name: string; result: string }>; result: string }>;
  steps?: Array<{ name: string; where: string; shows: string; words: string }>;
  mark?: string;
}

export interface NumberLineData {
  id: string;
  type: string;
  bands: Array<Span & { label: string; kind: string }>;
  threeValue?: boolean;
  segments: Array<Span & { title: string }>;
}

/** A figure of any kind, as a page lists it. */
export interface FigureData { id: string; type: string }

/** Problems with how a figure is drawn. A layer stack is checked in study-diagrams.spec.ts, and an answers matrix is a plain table. */
export async function drawingProblems(page: Page, figure: FigureData): Promise<string[]> {
  if (figure.type === 'timeline') return page.evaluate((figure as TimelineData).states ? statesDrawing : timelineDrawing, figure as TimelineData);
  if (figure.type === 'blocks') return page.evaluate((figure as BlocksData).steps ? stepsDrawing : blocksDrawing, figure as BlocksData);
  if (figure.type === 'levels') return page.evaluate(levelsDrawing, figure as LevelsData);
  if (figure.type === 'matrix' && (figure as MatrixData).kind !== 'answers') {
    const side = await page.evaluate(sideNameDrawing, figure as MatrixData);
    return (figure as MatrixData).kind === 'examples' ? [...side, ...await page.evaluate(examplesDrawing, figure as unknown as ExamplesData)] : side;
  }
  if (figure.type !== 'number-line') return [];
  const line = figure as NumberLineData;
  return page.evaluate(numberLineDrawing, { ...line, ...lineValues(line) });
}

/** Problems with how a timeline is drawn: one scale for every bar, and each label where it belongs. */
function timelineDrawing({ id, steps, ticks, groups = [], lanes }: TimelineData) {
  const found: string[] = [];
  const figure = document.querySelector(`figure[data-diagram="timeline"]:has(> #dg-${id})`);
  if (!figure) return [`no timeline ${id}`];
  const box = (element: Element) => element.getBoundingClientRect();
  const words = (element: Element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return range.getBoundingClientRect();
  };
  const colour = (token: string) => {
    const probe = document.createElement('i');
    probe.style.color = `var(--${token})`;
    figure.append(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  };
  const near = (a: number, b: number) => Math.abs(a - b) <= 1;
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);

  const laneElements = [...figure.querySelectorAll('.dg-lane')];
  const rows = lanes.flatMap((lane, index) => {
    const items = [...laneElements[index]?.querySelectorAll('li') ?? []];
    if (items.length !== lane.entries.length) found.push(`lane ${index + 1} draws ${items.length} rows for ${lane.entries.length}`);
    return lane.entries.flatMap((entry, at) => (items[at] ? [{ ...entry, lane: index, element: items[at], bars: [...items[at].querySelectorAll('.dg-span')] }] : []));
  });
  const all = rows.flatMap(({ name, spans, bars }) => {
    if (bars.length !== spans.length) found.push(`"${name}" draws ${bars.length} bars for ${spans.length}`);
    return bars.map((bar, index) => ({ name, bar, span: spans[index] }));
  });

  // One scale: the longest bar sets a column's width and the start, and every other edge must agree.
  const columns = ticks?.labels.length ?? steps ?? 0;
  const gaps = groups.slice(0, -1).map(({ to }) => to);
  const gapsBefore = (at: number, edge: 'start' | 'end') => gaps.filter((gap) => gap < at || (gap === at && edge === 'start')).length * rem;
  const length = ({ from, to }: Span) => to - from;
  const longest = all.reduce((best, next) => (length(next.span) > length(best.span) ? next : best));
  const edges = (bar: Element) => ({ left: box(bar).left - 2, right: box(bar).right + 2 });
  const { from, to } = longest.span;
  const unit = (edges(longest.bar).right - edges(longest.bar).left - gapsBefore(to, 'end') + gapsBefore(from, 'start')) / (to - from);
  const origin = edges(longest.bar).left - from * unit - gapsBefore(from, 'start');
  const x = (at: number, edge: 'start' | 'end') => origin + at * unit + gapsBefore(at, edge);
  for (const { name, bar, span } of all) {
    if (!near(edges(bar).left, x(span.from, 'start'))) found.push(`a bar of "${name}" starts ${Math.round(edges(bar).left - x(span.from, 'start'))}px off the scale`);
    if (!near(edges(bar).right, x(span.to, 'end'))) found.push(`a bar of "${name}" ends ${Math.round(edges(bar).right - x(span.to, 'end'))}px off the scale`);
    if (box(bar).height < 2 * rem - 0.5) found.push(`a bar of "${name}" is ${Math.round(box(bar).height)}px tall`);
    if ([...bar.childNodes].some((node) => !(node instanceof Element && node.matches('.visually-hidden')))) found.push(`a bar of "${name}" has text inside`);
  }
  const card = getComputedStyle(figure);
  // From inside the card's border, which the box of the figure includes.
  const inside = box(figure).left + figure.clientLeft;
  const content = { left: inside + parseFloat(card.paddingLeft), right: inside + figure.clientWidth - parseFloat(card.paddingRight) };
  if (x(columns, 'end') > content.right + 1) found.push('the scale runs past the card padding');

  // Stacked is the layout for enlarged text on a phone: a name above its bars, an outcome below.
  const [first] = rows;
  const stacked = box(first.element.querySelector('.dg-row-name')!).bottom <= box(first.bars[0]).top + 1;
  if (!stacked && !near(x(0, 'start'), content.left + box(first.element.querySelector('.dg-row-name')!).width)) found.push('the scale does not start beside the names');
  for (const { name, strong, outcome, element, bars, spans, lane } of rows) {
    const nameElement = element.querySelector('.dg-row-name')!;
    const bar = box(bars[0]);
    if (stacked ? words(nameElement).bottom > bar.top + 1 : words(nameElement).right > x(0, 'start')) found.push(`"${name}" runs into its bars`);
    // Stacked, a row's own lines stand 4px apart and two rows 12px, so a name belongs to the bars under it.
    if (stacked && !near(bar.top - box(nameElement).bottom, 0.25 * rem)) found.push(`"${name}" stands ${Math.round(bar.top - box(nameElement).bottom)}px over its bars`);
    const next = element.nextElementSibling;
    if (stacked && next && !near(box(next).top - box(element).bottom, 0.75 * rem)) found.push(`"${name}" stands ${Math.round(box(next).top - box(element).bottom)}px over the next row`);
    if (Number(getComputedStyle(nameElement.firstElementChild!).fontWeight) >= 700 !== Boolean(strong)) found.push(`"${name}" has the wrong weight`);
    const fill = colour(strong ? 'dg-part-strong' : 'dg-part');
    if (bars.some((each) => getComputedStyle(each).backgroundColor !== fill)) found.push(`"${name}" has the wrong fill`);
    const after = element.querySelector('.dg-outcome');
    if (Boolean(after) !== Boolean(outcome)) found.push(`"${name}" ${after ? 'has an outcome it should not' : 'has no outcome'}`);
    if (after) {
      const [text, last] = [words(after.lastElementChild!), box(bars.at(-1)!)];
      if (stacked ? text.top < last.bottom - 1 : text.left < last.right || text.top > last.bottom || text.bottom < last.top) found.push(`"${outcome}" is not right after its bar`);
      const at = lanes[lane].mark?.at;
      if (!stacked && at !== undefined && at >= spans.at(-1)!.to && text.right > x(at, 'end') - 3) found.push(`"${outcome}" runs into the moment`);
    }
  }

  // A moment is a 2px line through every row of its lane, with its label above on the roomier side.
  lanes.forEach(({ mark }, index) => {
    const element = laneElements[index];
    const line = element?.querySelector('.dg-moment-line');
    const label = element?.querySelector('.dg-moment');
    if (!mark) {
      if (line || label) found.push(`lane ${index + 1} draws a moment it does not have`);
      return;
    }
    if (!line || !label) {
      found.push(`"${mark.label}" is not drawn`);
      return;
    }
    const [rect, text] = [box(line), words(label)];
    const laneRows = [...element.querySelectorAll('li')].map(box);
    if (!near((rect.left + rect.right) / 2, x(mark.at, 'end'))) found.push(`"${mark.label}" stands ${Math.round((rect.left + rect.right) / 2 - x(mark.at, 'end'))}px off its place`);
    if (rect.width !== 2 || getComputedStyle(line).borderLeftColor !== colour('dg-edge')) found.push(`"${mark.label}" is not a 2px line`);
    if (rect.top > laneRows[0].top || rect.bottom < laneRows.at(-1)!.bottom - 0.5) found.push(`"${mark.label}" does not run through its rows`);
    if (text.bottom > laneRows[0].top + 1 || text.top < rect.top - 1) found.push(`the label "${mark.label}" is not at the top of its line`);
    if (mark.at > columns / 2 ? text.right > rect.left : text.left < rect.right) found.push(`the label "${mark.label}" is on the wrong side of its line`);
  });

  // Heads stand over their columns. Stacked, each group head starts where its group does, and the heads share
  // one line from 8.5rem. Below that no head breaks, and the last one has a line to itself at the end of the scale.
  const heads = [...figure.querySelectorAll('.dg-time-head')];
  const [groupHeads, tickHeads] = [heads.filter((head) => head.matches('.dg-time-group')), heads.filter((head) => !head.matches('.dg-time-group'))];
  if (groupHeads.length !== groups.length || tickHeads.length !== (ticks?.labels.length ?? 0)) found.push('a head is missing');
  const shared = content.right - content.left >= 8.5 * rem;
  groupHeads.forEach((head, index) => {
    const { label, from: start, to: end } = groups[index];
    const text = words(head);
    if (text.height > 1.5 * parseFloat(getComputedStyle(head).lineHeight)) found.push(`"${label}" breaks over two lines`);
    if (!shared && index === groups.length - 1) {
      if (!near(text.right, x(columns, 'end'))) found.push(`"${label}" does not end where the scale does`);
    } else if (stacked ? !near(text.left, x(start, 'start')) : !near((text.left + text.right) / 2, (x(start, 'start') + x(end, 'end')) / 2)) found.push(`"${label}" is not over its columns`);
  });
  if (groups.length && (new Set(groupHeads.map((head) => Math.round(box(head).top))).size === 1) !== shared) found.push('the group heads share one line only from 8.5rem');
  // Ticks that are words step down a line each below 8.5rem, from the start of their column, and the last one ends with the scale.
  const stepped = !shared && Boolean(ticks?.labels.some((text) => text.length > 2));
  tickHeads.forEach((head, index) => {
    const text = words(head);
    const placed = !stepped ? near((text.left + text.right) / 2, (x(index, 'start') + x(index + 1, 'end')) / 2)
      : index === tickHeads.length - 1 ? near(text.right, x(columns, 'end')) : near(text.left, x(index, 'start'));
    if (!placed) found.push(`tick ${index + 1} is not over its column`);
    if (stepped && text.height > 1.5 * parseFloat(getComputedStyle(head).lineHeight)) found.push(`tick ${index + 1} breaks over two lines`);
    if (index && (box(head).top >= box(tickHeads[index - 1]).bottom - 1) !== stepped) found.push(`tick ${index + 1} ${stepped ? 'shares a line with' : 'is not on the line of'} tick ${index}`);
  });
  heads.forEach((head, index) => heads.slice(index + 1).forEach((other) => {
    const [a, b] = [words(head), words(other)];
    if (Math.min(a.right, b.right) > Math.max(a.left, b.left) + 1 && Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top) + 1) {
      found.push(`"${head.textContent}" overlaps "${other.textContent}"`);
    }
  }));
  if (Boolean(figure.querySelector('.dg-time-axis')) === Boolean(ticks)) found.push('the time axis name is drawn only on a time scale');
  return found;
}

/** Problems with how a timeline with states is drawn: the strip of states, a line at each change through every row, and each bar in the states it reads. */
function statesDrawing({ id, states, lanes: [{ entries }] }: TimelineData) {
  const found: string[] = [];
  const figure = document.querySelector(`figure[data-diagram="timeline"]:has(> #dg-${id})`);
  const drawing = figure?.querySelector('.dg-states-drawing');
  if (!figure || !drawing) return [`no timeline with states ${id}`];
  const box = (element: Element) => element.getBoundingClientRect();
  const words = (element: Element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return range.getBoundingClientRect();
  };
  const colour = (token: string) => {
    const probe = document.createElement('i');
    probe.style.color = `var(--${token})`;
    figure.append(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  };
  const near = (a: number, b: number) => Math.abs(a - b) <= 1;
  const shown = (element: Element) => box(element).height > 0;
  const isBold = (element: Element) => Number(getComputedStyle(element).fontWeight) >= 700;
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const width = box(drawing).width;

  const strip = [...drawing.querySelectorAll('.dg-state-strip > li')];
  const rows = [...drawing.querySelectorAll('.dg-state-row')];
  if (strip.map((state) => state.textContent!.trim()).join() !== states!.labels.join()) return [`the strip does not hold ${states!.labels.join(', ')}`];
  if (rows.length !== entries.length) return [`${rows.length} rows for ${entries.length}`];
  const cells = strip.map(box);
  const [, second, last] = cells;
  const lines = [...drawing.querySelectorAll('.dg-state-lines > span')].filter(shown);
  const [name, axis] = [drawing.querySelector('.dg-state-name')!, figure.querySelector('.dg-state-axis')!];
  if (name.textContent !== states!.name) found.push(`the strip is not named ${states!.name}`);

  // Stacked is the layout for large text on a phone: the states and the rows, each in words. It has no time scale.
  const stacked = width < 14.5 * rem;
  if (stacked) {
    if (cells.some((cell, index) => !near(cell.width, width) || index && !near(cell.top - cells[index - 1].bottom, 2))) found.push('the states do not stack below 14.5rem');
    if (lines.length || shown(axis)) found.push('the stacked layout draws a time scale');
  } else {
    if (cells.some((cell, index) => !near(cell.top, cells[0].top) || index && !near(cell.left, cells[index - 1].right))) found.push('the states are not one strip');
    if (!near(cells[0].width, (width >= 34 * rem ? 5.5 : 3.5) * rem) || !near(second.width, last.width)) found.push('the states have the wrong widths');
    if (lines.length !== 2 || !lines.every((line) => line.closest('[aria-hidden="true"]'))) found.push('the state lines are not two drawn lines');
    lines.forEach((line, index) => {
      const rect = box(line);
      const state = states!.labels[index + 1];
      if (!near((rect.left + rect.right) / 2, cells[index + 1].left)) found.push(`the line before ${state} stands ${Math.round((rect.left + rect.right) / 2 - cells[index + 1].left)}px off its place`);
      if (rect.width !== 2 || getComputedStyle(line).borderLeftColor !== colour('dg-edge')) found.push(`the line before ${state} is not a 2px line`);
      if (rect.top > cells[0].top + 0.5 || rect.bottom < box(rows.at(-1)!).bottom - 0.5) found.push(`the line before ${state} does not run through the strip and its rows`);
    });
    if (!shown(axis) || axis.getAttribute('aria-hidden') !== 'true') found.push('the time axis name is not drawn for the eye');
  }

  const track = cells[0].left;
  rows.forEach((row, index) => {
    const { name: label, spans: [{ to }], strong, words: does, outcome, result } = entries[index];
    const [title, bar, after] = ['.dg-state-name', '.dg-read', '.dg-read-outcome'].map((part) => row.querySelector(part)!);
    const [rect, text, said] = [box(bar), bar.querySelector('.dg-read-words')!, bar.querySelector('.dg-read-said')];
    const short = to === 2;
    if (title.textContent !== label) found.push(`row ${index + 1} is not named ${label}`);
    if (isBold(title) !== Boolean(strong)) found.push(`"${label}" has the wrong weight`);
    if (getComputedStyle(bar).backgroundColor !== colour(strong ? 'dg-part-strong' : 'dg-part')) found.push(`"${label}" has the wrong fill`);
    if (rect.height < 2.5 * rem - 0.5) found.push(`the bar of "${label}" is ${Math.round(rect.height)}px tall`);
    if (width >= 34 * rem ? words(title).right > track - 0.75 * rem + 1 : words(title).bottom > rect.top + 1) found.push(`"${label}" runs into its bar`);
    if (after.textContent!.trim() !== `${outcome}, ${result}`) found.push(`"${label}" ends with "${after.textContent!.trim()}"`);
    if (!isBold(after.querySelector('b')!)) found.push(`"${result}" is not bold`);
    if (text.textContent !== does || (said ? said.textContent !== `${does}.` : short)) found.push(`"${label}" does not say "${does}"`);
    // A short bar's words are heard while nobody sees them, and never twice.
    if (shown(text) !== (stacked || !short)) found.push(`the words of "${label}" are ${shown(text) ? 'drawn in a short bar' : 'not drawn'}`);
    if (said && (getComputedStyle(said).display !== 'none') === stacked) found.push(`"${label}" says its words ${stacked ? 'twice' : 'to nobody'}`);
    if (stacked) {
      if (!near(rect.width, width)) found.push(`the bar of "${label}" is not as wide as the drawing`);
      if (words(after).top < rect.bottom - 1) found.push(`"${outcome}" is not under its bar`);
      return;
    }
    const [start, end] = [second.left + 0.06 * second.width, short ? second.left + 0.28 * second.width : last.left + 0.24 * last.width];
    if (!near(rect.left, start)) found.push(`the bar of "${label}" starts ${Math.round(rect.left - start)}px off its place`);
    if (!near(rect.right, end)) found.push(`the bar of "${label}" ends ${Math.round(rect.right - end)}px off its place`);
    if (!short && (words(text).left < rect.left || words(text).right > last.left - 1)) found.push(`the words of "${label}" leave the second state`);
    const [beside, stop] = [words(after), short ? last.left - 1 : last.right];
    if (beside.left < rect.right + 0.5 * rem - 1 || beside.top > rect.bottom || beside.bottom < rect.top) found.push(`"${outcome}" is not right after its bar`);
    if (beside.right > stop + 0.5) found.push(`"${outcome}" runs ${Math.round(beside.right - stop)}px past its state`);
  });

  // No text crosses a line. A name may stand over one, on its own white patch.
  for (const element of drawing.querySelectorAll('.dg-state-strip > li, .dg-state-name, .dg-read-words, .dg-read-outcome')) {
    const [text, style] = [words(element), getComputedStyle(element)];
    const crossed = shown(element) && lines.map(box).some((line) => text.left < line.right - 0.5 && text.right > line.left + 0.5 && text.top < line.bottom && text.bottom > line.top);
    const patch = style.backgroundColor === colour('surface') && Number(style.zIndex) > Number(getComputedStyle(drawing.querySelector('.dg-state-lines')!).zIndex);
    if (crossed && !patch) found.push(`a line runs through "${element.textContent!.trim()}"`);
  }
  return found;
}

/** Problems with how test levels are drawn: one app at one scale, growing in steps on a shared base line, and the last level apart. */
function levelsDrawing({ id, app, other, entries, apart }: LevelsData) {
  const found: string[] = [];
  const figure = document.querySelector(`figure[data-diagram="levels"]:has(> #dg-${id})`);
  if (!figure) return [`no levels ${id}`];
  const box = (element: Element) => element.getBoundingClientRect();
  const words = (element: Element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return range.getBoundingClientRect();
  };
  const colour = (token: string) => {
    const probe = document.createElement('i');
    probe.style.color = `var(--${token})`;
    figure.append(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  };
  const near = (a: number, b: number) => Math.abs(a - b) <= 1;
  const middle = ({ left, right }: DOMRect) => (left + right) / 2;
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const width = box(figure.querySelector('.dg-levels')!).width;
  const spaced = parseFloat(getComputedStyle(figure).letterSpacing) > 0;
  const texts = (parts: Iterable<Element>) => [...parts].map((part) => (part as HTMLElement).innerText.replace(/\s+/g, ' ').trim()).join();

  const steps = [...figure.querySelectorAll('.dg-step')];
  if (steps.length !== entries.length + 1) return [`${steps.length} levels for ${entries.length + 1}`];
  const [labels, pictures] = ['.dg-step-label', '.dg-step-picture'].map((part) => steps.map((step) => step.querySelector(part)!));
  [...entries, apart].forEach(({ name, words: tests }, index) => {
    if (texts([steps[index].querySelector('.dg-step-name')!]) !== name || texts([steps[index].querySelector('.dg-step-words')!]) !== tests) found.push(`level ${index + 1} is not "${name}, ${tests}"`);
    if ((pictures[index].getAttribute('aria-hidden') === 'true') !== index < 4) found.push(`the drawing of "${name}" is ${index < 4 ? 'read aloud' : 'hidden from a screen reader'}`);
  });
  if (figure.querySelector('a, button, input, select, textarea, [tabindex], [role="button"], [role="textbox"]')) found.push('a drawing holds a control');

  // What each step draws.
  const drawn = pictures.slice(0, 4).map((picture) => picture.firstElementChild!);
  const field = `${app.second.label} ${app.second.value}`;
  const form = [app.title, app.first, field, app.button];
  const say = (index: number) => texts(pictures[index].querySelectorAll('.dg-field, .dg-form-title, .dg-form-button, .dg-other-message'));
  [[field], [app.first, field], form, [...form, other.title, other.message]].forEach((expected, index) => {
    if (say(index) !== expected.join()) found.push(`step ${index + 1} draws ${say(index)}`);
  });
  const sizes = drawn.map((element) => box(element).width * box(element).height);
  if (sizes.some((size, index) => index && size <= sizes[index - 1])) found.push('a step does not draw more than the one before');
  const same = (parts: Element[]) => parts.every((part) => near(box(part).width, box(parts[0]).width) && near(box(part).height, box(parts[0]).height));
  if (!same([...pictures[0].querySelectorAll('.dg-field'), ...pictures[1].querySelectorAll('.dg-field')]) || !same([...figure.querySelectorAll('.dg-form')])) found.push('the app is not drawn at one scale');

  // Four across from 35rem, two by two from 17rem, then the two small steps side by side, and one to a row below 14rem.
  const rowOf = steps.slice(0, 4).map((step, _, list) => list.findIndex((each) => box(each).bottom > box(step).top + 1));
  const layout = width >= 35 * rem ? '0000' : width >= 17 * rem ? '0022' : width >= 14 * rem ? '0023' : '0123';
  if (rowOf.join('') !== layout) found.push(`the steps stand in rows ${rowOf.join('')}, not ${layout}`);
  drawn.forEach((element, index) => {
    const first = drawn[rowOf[index]] ?? element;
    if (!near(box(element).bottom, box(first).bottom)) found.push(`step ${index + 1} does not stand on its row's base line`);
    const [label, rect] = [box(labels[index]), box(element)];
    const beside = index === 2 && layout === '0023';
    if (beside ? label.left < rect.right + 0.75 * rem - 1 : !near(rect.top - label.bottom, 6) || !near(label.left, rect.left)) found.push(`the words of step ${index + 1} are not by its drawing`);
  });

  // The two connections: a solid block that touches both of its ends, with an arrow that points from one to the other.
  const joined = [pictures[1], pictures[3]].map((picture) => [...picture.firstElementChild!.children]);
  if (figure.querySelectorAll('.dg-join').length !== 2 || joined.some((parts) => parts.length !== 3)) return [...found, 'the two connections are not drawn'];
  joined.forEach(([from, join, to], index) => {
    const across = index === 1 && width >= 14 * rem;
    const [a, at, b] = [box(from), box(join), box(to)];
    const touches = across ? near(at.left, a.right) && near(at.right, b.left) && at.top >= b.top && at.bottom <= b.bottom : near(at.top, a.bottom) && near(at.bottom, b.top) && near(middle(at), middle(a));
    const name = entries[index ? 3 : 1].name;
    if (!touches) found.push(`the connection of "${name}" does not touch both ends`);
    if (getComputedStyle(join).backgroundColor !== colour('dg-part-edge')) found.push(`the connection of "${name}" is not solid`);
    if ((join as HTMLElement).innerText.trim() !== (across ? '→' : '↓')) found.push(`the connection of "${name}" points the wrong way`);
  });

  // The last level stands under a line, as wide as the drawing, with a person and their question.
  const own = steps[4];
  const line = getComputedStyle(own);
  if (steps.slice(0, 4).some((step) => box(step).bottom > box(own).top) || !near(box(own).width, width)) found.push(`"${apart.name}" does not stand apart under the others`);
  if (line.borderTopStyle !== 'solid' || line.borderTopWidth !== '1px' || line.borderTopColor !== colour('dg-part-edge')) found.push(`"${apart.name}" has no line over it`);
  const [person, asks] = ['.dg-person', '.dg-asks'].map((part) => own.querySelector(part)!);
  if (texts([person, asks]) !== `${apart.person},“${apart.question}”`) found.push(`"${apart.name}" shows ${texts([person, asks])}`);
  if (width < 14 * rem ? box(asks).top < box(person).bottom - 1 : !near(box(asks).left, box(person).right)) found.push('the question is not by its person');

  // Words keep inside their box. With 200% text and the overrides a long word of the question may use more (spec).
  for (const part of figure.querySelectorAll('.dg-field, .dg-form-title, .dg-form-button, .dg-other-message, .dg-person, .dg-asks')) {
    const [text, rect] = [words(part), box(part)];
    if (text.right > rect.right + 0.5 && !(spaced && width < 14 * rem && part === asks)) found.push(`"${part.textContent!.trim()}" runs ${Math.round(text.right - rect.right)}px out of its box`);
  }
  return found;
}

/** Problems with how the side name of a matrix of levels or examples is drawn: turned to read bottom to top, centred on its rows and its own narrow column. */
function sideNameDrawing({ id, kind, rowAxis }: MatrixData) {
  const found: string[] = [];
  const figure = document.querySelector(`figure[data-diagram="matrix"]:has(> #dg-${id})`);
  const side = figure?.querySelector('.dg-axis-side');
  if (!figure || !side) return [`no matrix with a side name ${id}`];
  const box = (element: Element) => element.getBoundingClientRect();
  const middle = (start: number, end: number) => (start + end) / 2;
  const near = (a: number, b: number) => Math.abs(a - b) <= 1;
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const [cell, name, rows] = [box(side), side.firstElementChild!, [...side.closest('tbody')!.rows].map(box)];
  const text = box(name);
  if (name.textContent !== rowAxis) found.push(`the side name is not ${rowAxis}`);
  // Read with the head on the left: the letters run up, so the name is taller than wide and turned half way round.
  if (text.height <= text.width || getComputedStyle(name).writingMode !== 'vertical-rl' || new DOMMatrix(getComputedStyle(name).transform).a > -0.99) found.push('the side name does not read bottom to top');
  if (!near(middle(text.top, text.bottom), middle(rows[0].top, rows.at(-1)!.bottom))) found.push(`the side name stands ${Math.round(middle(text.top, text.bottom) - middle(rows[0].top, rows.at(-1)!.bottom))}px off the middle of its rows`);
  if (!near(middle(text.left, text.right), middle(cell.left, cell.right))) found.push(`the side name stands ${Math.round(middle(text.left, text.right) - middle(cell.left, cell.right))}px off the middle of its column`);
  if (text.height > rows.at(-1)!.bottom - rows[0].top) found.push('the side name is longer than its rows');
  // 1.75rem, 1.125rem below 34rem, and down to .75rem only for enlarged text or the text-spacing overrides. A
  // matrix of examples gives its two columns all the room on a phone, so there the column is .75rem (spec, Second batch).
  const style = getComputedStyle(figure);
  const wide = figure.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) >= 34 * rem;
  const roomy = kind === 'levels' && rem === 16 && !parseFloat(style.letterSpacing);
  const [least, most] = wide ? [1.75, 1.75] : [roomy ? 1.125 : 0.75, 1.125];
  if (cell.width < least * rem - 1 || cell.width > most * rem + 1) found.push(`the column of the side name is ${(cell.width / rem).toFixed(2)}rem wide`);
  return found;
}

/** Problems with how a matrix of examples is drawn: two equal columns, each name over its words, and the strong cells told apart by fill and weight. */
function examplesDrawing({ id, entries }: ExamplesData) {
  const found: string[] = [];
  const figure = document.querySelector(`figure[data-diagram="matrix"]:has(> #dg-${id})`);
  if (!figure) return [`no matrix ${id}`];
  const box = (element: Element) => element.getBoundingClientRect();
  const colour = (token: string) => {
    const probe = document.createElement('i');
    probe.style.color = `var(--${token})`;
    figure.append(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  };
  const near = (a: number, b: number) => Math.abs(a - b) <= 1;
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const style = getComputedStyle(figure);
  const wide = figure.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) >= 34 * rem;
  // On a phone the columns grow to their longest word with enlarged text or the text-spacing overrides.
  const roomy = wide || rem === 16 && !parseFloat(style.letterSpacing);
  const rows = [...figure.querySelectorAll('tbody tr')].map((row) => [...row.querySelectorAll('td')]);
  if (rows.map((row) => row.length).join() !== entries.map(({ cells }) => cells.length).join()) return ['a cell is missing'];
  entries.forEach(({ cells }, row) => cells.forEach(({ name, words, strong }, column) => {
    const cell = rows[row][column];
    const [title, text] = [cell.firstElementChild!, cell.lastElementChild!];
    if (title.textContent !== name || text.textContent !== words) found.push(`the cell of "${name}" holds "${title.textContent}" and "${text.textContent}"`);
    if (getComputedStyle(cell).backgroundColor !== colour(strong ? 'dg-part-strong' : 'dg-low')) found.push(`"${name}" has the wrong fill`);
    if (Number(getComputedStyle(title).fontWeight) >= 700 !== Boolean(strong)) found.push(`"${name}" has the wrong weight`);
    if (box(text).top < box(title).bottom - 1) found.push(`the words of "${name}" are not under it`);
    if (box(cell).height < 4.5 * rem - 0.5) found.push(`the cell of "${name}" is ${Math.round(box(cell).height)}px tall`);
    const [before, above] = [rows[row][column - 1], rows[row - 1]?.[column]];
    const gap = wide ? 4 : 2;
    const apart = wide ? gap * rem / 16 : gap;
    if (before && roomy && !near(box(cell).width, box(before).width)) found.push('the two columns have different widths');
    if (before && !near(box(cell).left - box(before).right, apart) || above && !near(box(cell).top - box(above).bottom, apart)) found.push(`"${name}" is not ${gap}px from its neighbours`);
  }));
  return found;
}

/** Problems with how a chain of steps is drawn: boxes of one size in order, each with its head and body, an arrow between two, and the mark once in every step. */
function stepsDrawing({ id, steps = [], mark }: BlocksData) {
  const found: string[] = [];
  const figure = document.querySelector(`figure[data-diagram="blocks"]:has(> #dg-${id})`);
  const chain = figure?.querySelector('.dg-chain');
  if (!figure || !chain) return [`no steps ${id}`];
  const box = (element: Element) => element.getBoundingClientRect();
  const words = (element: Element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return range.getBoundingClientRect();
  };
  const colour = (token: string) => {
    const probe = document.createElement('i');
    probe.style.color = `var(--${token})`;
    figure.append(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  };
  const near = (a: number, b: number) => Math.abs(a - b) <= 1;
  const middle = (start: number, end: number) => (start + end) / 2;
  const weight = (element: Element) => Number(getComputedStyle(element).fontWeight);
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const spacing = parseFloat(getComputedStyle(figure).letterSpacing) || 0;
  const width = box(chain).width;
  const [across, stacked] = [width >= 34 * rem, width < 14.5 * rem];

  const items = [...chain.querySelectorAll('.dg-chain-step')];
  if (items.length !== steps.length) return [`${items.length} steps for ${steps.length}`];
  const rects = items.map(box);
  if (!near(rects[0].left, box(chain).left) || !near(rects.at(-1)!.right, box(chain).right)) found.push('the steps do not span the drawing');
  rects.slice(1).forEach((rect, index) => {
    const before = rects[index];
    const [gap, level] = across
      ? [near(rect.left - before.right, 2 * rem), near(rect.top, before.top) && near(rect.bottom, before.bottom)]
      // With the text-spacing overrides the line of the arrow is taller.
      : [spacing ? rect.top - before.bottom > 1.375 * rem - 1 : near(rect.top - before.bottom, 1.375 * rem), near(rect.left, before.left)];
    if (!gap || !level || !near(rect.width, before.width)) found.push(`"${steps[index + 1].name}" does not stand ${across ? 'beside' : 'under'} "${steps[index].name}"`);
  });

  const arrows = [...chain.querySelectorAll<HTMLElement>('.dg-arrow-across')].filter((arrow) => arrow.innerText.trim());
  if (arrows.length !== steps.length - 1) found.push(`${arrows.length} arrows between ${steps.length} steps`);
  else {
    arrows.forEach((arrow, index) => {
      const [from, to, at, { name }] = [rects[index], rects[index + 1], words(arrow), steps[index]];
      if (!arrow.closest('[aria-hidden="true"]')) found.push('an arrow is read aloud');
      if (arrow.innerText.trim() !== (across ? '→' : '↓')) found.push(`the arrow after "${name}" points the wrong way`);
      const between = across
        ? at.left >= from.right && at.right <= to.left && near(middle(at.top, at.bottom), middle(from.top, from.bottom))
        : at.top >= from.bottom - 1 && at.bottom <= to.top + 1 && near(middle(at.left, at.right), middle(from.left, from.right));
      if (!between) found.push(`the arrow after "${name}" does not stand between its steps`);
    });
  }

  steps.forEach(({ name, where, shows, words: says }, index) => {
    const item = items[index];
    const [head, body] = ['.dg-chain-head', '.dg-chain-body'].map((part) => item.querySelector(part)!);
    const [title, place, [shown, text]] = [head.firstElementChild!, head.lastElementChild!, [...body.children]];
    const read = [title, place, shown, text].map((part) => part.textContent);
    if (read.join('|') !== [name, where, shows, says].join('|')) found.push(`step ${index + 1} reads ${read.join(', ')}`);
    const style = getComputedStyle(item);
    if (style.borderTopStyle !== 'solid' || style.borderTopWidth !== '1px' || style.borderTopColor !== colour('dg-part-edge')) found.push(`"${name}" has no 1px edge`);
    if (style.backgroundColor !== colour('surface') || getComputedStyle(body).backgroundColor !== colour('dg-part')) found.push(`"${name}" has the wrong fill`);
    if (weight(title) < 700 || weight(place) >= 700 || weight(shown) !== 500) found.push(`"${name}" has the wrong weight`);
    // The body under the head side by side and stacked, and beside a head of 5.5rem in between.
    const [top, under, inside] = [box(head), box(body), { left: rects[index].left + 1, right: rects[index].right - 1 }];
    const placed = near(top.left, inside.left) && near(under.right, inside.right) && (across || stacked
      ? near(under.top, top.bottom) && near(under.left, top.left) && near(under.right, top.right)
      : near(under.left, top.right) && near(under.top, top.top) && near(top.width, 5.5 * rem));
    if (!placed) found.push(`the body of "${name}" is in the wrong place`);
    // A word keeps its part's padding, and only its part with enlarged text or the text-spacing overrides. It
    // breaks only with both, on a phone (spec, Second batch).
    for (const [part, holder] of [[title, head], [place, head], [shown, body], [text, body]]) {
      const edge = stacked || spacing ? 0 : parseFloat(getComputedStyle(holder).paddingLeft);
      const [ink, rect] = [words(part), box(holder)];
      if (ink.left < rect.left + edge - 0.5 || ink.right - spacing > rect.right - edge + 0.5) found.push(`"${part.textContent}" runs out of its part in "${name}"`);
      const texts = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
      while (texts.nextNode() && !(stacked && spacing)) {
        for (const { 0: word, index: at } of texts.currentNode.textContent!.matchAll(/[\p{L}\p{N}]{2,}/gu)) {
          const range = document.createRange();
          range.setStart(texts.currentNode, at);
          range.setEnd(texts.currentNode, at + word.length);
          if (new Set([...range.getClientRects()].map((line) => Math.round(line.top))).size > 1) found.push(`"${word}" breaks over two lines in "${name}"`);
        }
      }
    }
    const marks = [...item.querySelectorAll('.dg-chain-mark')];
    if (marks.length !== (mark ? 1 : 0)) found.push(`"${name}" draws ${marks.length} marks`);
    for (const each of marks) {
      const drawn = getComputedStyle(each);
      if (each.textContent !== mark) found.push(`the mark of "${name}" reads "${each.textContent}"`);
      if (drawn.backgroundColor !== colour('dg-mark') || drawn.color !== colour('surface') || weight(each) < 700) found.push(`the mark of "${name}" is not a filled box`);
      if (each.getClientRects().length !== 1) found.push(`the mark of "${name}" breaks over two lines`);
    }
  });
  return found;
}

/** Problems with how blocks are drawn: equal boxes per row, parts inside, words inside, an arrow for every link, and a line for every result of a report. */
function blocksDrawing({ id, tiers, panels }: BlocksData) {
  const found: string[] = [];
  const figure = document.querySelector(`figure[data-diagram="blocks"]:has(> #dg-${id})`);
  if (!figure) return [`no blocks ${id}`];
  const box = (element: Element) => element.getBoundingClientRect();
  const colour = (token: string) => {
    const probe = document.createElement('i');
    probe.style.color = `var(--${token})`;
    figure.append(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  };
  const words = (element: Element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return range.getBoundingClientRect();
  };
  /** Where the drawn letters of an element start and end: not the words only a screen reader gets, nor the blank that letter spacing adds after the last letter. */
  const ink = (element: Element) => {
    const edges: Array<{ left: number; right: number }> = [];
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const text = walker.currentNode;
      if (!text.textContent!.trim() || text.parentElement!.closest('.visually-hidden')) continue;
      const range = document.createRange();
      range.selectNode(text);
      const { left, right } = range.getBoundingClientRect();
      edges.push({ left, right: right - (parseFloat(getComputedStyle(text.parentElement!).letterSpacing) || 0) });
    }
    return { left: Math.min(...edges.map(({ left }) => left)), right: Math.max(...edges.map(({ right }) => right)) };
  };
  const outside = (element: Element, holder: DOMRect, edge: number) => {
    const { left, right } = ink(element);
    return left < holder.left + edge - 0.5 || right > holder.right - edge + 0.5;
  };
  const near = (a: number, b: number) => Math.abs(a - b) <= 1;
  const middle = ({ left, right }: DOMRect) => (left + right) / 2;
  const isBold = (element: Element) => Number(getComputedStyle(element).fontWeight) >= 700;
  /** The text an element shows: an arrow between boxes holds a → and a ↓, and draws one of them. */
  const drawnText = (element: Element) => (element as HTMLElement).innerText.trim();
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const card = getComputedStyle(figure);
  const content = figure.clientWidth - parseFloat(card.paddingLeft) - parseFloat(card.paddingRight);
  const wide = content >= 34 * rem;
  // With the text-spacing overrides a long word may use its part's padding. Otherwise it keeps all of it.
  const spaced = parseFloat(getComputedStyle(figure).letterSpacing) > 0;
  const padding = (element: Element) => (spaced ? 0 : parseFloat(getComputedStyle(element).paddingLeft));

  const roots = [...figure.querySelectorAll('.dg-blocks')];
  const drawings = [tiers, ...(panels ?? []).map((panel) => panel.tiers)].flatMap((drawing) => (drawing ? [drawing] : []));
  if (roots.length !== drawings.length) found.push(`${roots.length} drawings for ${drawings.length}`);
  drawings.forEach((drawing, index) => {
    const root = roots[index];
    if (!root) return;
    const rows = [...root.querySelectorAll(':scope > .dg-tier')].map((row) => [...row.querySelectorAll(':scope > .dg-box')]);
    if (rows.map((row) => row.length).join() !== drawing.map((row) => row.length).join()) {
      found.push('a box is missing');
      return;
    }
    const arrows = [...root.querySelectorAll('.dg-arrow-across, .dg-arrows-down > span')].filter((arrow) => drawnText(arrow));
    const links = drawing.flat().filter(({ linkTo }) => linkTo).length;
    if (arrows.length !== links) found.push(`${arrows.length} arrows for ${links} links`);
    if (arrows.some((arrow) => !arrow.closest('[aria-hidden="true"]'))) found.push('an arrow is read aloud');
    const free = new Set(arrows);

    drawing.forEach((row, tier) => {
      const elements = rows[tier];
      const rects = elements.map(box);
      const stacked = rects.length > 1 && rects[1].top >= rects[0].bottom;
      const gap = (stacked || !wide ? 0.5 : 1) * rem;
      if (!near(rects[0].left, box(root).left) || !near(rects.at(-1)!.right, box(root).right)) found.push(`row ${tier + 1} does not span the drawing`);
      rects.slice(1).forEach((rect, at) => {
        const before = rects[at];
        if (stacked ? rect.top - before.bottom < gap - 1 : rect.left - before.right < gap - 1) found.push(`"${row[at + 1].title}" is too close to "${row[at].title}"`);
        if (!near(rect.width, before.width) || !stacked && (!near(rect.top, before.top) || !near(rect.bottom, before.bottom))) found.push(`row ${tier + 1} has uneven boxes`);
      });
      row.forEach(({ title, strong, parts = [], linkTo }, column) => {
        const [element, rect] = [elements[column], rects[column]];
        const target = drawing.flat().find((each) => each.id === linkTo?.target);
        const heading = element.querySelector('.dg-box-title')!;
        const said = `${title}${linkTo ? `, ${linkTo.label} ${target?.title ?? 'nothing'}` : ''}`;
        if (heading.textContent!.trim() !== said) found.push(`"${title}" reads as "${heading.textContent!.trim()}"`);
        if (isBold(heading) !== Boolean(strong)) found.push(`"${title}" has the wrong weight`);
        if (getComputedStyle(element).backgroundColor !== colour(strong ? 'dg-part-strong' : 'surface')) found.push(`"${title}" has the wrong fill`);
        if (outside(heading, rect, 1 + padding(element))) found.push(`"${title}" runs out of its box`);
        const inner = [...element.querySelectorAll('.dg-part')];
        if (inner.length !== parts.length) found.push(`"${title}" draws ${inner.length} parts for ${parts.length}`);
        inner.forEach((part, at) => {
          const partRect = box(part);
          if (partRect.left < rect.left + 1 || partRect.right > rect.right - 1 || partRect.top < box(heading).bottom || partRect.bottom > rect.bottom - 1) found.push(`"${parts[at].name}" is not inside "${title}"`);
          if (outside(part, partRect, padding(part))) found.push(`"${parts[at].name}" runs out of its part in "${title}"`);
          const fill = strong ? 'surface' : parts[at].strong ? 'dg-part-strong' : 'dg-part';
          if (getComputedStyle(part).backgroundColor !== colour(fill) || isBold(part.firstElementChild!) !== Boolean(parts[at].strong)) found.push(`"${parts[at].name}" in "${title}" has the wrong emphasis`);
        });
        if (!linkTo) return;
        // An arrow stands between its two boxes: beside its own box, or under the row for a link down.
        const across = row[column + 1]?.id === linkTo.target;
        const end = across ? elements[column + 1] : rows[tier + 1]?.[0];
        const bottom = Math.max(...rects.map((each) => each.bottom));
        const own = end && [...free].find((arrow) => {
          const to = box(end);
          const at = words(arrow);
          if (across && !stacked) return at.left >= rect.right - 1 && at.right <= to.left + 1 && at.top >= rect.top && at.bottom <= rect.bottom;
          return at.top >= (across ? rect.bottom : bottom) - 1 && at.bottom <= to.top + 1 && (stacked || across || near(middle(at), middle(rect)));
        });
        if (!own) found.push(`no arrow runs from "${title}" to "${target?.title ?? linkTo.target}"`);
        else {
          free.delete(own);
          if (drawnText(own) !== (across && !stacked ? '→' : '↓')) found.push(`the arrow from "${title}" points the wrong way`);
        }
      });
    });
  });

  const reports = [...figure.querySelectorAll('.dg-report')];
  const listed = (panels ?? []).flatMap(({ name, report }) => (report ? [{ name, report }] : []));
  if (reports.length !== listed.length) found.push(`${reports.length} reports for ${listed.length}`);
  else {
    listed.forEach(({ name, report }, index) => {
      const lines = [...reports[index].children];
      const edge = getComputedStyle(reports[index]);
      if (edge.borderTopStyle !== 'solid' || edge.borderTopWidth !== '1px' || edge.borderTopColor !== colour('dg-part-edge')) found.push(`the report of "${name}" has no 1px edge`);
      if (lines.length !== report.length) {
        found.push(`the report of "${name}" has ${lines.length} lines for ${report.length}`);
        return;
      }
      lines.forEach((line, at) => {
        const [title, result] = [line.firstElementChild!, line.lastElementChild!];
        const [rect, text, end, failed] = [box(line), words(title), words(result), report[at].result === 'Failed'];
        if (title.textContent !== report[at].name || result.textContent !== report[at].result) found.push(`line ${at + 1} of "${name}" reads ${title.textContent}, ${result.textContent}`);
        if (getComputedStyle(line).backgroundColor !== colour(failed ? 'dg-part-strong' : 'dg-low')) found.push(`"${report[at].name}" has the wrong fill`);
        if (isBold(result) !== failed || isBold(title) || getComputedStyle(result).color !== colour(failed ? 'text' : 'text2')) found.push(`"${report[at].name}" has the wrong emphasis`);
        if (rect.height < 2.75 * rem - 0.5) found.push(`"${report[at].name}" is ${Math.round(rect.height)}px tall`);
        if (at && !near(rect.top - box(lines[at - 1]).bottom, 2)) found.push(`"${report[at].name}" is not 2px under the line before`);
        // The result ends its line. With enlarged text on a phone it stands under the title.
        const placed = content < 14.5 * rem
          ? end.top >= text.bottom - 1 && near(end.left, text.left)
          : end.left >= text.right && near((end.top + end.bottom) / 2, (rect.top + rect.bottom) / 2) && near(ink(result).right, rect.right - parseFloat(getComputedStyle(line).paddingRight) - (parseFloat(getComputedStyle(result).letterSpacing) || 0));
        if (!placed) found.push(`${report[at].result} is not at the end of "${report[at].name}"`);
        if (outside(line, rect, padding(line))) found.push(`"${report[at].name}" runs out of its line`);
      });
    });
  }

  const results = [...figure.querySelectorAll('.dg-result')];
  if (results.map((result) => result.textContent).join() !== (panels ?? []).map(({ result }) => result).join()) found.push('a result line is missing');
  if (panels) {
    const [before, after] = [...figure.querySelectorAll('.dg-panel')].map(box);
    if (wide) {
      if (!near(after.left - before.right, 2 * rem)) found.push('the panels are not side by side');
      if (!near(box(results[0]).top, box(results[1]).top)) found.push('the result lines are not level');
    } else if (after.top < before.bottom) found.push('the panels are not stacked, before first');
    if (results.some((result) => !isBold(result))) found.push('a result line is not bold');
  }
  return found;
}

/** Problems with how a number line is drawn, in each rendering that shows: boxes, bands over their values, a line at every rule change. */
function numberLineDrawing({ id, bands, two, three }: NumberLineData & ReturnType<typeof lineValues>) {
  const found: string[] = [];
  const figure = document.querySelector(`figure[data-diagram="number-line"]:has(> #dg-${id})`);
  if (!figure) return [`no number line ${id}`];
  const drawn = [...figure.querySelectorAll('.dg-line')].filter((element) => element.getBoundingClientRect().width > 0);
  if (!drawn.length) found.push('no line is visible');
  const probe = document.createElement('div');
  probe.style.color = 'var(--dg-mark)';
  figure.append(probe);
  const ink = getComputedStyle(probe).color;
  probe.remove();
  const box = (part: Element) => part.getBoundingClientRect();
  for (const element of drawn) {
    const items = [...element.querySelectorAll('.dg-values > li')];
    const numbers = items.map((item) => parseInt(item.textContent!, 10));
    // Values run left to right, or top to bottom where the text is enlarged on a phone.
    const upright = box(items[1]).top >= box(items[0]).bottom;
    const start = upright ? 'top' : 'left';
    const end = upright ? 'bottom' : 'right';
    const at = (value: number) => box(items[numbers.indexOf(value)]);
    items.forEach((item, index) => {
      if (index && box(item)[start] < box(items[index - 1])[end] + 1) found.push(`${numbers[index]} is under 1px from ${numbers[index - 1]}`);
      const style = getComputedStyle(item);
      const [filledBox, hollowBox] = [two.includes(numbers[index]), three.includes(numbers[index])];
      const filled = style.backgroundColor === ink;
      const hollow = !filled && parseFloat(style.borderTopWidth) === 2 && style.borderTopColor === ink;
      if (filled !== filledBox) found.push(`${numbers[index]} is ${filled ? '' : 'not '}a filled box`);
      if (hollow !== hollowBox) found.push(`${numbers[index]} is ${hollow ? '' : 'not '}a hollow box`);
      if ((filledBox || hollowBox) !== Number(style.fontWeight) >= 700) found.push(`${numbers[index]} has the wrong weight`);
    });
    const [first, last] = [numbers[0], numbers.at(-1)!];
    const shown = bands.filter(({ from, to }) => from <= last && to >= first);
    const bandBoxes = [...element.querySelectorAll('.dg-bands > li')];
    if (bandBoxes.map((band) => band.textContent!.trim()).join() !== shown.map(({ label }) => label).join()) found.push(`the bands over ${first} to ${last} are not ${shown.map(({ label }) => label).join(', ')}`);
    else {
      shown.forEach((band, index) => {
        const [from, to] = [Math.max(band.from, first), Math.min(band.to, last)];
        if (!(box(bandBoxes[index])[start] <= at(from)[start] + 4 && box(bandBoxes[index])[end] >= at(to)[end] - 4)) found.push(`the band over ${from} to ${to} does not cover its values`);
      });
    }
    const rules = bands.slice(1).map(({ from }) => from).filter((from) => numbers.includes(from) && numbers.includes(from - 1));
    const edges = [...element.querySelectorAll('.dg-boundary')];
    if (edges.length !== rules.length) found.push(`${edges.length} lines for ${rules.length} rule changes`);
    edges.forEach((edge, index) => {
      const [before, after, rect] = [at(rules[index] - 1), at(rules[index]), box(edge)];
      if (rect[end] - rect[start] !== 2) found.push(`the line at ${rules[index]} is ${rect[end] - rect[start]}px wide`);
      if (rect[start] < before[end] || rect[end] > after[start]) found.push(`the line at ${rules[index]} is not between ${rules[index] - 1} and ${rules[index]}`);
      // The line runs through both rows: from the bands' far side to the values' far side.
      const [side, far] = upright ? ['left', 'right'] as const : ['top', 'bottom'] as const;
      const parts = [...bandBoxes, ...items].map(box);
      if (rect[side] > Math.min(...parts.map((part) => part[side])) + 0.5 || rect[far] < Math.max(...parts.map((part) => part[far])) - 0.5) {
        found.push(`the line at ${rules[index]} does not run through the bands and the values`);
      }
    });
  }
  return found;
}
