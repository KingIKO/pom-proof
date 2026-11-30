/**
 * Splits serialized HTML into indented lines for reading. A line breaks only where the source has
 * whitespace between nodes or where a block-level box starts or ends; text stays as written, so
 * inline text such as `Waiting for <strong>storage</strong>` keeps its spacing. Indentation is the
 * line's `depth` and no part of its tokens, and `gap` says whether the source has whitespace after the line:
 * joining the tokens with a newline at each gap parses back to the same document.
 */
export type TokenKind = 'tag' | 'attribute' | 'value' | 'comment' | 'text';
/** `element` is set on a start tag: the element's place in document order, as in `querySelectorAll('*')`. */
export interface Token { text: string; kind: TokenKind; element?: number }
export interface Line { depth: number; tokens: Token[]; gap: boolean }
export interface DiffLine { line: Line; change: 'same' | 'added' | 'removed' }

type Text = { type: 'text'; text: string };
type Comment = { type: 'comment'; text: string };
/** `name` is lower case for lookups; `tag` is as written, since SVG names such as `linearGradient` keep their case. */
type Element = { type: 'element'; name: string; tag: string; open: Token[]; children: Node[]; closed: boolean };
type Node = Text | Comment | Element;

const voids = new Set('area base br col embed hr img input link meta source track wbr'.split(' '));
const rawText = new Set('iframe noembed noframes script style xmp'.split(' '));
const verbatim = new Set([...rawText, 'pre', 'textarea', 'listing']);
const blocks = new Set((
  'address article aside blockquote body caption center col colgroup dd details dialog dir div dl dt fieldset figcaption '
  + 'figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr html legend li main menu nav ol optgroup option p pre script '
  + 'search section style summary table tbody td tfoot th thead tr ul'
).split(' '));

// A space, tab or newline collapses; a no-break space is text.
const space = '[\\t\\n\\f\\r ]';
const isBlank = (text: string) => new RegExp(`^${space}*$`).test(text);
const leading = (text: string) => new RegExp(`^${space}*`).exec(text)![0];
const trailing = (text: string) => (isBlank(text) ? '' : new RegExp(`${space}*$`).exec(text)![0]);
const isBlock = (node: Node | undefined) => node?.type === 'element' && blocks.has(node.name);

function openTokens(source: string, element: number | undefined): Token[] {
  const name = /^<[^\s/>]+/.exec(source)![0];
  const tokens: Token[] = [{ text: name, kind: 'tag', element }];
  for (const [, gap, attribute, value] of source.slice(name.length).matchAll(/(\s+)([^\s=/>]+)(?:="([^"]*)")?/g)) {
    tokens.push({ text: gap!, kind: 'text' }, { text: attribute!, kind: 'attribute' });
    if (value) tokens.push({ text: '=', kind: 'text' }, { text: `"${value}"`, kind: 'value' });
  }
  return [...tokens, { text: '>', kind: 'tag' }];
}

