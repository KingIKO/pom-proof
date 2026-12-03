import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { sidewaysScroll } from '../support/diagrams';
import { discoverStudyModules, discoverStudyPages, readTopicMap, type DiscoveredStudyPage } from '../support/study';

// Common mistakes (Study redesign plan, D8 and PR 9): a lesson's `mistakes` pairs on the lesson, its
// module page (core lessons only) and /study/best-practices/, grouped by stage and module. Each check
// compares the pages with the frontmatter, so a pair that goes missing, loses its lesson link, changes
// place or shows an empty heading fails.

const prefix = '/pom-proof/';
const best = 'study/best-practices/';
const byOrder = (a: { data?: Record<string, unknown>; frontmatter?: Record<string, unknown> }, b: typeof a) =>
  Number((a.data ?? a.frontmatter)!.order) - Number((b.data ?? b.frontmatter)!.order);
const modules = discoverStudyModules().toSorted(byOrder);
const lessons = discoverStudyPages();
const stageLabels = readTopicMap().meta.stages.map(({ stage }) => stage);
const inModule = (id: string) => lessons.filter(({ folder }) => folder === id).sort(byOrder);
const written = modules.filter(({ id }) => inModule(id).length);

interface Pair { mistake: string; instead: string }
const pairsOf = (lesson: DiscoveredStudyPage) => (Array.isArray(lesson.frontmatter.mistakes) ? lesson.frontmatter.mistakes as Pair[] : []);
const withPairs = lessons.filter((lesson) => pairsOf(lesson).length);
/** Inline code shows as code, without its backticks. */
const plain = (text: string) => text.replace(/`([^`]*)`/g, '$1');
const pairText = ({ mistake, instead }: Pair) => `Mistake: ${plain(mistake)} | Do instead: ${plain(instead)}`;
/** A pair with the link to its lesson, as the module page and the best practices page show it. */
const linkedPairs = (lesson: DiscoveredStudyPage) => pairsOf(lesson).map((pair) =>
  `${pairText(pair)} | ${String(lesson.frontmatter.title)}${lesson.frontmatter.level === 'extended' ? ' (extended)' : ''} -> ${prefix}${lesson.path}`);

const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", '#x27': "'" };
const decode = (text: string) => text.replace(/&(amp|lt|gt|quot|#39|#x27);/g, (_, name: string) => entities[name]);
const textOf = (html: string) => decode(html.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
const linksIn = (html: string) => Array.from(html.matchAll(/<a\b[^>]*?\shref="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g), ([, href, text]) => `${textOf(text)} -> ${decode(href)}`);
const headingsIn = (html: string, level: number) => Array.from(html.matchAll(new RegExp(`<h${level}\\b[^>]*>([\\s\\S]*?)</h${level}>`, 'g')), ([, inner]) => textOf(inner));
const pairPattern = /<li class="study-mistake"[^>]*>([\s\S]*?)<\/li>/g;
/** One pair in server HTML: its labelled texts, then any links in it. */
const pairIn = (item: string) => [
  ...Array.from(item.matchAll(/<p class="section-label">([^<]*)<\/p>\s*<p\b[^>]*>([\s\S]*?)<\/p>/g), ([, label, words]) => `${label}: ${textOf(words)}`),
  ...linksIn(item),
].join(' | ');
const pairsIn = (html: string) => Array.from(html.matchAll(pairPattern), ([, item]) => pairIn(item));

/** Fetches each page once, a few at a time. */
async function fetchAll(request: APIRequestContext, paths: readonly string[]) {
  const results = new Map<string, string>();
  const queue = [...new Set(paths)];
  await Promise.all(Array.from({ length: 12 }, async () => {
    for (let path = queue.shift(); path !== undefined; path = queue.shift()) {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status(), `/${path}`).toBe(200);
      results.set(path, await response.text());
    }
  }));
  return results;
}

test('a lesson with mistake pairs lists them under Common mistakes, just before Sources, and a lesson without them has no such heading', async ({ request }) => {
  expect(withPairs.length, 'lessons with pairs').toBeGreaterThan(0);
  expect(withPairs.length, 'lessons without them').toBeLessThan(lessons.length);
  const fetched = await fetchAll(request, lessons.map(({ path }) => path));
  const wrong: string[] = [];
  for (const lesson of lessons) {
    const html = fetched.get(lesson.path)!;
    const headings = headingsIn(html, 2);
    const at = headings.indexOf('Common mistakes');
    const want = pairsOf(lesson).map(pairText);
    if (!want.length) {
      if (at >= 0 || html.includes('data-study-mistakes')) wrong.push(`/${lesson.path}: Common mistakes without pairs`);
      continue;
    }
    if (headings.filter((heading) => heading === 'Common mistakes').length !== 1 || headings[at + 1] !== 'Sources') {
      wrong.push(`/${lesson.path}: Common mistakes is not once, just before Sources: ${headings.join(', ')}`);
    }
    // On the lesson itself a pair has no link to it.
    const section = /<section\b[^>]*data-study-mistakes-section[^>]*>([\s\S]*?)<\/section>/.exec(html)?.[1] ?? '';
    const found = pairsIn(section);
    if (JSON.stringify(found) !== JSON.stringify(want)) wrong.push(`/${lesson.path}: expected ${JSON.stringify(want)}, found ${JSON.stringify(found)}`);
  }
  expect(wrong).toEqual([]);
});

test('each module page lists its core lessons\' pairs after the lessons, in lesson order, each linking to its lesson', async ({ request }) => {
  const fetched = await fetchAll(request, written.map(({ id }) => `study/${id}/`));
  const wrong: string[] = [];
  let shown = 0;
  for (const { id } of written) {
    const html = fetched.get(`study/${id}/`)!;
    const want = inModule(id).filter(({ frontmatter }) => frontmatter.level === 'core').flatMap(linkedPairs);
    const section = /<section aria-labelledby="study-mistakes">([\s\S]*?)<\/section>/.exec(html)?.[1];
    if (!want.length) {
      if (section !== undefined) wrong.push(`study/${id}/: Common mistakes without pairs`);
      continue;
    }
    shown += 1;
    const headings = headingsIn(html, 2);
    const at = headings.indexOf('Common mistakes');
    if (headings[at - 1] !== 'Lessons' || headings[at + 1] !== 'When you finish') wrong.push(`study/${id}/: Common mistakes is not between Lessons and When you finish: ${headings.join(', ')}`);
    const found = pairsIn(section ?? '');
    if (JSON.stringify(found) !== JSON.stringify(want)) wrong.push(`study/${id}/: expected ${JSON.stringify(want)}, found ${JSON.stringify(found)}`);
  }
  expect(shown, 'module pages with Common mistakes').toBeGreaterThan(0);
  expect(wrong).toEqual([]);
});

test('the best practices page lists every lesson\'s pairs by stage and module, each linking to its lesson, under a jump list of those modules', async ({ request }) => {
  const html = (await fetchAll(request, [best])).get(best)!;
  expect(headingsIn(html, 1)).toEqual(['Best practices and beginner mistakes']);
  const want: string[] = [];
  const contents: string[] = [];
  for (const label of stageLabels) {
    const members = written.filter(({ data }) => label.startsWith(`${String(data.stage)}. `))
      .map((module) => ({ module, pairs: inModule(module.id).flatMap(linkedPairs) })).filter(({ pairs }) => pairs.length);
    if (!members.length) continue;
    want.push(`stage: ${label}`);
    for (const { module, pairs } of members) {
      want.push(`module: ${String(module.data.title)}`, ...pairs);
      contents.push(`${String(module.data.title)} -> #${module.id}`);
    }
  }
  expect(want.filter((line) => line.startsWith('Mistake: ')), 'pairs to list').toHaveLength(withPairs.flatMap(pairsOf).length);
  // Stage headings, module headings and pairs, in page order.
  const found = Array.from(html.matchAll(/<h2 id="study-stage-[A-E]"[^>]*>([\s\S]*?)<\/h2>|<h3\b[^>]*>([\s\S]*?)<\/h3>|<li class="study-mistake"[^>]*>([\s\S]*?)<\/li>/g),
    ([, stage, module, item]) => (stage !== undefined ? `stage: ${textOf(stage)}` : module !== undefined ? `module: ${textOf(module)}` : pairIn(item)));
  expect(found).toEqual(want);
  const nav = /<nav class="study-contents"[^>]*>([\s\S]*?)<\/nav>/.exec(html)?.[1] ?? '';
  expect(linksIn(nav), 'the jump list').toEqual(contents);
  for (const { id } of written.filter(({ id }) => contents.some((line) => line.endsWith(`#${id}`)))) {
    expect(html.match(new RegExp(`<h3 id="${id}"`, 'g')) ?? [], `one heading for #${id}`).toHaveLength(1);
  }
  // Each module's pairs end with the way back to the jump list.
  const modulesShown = Array.from(html.matchAll(/<section aria-labelledby="[^"]*" data-study-best-module="([^"]*)">([\s\S]*?)<\/section>/g), ([, id, inner]) =>
    `${id}: ${linksIn(inner.slice(inner.lastIndexOf('</ul>'))).join(', ')}`);
  expect(modulesShown).toEqual(contents.map((line) => `${line.slice(line.indexOf('#') + 1)}: Back to modules -> #study-contents`));
});

