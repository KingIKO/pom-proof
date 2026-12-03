import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseFrontmatter } from '@astrojs/internal-helpers/frontmatter';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { expectNoViolations } from '../support/diagrams';
import { discoverProblems, root } from '../support/problems';
import { discoverQuestions, questionTitle } from '../support/questions';
import { discoverStudyModules, discoverStudyPages } from '../support/study';

// Lesson links on the pages, both ways (Study redesign plan, D7 and PR 6): "Study this" on the
// question, problem and solution pages of an item whose `lesson` field names a lesson, the items in
// the lesson's Practice this, and the module page's Practice box, which counts them per lesson. Each
// check compares the pages with the frontmatter, so a page that loses its link, links the wrong lesson,
// leaves an item out or miscounts fails.

const prefix = '/pom-proof/';
const lessons = new Map(discoverStudyPages().map((lesson) => [lesson.id, lesson]));
const moduleTitles = new Map(discoverStudyModules().map(({ id, data }) => [id, String(data.title)]));
const lessonUrl = (id: string) => `${prefix}study/${id}/`;

interface Item {
  kind: 'question' | 'problem';
  title: string;
  /** Page path relative to the base URL. */
  path: string;
  lesson?: string;
  minutes?: number;
}

const questions: Item[] = discoverQuestions().map((question) => ({
  kind: 'question', title: questionTitle(question), path: question.path,
  lesson: typeof question.frontmatter.lesson === 'string' ? question.frontmatter.lesson : undefined,
}));
const problems: Item[] = discoverProblems().map(({ data, path }) => ({ kind: 'problem', title: data.title, path, lesson: data.lesson, minutes: data.minutes }));
/** Each solution page, with the problem it explains: it shows that problem's link. */
const editorials: Item[] = readdirSync(join(root, 'content', 'editorials')).filter((file) => file.endsWith('.md')).map((file) => {
  const { frontmatter } = parseFrontmatter(readFileSync(join(root, 'content', 'editorials', file), 'utf8'));
  const problem = problems.find(({ path }) => path === `practice/${String(frontmatter.problem)}/`);
  if (!problem) throw new Error(`content/editorials/${file} names no problem the test found`);
  return { ...problem, path: `editorials/${file.slice(0, -'.md'.length)}/` };
});
const items = [...questions, ...problems];
const tagged = items.filter(({ lesson }) => lesson);
const byTitle = (a: Item, b: Item) => a.title.localeCompare(b.title, 'en');
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
/** A lesson's title as its Practice row shows it: " (extended)" after an extended lesson, as in the nav and the pager. */
const rowTitle = ({ frontmatter }: { frontmatter: Record<string, unknown> }) => `${String(frontmatter.title)}${frontmatter.level === 'extended' ? ' (extended)' : ''}`;
const byOrder = (a: { frontmatter: Record<string, unknown> }, b: { frontmatter: Record<string, unknown> }) => Number(a.frontmatter.order) - Number(b.frontmatter.order);

/** The words a "Study this" line says for a lesson: its title, minutes and module. */
function studyThisText(id: string) {
  const lesson = lessons.get(id);
  if (!lesson) throw new Error(`no written lesson "${id}"`);
  return `Study this: ${String(lesson.frontmatter.title)}, ${Number(lesson.frontmatter.minutes)} min, in ${moduleTitles.get(lesson.folder)}`;
}

