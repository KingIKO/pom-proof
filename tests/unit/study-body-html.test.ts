import { describe, expect, it } from 'vitest';
import { boxTables, dropCodeStops } from '../../src/components/study/body-html';

const table = (heads: string, attributes = '') => `<table${attributes}>\n<thead>\n<tr>\n${heads}\n</tr>\n</thead>\n<tbody>\n<tr>\n<td>1</td>\n</tr>\n</tbody>\n</table>`;

describe('dropCodeStops', () => {
  it('takes the focus stop off highlighted code and leaves everything else', () => {
    const box = '<div class="study-table" role="group" aria-label="Table: A" tabindex="0" data-study-table><table></table></div>';
    expect(dropCodeStops(`<pre class="astro-code light-plus" tabindex="0" data-language="sql"><code>select 1</code></pre>\n${box}`))
      .toBe(`<pre class="astro-code light-plus" data-language="sql"><code>select 1</code></pre>\n${box}`);
  });
});

describe('boxTables', () => {
  it('leaves text without a table as it is', () => {
    const html = '<p>The table of contents</p>\n<pre><code>&#x3C;table></code></pre>';
    expect(boxTables(html)).toBe(html);
  });

  it('puts each table in its own box, named after its column heads', () => {
    const first = table('<th>Model</th>\n<th>When to run it</th>');
    const second = table('<th align="right">Count</th>', ' class="wide"');
    expect(boxTables(`<p>One</p>\n${first}\n<p>Two</p>\n${second}`)).toBe('<p>One</p>\n'
      + `<div class="study-table" role="group" aria-label="Table: Model, When to run it" tabindex="0" data-study-table>${first}</div>\n<p>Two</p>\n`
      + `<div class="study-table" role="group" aria-label="Table: Count" tabindex="0" data-study-table>${second}</div>`);
  });

  it('takes the place of a box the author wrote, and keeps its name', () => {
    const first = table('<th>Count</th>');
    const html = `<div class="dg-scroll" role="group" aria-label="Work at each size" tabindex="0">\n${first}\n</div>\n<div class="note"><p>Text</p></div>\n${table('<th>Plain</th>')}`;
    expect(boxTables(html)).toBe(`<div class="study-table" role="group" aria-label="Work at each size" tabindex="0" data-study-table>${first}</div>\n`
      + `<div class="note"><p>Text</p></div>\n<div class="study-table" role="group" aria-label="Table: Plain" tabindex="0" data-study-table>${table('<th>Plain</th>')}</div>`);
  });

  it('tells tables that share a name apart by the nearest heading above, then by a count, and leaves the others', () => {
    const same = table('<th>Case</th>\n<th>Result</th>');
    const other = table('<th>Case</th>');
    const named = `<div class="dg-scroll" role="group" aria-label="Each &quot;case&quot;" tabindex="0">\n${other}\n</div>`;
    const html = boxTables(`${same}\n<h2 id="a">One</h2>\n${same}\n<h3>The <code>"two"</code>\ncase</h3>\n<p>Text</p>\n${same}\n${other}\n${named}\n<h2>Three</h2>\n${named}\n${named}`);
    expect([...html.matchAll(/ aria-label="([^"]*)"/g)].map(([, name]) => name)).toEqual([
      'Table: Case, Result', 'Table: Case, Result (One)', 'Table: Case, Result (The &quot;two&quot; case)',
      'Table: Case', 'Each &quot;case&quot; (The &quot;two&quot; case)', 'Each &quot;case&quot; (Three), 1 of 2', 'Each &quot;case&quot; (Three), 2 of 2',
    ]);
    expect(html.match(/<div class="study-table"/g)).toHaveLength(7);
  });

  it('names the box from the text of a head: no tags, no line breaks, and nothing that ends the attribute', () => {
    const html = boxTables(table('<th><code>a &#x3C; b</code>\n  or "c"</th>\n<th></th>\n<th><span class="dg-word">Two</span> passes</th>'));
    expect(html).toContain('aria-label="Table: a &#x3C; b or &quot;c&quot;, Two passes" tabindex');
  });
});