// Once only: the same link in two where-to-start boxes as well broke their one-link pattern (review of #65).
test('the landing links to the best practices page once, under its title', async ({ page }) => {
  await page.goto('study/');
  const link = page.getByRole('link', { name: 'Best practices and beginner mistakes' });
  await expect(link).toHaveCount(1);
  await expect(page.locator('.title-band').getByRole('link', { name: 'Best practices and beginner mistakes' })).toHaveAttribute('href', `${prefix}${best}`);
  for (const box of await page.getByRole('region', { name: 'Where to start' }).getByRole('listitem').all()) await expect(box.getByRole('link')).toHaveCount(1);
});

test('with the keyboard, a module in the jump list lands below the header, and a pair\'s lesson link opens a lesson with the same pair', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(best);
  const module = written.find(({ id }) => id === 'api-and-data')!;
  const jump = page.getByRole('navigation', { name: 'Modules' }).getByRole('link', { name: String(module.data.title) });
  await jump.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(`${prefix}${best}#api-and-data`);
  const heading = page.getByRole('heading', { level: 3, name: String(module.data.title) });
  await expect(heading).toBeInViewport({ ratio: 1 });
  const below = (target: typeof heading) => target.evaluate((element) => element.getBoundingClientRect().top - document.querySelector('.site-header')!.getBoundingClientRect().bottom);
  expect(await below(heading), 'the header does not cover the heading').toBeGreaterThanOrEqual(0);
  // The next stop for Tab after the jump is the module's first lesson link.
  const [first] = inModule(module.id).filter((lesson) => pairsOf(lesson).length);
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toHaveText(String(first.frontmatter.title));
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(`${prefix}${first.path}`);
  const section = page.locator('[data-study-mistakes-section]');
  await expect(section.getByRole('heading', { level: 2 })).toHaveText('Common mistakes');
  await expect(section.locator('.study-mistake').first()).toContainText(plain(pairsOf(first)[0].mistake));

  // Back, then the module's Back to modules link returns to the jump list.
  await page.goBack();
  const back = page.locator(`[data-study-best-module="${module.id}"]`).getByRole('link', { name: 'Back to modules' });
  await back.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(`${prefix}${best}#study-contents`);
  const contents = page.getByRole('heading', { level: 2, name: 'Modules' });
  await expect(contents).toBeInViewport({ ratio: 1 });
  expect(await below(contents), 'the header does not cover the Modules heading').toBeGreaterThanOrEqual(0);
});