const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", '#x27': "'" };
const decode = (text: string) => text.replace(/&(amp|lt|gt|quot|#39|#x27);/g, (_, name: string) => entities[name]);
const textOf = (html: string) => decode(html.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
const linksIn = (html: string) => Array.from(html.matchAll(/<a\b[^>]*?\shref="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g), ([, href, text]) => `${textOf(text)} -> ${decode(href)}`);
/** The "Study this" lines in server HTML, each as its words and its link. */
const studyThisLines = (html: string) => Array.from(html.matchAll(/<p\b[^>]*\sdata-study-this\b[^>]*>([\s\S]*?)<\/p>/g), ([, inner]) => ({ text: textOf(inner), links: linksIn(inner) }));
/** The links of one list in server HTML, marked by an attribute such as `data-study-practice-items="question"`. */
const listLinks = (html: string, attribute: string) => {
  const lists = Array.from(html.matchAll(new RegExp(`<ul\\b[^>]*\\s${attribute}[^>]*>([\\s\\S]*?)</ul>`, 'g')), ([, inner]) => inner);
  expect(lists.length, `at most one list with ${attribute}`).toBeLessThanOrEqual(1);
  return lists[0];
};

/** Fetches each page once, a few at a time. */
async function fetchAll(request: APIRequestContext, paths: readonly string[]) {
  const results = new Map<string, { status: number; html: string }>();
  const queue = [...new Set(paths)];
  await Promise.all(Array.from({ length: 12 }, async () => {
    for (let path = queue.shift(); path !== undefined; path = queue.shift()) {
      const response = await request.get(path, { maxRedirects: 0 });
      results.set(path, { status: response.status(), html: await response.text() });
    }
  }));
  return results;
}

test('every question, problem and solution page of an item that names a lesson says Study this with that lesson, and no other item page does', async ({ request }, testInfo) => {
  expect(tagged.length, 'items that name a lesson').toBeGreaterThan(0);
  expect(tagged.length, 'items that name none').toBeLessThan(items.length);
  const pages = [...questions, ...problems, ...editorials];
  const fetched = await fetchAll(request, pages.map(({ path }) => path));
  expect(pages.filter(({ path }) => fetched.get(path)!.status !== 200).map(({ path }) => path), 'pages that do not answer 200').toEqual([]);
  const wrong = pages.flatMap(({ path, lesson }) => {
    const found = studyThisLines(fetched.get(path)!.html);
    const expected = lesson ? [{ text: studyThisText(lesson), links: [`${String(lessons.get(lesson)!.frontmatter.title)} -> ${lessonUrl(lesson)}`] }] : [];
    return JSON.stringify(found) === JSON.stringify(expected) ? [] : [`/${path}: expected ${JSON.stringify(expected)}, found ${JSON.stringify(found)}`];
  });
  expect(wrong, 'pages whose Study this line does not match the item').toEqual([]);
  testInfo.annotations.push({ type: 'pages', description: `${pages.length} pages, ${pages.filter(({ lesson }) => lesson).length} with a lesson` });
});

test('each lesson lists the questions and then the problems that name it, by title, above its topic buttons', async ({ request }) => {
  const fetched = await fetchAll(request, [...lessons.values()].map(({ path }) => path));
  const wrong: string[] = [];
  for (const lesson of lessons.values()) {
    const html = fetched.get(lesson.path)!.html;
    for (const kind of ['question', 'problem'] as const) {
      const expected = tagged.filter((item) => item.kind === kind && item.lesson === lesson.id).sort(byTitle);
      const list = listLinks(html, `data-study-practice-items="${kind}"`);
      const found = list === undefined ? [] : linksIn(list);
      const want = expected.map(({ title, path }) => `${title} -> ${prefix}${path}`);
      if (JSON.stringify(found) !== JSON.stringify(want)) wrong.push(`${lesson.path} ${kind}s: expected ${JSON.stringify(want)}, found ${JSON.stringify(found)}`);
      if (kind === 'problem' && list) {
        const minutes = Array.from(list.matchAll(/<li>([\s\S]*?)<\/li>/g), ([, row]) => textOf(row));
        const wantMinutes = expected.map(({ title, minutes: each }) => `${title}, ${each} min`);
        if (JSON.stringify(minutes) !== JSON.stringify(wantMinutes)) wrong.push(`${lesson.path} problem minutes: ${JSON.stringify(minutes)}`);
      }
    }
    // The items come first, then the topic buttons.
    const section = /<section\b[^>]*\sdata-study-practice-section[^>]*>([\s\S]*?)<\/section>/.exec(html)?.[1] ?? '';
    const itemsAt = section.indexOf('data-study-practice-items');
    if (itemsAt >= 0 && itemsAt > section.indexOf('class="study-actions"')) wrong.push(`${lesson.path}: the items come after the topic buttons`);
  }
  expect(wrong).toEqual([]);
});

test('each module page\'s Practice box has a row for each of its lessons that items name, in lesson order, marked when extended, with their counts in the link, then its lessons\' topics', async ({ request }) => {
  const modules = [...new Set([...lessons.values()].map(({ folder }) => folder))];
  const fetched = await fetchAll(request, [...modules.map((id) => `study/${id}/`), ...[...lessons.values()].map(({ path }) => path)]);
  const wrong: string[] = [];
  for (const id of modules) {
    const html = fetched.get(`study/${id}/`)!.html;
    const own = [...lessons.values()].filter(({ folder }) => folder === id).sort(byOrder);
    const want = own.flatMap((lesson) => {
      const named = tagged.filter((item) => item.lesson === lesson.id);
      const count = (kind: Item['kind']) => named.filter((item) => item.kind === kind).length;
      const counts = [count('question') && plural(count('question'), 'question'), count('problem') && plural(count('problem'), 'problem')].filter(Boolean).join(', ');
      return named.length ? [`${rowTitle(lesson)} -> ${lessonUrl(lesson.id)}#study-practice | ${counts}`] : [];
    });
    const list = listLinks(html, 'data-study-practice-lessons');
    // A row is one link: the title, a comma for a screen reader, and the counts.
    const found = Array.from((list ?? '').matchAll(/<li>([\s\S]*?)<\/li>/g), ([, row]) => {
      const parts = /<a\b[^>]*\shref="([^"]*)"[^>]*>([\s\S]*?)<span\b[^>]*class="visually-hidden"[^>]*>, <\/span><span\b[^>]*class="study-side-note"[^>]*>([\s\S]*?)<\/span><\/a>/.exec(row);
      return parts ? `${textOf(parts[2])} -> ${decode(parts[1])} | ${textOf(parts[3])}` : `a row not shaped as one link: ${textOf(row)}`;
    });
    if (JSON.stringify(found) !== JSON.stringify(want)) wrong.push(`study/${id}/ lesson rows: expected ${JSON.stringify(want)}, found ${JSON.stringify(found)}`);
    if (html.includes('data-study-practice-items')) wrong.push(`study/${id}/ lists items; they belong on the lessons`);
    // Its topic links are those of its lessons' Practice this: each question topic once, and one problem list over every topic.
    const topics = linksIn(listLinks(html, 'data-study-practice-topics') ?? '');
    const lessonButtons = own.flatMap(({ path }) => linksIn(/<ul class="study-actions"[^>]*>([\s\S]*?)<\/ul>/.exec(fetched.get(path)!.html)?.[1] ?? ''));
    const questionTopics = (links: string[]) => [...new Set(links.filter((link) => link.includes('/questions/?')))].sort();
    if (JSON.stringify(questionTopics(topics)) !== JSON.stringify(questionTopics(lessonButtons))) {
      wrong.push(`study/${id}/ question topics: ${JSON.stringify(questionTopics(topics))} against the lessons' ${JSON.stringify(questionTopics(lessonButtons))}`);
    }
    const problemTopics = (links: string[]) => [...new Set(links.filter((link) => /-> \/pom-proof\/\?topic=/.test(link))
      .flatMap((link) => new URL(link.split(' -> ')[1], 'http://x').searchParams.get('topic')!.split(',')))].sort();
    if (JSON.stringify(problemTopics(topics)) !== JSON.stringify(problemTopics(lessonButtons))) {
      wrong.push(`study/${id}/ problem topics: ${JSON.stringify(problemTopics(topics))} against the lessons' ${JSON.stringify(problemTopics(lessonButtons))}`);
    }
    if (topics.filter((link) => link.includes('/pom-proof/?topic=')).length > 1) wrong.push(`study/${id}/ has more than one problem list`);
  }
  expect(wrong).toEqual([]);
});

// The plan's live check, as a reader does it.
test('from a question, Study this opens its lesson, which lists the question in Practice this and links back to it', async ({ page }) => {
  const question = questions.find(({ path }) => path === 'questions/playwright/web-first-assertions/')!;
  expect(question.lesson, 'the pilot question names a lesson').toBeDefined();
  await page.goto(question.path);
  const line = page.locator('[data-study-this]');
  await expect(line).toHaveText(studyThisText(question.lesson!));
  await line.getByRole('link').click();
  await expect(page).toHaveURL(lessonUrl(question.lesson!));
  const practice = page.locator('[data-study-practice-section]');
  await expect(practice.getByRole('heading', { level: 2 })).toHaveText('Practice this');
  await expect(practice.getByRole('heading', { level: 3 })).toHaveText(['Questions', 'Problems', 'By topic']);
  const back = practice.getByRole('list').first().getByRole('link', { name: question.title });
  await back.click();
  await expect(page).toHaveURL(`${prefix}${question.path}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(question.title);
});

// Locators and auto-waiting has enough page after its Practice this for the jump to scroll the heading to the top, so
// without the scroll padding in Base.astro it ends up under the header. Near the end of a page it cannot get there.
test('a lesson row in the module page\'s Practice box opens that lesson at its Practice this, below the header', async ({ page }) => {
  const lesson = lessons.get('playwright/locators-and-auto-waiting')!;
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('study/playwright/');
  const row = page.getByRole('region', { name: 'Practice' }).getByRole('link', { name: String(lesson.frontmatter.title) });
  await row.click();
  await expect(page).toHaveURL(`${lessonUrl(lesson.id)}#study-practice`);
  const heading = page.getByRole('heading', { level: 2, name: 'Practice this' });
  await expect(heading).toBeInViewport({ ratio: 1 });
  expect(await heading.evaluate((element) => element.getBoundingClientRect().top - document.querySelector('.site-header')!.getBoundingClientRect().bottom), 'below the header').toBeGreaterThanOrEqual(0);
  const named = tagged.filter((item) => item.lesson === lesson.id).length;
  await expect(page.locator('[data-study-practice-section] .study-practice-list li')).toHaveCount(named);
});

/** A link's accessible name, as the accessibility tree has it. */
const nameOf = async (link: ReturnType<Page['locator']>) => /^- link "(.*)"/m.exec(await link.ariaSnapshot())?.[1] ?? '';
const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

test('each Practice row names its lesson, says when it is extended and carries its counts, so its name differs from the lesson list\'s link', async ({ page }) => {
  for (const id of ['playwright', 'test-design']) {
    await page.goto(`study/${id}/`);
    const own = [...lessons.values()].filter(({ folder }) => folder === id).sort(byOrder).filter((lesson) => tagged.some((item) => item.lesson === lesson.id));
    expect(own.some(({ frontmatter }) => frontmatter.level === 'extended'), `${id} has a row for an extended lesson`).toBe(true);
    const rows = page.getByRole('region', { name: 'Practice' }).getByRole('list').first().getByRole('link');
    await expect(rows).toHaveCount(own.length);
    for (const [index, lesson] of own.entries()) {
      const name = await nameOf(rows.nth(index));
      expect(name, lesson.path).toMatch(new RegExp(`^${escapeRegExp(rowTitle(lesson))} ?, \\d+ (question|problem)s?(, \\d+ problems?)?$`));
      const listed = await nameOf(page.locator(`[data-study-lessons] a[href="${lessonUrl(lesson.id)}"]`));
      expect(listed, `the lesson list's link to /${lesson.path}`).not.toBe('');
      expect(name, `differs from the lesson list's link to /${lesson.path}`).not.toBe(listed);
    }
  }
});

test('a question and a problem that name no lesson show no Study this line', async ({ page }) => {
  for (const item of [questions.find(({ lesson }) => !lesson)!, problems.find(({ lesson }) => !lesson)!]) {
    await page.goto(item.path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(item.title);
    await expect(page.getByText('Study this', { exact: false }), item.path).toHaveCount(0);
  }
});

const pilotProblem = problems.find(({ path }) => path === 'practice/diagnosis/receipt-recalculates-after-hard-wait/')!;
const pilotEditorial = editorials.find(({ title }) => title === pilotProblem.title)!;
/** Each page with a Study this line, and the control a reader tabs to next. */
const withLine: [string, string, (page: Page) => ReturnType<Page['locator']>][] = [
  ['questions/playwright/web-first-assertions/', 'question', (page) => page.getByRole('link', { name: 'Back to questions' })],
  [pilotProblem.path, 'problem', (page) => page.getByRole('group', { name: 'Reading pane' }).getByRole('button', { name: 'Problem' })],
  [pilotEditorial.path, 'solution', (page) => page.getByRole('link', { name: 'Back to exercise' })],
];

for (const width of [1280, 1024]) {
  for (const [path, kind, next] of withLine) {
    test(`at ${width}px the ${kind} page puts Study this under the title, tabs to it after the breadcrumb, and passes axe and forced colors`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path);
      const line = page.locator('[data-study-this]');
      const title = page.getByRole('heading', { level: 1 });
      const [lineBox, titleBox] = [(await line.boundingBox())!, (await title.boundingBox())!];
      expect(lineBox.y, 'under the title').toBeGreaterThanOrEqual(titleBox.y + titleBox.height);
      expect(Math.round(lineBox.x), 'in line with the title').toBe(Math.round(titleBox.x));
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 'sideways scroll').toBe(0);

      const crumbs = page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link');
      await crumbs.last().focus();
      await page.keyboard.press('Tab');
      const link = line.getByRole('link');
      await expect(link, 'after the breadcrumb, Study this').toBeFocused();
      expect(await link.evaluate((element) => getComputedStyle(element).outlineStyle), 'focus ring').not.toBe('none');
      await page.keyboard.press('Tab');
      await expect(next(page), 'then the next control').toBeFocused();
      await expectNoViolations(page, 'main', `the ${kind} page with Study this at ${width}px`);

      await page.emulateMedia({ forcedColors: 'active' });
      const drawn = await link.evaluate((element) => {
        const style = getComputedStyle(element);
        return { legible: style.color !== getComputedStyle(document.body).backgroundColor, underline: style.textDecorationLine.includes('underline') };
      });
      expect(drawn, `forced colors at ${width}px`).toEqual({ legible: true, underline: true });
    });
  }

  test(`at ${width}px the lesson's Practice this and the module page's Practice box pass axe, tab in page order and keep even gaps between the side boxes`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('study/playwright/web-first-assertions/');
    const practice = page.locator('[data-study-practice-section]');
    const links = practice.getByRole('link');
    await links.first().focus();
    for (let index = 1; index < await links.count(); index += 1) {
      await page.keyboard.press('Tab');
      await expect(links.nth(index), 'the items, then the topic buttons').toBeFocused();
    }
    for (const box of await practice.locator('ul:not(.study-actions) a').all()) {
      expect((await box.boundingBox())!.height, 'a 24px target').toBeGreaterThanOrEqual(24);
    }
    await expectNoViolations(page, 'main', `the lesson's Practice this at ${width}px`);

    await page.goto('study/playwright/');
    const box = page.getByRole('region', { name: 'Practice' });
    await expect(box.getByRole('heading', { level: 3 })).toHaveText(['By lesson', 'By topic']);
    const places = await page.evaluate(() => [...document.querySelectorAll('.study-module-page > *')].map((element) => {
      const { x, y } = element.getBoundingClientRect();
      return { name: element.className.split(' ').at(-1), x: Math.round(x), y: Math.round(y + scrollY) };
    }));
    expect(places.map(({ name }) => name), 'page order').toEqual(['study-module-start', 'study-module-first', 'study-module-main', 'study-module-skip', 'study-module-practice']);
    const column = places.filter(({ name }) => name !== 'study-module-main');
    expect(new Set(column.map(({ x }) => x)).size, 'the boxes share the column beside the text').toBe(1);
    expect(column.map(({ y }) => y), 'top to bottom in page order').toEqual(column.map(({ y }) => y).toSorted((a, b) => a - b));
    const skip = (await page.locator('.study-module-skip').boundingBox())!;
    expect(skip.y + skip.height, 'Already know this on the first screen, above the long Practice box').toBeLessThanOrEqual(800);
    for (const target of await box.getByRole('link').all()) {
      expect((await target.boundingBox())!.height, 'a 24px target').toBeGreaterThanOrEqual(24);
    }
    await expectNoViolations(page, 'main', `the module page's Practice box at ${width}px`);

    // A module without Read first: the gaps between the boxes left stay the same as with it.
    const gaps = async (path: string) => {
      await page.goto(path);
      return page.evaluate(() => {
        const boxes = [...document.querySelectorAll('.study-module-page > :not(.study-module-main)')].map((element) => element.getBoundingClientRect());
        return boxes.slice(1).map((each, index) => Math.round(each.top - boxes[index].bottom));
      });
    };
    const withFirst = await gaps('study/playwright/');
    let without: string | undefined;
    for (const id of new Set([...lessons.values()].map(({ folder }) => folder))) {
      if (!(await (await page.request.get(`study/${id}/`)).text()).includes('study-module-first')) { without = id; break; }
    }
    expect(without, 'a written module with no Read first').toBeDefined();
    const withoutFirst = await gaps(`study/${without}/`);
    expect(withoutFirst.length, `study/${without}/ has two boxes or more`).toBeGreaterThan(0);
    expect(new Set([...withFirst, ...withoutFirst]), 'one gap between every two boxes').toEqual(new Set([withFirst[0]]));
  });
}

test('at 1280px with 200% text the module page puts Already know this after the text and Practice last, and no page with lesson links scrolls sideways', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
  for (const path of ['study/playwright/', 'questions/playwright/web-first-assertions/', 'study/playwright/web-first-assertions/']) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `/${path} sideways scroll`).toBe(0);
  }
  await page.goto('study/playwright/');
  const top = (selector: string) => page.locator(selector).evaluate((element) => element.getBoundingClientRect().top + scrollY);
  const [main, skip, practice] = [await top('.study-module-main'), await top('.study-module-skip'), await top('.study-module-practice')];
  expect(skip, 'Already know this after the text').toBeGreaterThan(main);
  expect(practice, 'Practice last').toBeGreaterThan(skip);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the Study this line, the lesson list and the Practice box rows are in the built page', async ({ page }) => {
    const question = questions.find(({ path }) => path === 'questions/playwright/web-first-assertions/')!;
    await page.goto(question.path);
    await expect(page.locator('[data-study-this]')).toHaveText(studyThisText(question.lesson!));
    await page.goto(`study/${question.lesson}/`);
    await expect(page.locator('[data-study-practice-section]').getByRole('link', { name: question.title })).toBeVisible();
    await page.goto(`study/${question.lesson!.split('/')[0]}/`);
    const row = page.getByRole('region', { name: 'Practice' }).getByRole('link', { name: String(lessons.get(question.lesson!)!.frontmatter.title) });
    await expect(row).toHaveAttribute('href', `${lessonUrl(question.lesson!)}#study-practice`);
  });
});

// Study redesign plan, PR 7: a lesson's Practice this is folded only once it passes one screen. This flags
// the tag that takes it past: the tallest was 650 of the 664px below the header at 1280x720 on 2026-12-03.
const modulesWithLessons = [...new Set([...lessons.values()].map(({ folder }) => folder))];
for (const id of modulesWithLessons) {
  test(`at 1280x720 Practice this fits on one screen below the header on every lesson of ${id}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    const tall: string[] = [];
    for (const lesson of [...lessons.values()].filter(({ folder }) => folder === id)) {
      await page.goto(lesson.path);
      await page.evaluate(() => document.fonts.ready);
      const { height, room } = await page.evaluate(() => ({
        height: document.querySelector('[data-study-practice-section]')?.getBoundingClientRect().height ?? 0,
        room: innerHeight - document.querySelector('.site-header')!.getBoundingClientRect().height,
      }));
      if (height > room) tall.push(`/${lesson.path}: ${Math.round(height)} of ${Math.round(room)}px`);
    }
    expect(tall, 'lessons whose Practice this passes one screen: fold the list (Study redesign plan, PR 7)').toEqual([]);
  });
}
