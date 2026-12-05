import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { sidewaysScroll } from '../support/diagrams';
import { discoverQuestions } from '../support/questions';
import { discoverStudyModules, discoverStudyPages, readTopicMap, type DiscoveredStudyPage } from '../support/study';

// Common traps to avoid (Study redesign plan, D8, as Kingsley framed it on 2026-12-05): a lesson's `habits`
// entries, each "Common trap", "Ask yourself instead" and "Why it matters", on the lesson and on
// /study/common-traps/, grouped by stage and module. A module page has one link to its section of that page and no
// entries, and the page's first address, /study/habits/, sends a reader there. Every check reads the entries from
// frontmatter, so it holds while lessons are rewritten from `mistakes` to `habits`.

const prefix = '/pom-proof/';
const trapsPage = 'study/common-traps/';
const oldPage = 'study/habits/';
const title = 'Common traps to avoid';
const byOrder = (a: { data?: Record<string, unknown>; frontmatter?: Record<string, unknown> }, b: typeof a) =>
  Number((a.data ?? a.frontmatter)!.order) - Number((b.data ?? b.frontmatter)!.order);
const modules = discoverStudyModules().toSorted(byOrder);
const lessons = discoverStudyPages();
const stageLabels = readTopicMap().meta.stages.map(({ stage }) => stage);
const inModule = (id: string) => lessons.filter(({ folder }) => folder === id).sort(byOrder);
const written = modules.filter(({ id }) => inModule(id).length);

interface Habit { habit: string; ask: string; why: string }
const habitsOf = (lesson: DiscoveredStudyPage) => (Array.isArray(lesson.frontmatter.habits) ? lesson.frontmatter.habits as Habit[] : []);
const withHabits = lessons.filter((lesson) => habitsOf(lesson).length);
const allHabits = withHabits.flatMap(habitsOf);
const withEntries = written.filter(({ id }) => inModule(id).some((lesson) => habitsOf(lesson).length));
/** Inline code shows as code, without its backticks. */
const plain = (text: string) => text.replace(/`([^`]*)`/g, '$1');
const habitText = ({ habit, ask, why }: Habit) => `Common trap: ${plain(habit)} | Ask yourself instead: ${plain(ask)} | Why it matters: ${plain(why)}`;
/** An entry with the link to its lesson, as the common traps page shows it. */
const linkedHabits = (lesson: DiscoveredStudyPage) => habitsOf(lesson).map((entry) =>
  `${habitText(entry)} | ${String(lesson.frontmatter.title)}${lesson.frontmatter.level === 'extended' ? ' (extended)' : ''} -> ${prefix}${lesson.path}`);

const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", '#x27': "'" };
const decode = (text: string) => text.replace(/&(amp|lt|gt|quot|#39|#x27);/g, (_, name: string) => entities[name]);
const textOf = (html: string) => decode(html.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
const linksIn = (html: string) => Array.from(html.matchAll(/<a\b[^>]*?\shref="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g), ([, href, text]) => `${textOf(text)} -> ${decode(href)}`);
const headingsIn = (html: string, level: number) => Array.from(html.matchAll(new RegExp(`<h${level}\\b[^>]*>([\\s\\S]*?)</h${level}>`, 'g')), ([, inner]) => textOf(inner));
/** One entry in server HTML: each labelled part, then any links in it. */
const entryIn = (item: string) => [
  ...Array.from(item.matchAll(/<p class="section-label">([^<]*)<\/p>\s*<p\b[^>]*>([\s\S]*?)<\/p>/g), ([, label, words]) => `${label}: ${textOf(words)}`),
  ...linksIn(item),
].join(' | ');
const entriesIn = (html: string) => Array.from(html.matchAll(/<li class="study-habit"[^>]*>([\s\S]*?)<\/li>/g), ([, item]) => entryIn(item));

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

test('a lesson with habits shows each one\'s three parts under Common traps to avoid, just before Sources, and a lesson without them has no such heading', async ({ request }) => {
  expect(withHabits.length, 'lessons with habits').toBeGreaterThan(0);
  expect(withHabits.length, 'lessons without them').toBeLessThan(lessons.length);
  const fetched = await fetchAll(request, lessons.map(({ path }) => path));
  const wrong: string[] = [];
  for (const lesson of lessons) {
    const html = fetched.get(lesson.path)!;
    const headings = headingsIn(html, 2);
    const at = headings.indexOf(title);
    const want = habitsOf(lesson).map(habitText);
    if (!want.length) {
      if (at >= 0 || html.includes('data-study-habits')) wrong.push(`/${lesson.path}: ${title} without habits`);
      continue;
    }
    if (headings.filter((heading) => heading === title).length !== 1 || headings[at + 1] !== 'Sources') {
      wrong.push(`/${lesson.path}: ${title} is not once, just before Sources: ${headings.join(', ')}`);
    }
    // On the lesson itself an entry has no link to it.
    const section = /<section\b[^>]*data-study-habits-section[^>]*>([\s\S]*?)<\/section>/.exec(html)?.[1] ?? '';
    const found = entriesIn(section);
    if (JSON.stringify(found) !== JSON.stringify(want)) wrong.push(`/${lesson.path}: expected ${JSON.stringify(want)}, found ${JSON.stringify(found)}`);
  }
  expect(wrong).toEqual([]);
});

test('a module page shows no habits, and one link to its section of the common traps page after the lessons when its lessons have any', async ({ request }) => {
  expect(withEntries.length, 'modules with habits').toBeGreaterThan(0);
  expect(withEntries.length, 'modules without them').toBeLessThan(written.length);
  const fetched = await fetchAll(request, written.map(({ id }) => `study/${id}/`));
  const wrong: string[] = [];
  for (const { id, data } of written) {
    const html = fetched.get(`study/${id}/`)!;
    if (html.includes('data-study-habits') || html.includes('class="study-habit"')) wrong.push(`study/${id}/: shows habit entries`);
    const links = linksIn(html).filter((link) => link.includes(`${prefix}${trapsPage}`));
    const want = withEntries.some((module) => module.id === id) ? [`${title} in ${String(data.title)} -> ${prefix}${trapsPage}#${id}`] : [];
    if (JSON.stringify(links) !== JSON.stringify(want)) wrong.push(`study/${id}/: expected ${JSON.stringify(want)}, found ${JSON.stringify(links)}`);
    const place = html.indexOf(`href="${prefix}${trapsPage}#`);
    if (want.length && !(place > html.indexOf('id="study-lessons"') && place < html.indexOf('id="finished"'))) wrong.push(`study/${id}/: the link is not between the lessons and When you finish`);
  }
  expect(wrong).toEqual([]);
});

