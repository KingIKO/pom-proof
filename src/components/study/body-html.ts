/** A table, with the box a page's author already put around it, if any. */
const tables = /<div class="dg-scroll"[^>]* aria-label="([^"]*)"[^>]*>\s*(<table\b[^>]*>[\s\S]*?<\/table>)\s*<\/div>|<table\b[^>]*>[\s\S]*?<\/table>/g;
const heads = /<th\b[^>]*>([\s\S]*?)<\/th>/g;
const codeStops = /(<pre class="astro-code[^>]*?) tabindex="0"/g;

/** "Table: Model, When to run it", from the column heads. */
function nameOf(table: string) {
  // The text is already escaped for HTML, except for the quotes an attribute cannot hold.
  const names = [...table.matchAll(heads)].map(([, head]) => head.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim());
  return `Table: ${names.filter(Boolean).join(', ')}`.replaceAll('"', '&quot;');
}

/**
 * Puts each table of a rendered page in a box of its own, which scrolls sideways when the table is
 * wider than the text. The box takes focus so a keyboard can scroll it. Its name is the one the
 * author gave, or else the column heads. `setupTables` drops the focus stop while the table fits.
 */
export function boxTables(html: string) {
  return html.replace(tables, (whole, label: string | undefined, boxed: string | undefined) => {
    const table = boxed ?? whole;
    return `<div class="study-table" role="group" aria-label="${label ?? nameOf(table)}" tabindex="0" data-study-table>${table}</div>`;
  });
}

/**
 * Takes the highlighter's focus stop off the code blocks of a rendered page. Their lines wrap, so a
 * block never scrolls and a keyboard has nothing to do there.
 */
export function dropCodeStops(html: string) {
  return html.replace(codeStops, '$1');
}
