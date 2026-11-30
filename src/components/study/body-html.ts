/** A table, with the box a page's author already put around it, if any. */
const tables = /<div class="dg-scroll"[^>]* aria-label="([^"]*)"[^>]*>\s*(<table\b[^>]*>[\s\S]*?<\/table>)\s*<\/div>|<table\b[^>]*>[\s\S]*?<\/table>/g;
const heads = /<th\b[^>]*>([\s\S]*?)<\/th>/g;
const headings = /<h[2-6]\b[^>]*>([\s\S]*?)<\/h[2-6]>/g;
const codeStops = /(<pre class="astro-code[^>]*?) tabindex="0"/g;

/** The text each match of a pattern holds, already escaped for HTML, with the quotes an attribute cannot hold. */
const texts = (html: string, pattern: RegExp) =>
  [...html.matchAll(pattern)].map(([, text]) => text.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().replaceAll('"', '&quot;'));

/** "Table: Model, When to run it", from the column heads. */
const nameOf = (table: string) => `Table: ${texts(table, heads).filter(Boolean).join(', ')}`;

/** The names, with those that more than one table has changed by `change`. */
const tellApart = (names: string[], change: (name: string, at: number) => string) =>
  names.map((name, at) => (names.indexOf(name) === names.lastIndexOf(name) ? name : change(name, at)));

/**
 * Puts each table of a rendered page in a box of its own, which scrolls sideways when the table is
 * wider than the text. The box takes focus so a keyboard can scroll it. Its name is the one the
 * author gave, or else the column heads. Tables of a page that share a name add the heading they are under,
 * and then a count when they share that too. `setupTables` drops the focus stop while the table fits.
 */
export function boxTables(html: string) {
  const found = [...html.matchAll(tables)];
  const plain = found.map(([whole, label, boxed]) => label ?? nameOf(boxed ?? whole));
  const headed = tellApart(plain, (name, at) => {
    const heading = texts(html.slice(0, found[at]!.index), headings).at(-1);
    return heading ? `${name} (${heading})` : name;
  });
  const names = tellApart(headed, (name, at) => {
    const same = headed.flatMap((each, place) => (each === name ? [place] : []));
    return `${name}, ${same.indexOf(at) + 1} of ${same.length}`;
  });
  let next = 0;
  return html.replace(tables, (whole, _label: string | undefined, boxed: string | undefined) =>
    `<div class="study-table" role="group" aria-label="${names[next++]}" tabindex="0" data-study-table>${boxed ?? whole}</div>`);
}

/**
 * Takes the highlighter's focus stop off the code blocks of a rendered page. Their lines wrap, so a
 * block never scrolls and a keyboard has nothing to do there.
 */
export function dropCodeStops(html: string) {
  return html.replace(codeStops, '$1');
}