test('the common traps page lists every lesson\'s habits by stage and module, each linking to its lesson, under its line and a jump list of those modules', async ({ request }) => {
  const html = (await fetchAll(request, [trapsPage])).get(trapsPage)!;
  expect(headingsIn(html, 1)).toEqual([title]);
  expect(textOf(/<div class="page-meta"[^>]*>([\s\S]*?)<\/div>/.exec(html)?.[1] ?? ''), 'the line under the title')
    .toBe('Not a full list. Each trap comes with a question to ask instead and why it matters.');
  const want: string[] = [];
  const contents: string[] = [];
  for (const label of stageLabels) {
    const members = withEntries.filter(({ data }) => label.startsWith(`${String(data.stage)}. `))
      .map((module) => ({ module, entries: inModule(module.id).flatMap(linkedHabits) }));
    if (!members.length) continue;
    want.push(`stage: ${label}`);
    for (const { module, entries } of members) {
      want.push(`module: ${String(module.data.title)}`, ...entries);
      contents.push(`${String(module.data.title)} -> #${module.id}`);
    }
  }
  expect(want.filter((line) => line.startsWith('Common trap: ')), 'entries to list').toHaveLength(allHabits.length);
  // Stage headings, module headings and entries, in page order.
  const found = Array.from(html.matchAll(/<h2 id="study-stage-[A-E]"[^>]*>([\s\S]*?)<\/h2>|<h3\b[^>]*>([\s\S]*?)<\/h3>|<li class="study-habit"[^>]*>([\s\S]*?)<\/li>/g),
    ([, stage, module, item]) => (stage !== undefined ? `stage: ${textOf(stage)}` : module !== undefined ? `module: ${textOf(module)}` : entryIn(item)));
  expect(found).toEqual(want);
  const nav = /<nav class="study-contents"[^>]*>([\s\S]*?)<\/nav>/.exec(html)?.[1] ?? '';
  expect(linksIn(nav), 'the jump list').toEqual(contents);
  for (const { id } of withEntries) {
    expect(html.match(new RegExp(`<h3 id="${id}"`, 'g')) ?? [], `one heading for #${id}`).toHaveLength(1);
  }
  // Each module's entries end with the way back to the jump list.
  const backs = Array.from(html.matchAll(/<section aria-labelledby="[^"]*" data-study-habits-module="([^"]*)">([\s\S]*?)<\/section>/g), ([, id, inner]) =>
    `${id}: ${linksIn(inner.slice(inner.lastIndexOf('</ul>'))).join(', ')}`);
  expect(backs).toEqual(withEntries.map(({ id }) => `${id}: Back to modules -> #study-contents`));
});

test('the landing links to the common traps page once, under its title', async ({ page }) => {
  await page.goto('study/');
  await expect(page.getByRole('link', { name: title })).toHaveCount(1);
  await expect(page.locator('.title-band').getByRole('link', { name: title })).toHaveAttribute('href', `${prefix}${trapsPage}`);
  for (const box of await page.getByRole('region', { name: 'Where to start' }).getByRole('listitem').all()) await expect(box.getByRole('link')).toHaveCount(1);
});

test('with the keyboard, a module in the jump list lands below the header, and an entry\'s lesson link opens a lesson with the same habit', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(trapsPage);
  const module = withEntries[0];
  const jump = page.getByRole('navigation', { name: 'Modules' }).getByRole('link', { name: String(module.data.title) });
  await jump.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(`${prefix}${trapsPage}#${module.id}`);
  const heading = page.getByRole('heading', { level: 3, name: String(module.data.title) });
  await expect(heading).toBeInViewport({ ratio: 1 });
  const below = (target: typeof heading) => target.evaluate((element) => element.getBoundingClientRect().top - document.querySelector('.site-header')!.getBoundingClientRect().bottom);
  expect(await below(heading), 'the header does not cover the heading').toBeGreaterThanOrEqual(0);
  // The next stop for Tab after the jump is the module's first lesson link.
  const [first] = inModule(module.id).filter((lesson) => habitsOf(lesson).length);
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toHaveText(String(first.frontmatter.title));
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(`${prefix}${first.path}`);
  const section = page.locator('[data-study-habits-section]');
  await expect(section.getByRole('heading', { level: 2 })).toHaveText(title);
  const [entry] = habitsOf(first);
  await expect(section.locator('.study-habit').first().locator('p:not(.section-label)')).toHaveText([plain(entry.habit), plain(entry.ask), plain(entry.why)]);

  // Back, then the module's Back to modules link returns to the jump list.
  await page.goBack();
  const back = page.locator(`[data-study-habits-module="${module.id}"]`).getByRole('link', { name: 'Back to modules' });
  await back.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(`${prefix}${trapsPage}#study-contents`);
  const contents = page.getByRole('heading', { level: 2, name: 'Modules' });
  await expect(contents).toBeInViewport({ ratio: 1 });
  expect(await below(contents), 'the header does not cover the Modules heading').toBeGreaterThanOrEqual(0);
});