function parse(html: string): Node[] {
  const root: Node[] = [];
  const open: Element[] = [];
  const token = /<!--[^]*?-->|<\/[^>]*>|<[a-z](?:[^"'>]|"[^"]*"|'[^']*')*>|[^<]+|</gi;
  let elements = 0;
  const add = (node: Node) => (open.at(-1)?.children ?? root).push(node);
  for (let match = token.exec(html); match; match = token.exec(html)) {
    const [text] = match;
    if (text.startsWith('<!--')) add({ type: 'comment', text });
    else if (text.startsWith('</')) {
      const name = text.slice(2, -1).trim().toLowerCase();
      const at = open.findLastIndex((element) => element.name === name);
      if (at >= 0) open.splice(at);
    } else if (/^<[a-z]/i.test(text)) {
      const tag = /^<([^\s/>]+)/.exec(text)![1]!;
      const name = tag.toLowerCase();
      // A template's content is a document of its own, which querySelectorAll does not enter.
      const index = open.some((ancestor) => ancestor.name === 'template') ? undefined : elements++;
      const element: Element = { type: 'element', name, tag, open: openTokens(text, index), children: [], closed: !voids.has(name) };
      add(element);
      if (voids.has(name)) continue;
      open.push(element);
      if (rawText.has(name)) {
        const end = html.toLowerCase().indexOf(`</${name}`, token.lastIndex);
        const raw = html.slice(token.lastIndex, end < 0 ? undefined : end);
        if (raw) element.children.push({ type: 'text', text: raw });
        token.lastIndex = end < 0 ? html.length : end;
      }
    } else add({ type: 'text', text });
  }
  return root;
}

export function formatHtml(html: string): Line[] {
  const lines: Line[] = [{ depth: 0, tokens: [], gap: false }];
  const write = (...tokens: Token[]) => lines.at(-1)!.tokens.push(...tokens.filter(({ text }) => text));
  const breakLine = (depth: number, gap: boolean) => {
    lines.at(-1)!.gap = gap;
    lines.push({ depth, tokens: [], gap: false });
  };
  const closeTag = (element: Element) => {
    if (element.closed) write({ text: `</${element.tag}>`, kind: 'tag' });
  };

  function writeText(text: string, depth: number) {
    const parts = text.split(new RegExp(`[\\t\\f\\r ]*\\n${space}*`));
    parts.forEach((part, index) => {
      if (index) breakLine(depth, true);
      write({ text: part, kind: 'text' });
    });
  }

  /** `asWritten` is set inside an element such as `pre`, where every space counts. */
  function writeElement(element: Element, depth: number, asWritten = verbatim.has(element.name)) {
    write(...element.open);
    if (asWritten) {
      for (const child of element.children) {
        if (child.type === 'element') writeElement(child, 0, true);
        else child.text.split('\n').forEach((part, index) => {
          if (index) breakLine(0, true);
          write({ text: part, kind: child.type });
        });
      }
    } else writeChildren(element.children, depth, isBlock(element), element);
    closeTag(element);
  }

  /** `depth` is the parent's; its children sit one step in, except at the root (no `parent`). */
  function writeChildren(children: Node[], depth: number, block: boolean, parent?: Element) {
    const inner = parent ? depth + 1 : depth;
    const mixed = children.some((child) => child.type === 'text' && !isBlank(child.text));
    const broken = !parent
      || children.some((child) => isBlock(child) || (child.type === 'text' && child.text.includes('\n')))
      || (block && !mixed && children.some(({ type }) => type === 'element'));
    const content = children.filter((child) => child.type !== 'text' || !isBlank(child.text));
    if (!broken || !content.length) {
      for (const child of children) {
        if (child.type === 'element') writeElement(child, depth);
        else if (child.type === 'text') writeText(child.text, depth);
        else write({ text: child.text, kind: 'comment' });
      }
      return;
    }

    /** Whitespace between two neighbours, or between an edge of the parent and its first or last child. */
    const between = (before: Node | undefined, after: Node | undefined) => {
      const from = before ? children.indexOf(before) + 1 : 0;
      const to = after ? children.indexOf(after) : children.length;
      const blank = children.slice(from, to).map((child) => (child.type === 'text' ? child.text : '')).join('');
      return (before?.type === 'text' ? trailing(before.text) : '') + blank + (after?.type === 'text' ? leading(after.text) : '');
    };
    const breaks = (gap: string, before: Node | undefined, after: Node | undefined) =>
      gap.includes('\n') || isBlock(before) || isBlock(after) || ((!before || !after) && block) || (gap !== '' && !mixed);

    let previous: Node | undefined;
    for (const child of [...content, undefined]) {
      const gap = between(previous, child);
      const breakHere = breaks(gap, previous, child);
      const edge = !previous || !child;
      if (breakHere) {
        if (parent || !edge) breakLine(child ? inner : depth, gap !== '');
      } else write({ text: gap, kind: 'text' });
      if (child?.type === 'element') writeElement(child, inner);
      else if (child?.type === 'comment') write({ text: child.text, kind: 'comment' });
      else if (child) writeText(child.text.slice(leading(child.text).length, child.text.length - trailing(child.text).length), inner);
      previous = child;
    }
  }

  writeChildren(parse(html.trim()), 0, true);
  return lines;
}

const lineText = (line: Line) => line.tokens.map(({ text }) => text).join('');

/** The lines of `next`, with the lines only `base` has before the ones that took their place. Indentation is not compared. */
export function diffLines(base: Line[], next: Line[]): DiffLine[] {
  const [a, b] = [base.map(lineText), next.map(lineText)];
  // common[i][j] is the longest common run of lines from a[i] and b[j] on.
  const common = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      common[i]![j] = a[i] === b[j] ? common[i + 1]![j + 1]! + 1 : Math.max(common[i + 1]![j]!, common[i]![j + 1]!);
    }
  }
  const rows: DiffLine[] = [];
  for (let i = 0, j = 0; i < a.length || j < b.length;) {
    if (i < a.length && j < b.length && a[i] === b[j]) { rows.push({ line: next[j]!, change: 'same' }); i += 1; j += 1; }
    else if (i < a.length && (j === b.length || common[i + 1]![j]! >= common[i]![j + 1]!)) { rows.push({ line: base[i]!, change: 'removed' }); i += 1; }
    else { rows.push({ line: next[j]!, change: 'added' }); j += 1; }
  }
  return rows;
}
