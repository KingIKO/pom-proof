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

/**
 * Puts each table of a rendered page in a box of its own, which scrolls sideways when the table is
 * wider than the text. The box takes focus so a keyboard can scroll it. Its name is the one the
 * author gave, or else the column heads, with the heading it is under when another table of the page has
 * that name too. `setupTables` drops the focus stop while the table fits.
 */
export function boxTables(html: string) {
  const names = [...html.matchAll(tables)].map(([whole, label, boxed]) => label ?? nameOf(boxed ?? whole));
  let at = 0;
  return html.replace(tables, (whole, _label: string | undefined, boxed: string | undefined, start: number) => {
    const name = names[at++]!;
    const heading = names.indexOf(name) === names.lastIndexOf(name) ? undefined : texts(html.slice(0, start), headings).at(-1);
    return `<div class="study-table" role="group" aria-label="${name}${heading ? ` (${heading})` : ''}" tabindex="0" data-study-table>${boxed ?? whole}</div>`;
  });
}

/**
 * Takes the highlighter's focus stop off the code blocks of a rendered page. Their lines wrap, so a
 * block never scrolls and a keyboard has nothing to do there.
 */
export function dropCodeStops(html: string) {
  return html.replace(codeStops, '$1');
}