/** Whether an entry's question sits beside its trap, or under it. */
const beside = (page: Page) => page.locator('.study-habit').first().evaluate((item) => {
  const [trap, ask] = [':scope > .study-habit-trap', ':scope > .study-habit-ask'].map((part) => item.querySelector(part)!.getBoundingClientRect());
  return ask.left > trap.right && ask.top < trap.bottom;
});

/**
 * Each entry whose parts are not laid out as trap, then question, then why it matters, with what is wrong. The
 * question starts no higher than the trap, and why it matters starts below both, so a reader meets the question
 * before the better action, in the order a screen reader reads them (review of #68). Where the question sits beside
 * the trap, why it matters runs under both, not in the trap's column alone.
 */
const outOfOrder = (page: Page) => page.locator('.study-habit').evaluateAll((items) => items.flatMap((item, index) => {
  const [trap, ask, why] = [':scope > .study-habit-trap', ':scope > .study-habit-ask', ':scope > .study-habit-why']
    .map((part) => item.querySelector(part)!.getBoundingClientRect());
  const wrong = [
    ...(ask.top < trap.top ? ['the question above the trap'] : []),
    ...(why.top < trap.bottom ? ['why it matters above or beside the trap'] : []),
    ...(why.top < ask.bottom ? ['why it matters above or beside the question'] : []),
    ...(ask.left > trap.right && why.right <= ask.left ? ['why it matters under the trap alone'] : []),
  ];
  return wrong.length ? [`entry ${index + 1}: ${wrong.join(', ')}`] : [];
}));

