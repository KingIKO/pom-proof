import { codeToTokens } from 'shiki';
import { describe, expect, test } from 'vitest';
import { codeAttribute, codeComment, codeTag, codeValue } from '../../src/components/editor/light-plus.mjs';
import { diffLines, formatHtml, type Line } from '../../src/engines/locator/markup';
import type { ProblemOf } from '../support/answers';
import { discoverProblems } from '../support/problems';

const text = (line: Line) => line.tokens.map((token) => token.text).join('');
/** The lines as a reader sees them, two spaces per step. */
const shown = (html: string) => formatHtml(html).map((line) => '  '.repeat(line.depth) + text(line));
/** The source the lines stand for: a newline only where the source has whitespace. */
const source = (lines: Line[]) => lines.map((line) => text(line) + (line.gap ? '\n' : '')).join('');
const collapse = (html: string) => html.trim().replace(/[\t\n\f\r ]+/g, ' ');

describe('formatHtml', () => {
  test('gives each block and each spaced sibling its own line', () => {
    expect(shown('<ul class="a"><li><strong>Billing</strong> <span class="b">Complete</span></li></ul>')).toEqual([
      '<ul class="a">',
      '  <li>',
      '    <strong>Billing</strong>',
      '    <span class="b">Complete</span>',
      '  </li>',
      '</ul>',
    ]);
  });

  test.each([
    ['text with a nested inline element', '<p>Waiting for <strong>storage</strong></p>', ['<p>Waiting for <strong>storage</strong></p>']],
    ['a space inside an inline element', '<p>Pay <b> 14:30 </b> now</p>', ['<p>Pay <b> 14:30 </b> now</p>']],
    ['runs of spaces', '<span>Waiting   for storage</span>', ['<span>Waiting   for storage</span>']],
    ['siblings with nothing between them', '<footer><button>Edit</button><button>Delete</button></footer>',
      ['<footer>', '  <button>Edit</button><button>Delete</button>', '</footer>']],
    ['an inline parent with no space at its edges', '<a href="/x"><span>Billing</span></a>', ['<a href="/x"><span>Billing</span></a>']],
    ['an empty cell', '<tr><td></td><td> </td></tr>', ['<tr>', '  <td></td>', '  <td> </td>', '</tr>']],
    ['a no-break space', '<b>a</b>&nbsp;<b>b</b>', ['<b>a</b>&nbsp;<b>b</b>']],
    ['a control inside its label', '<label>Email <input type="email"></label>', ['<label>Email <input type="email"></label>']],
    ['text and an inline element beside a block', '<div>Pay <b>now</b> <p>x</p></div>', ['<div>', '  Pay <b>now</b>', '  <p>x</p>', '</div>']],
  ])('keeps %s as written', (_, html, lines) => expect(shown(html)).toEqual(lines));

  test('shows a source line break around text, without its indentation', () => {
    expect(shown('<li><b>Warehouse</b> <span>\n        Waiting   for storage\n      </span></li>')).toEqual([
      '<li>', '  <b>Warehouse</b>', '  <span>', '    Waiting   for storage', '  </span>', '</li>',
    ]);
  });

  test.each([
    ['pre', '<div><pre>one\n    two\n\n  three</pre></div>', ['<div>', '  <pre>one', '    two', '', '  three</pre>', '</div>']],
    ['textarea', '<p><textarea>  a\n   b</textarea></p>', ['<p>', '  <textarea>  a', '   b</textarea>', '</p>']],
    ['an element inside pre', '<pre>a <b> x\n   y </b>  z</pre>', ['<pre>a <b> x', '   y </b>  z</pre>']],
    ['a pre that starts with a blank line', '<pre>\n\none</pre>', ['<pre>', '', 'one</pre>']],
    ['style', '<style>.a > b { color: red; }</style><p>x</p>', ['<style>.a > b { color: red; }</style>', '<p>x</p>']],
  ])('leaves the inside of %s alone', (_, html, lines) => expect(shown(html)).toEqual(lines));

  test('marks where the source has whitespace, so a break alone never stands for a space', () => {
    const lines = formatHtml('<tr><td>a</td><td>b</td> <td>c</td></tr>');
    expect(lines.map((line) => [text(line), line.gap])).toEqual([
      ['<tr>', false], ['<td>a</td>', false], ['<td>b</td>', true], ['<td>c</td>', false], ['</tr>', false],
    ]);
  });

  test('reads attributes and comments token by token and numbers start tags in document order', () => {
    const tokens = formatHtml('<p title="a > b" hidden=""><!-- <i> --><br><b>x</b></p><i></i>').flatMap((line) => line.tokens);
    expect(tokens.filter(({ kind }) => kind === 'attribute' || kind === 'value').map((token) => token.text)).toEqual(['title', '"a > b"', 'hidden']);
    expect(tokens.filter(({ kind }) => kind === 'comment').map((token) => token.text)).toEqual(['<!-- <i> -->']);
    expect(tokens.filter(({ element }) => element !== undefined).map((token) => `${token.element}${token.text}`)).toEqual(['0<p', '1<br', '2<b', '3<i']);
  });

  test('keeps the case of SVG names in both tags', () => {
    expect(shown('<svg viewBox="0 0 4 4"><linearGradient id="g"></linearGradient></svg>')).toEqual(['<svg viewBox="0 0 4 4"><linearGradient id="g"></linearGradient></svg>']);
  });

  test('does not number the elements inside a template, as querySelectorAll does not reach them', () => {
    const tags = formatHtml('<template><p>a <b>b</b></p></template><i></i>').flatMap((line) => line.tokens).filter(({ kind, text: tag }) => kind === 'tag' && /^<\w/.test(tag));
    expect(tags.map(({ text: tag, element }) => [tag, element])).toEqual([['<template', 0], ['<p', undefined], ['<b', undefined], ['<i', 1]]);
  });

  test('keeps every fixture whole: the same tags, text and whitespace in the same order', () => {
    const fixtures = discoverProblems().filter((problem): problem is ProblemOf<'locator'> => problem.kind === 'locator')
      .flatMap(({ data }) => [data.fixture, ...data.variants.map(({ fixture }) => fixture)]);
    expect(fixtures.length, 'fixtures in content').toBeGreaterThan(0);
    for (const fixture of fixtures) {
      const lines = formatHtml(fixture);
      expect(collapse(source(lines))).toBe(collapse(fixture));
      expect(lines.filter((line) => !line.tokens.length), 'empty lines').toEqual([]);
    }
  });
});