/** Where a pair's two halves sit: side by side when the second starts at the first one's top. */
const sideBySide = (page: Page) => page.locator('.study-mistake').first().evaluate((item) => {
  const [mistake, instead] = [...item.querySelectorAll(':scope > .callout')].map((part) => part.getBoundingClientRect());
  return Math.abs(mistake.top - instead.top) < 1 && instead.left > mistake.right;
});

test('pairs sit side by side where the list has room and stack in a lesson\'s column and with 200% text, with no sideways scroll', async ({ page }) => {
  const lesson = withPairs[0];
  for (const width of [1280, 1024]) {
    await page.setViewportSize({ width, height: 720 });
    await page.goto(best);
    expect(await sideBySide(page), `${best} at ${width}px`).toBe(true);
    expect(await page.evaluate(sidewaysScroll), `${best} at ${width}px`).toBe(0);
    await page.goto(lesson.path);
    expect(await sideBySide(page), `/${lesson.path} at ${width}px`).toBe(false);
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
  for (const path of [best, `study/${lesson.folder}/`]) {
    await page.goto(path);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe('32px');
    expect(await sideBySide(page), `${path} with 200% text`).toBe(false);
    expect(await page.evaluate(sidewaysScroll), `${path} with 200% text`).toBe(0);
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the best practices page shows every pair and its lesson link', async ({ page }) => {
    await page.goto(best);
    await expect(page.locator('.study-mistake')).toHaveCount(withPairs.flatMap(pairsOf).length);
    await expect(page.locator('.study-mistake-lesson a')).toHaveCount(withPairs.flatMap(pairsOf).length);
  });
});