test('the question sits beside the trap where the list has room, stacks in a lesson\'s column and with 200% text, the parts read trap, question, why in each layout, and nothing scrolls sideways', async ({ page }) => {
  const lesson = withHabits[0];
  const module = `study/${withEntries[0].id}/`;
  for (const width of [1280, 1024]) {
    await page.setViewportSize({ width, height: 720 });
    await page.goto(trapsPage);
    expect(await beside(page), `${trapsPage} at ${width}px`).toBe(true);
    expect(await outOfOrder(page), `${trapsPage} at ${width}px`).toEqual([]);
    expect(await page.evaluate(sidewaysScroll), `${trapsPage} at ${width}px`).toBe(0);
    await page.goto(lesson.path);
    expect(await beside(page), `/${lesson.path} at ${width}px`).toBe(false);
    expect(await outOfOrder(page), `/${lesson.path} at ${width}px`).toEqual([]);
    for (const path of [lesson.path, module, 'study/']) {
      await page.goto(path);
      expect(await page.evaluate(sidewaysScroll), `/${path} at ${width}px`).toBe(0);
    }
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
  for (const path of [trapsPage, lesson.path, module, 'study/']) {
    await page.goto(path);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe('32px');
    if (path === trapsPage || path === lesson.path) {
      expect(await beside(page), `/${path} with 200% text`).toBe(false);
      expect(await outOfOrder(page), `/${path} with 200% text`).toEqual([]);
    }
    expect(await page.evaluate(sidewaysScroll), `/${path} with 200% text`).toBe(0);
  }
});

/** An element's border edge and fill, as the eye tells a callout's tone. */
const tone = (page: Page, selector: string) => page.locator(selector).first().evaluate((element) => {
  const style = getComputedStyle(element);
  return `${style.borderInlineStartWidth} ${style.borderInlineStartStyle} ${style.borderInlineStartColor} on ${style.backgroundColor}`;
});

test('a trap is drawn in the tone of a question page\'s trap and the question in the plain callout, and in forced colors both keep their label and edge', async ({ page }) => {
  // Every question has a trap, drawn in the trap callout.
  await page.goto(discoverQuestions()[0].path);
  const trapTone = await tone(page, 'aside.callout.trap');
  await page.goto(withHabits[0].path);
  const entry = page.locator('[data-study-habits-section] .study-habit').first();
  await expect(entry.locator(':scope > div > .section-label')).toHaveText(['Common trap', 'Ask yourself instead', 'Why it matters']);
  expect(await tone(page, '.study-habit-trap'), 'Common trap').toBe(trapTone);
  expect(await tone(page, '.study-habit-ask'), 'Ask yourself instead').not.toBe(trapTone);
  // Forced colors drop the tints. The labels still say which part is the trap, and each callout keeps its edge.
  await page.emulateMedia({ forcedColors: 'active' });
  for (const part of ['.study-habit-trap', '.study-habit-ask']) {
    expect(await tone(page, part), `${part} in forced colors`).toMatch(/^4px solid /);
  }
  await expect(entry.locator('.study-habit-trap > .section-label')).toBeVisible();
  await expect(entry.locator('.study-habit-trap > .section-label')).toHaveText('Common trap');
});

test('the old address /study/habits/ sends a reader on to the common traps page', async ({ page, request }) => {
  const response = await request.get(oldPage, { maxRedirects: 0 });
  expect(response.status()).toBe(200);
  const html = await response.text();
  expect(/<meta http-equiv="refresh" content="0; url=([^"]*)">/.exec(html)?.[1], 'the refresh').toBe(`${prefix}${trapsPage}`);
  expect(linksIn(html), 'the link for a browser that blocks the refresh').toEqual([`${title} -> ${prefix}${trapsPage}`]);
  expect(html, 'the page\'s language').toContain('<html lang="en">');
  // The refresh starts a second navigation at once, so the first is followed only until it commits.
  await page.goto(oldPage, { waitUntil: 'commit' });
  await expect(page).toHaveURL(`${prefix}${trapsPage}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
});

test('the old address with a module fragment lands on that module of the common traps page', async ({ page }) => {
  // The module pages of 2026-12-03 to 2026-12-05 linked to /study/habits/#<module>: #playwright today.
  const module = withEntries.at(-1)!;
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(`${oldPage}#${module.id}`, { waitUntil: 'commit' });
  await expect(page).toHaveURL(`${prefix}${trapsPage}#${module.id}`);
  await expect(page.getByRole('heading', { level: 3, name: String(module.data.title) })).toBeInViewport({ ratio: 1 });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the old address still sends a reader on', async ({ page }) => {
    await page.goto(oldPage, { waitUntil: 'commit' });
    await expect(page).toHaveURL(`${prefix}${trapsPage}`);
  });

  test('the common traps page shows every entry and its lesson link', async ({ page }) => {
    await page.goto(trapsPage);
    await expect(page.locator('.study-habit')).toHaveCount(allHabits.length);
    await expect(page.locator('.study-habit-lesson a')).toHaveCount(allHabits.length);
  });
});