describe('diffLines', () => {
  const diff = (base: string, next: string) => diffLines(formatHtml(base), formatHtml(next))
    .map(({ line, change }) => `${{ same: ' ', added: '+', removed: '-' }[change]}${text(line)}`);

  test('puts a replaced line after the one it replaced and leaves the rest alone', () => {
    expect(diff('<ul><li>a</li><li>b</li></ul>', '<ul><li>a</li><li>c</li></ul>')).toEqual([
      ' <ul>', ' <li>a</li>', '-<li>b</li>', '+<li>c</li>', ' </ul>',
    ]);
  });

  test('a new wrapper adds its own two lines only', () => {
    expect(diff('<footer><button>Edit</button></footer>', '<footer><div><button>Edit</button></div></footer>')).toEqual([
      ' <footer>', '+<div>', ' <button>Edit</button>', '+</div>', ' </footer>',
    ]);
  });

  test('keeps the elements of the second document for the lines both have', () => {
    const rows = diffLines(formatHtml('<b>x</b>'), formatHtml('<p>new</p><b>x</b>'));
    expect(rows.find(({ change }) => change === 'same')?.line.tokens[0]?.element).toBe(1);
  });
});

test('the HTML colours are the ones Light+ gives HTML', async () => {
  const { tokens } = await codeToTokens('<a class="x">y</a><!-- c -->', { lang: 'html', theme: 'light-plus' });
  const color = (part: string) => tokens[0]!.find(({ content }) => content.includes(part))?.color?.toUpperCase();
  expect([color('<a'), color('class'), color('"x"'), color('<!--')]).toEqual([codeTag, codeAttribute, codeValue, codeComment]);
});
