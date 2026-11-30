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

  it('names the box from the text of a head: no tags, no line breaks, and nothing that ends the attribute', () => {
    const html = boxTables(table('<th><code>a &#x3C; b</code>\n  or "c"</th>\n<th></th>\n<th><span class="dg-word">Two</span> passes</th>'));
    expect(html).toContain('aria-label="Table: a &#x3C; b or &quot;c&quot;, Two passes" tabindex');
  });
});
