import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { showStudyInNav, siteSections } from '../../src/lib/site-nav';
import { expectNoViolations } from '../support/diagrams';
import { discoverProblems, root } from '../support/problems';
import { discoverStudyModules, discoverStudyPages, readTopicMap } from '../support/study';
import { openStages } from '../support/study-nav';

// The Study section from the practice and study plan, section 3: landing, module page, left nav,
// the page order with the recap at the top, Mark as read, pager, Practice this and the header.

const prefix = '/pom-proof/';
const modules = discoverStudyModules().toSorted((a, b) => Number(a.data.order) - Number(b.data.order));
const pages = discoverStudyPages();
const stages = readTopicMap().meta.stages.map(({ stage }) => stage);
const pageObjects = 'study/framework-design/page-object-model/';
const parameterised = 'study/framework-design/parameterised-tests/';
/** Written pages in reading order: module order, then page order. */
const reading = modules.flatMap(({ id }) => pages.filter(({ folder }) => folder === id)
  .sort((a, b) => Number(a.frontmatter.order) - Number(b.frontmatter.order)));
/** Written stage E pages. The index links to the stage once there is one. */
const interviewPages = pages.filter(({ folder }) => modules.some(({ id, data }) => id === folder && data.stage === 'E'));
type Lesson = (typeof reading)[number];
const isCore = ({ frontmatter }: Lesson) => frontmatter.level === 'core';
/** Core lessons in reading order: the default path (Study redesign plan, D1). */
const coreReading = reading.filter(isCore);
const titleOf = ({ frontmatter }: Lesson) => String(frontmatter.title);
/** A Previous link says when it lands on an extended lesson, since Next skips them. */
const previousText = (lesson: Lesson) => `${titleOf(lesson)}${isCore(lesson) ? '' : ' (extended)'}`;
const inModule = (folder: string) => reading.filter((lesson) => lesson.folder === folder);
const coreText = (count: number) => `${count} core lesson${count === 1 ? '' : 's'}`;
const minutesOf = (lessons: readonly Lesson[]) => lessons.reduce((total, { frontmatter }) => total + Number(frontmatter.minutes), 0);
/** Modules with a written lesson, in order: each has a module page. */
const written = modules.filter(({ id }) => inModule(id).length);
const stageLabel = (stage: unknown) => stages.find((label) => label.startsWith(`${String(stage)}. `))!;
const today = /^\d{4}-\d{2}-\d{2}$/;
const stored = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('pom-proof:study') ?? 'null'));
const pagerOf = (page: Page) => page.getByRole('navigation', { name: 'Lessons' });
/** The forward link: Next, or Finish at the end of a module. Each lesson page has exactly one. */
const forward = (page: Page) => pagerOf(page).locator('a.button.primary[data-study-forward]');

/** Each stage's goal line, read from study.ts, which imports Astro's content module and so cannot load here. */
const goals = Array.from(readFileSync(join(root, 'src', 'components', 'study', 'study.ts'), 'utf8')
  .matchAll(/^\s*goal: (['"])(.+)\1 \},?$/gm), ([, , goal]) => goal);
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const header = (page: Page) => page.getByRole('navigation', { name: 'Main' });
const interviewLink = (page: Page) => page.getByRole('link', { name: 'Go to stage E, The interview' });

/** The header Study link: present and current while the switch is on, absent while it is off. */
async function expectHeaderStudy(page: Page, current: 'page' | 'location') {
  const link = header(page).getByRole('link', { name: 'Study' });
  if (showStudyInNav) await expect(link).toHaveAttribute('aria-current', current);
  else await expect(link).toHaveCount(0);
}

test('the landing lists five stages with their goals and every module as one row, with Coming soon for modules without pages', async ({ page }) => {
  await page.goto('study/');
  await expect(page.getByRole('heading', { level: 1, name: 'Study' })).toBeVisible();
  await expect(page.getByText(/in five stages\./)).toBeVisible();
  expect(stages).toHaveLength(5);
  await expect(page.locator('.study-stage h2')).toHaveText(stages);
  // Each stage's goal, from study.ts, on the line under its name (Study redesign plan, PR 2 and PR 3).
  expect(goals).toHaveLength(stages.length);
  await expect(page.locator('.study-stage-head')).toHaveText(goals.map((goal, index) => new RegExp(`^${escape(stages[index])}\\s*${escape(goal)}`)));
  // Rows, not cards: one list per stage, one row per module, and no card grid.
  await expect(page.locator('.study-stage ol')).toHaveCount(stages.length);
  await expect(page.locator('[data-study-row]')).toHaveCount(modules.length);
  for (const { id, data } of modules) {
    const row = page.locator(`[data-study-module="${id}"]`);
    const count = inModule(id).length;
    const core = inModule(id).filter(isCore);
    await expect(row.getByRole('heading', { name: String(data.title) })).toBeVisible();
    await expect(row.locator('h3 + p')).toHaveText(String(data.summary));
    if (count) {
      // A new reader has one link per row, the title, which covers the whole row.
      await expect(row.getByRole('link')).toHaveCount(1);
      await expect(row.getByRole('link', { name: String(data.title), exact: true })).toHaveAttribute('href', `${prefix}study/${id}/`);
      // Core lessons and their minutes, from the frontmatter; extended lessons only as a number.
      const minutes = core.reduce((total, { frontmatter }) => total + Number(frontmatter.minutes), 0);
      const extended = count - core.length;
      await expect(row.locator('.study-row-meta')).toHaveText(`${coreText(core.length)}, ${minutes} min.${extended ? ` ${extended} extended.` : ''}`);
      await expect(row).not.toContainText('Coming soon');
    } else {
      await expect(row.getByRole('link')).toHaveCount(0);
      await expect(row).toContainText('Coming soon');
    }
  }
  await expectHeaderStudy(page, 'page');
  await page.getByRole('link', { name: `Start: ${titleOf(coreReading[0])}`, exact: true }).click();
  await expect(page).toHaveURL(`${prefix}${coreReading[0].path}`);
});

test('each "where to start" box links where its words say', async ({ page }) => {
  await page.goto('study/');
  const boxes = page.getByRole('region', { name: 'Where to start' }).getByRole('listitem');
  const automation = modules.find(({ id }) => id === 'automation-fundamentals')!;
  const coreMinutes = coreReading.reduce((total, { frontmatter }) => total + Number(frontmatter.minutes), 0);
  await expect(boxes.getByRole('heading')).toHaveText(['New to testing', 'Moving from manual testing to automation', 'Experienced engineer', ...(interviewPages.length ? ['Interview soon'] : [])]);
  await expect(boxes.nth(0)).toContainText(`Start at lesson 1 and read the core lessons in order. ${coreReading.length} lessons, about ${coreMinutes} minutes.`);
  await expect(boxes.nth(0).getByRole('link')).toHaveAttribute('href', `${prefix}${coreReading[0].path}`);
  await expect(boxes.nth(1)).toContainText('You know most of stage A. Read stage B, Automation craft, then pick one tool in stage C.');
  await expect(boxes.nth(1).getByRole('link', { name: `Go to ${String(automation.data.title)}` })).toHaveAttribute('href', `${prefix}study/automation-fundamentals/`);
  if (interviewPages.length) {
    const interviewCore = coreReading.filter(({ folder }) => interviewPages.some((lesson) => lesson.folder === folder));
    const minutes = interviewCore.reduce((total, { frontmatter }) => total + Number(frontmatter.minutes), 0);
    await expect(boxes.nth(3)).toContainText(`Stage E covers a coding problem and QA interview questions. ${coreText(interviewCore.length)}, ${minutes} min.`);
  }
  await expect(boxes.nth(2).getByRole('link', { name: 'Go to stage C, Tools' })).toHaveAttribute('href', '#study-stage-C');
  await boxes.nth(2).getByRole('link', { name: 'Go to stage C, Tools' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'C. Tools' })).toBeInViewport({ ratio: 1 });
});

test('at 1280px with 200% text the landing has no sideways scroll and each row puts its counts under its title', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
  await page.goto('study/');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe('32px');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 'sideways scroll').toBe(0);
  const beside = await page.locator('[data-study-row]').evaluateAll((rows) => rows
    .filter((row) => row.querySelector('.study-row-meta')!.getBoundingClientRect().top < row.querySelector('.study-row-copy')!.getBoundingClientRect().bottom)
    .map((row) => (row as HTMLElement).dataset.studyModule));
  expect(beside, 'rows with counts beside the title').toEqual([]);
});

test('at 1280x720 the first Playwright row shows while stage B is still on screen', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('study/#study-stage-B');
  await expect(page.getByRole('heading', { level: 2, name: 'B. Automation craft' })).toBeInViewport({ ratio: 1 });
  await expect(page.locator('[data-study-module="playwright"]')).toBeInViewport({ ratio: 1 });
});

for (const width of [1280, 320]) {
  test(`at ${width}px the link to stage E is ${interviewPages.length ? 'shown and goes there' : 'hidden while stage E has no page'}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('study/');
    const heading = page.getByRole('heading', { level: 2, name: 'E. The interview' });
    await expect(heading).toBeVisible();
    if (interviewPages.length) {
      const link = interviewLink(page);
      await expect(link).toBeVisible();
      await link.focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(`${prefix}study/#study-stage-E`);
      await expect(heading).toBeInViewport({ ratio: 1 });
    } else {
      await expect(interviewLink(page)).toHaveCount(0);
      await expect(page.getByText('Interview soon?')).toHaveCount(0);
    }
  });
}

test('a link to a stage lands with its heading below the sticky header', async ({ page }) => {
  // Stage B has more than a screen below it here, so the browser can scroll its heading up to the header.
  await page.setViewportSize({ width: 1280, height: 600 });
  await page.goto('study/#study-stage-B');
  const heading = page.getByRole('heading', { level: 2, name: 'B. Automation craft' });
  await expect(heading).toBeInViewport({ ratio: 1 });
  const place = () => heading.evaluate((element) => ({
    gap: element.getBoundingClientRect().top - document.querySelector('.site-header')!.getBoundingClientRect().bottom,
    room: document.documentElement.scrollHeight - innerHeight - scrollY,
  }));
  const landed = await place();
  expect(landed.room, 'the page can still scroll, so the heading is where the browser put it').toBeGreaterThan(0);
  expect(landed.gap, 'the header does not cover the heading').toBeGreaterThanOrEqual(0);
  // Without the scroll padding, the same jump puts the heading under the header.
  await page.addStyleTag({ content: 'html { scroll-padding: 0 !important; }' });
  await heading.evaluate((element) => element.scrollIntoView());
  expect((await place()).gap, 'the check can fail').toBeLessThan(0);
});

// The module page (Study redesign plan, PR 4 and D10): no left nav, the lesson list once, and a column
// beside it with Start or Continue, Read first and Already know this.
test('the module page has no left nav, and lists each lesson once, in order, with its minutes, Extended tag and outcomes', async ({ page }) => {
  const module = modules.find(({ id }) => id === 'framework-design')!;
  const lessons = inModule(module.id);
  const core = lessons.filter(isCore);
  const extended = lessons.filter((lesson) => !isCore(lesson));
  expect(core.length > 1 && extended.length > 1, 'more than one lesson of each level').toBe(true);
  await page.goto(`study/${module.id}/`);
  await expect(page.getByRole('navigation', { name: 'Study modules' })).toHaveCount(0);
  await expect(page.locator('details[data-study-nav]')).toHaveCount(0);
  await expect(page.getByRole('complementary')).toHaveCount(0);
  const label = stageLabel(module.data.stage);
  const [stageId, stageName] = label.split('. ');
  await expect(page.locator('.page-meta')).toHaveText(`Stage ${stageId}, ${stageName}. ${coreText(core.length)}, ${minutesOf(core)} min. ${extended.length} extended, ${minutesOf(extended)} min.`);
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: label })).toHaveAttribute('href', `${prefix}study/#study-stage-${stageId}`);
  await expect(page.locator('.study-outcomes > li')).toHaveText((module.data.outcomes as string[]).map((outcome) => outcome.replaceAll('`', '')));
  await expect(page.locator('.study-skip-rule')).toHaveText(`Read the ${core.length} core lessons in order, ${minutesOf(core)} min. The ${extended.length} extended lessons go deeper. Skip them on a first read and come back when you need one.`);
  const rows = page.locator('[data-study-lessons] > li');
  await expect(rows.locator('h3')).toHaveText(lessons.map(titleOf));
  await expect(rows.locator('.study-lesson-number')).toHaveText(lessons.map((_, index) => String(index + 1)));
  await expect(rows.locator('.study-lesson-side > span:first-child')).toHaveText(lessons.map(({ frontmatter }) => `${Number(frontmatter.minutes)} min`));
  for (const [index, lesson] of lessons.entries()) {
    await expect(rows.nth(index).getByText('Extended', { exact: true }), lesson.path).toHaveCount(isCore(lesson) ? 0 : 1);
  }
  // One link per lesson. Start or Continue, Common mistakes, When you finish and the Practice box's rows,
  // which open a lesson at its Practice this, name lessons on purpose and are left out.
  const links = await page.locator('main a[href]:not([data-study-start])').evaluateAll((anchors) => anchors
    .filter((anchor) => !anchor.closest('#finished, .study-module-practice, [data-study-mistakes]'))
    .map((anchor) => new URL((anchor as HTMLAnchorElement).href).pathname));
  for (const lesson of lessons) expect(links.filter((path) => path === `${prefix}${lesson.path}`), `links to /${lesson.path}`).toHaveLength(1);
});

test('on a lesson the left nav opens only the current stage and module and marks its extended lessons, and the breadcrumb names the stage', async ({ page }) => {
  await page.goto(pageObjects);
  const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' });
  await expect(breadcrumb.getByRole('link')).toHaveText(['Study', 'B. Automation craft', 'Framework design']);
  await expect(breadcrumb.getByRole('link', { name: 'B. Automation craft' })).toHaveAttribute('href', `${prefix}study/#study-stage-B`);
  const nav = page.getByRole('navigation', { name: 'Study modules' });
  await expect(nav.locator('.study-nav-group > summary .study-nav-stage-name')).toHaveText(stages);
  await expect(nav.locator('.study-nav-group[open] > summary .study-nav-stage-name')).toHaveText(['B. Automation craft']);
  await expect(nav.locator('.study-nav-links > li')).toContainText(modules.map(({ data }) => String(data.title)));
  const interview = nav.getByRole('list', { name: 'E. The interview' });
  await expect(interview).toHaveCount(0);
  await nav.getByText('E. The interview').click();
  await expect(interview.locator(':scope > li')).toContainText(['Coding and algorithms', 'Interview technique']);
  await expect(nav.locator('.study-nav-pages')).toHaveCount(1);
  const list = nav.getByRole('list', { name: 'Lessons in Framework design' });
  await expect(list).toBeVisible();
  await expect(list.locator(':scope > li')).toHaveText(inModule('framework-design').map((lesson) => `${titleOf(lesson)}${isCore(lesson) ? '' : ' (extended)'}`));
  await expect(nav.getByRole('link', { name: 'Page Object Model' })).toHaveAttribute('aria-current', 'page');
  await expect(nav.getByRole('link', { name: 'Framework design' })).toHaveAttribute('aria-current', 'true');
  await expectHeaderStudy(page, 'location');
});

test('a module page starts at its first core lesson, continues from the reader\'s marks in it, and says when every lesson is read', async ({ page }) => {
  const module = modules.find(({ id }) => id === 'playwright')!;
  const lessons = inModule(module.id);
  const core = lessons.filter(isCore);
  await page.goto(`study/${module.id}/`);
  const start = page.locator('a[data-study-start]');
  const count = page.locator('.study-module-start [data-study-count]');
  await expect(start).toHaveText(`Start: ${titleOf(core[0])}`);
  await expect(start).toHaveAttribute('href', `${prefix}${core[0].path}`);
  await expect(count).toBeHidden();
  await page.evaluate((value) => localStorage.setItem('pom-proof:study', value), readOnly(core[0].id, core[1].id));
  await page.reload();
  await expect(start).toHaveText(`Continue: ${titleOf(core[2])}`);
  await expect(start).toHaveAttribute('href', `${prefix}${core[2].path}`);
  await expect(count).toHaveText(`2 of ${coreText(core.length)} read`);
  await expect(page.locator('[data-study-lessons] [data-study-status]')).toHaveText(lessons.map(({ id }) => ([core[0].id, core[1].id].includes(id) ? 'Read' : '')));
  await page.evaluate((value) => localStorage.setItem('pom-proof:study', value), readOnly(...lessons.map(({ id }) => id)));
  await page.reload();
  await expect(start).toBeHidden();
  await expect(page.getByText('You have read every lesson in this module.')).toBeVisible();
  await expect(page.locator('#finished [data-study-unread]')).toBeHidden();
});

test('Read first on each module page lists the other modules that hold a prerequisite of its core lessons, with their core progress', async ({ page }) => {
  const shown: Record<string, string[]> = {};
  for (const module of written) {
    const needed = new Set(inModule(module.id).filter(isCore)
      .flatMap(({ frontmatter }) => (frontmatter.prerequisites as string[] ?? []).map((id) => id.split('/')[0])));
    const expected = written.filter(({ id }) => id !== module.id && needed.has(id));
    await page.goto(`study/${module.id}/`);
    const box = page.getByRole('region', { name: 'Read first' });
    await expect(box, module.id).toHaveCount(expected.length ? 1 : 0);
    if (!expected.length) continue;
    shown[module.id] = await box.getByRole('link').allTextContents();
    expect(shown[module.id], module.id).toEqual(expected.map(({ data }) => String(data.title)));
    await expect(box.getByRole('link').first()).toHaveAttribute('href', `${prefix}study/${expected[0].id}/`);
    const first = inModule(expected[0].id).filter(isCore);
    await expect(box.locator('[data-study-progress]').first()).toHaveText(`${coreText(first.length)}, ${minutesOf(first)} min`);
    expect(await box.evaluate((element) => Boolean(element.compareDocumentPosition(document.querySelector('[data-study-lessons]')!) & Node.DOCUMENT_POSITION_FOLLOWING)),
      `${module.id}: Read first comes before the lessons`).toBe(true);
  }
  // The plan's example (D6).
  expect(shown.playwright).toEqual(['Automation fundamentals', 'Framework design']);
});

test('each module page ends with When you finish: the next module, or the course on the last one', async ({ page }) => {
  expect(written.length).toBeGreaterThan(1);
  for (const [index, module] of written.entries()) {
    const next = written[index + 1];
    await page.goto(`study/${module.id}/`);
    const finished = page.locator('#finished');
    await expect(finished.getByRole('heading', { level: 2 }), module.id).toHaveText('When you finish');
    const skip = page.getByRole('region', { name: 'Already know this?' });
    if (next) {
      await expect(finished.locator('[data-study-next-module]'), module.id).toHaveText(`Next module: ${String(next.data.title)}`);
      await expect(finished.getByRole('link', { name: String(next.data.title), exact: true })).toHaveAttribute('href', `${prefix}study/${next.id}/`);
      await expect(skip.getByRole('link'), module.id).toHaveText(`Skip to ${String(next.data.title)}`);
      await expect(finished.locator('[data-study-course-end]')).toHaveCount(0);
    } else {
      await expect(finished.getByText(/Next module/), module.id).toHaveCount(0);
      await expect(finished.locator('[data-study-course-end]')).toHaveText('That is the end of the course. Back to Study shows what you have left to read.');
      await expect(finished.getByRole('link', { name: 'Back to Study' })).toHaveAttribute('href', `${prefix}study/`);
      await expect(skip, 'no module to skip to after the last one').toHaveCount(0);
    }
  }
});

test('Finish on a module\'s last lesson lands on When you finish below the header, which lists the extended lessons not read', async ({ page }) => {
  const module = modules.find(({ id }) => id === 'playwright')!;
  const lessons = inModule(module.id);
  const lastCore = lessons.filter(isCore).at(-1)!;
  expect(expectedPager(lastCore).next, 'the last core lesson ends with Finish').toBeUndefined();
  const extended = lessons.filter((lesson) => !isCore(lesson));
  await page.goto(lastCore.path);
  await page.evaluate((value) => localStorage.setItem('pom-proof:study', value), readOnly(extended[0].id));
  await forward(page).click();
  await expect(page).toHaveURL(`${prefix}study/${module.id}/#finished`);
  const heading = page.getByRole('heading', { level: 2, name: 'When you finish' });
  await expect(heading).toBeInViewport({ ratio: 1 });
  expect(await heading.evaluate((element) => element.getBoundingClientRect().top - document.querySelector('.site-header')!.getBoundingClientRect().bottom), 'below the header').toBeGreaterThanOrEqual(0);
  await expect(page.locator('#finished [data-study-lesson]:visible')).toHaveText(extended.slice(1).map((lesson) => `${titleOf(lesson)}, ${Number(lesson.frontmatter.minutes)} min`));
  expect(Object.keys((await stored(page)).read).toSorted()).toEqual([extended[0].id, lastCore.id].toSorted());
});

/** Where the module page's parts sit: Start or Continue and its block, Read first, Already know this, and the text. */
const modulePlaces = (page: Page) => page.evaluate(() => {
  const box = (selector: string) => {
    const { x, y, width, height } = document.querySelector(selector)!.getBoundingClientRect();
    return [x, y, width, height].map(Math.round);
  };
  return { start: box('.study-module-start'), button: box('a[data-study-start]').slice(0, 3), first: box('.study-module-first').slice(0, 3), skip: box('.study-module-skip').slice(0, 3), main: box('.study-module-main').slice(0, 3) };
});

for (const width of [1280, 1024]) {
  test(`at ${width}px the module page sets Start or Continue and its boxes beside the text, keeps them in place while the script names the lesson, tabs from Start through Read first into the lessons, and passes axe and forced colors`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const core = inModule('playwright').filter(isCore);
    await page.route('**/_astro/*.js', (route) => route.abort());
    await page.goto('study/playwright/');
    const built = await modulePlaces(page);
    await page.unroute('**/_astro/*.js');
    expect(built.start[0], 'the column is right of the text').toBeGreaterThan(built.main[0] + built.main[2]);
    expect(built.first[1], 'Read first is under Start').toBeGreaterThanOrEqual(built.start[1] + built.start[3]);
    expect(built.first[0], 'in the same column').toBe(built.start[0]);
    expect(built.skip[1], 'Already know this is under Read first').toBeGreaterThan(built.first[1]);

    await page.evaluate((value) => localStorage.setItem('pom-proof:study', value), readOnly(core[0].id, core[1].id, 'automation-fundamentals/test-anatomy'));
    await page.goto('study/playwright/');
    await expect(page.locator('a[data-study-start]')).toHaveText(`Continue: ${titleOf(core[2])}`);
    await expect(page.locator('.study-module-start [data-study-count]')).toHaveText(`2 of ${coreText(core.length)} read`);
    await expect(page.getByRole('region', { name: 'Read first' }).locator('[data-study-progress]').first()).toHaveText(`1 of ${coreText(inModule('automation-fundamentals').filter(isCore).length)} read`);
    expect(await modulePlaces(page), 'the same layout once the script has run').toEqual(built);

    const start = page.locator('a[data-study-start]');
    await start.focus();
    expect(await start.evaluate((link) => getComputedStyle(link).outlineStyle), 'focus ring').not.toBe('none');
    const readFirst = page.getByRole('region', { name: 'Read first' }).getByRole('link');
    for (let index = 0; index < await readFirst.count(); index += 1) {
      await page.keyboard.press('Tab');
      await expect(readFirst.nth(index), 'after Start, Read first').toBeFocused();
    }
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-study-lessons] a').first(), 'then the first lesson').toBeFocused();
    await expectNoViolations(page, 'main', `the module page at ${width}px, part way through`);

    // Forced colors drop fills and tints: the lesson list keeps its border and the lines between rows.
    await page.emulateMedia({ forcedColors: 'active' });
    const lines = await page.locator('[data-study-lessons]').evaluate((list) => {
      const shown = (style: CSSStyleDeclaration, side: string) => style.getPropertyValue(`border-${side}-style`) === 'solid'
        && ![getComputedStyle(document.body).backgroundColor, 'rgba(0, 0, 0, 0)'].includes(style.getPropertyValue(`border-${side}-color`));
      return { list: shown(getComputedStyle(list), 'top'), rows: [...list.children].slice(1).every((row) => shown(getComputedStyle(row), 'top')) };
    });
    expect(lines, `forced colors at ${width}px`).toEqual({ list: true, rows: true });
  });
}

test('at 1280px with 200% text the module page puts Start or Continue and Read first above the text, Already know this after it, and has no sideways scroll', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
  await page.goto('study/playwright/');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe('32px');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 'sideways scroll').toBe(0);
  const places = await modulePlaces(page);
  expect(places.button[1], 'Start is above Read first').toBeLessThan(places.first[1]);
  expect(places.first[1], 'Read first is above the text').toBeLessThan(places.main[1]);
  expect(places.skip[1], 'Already know this is after the text').toBeGreaterThan(places.main[1]);
});

test('a reading page opens with outcomes and the recap, and ends with Common mistakes when it has them, sources, practice, the read mark and the pager', async ({ page }) => {
  await page.goto(parameterised);
  await expect(page.locator('.study-article h2')).toHaveText([
    'Read first', 'After this page, you can', 'Use it when', 'Avoid it when',
    'What it is', 'How it works', 'Why it helps', 'When not to use it',
    'Example', 'What changed', 'Sources', 'Practice this',
  ]);
  await expect(page.locator('.study-intro .study-recap')).toContainText('Boundary and partition tables');
  // Every region after the body, in order, with Mark as read and the pager last.
  const order = await page.evaluate(() => [...document.querySelectorAll('.study-article > *, .study-pager')]
    .map((element) => element.querySelector('h2')?.textContent
      ?? (element.matches('[data-study-read-control]') ? 'read mark' : element.matches('.study-pager') ? 'pager' : element.className)));
  expect(order.slice(-4)).toEqual(['Sources', 'Practice this', 'read mark', 'pager']);
  // Both prerequisites are written, so Read first links to them.
  const readFirst = page.locator('.study-read-first');
  await expect(readFirst.getByRole('link')).toHaveCount(2);
  await expect(readFirst.getByRole('link').first()).toHaveAttribute('href', /\/study\/test-design\/equivalence-and-boundaries\/$/);

  // A core lesson with mistake pairs, What changed and a dispute: Common mistakes comes after them all.
  // The recap stays in the top box until Kingsley answers the plan's open question 1 (D9).
  await page.goto('study/automation-fundamentals/locator-strategy/');
  await expect(page.locator('.study-intro .study-recap .section-label')).toHaveText(['Use it when', 'Avoid it when']);
  const withPairs = await page.evaluate(() => [...document.querySelectorAll('.study-article > *, .study-pager')]
    .map((element) => element.querySelector('h2')?.textContent
      ?? (element.matches('[data-study-read-control]') ? 'read mark' : element.matches('.study-pager') ? 'pager' : element.className)));
  expect(withPairs.slice(-7)).toEqual(['What changed', 'Experts disagree', 'Common mistakes', 'Sources', 'Practice this', 'read mark', 'pager']);
});

const withExamples = pages.filter(({ frontmatter }) => Array.isArray(frontmatter.examples));
const exampleLink = (page: Page) => page.getByRole('link', { name: /^See the examples?$/ });

test('a page has a link to its example under the summary only when it has one', async ({ page }) => {
  expect(withExamples.length, 'pages with an example').toBeGreaterThan(0);
  expect(withExamples.length, 'pages without one').toBeLessThan(pages.length);
  for (const study of pages) {
    const count = (study.frontmatter.examples as unknown[] | undefined)?.length ?? 0;
    const html = await (await page.request.get(study.path)).text();
    const links = [...html.matchAll(/<p class="study-summary prose"[^>]*>[^<]*<\/p>\s*<p [^>]*><a href="#study-example"[^>]*>([^<]*)<\/a>/g)].map(([, text]) => text);
    expect(links, study.path).toEqual(count ? [count > 1 ? 'See the examples' : 'See the example'] : []);
    expect(html.match(/href="#study-example"/g) ?? [], study.path).toHaveLength(links.length);
    expect(html.match(/id="study-example"/g) ?? [], study.path).toHaveLength(links.length);
  }
});

for (const { width, height } of [{ width: 1280, height: 720 }, { width: 360, height: 760 }]) {
  test(`at ${width}px the link to the example is on screen at load and moves focus to its heading`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto(withExamples[0].path);
    const link = exampleLink(page);
    const heading = page.getByRole('heading', { level: 2, name: /^Examples?$/ });
    await expect(link).toBeInViewport({ ratio: 1 });
    await expect(heading).not.toBeInViewport();
    if (width < 960) expect((await link.boundingBox())!.height, 'a 44px tall target').toBeGreaterThanOrEqual(44);
    await link.focus();
    await page.keyboard.press('Enter');
    await expect(heading).toBeFocused();
    // Scrolling stops at whole pixels, so a fraction of one can stay outside.
    await expect(heading).toBeInViewport({ ratio: 0.95 });
    const covered = await heading.evaluate((element) => {
      const header = document.querySelector('.site-header')!;
      return getComputedStyle(header).position === 'sticky' && element.getBoundingClientRect().top < header.getBoundingClientRect().bottom;
    });
    expect(covered, 'the header covers the heading').toBe(false);
    // The next Tab goes on from the heading, into the example.
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => Boolean(document.activeElement?.closest('.study-examples')))).toBe(true);
  });
}

test('the summary, code and boxes share one right edge, and a long code line scrolls inside its box', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(pageObjects);
  await page.getByRole('group', { name: 'Example language' }).first().getByRole('button', { name: 'Java' }).click();
  const edges = await page.evaluate(() => {
    const right = (selector: string) => [...document.querySelectorAll(selector)]
      .filter((element) => (element as HTMLElement).offsetParent)
      .map((element) => Math.round(element.getBoundingClientRect().right));
    return {
      body: right('.study-body > p'),
      summary: right('.study-summary'),
      intro: right('.study-intro'),
      code: right('.study-examples pre'),
      positions: right('.study-positions'),
    };
  });
  const [edge] = edges.body;
  for (const [name, values] of Object.entries(edges)) {
    for (const value of values) expect(value, `${name} right edge`).toBeLessThanOrEqual(edge);
  }
  for (const name of ['summary', 'intro', 'code', 'positions'] as const) expect(Math.max(...edges[name]), `${name} reaches the edge`).toBe(edge);
  // On a phone the long Java line scrolls inside its box and the page itself does not.
  await page.setViewportSize({ width: 360, height: 760 });
  const java = page.locator('.study-examples pre').filter({ hasText: 'visibilityOfElementLocated' });
  expect(await java.evaluate((pre) => pre.scrollWidth > pre.clientWidth), 'the long Java line scrolls').toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth), 'no sideways page scroll').toBe(360);
});

test('Mark as read survives a reload, shows on the module and landing, and Mark as unread clears it', async ({ page }) => {
  await page.goto(pageObjects);
  await expect(page.getByRole('button', { name: 'Mark as unread' })).toBeHidden();
  await page.getByRole('button', { name: 'Mark as read' }).click();
  await expect(page.getByRole('button', { name: 'Mark as unread' })).toBeFocused();
  await expect(page.locator('[data-study-day]')).toHaveText(/^Read on \d{1,2} [A-Z][a-z]{2}$/);
  await expect(page.getByRole('button', { name: 'Mark as read' })).toBeHidden();
  await expect(page.getByRole('navigation', { name: 'Study modules' }).getByRole('link', { name: /Page Object Model/ })).toContainText('Read');

  await page.reload();
  await expect(page.locator('[data-study-day]')).toHaveText(/^Read on /);
  expect(await stored(page)).toEqual({ version: 1, read: { 'framework-design/page-object-model': expect.stringMatching(today) } });

  await page.goto('study/framework-design/');
  await expect(page.locator('[data-study-lessons] [data-study-status="framework-design/page-object-model"]')).toHaveText('Read');
  await page.goto('study/');
  const row = page.locator('[data-study-module="framework-design"] [data-study-state]');
  await expect(row).toHaveText(`1 of ${coreText(inModule('framework-design').filter(isCore).length)} read`);
  await expect(row.locator('progress')).toBeVisible();
  await expect(page.locator('.study-start [data-study-count]')).toHaveText(`1 of ${coreText(coreReading.length)} read`);
  // Continue goes on from the latest mark to the next core lesson after it (plan, D4).
  const at = coreReading.findIndex(({ id }) => id === 'framework-design/page-object-model');
  const next = coreReading[at + 1];
  await expect(page.getByRole('link', { name: `Continue: ${titleOf(next)}`, exact: true })).toHaveAttribute('href', `${prefix}${next.path}`);

  await page.goto(pageObjects);
  await page.getByRole('button', { name: 'Mark as unread' }).click();
  await expect(page.getByRole('button', { name: 'Mark as read' })).toBeFocused();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Mark as read' })).toBeVisible();
  await page.goto('study/');
  // With nothing read, no row says Not started: every row would say it.
  await expect(row).toHaveText('');
  await expect(row.locator('progress')).toBeHidden();
  await expect(page.locator('.study-start [data-study-count]')).toBeHidden();
  await expect(page.getByRole('link', { name: `Start: ${titleOf(coreReading[0])}`, exact: true })).toBeVisible();
});

test('focus stays on the read control when another tab marks the page unread', async ({ page, context }) => {
  await page.goto(pageObjects);
  await page.getByRole('button', { name: 'Mark as read' }).click();
  await expect(page.getByRole('button', { name: 'Mark as unread' })).toBeFocused();
  const other = await context.newPage();
  await other.goto(pageObjects);
  await other.getByRole('button', { name: 'Mark as unread' }).click();
  await expect(page.getByRole('button', { name: 'Mark as read' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mark as read' })).toBeFocused();
  await other.close();
});

test('blocked storage replaces Mark as read with a note', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new DOMException('Blocked', 'SecurityError'); };
  });
  await page.goto(pageObjects);
  await expect(page.locator('[data-study-unavailable]')).toHaveText('This browser is not saving data for this site, so lessons cannot be marked as read.');
  await expect(page.getByRole('button', { name: 'Mark as read' })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Mark as unread' })).toBeHidden();
});

test('read marks saved by a newer version are left alone', async ({ page }) => {
  const newer = JSON.stringify({ version: 2, read: { 'framework-design/page-object-model': '2027-01-04' } });
  await page.goto('study/');
  await page.evaluate((value) => localStorage.setItem('pom-proof:study', value), newer);
  await page.goto(pageObjects);
  await expect(page.locator('[data-study-unavailable]')).toHaveText('A newer version of this site saved your read marks. Reload the page to change them.');
  await expect(page.getByRole('button', { name: 'Mark as read' })).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('pom-proof:study'))).toBe(newer);
});

// The pager inside the module (Study redesign plan, D5), worked out here from the frontmatter.
function expectedPager(lesson: Lesson) {
  const lessons = inModule(lesson.folder);
  const index = lessons.indexOf(lesson);
  const after = lessons.slice(index + 1);
  const nextCore = after.findIndex(isCore);
  const next = !isCore(lesson) ? after[0] : nextCore < 0 ? undefined : after[nextCore];
  const optional = !isCore(lesson) ? [] : nextCore < 0 ? after : after.slice(0, nextCore);
  return { previous: lessons[index - 1], next, optional };
}

/** The pager as the page shows it, as link text and path. */
async function shownPager(page: Page) {
  const pager = pagerOf(page);
  const links = async (selector: string) => (await pager.locator(selector).evaluateAll((anchors) => anchors
    .map((anchor) => { const { pathname, hash } = new URL((anchor as HTMLAnchorElement).href); return [anchor.textContent!.trim(), `${pathname}${hash}`]; }))) as Array<[string, string]>;
  return { previous: await links('a[rel="prev"]'), forward: await links('a.button.primary'), optional: await links('.study-optional a') };
}

test('the pager stays inside each module: no Previous on its first lesson, Finish on its last, and the extended lessons offered on the way', async ({ page }) => {
  const written = modules.filter(({ id }) => inModule(id).length);
  expect(written.length).toBeGreaterThan(1);
  for (const { id, data } of written) {
    const lessons = inModule(id);
    const lastCore = lessons.filter(isCore).at(-1)!;
    for (const lesson of new Set([lessons[0], lastCore, lessons.at(-1)!])) {
      const { previous, next, optional } = expectedPager(lesson);
      await page.goto(lesson.path);
      expect(await shownPager(page), lesson.path).toEqual({
        previous: previous ? [[previousText(previous), `${prefix}${previous.path}`]] : [],
        forward: [next ? [`Next: ${titleOf(next)}`, `${prefix}${next.path}`] : [`Finish ${String(data.title)}`, `${prefix}study/${id}/#finished`]],
        optional: optional.map((each) => [titleOf(each), `${prefix}${each.path}`]),
      });
    }
  }
  await pagerOf(page).getByRole('link', { name: 'Module overview' }).click();
  await expect(page).toHaveURL(`${prefix}study/${reading.at(-1)!.folder}/`);
});

test('Next marks the lesson read, keeps the stored value in version 1, and the landing continues from it', async ({ page }) => {
  const [lesson, next] = coreReading;
  expect(lesson.folder, 'the first two core lessons share a module').toBe(next.folder);
  await page.goto(lesson.path);
  await expect(page.getByRole('button', { name: 'Mark as read' })).toBeVisible();
  await forward(page).click();
  await expect(page).toHaveURL(`${prefix}${next.path}`);
  expect(await stored(page)).toEqual({ version: 1, read: { [lesson.id]: expect.stringMatching(today) } });
  await page.goto('study/');
  await expect(page.locator('.study-start [data-study-count]')).toHaveText(`1 of ${coreText(coreReading.length)} read`);
  await expect(page.getByRole('link', { name: `Continue: ${titleOf(next)}`, exact: true })).toHaveAttribute('href', `${prefix}${next.path}`);
});

test('a module in progress shows its core progress and the lesson to read next, which opens by mouse or keyboard', async ({ page }) => {
  const [module, neighbour] = modules;
  expect(neighbour.data.stage, 'the first two modules share a stage').toBe(module.data.stage);
  const core = inModule(module.id).filter(isCore);
  expect(core.length, 'the first module has three core lessons or more').toBeGreaterThan(2);
  const next = core[2];
  await page.addInitScript((value) => localStorage.setItem('pom-proof:study', value),
    JSON.stringify({ version: 1, read: { [core[0].id]: '2026-11-30', [core[1].id]: '2026-11-30' } }));
  await page.goto('study/');
  const row = page.locator(`[data-study-module="${module.id}"]`);
  await expect(row.locator('[data-study-state]')).toHaveText(`2 of ${coreText(core.length)} read`);
  await expect(row.locator('progress')).toHaveJSProperty('value', 2);
  await expect(row.locator('progress')).toHaveJSProperty('max', core.length);
  await expect(row.locator('[data-study-next]')).toHaveText(`Next: ${titleOf(next)}, ${Number(next.frontmatter.minutes)} min`);
  // Once the reader has started, a module without a core lesson read says so, and names no lesson.
  const other = page.locator(`[data-study-module="${neighbour.id}"]`);
  await expect(other.locator('[data-study-state]')).toHaveText('Not started');
  await expect(other.locator('[data-study-next]')).toBeHidden();
  const stageCore = coreReading.filter(({ folder }) => modules.find(({ id }) => id === folder)!.data.stage === module.data.stage);
  await expect(page.locator('.study-stage-progress').first()).toHaveText(`2 of ${coreText(stageCore.length)} read`);
  await expectNoViolations(page, 'main', 'the landing part way through a module');

  // After the row's title, Tab reaches its Next link, and Enter opens the lesson.
  const link = row.getByRole('link', { name: titleOf(next), exact: true });
  await row.getByRole('link', { name: String(module.data.title), exact: true }).focus();
  await page.keyboard.press('Tab');
  await expect(link).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(`${prefix}${next.path}`);
  // The Next link sits above the link that covers the row, so a click opens the lesson, not the module.
  await page.goBack();
  await link.click();
  await expect(page).toHaveURL(`${prefix}${next.path}`);
  // The rest of its line still opens the module: the word "Next:" and the space after the line's words.
  for (const end of ['start', 'end'] as const) {
    await page.goto('study/');
    const line = row.locator('[data-study-next]');
    await line.scrollIntoViewIfNeeded();
    const box = (await line.boundingBox())!;
    await page.mouse.click(end === 'start' ? box.x + 4 : box.x + box.width - 4, box.y + box.height / 2);
    await expect(page, `a click at the ${end} of the Next line`).toHaveURL(`${prefix}study/${module.id}/`);
  }
});

test('a row names the lesson after the latest mark in its module, none once its core lessons are read, and counts 0 when only extended lessons are read', async ({ page }) => {
  const [middle, done, extendedOnly] = ['automation-fundamentals', 'testing-foundations', 'framework-design'];
  const middleCore = inModule(middle).filter(isCore);
  expect(middleCore.length, 'a module with four core lessons or more').toBeGreaterThan(3);
  const doneCore = inModule(done).filter(isCore);
  const extended = inModule(extendedOnly).find((lesson) => !isCore(lesson))!;
  await page.addInitScript((value) => localStorage.setItem('pom-proof:study', value), readOnly(middleCore[2].id, ...doneCore.map(({ id }) => id), extended.id));
  await page.goto('study/');
  const row = (id: string) => page.locator(`[data-study-module="${id}"]`);
  // Only the third core lesson is read: Next is the fourth, not the first one unread.
  await expect(row(middle).locator('[data-study-next]')).toHaveText(`Next: ${titleOf(middleCore[3])}, ${Number(middleCore[3].frontmatter.minutes)} min`);
  await expect(row(done).locator('[data-study-state]')).toHaveText(`${doneCore.length} of ${coreText(doneCore.length)} read`);
  await expect(row(done).locator('[data-study-next]')).toBeHidden();
  await expect(row(extendedOnly).locator('[data-study-state]')).toHaveText(`0 of ${coreText(inModule(extendedOnly).filter(isCore).length)} read`);
  await expect(row(extendedOnly).locator('[data-study-next]')).toBeHidden();
});

for (const width of [1280, 1024]) {
  test(`at ${width}px each stage progress keeps its place and width when the script names the reader's progress`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const places = () => page.locator('.study-stage-progress').evaluateAll((all) => all.map((element) => {
      const { x, width } = element.getBoundingClientRect();
      return [Math.round(x), Math.round(width)];
    }));
    await page.route('**/_astro/*.js', (route) => route.abort());
    await page.goto('study/');
    const built = await places();
    await page.unroute('**/_astro/*.js');
    await page.evaluate((value) => localStorage.setItem('pom-proof:study', value), JSON.stringify({ version: 1, read: { [coreReading[0].id]: '2026-11-30' } }));
    await page.goto('study/');
    await expect(page.locator('.study-stage-progress').first()).toHaveText(/^1 of /);
    expect(await places()).toEqual(built);
  });
}

test('an earlier read date is kept when Next is clicked', async ({ page }) => {
  const [lesson, next] = coreReading;
  await page.goto('study/');
  await page.evaluate((id) => localStorage.setItem('pom-proof:study', JSON.stringify({ version: 1, read: { [id]: '2026-11-30' } })), lesson.id);
  await page.goto(lesson.path);
  await forward(page).click();
  await expect(page).toHaveURL(`${prefix}${next.path}`);
  expect(await stored(page)).toEqual({ version: 1, read: { [lesson.id]: '2026-11-30' } });
});

test('an optional extended lesson and Finish, by mouse or keyboard, mark the lesson read too', async ({ page }) => {
  const module = modules.find(({ id }) => inModule(id).some((lesson) => isCore(lesson) && expectedPager(lesson).optional.length))!;
  const lessons = inModule(module.id);
  const withOptional = lessons.find((lesson) => isCore(lesson) && expectedPager(lesson).optional.length)!;
  const [optional] = expectedPager(withOptional).optional;
  await page.goto(withOptional.path);
  await pagerOf(page).getByRole('link', { name: titleOf(optional), exact: true }).click();
  await expect(page).toHaveURL(`${prefix}${optional.path}`);

  const last = lessons.at(-1)!;
  await page.goto(last.path);
  await forward(page).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(`${prefix}study/${module.id}/#finished`);
  expect(await stored(page)).toEqual({ version: 1, read: { [withOptional.id]: expect.stringMatching(today), [last.id]: expect.stringMatching(today) } });
});

test('a write that fails never stops Next', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new DOMException('Blocked', 'SecurityError'); };
  });
  const [lesson, next] = coreReading;
  await page.goto(lesson.path);
  await forward(page).click();
  await expect(page).toHaveURL(`${prefix}${next.path}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(titleOf(next));
});

test('on a lesson the forward link is the one filled button, and Mark as read is an outline button', async ({ page }) => {
  await page.goto(pageObjects);
  const filled = await page.locator('main a, main button').evaluateAll((controls) => {
    const primary = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim();
    const probe = document.createElement('span');
    probe.style.color = primary;
    document.body.append(probe);
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return controls.filter((control) => (control as HTMLElement).offsetParent && getComputedStyle(control).backgroundColor === colour)
      .map((control) => control.textContent!.trim());
  });
  expect(filled).toEqual([`Next: ${titleOf(expectedPager(reading.find(({ path }) => path === pageObjects)!).next!)}`]);
  await expect(page.getByRole('button', { name: 'Mark as read' })).toHaveClass(/\boutline\b/);
});

// The laptop widths of the Study redesign plan. Phones keep the checks above and in study-reading.spec.ts.
for (const width of [1280, 1024]) {
  test(`at ${width}px the pager sets Previous beside Next or Finish, tabs in reading order, passes axe, and keeps the button's edge in forced colors`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const withOptional = reading.find((lesson) => isCore(lesson) && expectedPager(lesson).previous && expectedPager(lesson).next && expectedPager(lesson).optional.length);
    const finish = reading.find((lesson) => isCore(lesson) && expectedPager(lesson).previous && !expectedPager(lesson).next && expectedPager(lesson).optional.length);
    expect(withOptional, 'a core lesson with Previous, Next and optional lessons').toBeDefined();
    expect(finish, 'a core lesson with Previous, Finish and optional lessons').toBeDefined();
    for (const lesson of [withOptional!, finish!]) {
      const label = `/${lesson.path} at ${width}px`;
      await page.goto(lesson.path);
      const layout = await pagerOf(page).evaluate((nav) => {
        const row = nav.getBoundingClientRect();
        const previous = nav.querySelector('.previous')!.getBoundingClientRect();
        const next = nav.querySelector('.next')!.getBoundingClientRect();
        const button = nav.querySelector('.button')!.getBoundingClientRect();
        return {
          sideBySide: Math.round(previous.top) === Math.round(next.top) && previous.right <= next.left,
          buttonInside: button.left >= row.left - 0.5 && button.right <= row.right + 0.5,
          sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      });
      expect(layout, label).toEqual({ sideBySide: true, buttonInside: true, sideways: 0 });

      // Previous, then Next or Finish, then the optional lessons, then the module overview.
      const { previous, optional } = expectedPager(lesson);
      await pagerOf(page).getByRole('link', { name: previousText(previous!), exact: true }).focus();
      await page.keyboard.press('Tab');
      await expect(forward(page), label).toBeFocused();
      expect(await forward(page).evaluate((link) => getComputedStyle(link).outlineStyle), `${label}: focus ring`).not.toBe('none');
      for (const each of optional) {
        await page.keyboard.press('Tab');
        await expect(pagerOf(page).getByRole('link', { name: titleOf(each), exact: true }), label).toBeFocused();
      }
      await page.keyboard.press('Tab');
      await expect(pagerOf(page).getByRole('link', { name: 'Module overview' }), label).toBeFocused();
      await expectNoViolations(page, '.study-pager', label);
    }

    // Forced colors drop the fill, so the button keeps its shape by the border every button has.
    await page.emulateMedia({ forcedColors: 'active' });
    await page.goto(withOptional!.path);
    const edge = await forward(page).evaluate((link) => {
      const style = getComputedStyle(link);
      const page = getComputedStyle(document.body).backgroundColor;
      return {
        solid: style.borderTopStyle === 'solid' && parseFloat(style.borderTopWidth) >= 1,
        seen: ![page, 'rgba(0, 0, 0, 0)'].includes(style.borderTopColor),
        legible: style.color !== style.backgroundColor,
      };
    });
    expect(edge, `forced colors at ${width}px`).toEqual({ solid: true, seen: true, legible: true });
  });
}

test('only a plain click on a forward link marks the lesson: a Ctrl-click on Next, Previous and Module overview mark nothing', async ({ page, context }) => {
  const lesson = reading.find((each) => isCore(each) && expectedPager(each).previous && expectedPager(each).next)!;
  const { previous, next } = expectedPager(lesson);
  await page.goto(lesson.path);
  // A Ctrl or Cmd click opens Next in a new tab, and this lesson stays open and unmarked.
  const opened = context.waitForEvent('page');
  await forward(page).click({ modifiers: ['ControlOrMeta'] });
  const tab = await opened;
  await expect(tab).toHaveURL(`${prefix}${next!.path}`);
  await tab.close();
  await expect(page).toHaveURL(`${prefix}${lesson.path}`);
  expect(await stored(page), 'after a Ctrl-click on Next').toBeNull();

  await pagerOf(page).locator('a[rel="prev"]').click();
  await expect(page).toHaveURL(`${prefix}${previous!.path}`);
  expect(await stored(page), 'after Previous').toBeNull();

  await page.goto(lesson.path);
  await pagerOf(page).getByRole('link', { name: 'Module overview' }).click();
  await expect(page).toHaveURL(`${prefix}study/${lesson.folder}/`);
  expect(await stored(page), 'after Module overview').toBeNull();
});

/**
 * Where the parts of the landing's title band sit, once its stylesheets and every font face are loaded:
 * the band, the title with its text, and Start or Continue with the count under it.
 */
async function bandLayout(page: Page) {
  await page.waitForFunction(() => [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].every((link) => link.sheet));
  await page.evaluate(() => Promise.all([...document.fonts].map((face) => face.load())));
  return page.locator('.title-band').evaluate((band) => {
    const box = (part: Element) => {
      const { x, y, width, height } = part.getBoundingClientRect();
      return [x, y, width, height].map(Math.round);
    };
    return {
      band: box(band), copy: box(band.querySelector('.title-copy')!), start: box(band.querySelector('.study-start')!),
      // The button's place and width. A label of two lines makes it taller, into the room the block keeps.
      button: box(band.querySelector('a[data-study-start]')!).slice(0, 3),
    };
  });
}
const readOnly = (...ids: string[]) => JSON.stringify({ version: 1, read: Object.fromEntries(ids.map((id) => [id, '2026-12-01'])) });
/**
 * Every label Start or Continue can show, with marks that make it show: each core lesson after a mark on
 * the core lesson before it, then each extended lesson once every core lesson and the extended lessons
 * before it are read.
 */
const extendedReading = reading.filter((lesson) => !isCore(lesson));
const labels = [
  ...coreReading.map((lesson, index) => ({ label: `${index ? 'Continue' : 'Start'}: ${titleOf(lesson)}`, marks: index ? [coreReading[index - 1].id] : [] })),
  ...extendedReading.map((lesson, index) => ({
    label: `Continue: ${titleOf(lesson)} (extended)`,
    marks: [...coreReading, ...extendedReading.slice(0, index)].map(({ id }) => id),
  })),
];

// The landing's title band has the same layout before its script runs and after it names the
// reader's lesson, however long the title (Study redesign PR 1 review: a 75px jump at 1024px).
test('at 1024px the landing\'s title band keeps its layout while the script names a long lesson', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  const longest = labels.reduce((a, b) => (b.label.length > a.label.length ? b : a));
  await page.goto('study/');
  await page.evaluate((value) => localStorage.setItem('pom-proof:study', value), readOnly(...longest.marks));
  // The page's scripts wait until the built layout is measured.
  let release = () => {};
  const held = new Promise<void>((resolve) => { release = resolve; });
  await page.route('**/_astro/*.js', async (route) => { await held; await route.continue(); });
  try {
    await page.goto('study/', { waitUntil: 'commit' });
    const start = page.locator('a[data-study-start]');
    await expect(start).toHaveText(`Start: ${titleOf(coreReading[0])}`);
    const built = await bandLayout(page);
    release();
    await expect(start).toHaveText(longest.label);
    const coreMarked = coreReading.filter(({ id }) => longest.marks.includes(id)).length;
    await expect(page.locator('.study-start [data-study-count]')).toHaveText(`${coreMarked} of ${coreText(coreReading.length)} read`);
    expect(await bandLayout(page)).toEqual(built);
    await expectNoViolations(page, '.title-band', 'the title band at 1024px with a long Continue');
  } finally {
    release();
  }
});

for (const width of [1280, 1024]) {
  test(`at ${width}px the landing's title band has one layout for every lesson Start or Continue can name, core or extended`, async ({ page }) => {
    expect(labels, 'a label for every lesson').toHaveLength(reading.length);
    await page.setViewportSize({ width, height: 800 });
    await page.route('**/_astro/*.js', (route) => route.abort());
    await page.goto('study/');
    const built = await bandLayout(page);
    await page.unroute('**/_astro/*.js');
    await page.goto('study/');
    const start = page.locator('a[data-study-start]');
    for (const { label, marks } of labels) {
      // The page repaints as it does for a mark made in another tab; the test above covers the first
      // paint after a load.
      await page.evaluate((value) => {
        localStorage.setItem('pom-proof:study', value);
        dispatchEvent(new StorageEvent('storage', { key: 'pom-proof:study' }));
      }, readOnly(...marks));
      await expect(start).toHaveText(label);
      expect.soft(await bandLayout(page), `with "${label}"`).toEqual(built);
    }
  });

  // Each count in the line under the title stays whole: "45 extended lessons, 117 min." never splits.
  test(`at ${width}px each count in the line under the landing's title stays on one line`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('study/');
    const phrases = page.locator('.title-band .study-phrase');
    await expect(phrases).toHaveText([/^\d+ core lessons, \d+ min\.$/, /^\d+ extended lessons, \d+ min\.$/]);
    expect(await phrases.evaluateAll((spans) => spans.filter((span) => span.getClientRects().length > 1).map((span) => span.textContent)), 'counts split across lines').toEqual([]);
  });
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('a module page starts at its first core lesson and lists every extended lesson under When you finish', async ({ page }) => {
    const lessons = inModule('playwright');
    const [first] = lessons.filter(isCore);
    await page.goto('study/playwright/');
    await expect(page.locator('a[data-study-start]')).toHaveText(`Start: ${titleOf(first)}`);
    await expect(page.locator('a[data-study-start]')).toHaveAttribute('href', `${prefix}${first.path}`);
    await expect(page.locator('#finished [data-study-lesson]')).toHaveText(lessons.filter((lesson) => !isCore(lesson))
      .map((lesson) => `${titleOf(lesson)}, ${Number(lesson.frontmatter.minutes)} min`));
  });

  test('Next still opens the next lesson, and the landing starts at the first core lesson', async ({ page }) => {
    const [lesson, next] = coreReading;
    await page.goto(lesson.path);
    await forward(page).click();
    await expect(page).toHaveURL(`${prefix}${next.path}`);
    await page.goto('study/');
    await expect(page.getByRole('link', { name: `Start: ${titleOf(lesson)}`, exact: true })).toHaveAttribute('href', `${prefix}${lesson.path}`);
  });
});

test('Practice this opens the practice list filtered to the page topics', async ({ page }) => {
  const study = pages.find(({ path }) => path === parameterised)!;
  const topics = study.frontmatter.practiceTopics as string[];
  const expected = discoverProblems().filter(({ data }) => topics.includes(data.topic)).length;
  await page.goto(parameterised);
  const link = page.getByRole('link', { name: `Practice ${expected} problem${expected === 1 ? '' : 's'}` });
  await expect(link).toHaveAttribute('href', `${prefix}?topic=${topics.join(',')}`);
  await link.click();
  await expect(page.getByRole('table', { name: 'Practice problems' }).locator('tbody tr')).toHaveCount(expected);
  for (const topic of topics) await expect(page.locator(`input[name="topic"][value="${topic}"]`)).toBeChecked();
});

test('the language switcher changes the Study example', async ({ page }) => {
  await page.goto(parameterised);
  const figure = page.locator('[data-code-example]');
  const languages = figure.getByRole('group', { name: 'Example language' });
  await expect(languages.getByRole('button', { name: 'TypeScript' })).toHaveAttribute('aria-pressed', 'true');
  await expect(figure.getByRole('region', { name: 'Code example: Playwright Test' })).toBeVisible();
  await languages.getByRole('button', { name: 'Python' }).click();
  await expect(languages.getByRole('button', { name: 'Python' })).toHaveAttribute('aria-pressed', 'true');
  await expect(figure.getByRole('region', { name: 'Code example: pytest' })).toContainText('@pytest.mark.parametrize');
});

test('the page object page gives both sides of the assertion dispute, with their sources', async ({ page }) => {
  await page.goto(pageObjects);
  const dispute = page.locator('[data-study-disputes]');
  await expect(dispute.getByRole('heading', { name: 'Should a page object contain assertions?' })).toBeVisible();
  const positions = dispute.locator('.study-position');
  await expect(positions).toHaveCount(2);
  await expect(positions.nth(0).getByRole('link')).toHaveText(['Selenium: Page object models', 'Martin Fowler: PageObject']);
  await expect(positions.nth(1).getByRole('link')).toHaveText(['Martin Fowler: PageObject', 'Playwright: Page object models']);
  await expect(positions.nth(1).getByRole('link').nth(1)).toHaveAttribute('href', 'https://playwright.dev/docs/pom');
  // No practice problem is about page objects, so only the question links remain.
  await expect(page.locator('[data-study-practice]')).toHaveCount(0);
  await expect(page.getByRole('link', { name: /^Framework design: \d+ questions$/ })).toBeVisible();
});

// Concept diagrams (diagram plan, section 4): one figure per frontmatter entry, each after body
// content other than a heading, captioned from the frontmatter, with no marker left in the page. How
// figures fit at each width and text size is in study-diagrams.spec.ts, which shows scrollbars.

interface DiagramData {
  id: string;
  type: string;
  title: string;
  note?: string;
  shapes?: Array<{ name: string; layers: Array<{ label: string; widest?: boolean }> }>;
}
const withDiagrams = pages.filter(({ frontmatter }) => Array.isArray(frontmatter.diagrams));
const diagramsOf = (study: (typeof pages)[number]) => study.frontmatter.diagrams as DiagramData[];

test('at least one Study page has a concept diagram', () => {
  expect(withDiagrams.length).toBeGreaterThan(0);
});

for (const study of withDiagrams) {
  test(`/${study.path} shows each diagram once, after a paragraph, captioned from its frontmatter`, async ({ page }) => {
    await page.goto(study.path);
    const body = page.locator('.study-body');
    await expect(body.locator('figure[data-diagram]')).toHaveCount(diagramsOf(study).length);
    await expect(page.locator('.language-diagram')).toHaveCount(0);
    await expect(page.getByText(/```diagram/)).toHaveCount(0);
    for (const { id, type, title, note, shapes } of diagramsOf(study)) {
      const figure = page.locator(`.study-body > figure[data-diagram="${type}"]:has(> figcaption#dg-${id})`);
      await expect(figure, `figure ${id} is a direct part of the body`).toHaveCount(1);
      // The same rule as study.test.ts: any body content may come first, except a heading.
      const before = await figure.evaluate((element) => element.previousElementSibling?.tagName ?? '');
      expect(before, `figure ${id} follows body content`).not.toBe('');
      expect(before, `figure ${id} does not sit directly after a heading`).not.toMatch(/^H[1-6]$/);
      await expect(figure.locator('.dg-title')).toHaveText(title);
      if (note) await expect(figure.locator('.dg-note')).toHaveText(note);
      await expect(page.getByRole('figure', { name: new RegExp(`^${title}`) })).toHaveCount(1);
      // A layer stack is one named list per shape, top to bottom, with the widest layer said in words.
      for (const { name, layers } of shapes ?? []) {
        await expect(figure.getByRole('list', { name, exact: true }).getByRole('listitem'))
          .toHaveText(layers.map(({ label, widest }) => `${label}${widest ? ', widest' : ''}`));
      }
    }
  });
}

test.describe('at 360px', () => {
  test.use({ viewport: { width: 360, height: 760 } });

  for (const path of ['study/', pageObjects]) {
    test(`/${path} shows every header link without overflow`, async ({ page }) => {
      await page.goto(path);
      const links = header(page).getByRole('link');
      await expect(links).toHaveText(siteSections.map(({ label }) => label));
      for (const link of await links.all()) {
        await expect(link).toBeInViewport({ ratio: 1 });
        const box = (await link.boundingBox())!;
        expect(box.height, 'a 44px tall target').toBeGreaterThanOrEqual(44);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth), 'no sideways scroll').toBe(360);
      expect(await header(page).evaluate((nav) => nav.scrollWidth - nav.clientWidth), 'the nav does not scroll').toBe(0);
    });
  }

  test('a focused header link shows its whole focus ring inside the nav', async ({ page }) => {
    await page.goto('study/');
    const link = header(page).getByRole('link').first();
    for (let step = 0; step < 5 && !await link.evaluate((element) => element === document.activeElement); step += 1) {
      await page.keyboard.press('Tab');
    }
    await expect(link).toBeFocused();
    const ring = await link.evaluate((element) => {
      const style = getComputedStyle(element);
      const nav = element.closest('nav')!.getBoundingClientRect();
      const box = element.getBoundingClientRect();
      const reach = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
      return { style: style.outlineStyle, width: parseFloat(style.outlineWidth), top: box.top - reach >= nav.top, bottom: box.bottom + reach <= nav.bottom };
    });
    expect(ring.style, 'a visible focus ring').not.toBe('none');
    expect(ring.width).toBeGreaterThan(0);
    expect({ top: ring.top, bottom: ring.bottom }, 'the ring fits inside the scrolling nav').toEqual({ top: true, bottom: true });
  });

  test('the module list is one closed disclosure above the page', async ({ page }) => {
    await page.goto(pageObjects);
    const modules = page.locator('details[data-study-nav]');
    await expect(modules).not.toHaveAttribute('open');
    await expect(modules.locator(':scope > summary')).toContainText('Modules: Framework design');
    await modules.locator(':scope > summary').click();
    await expect(page.getByRole('navigation', { name: 'Study modules' }).getByRole('link', { name: 'Parameterised and data-driven tests' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  });

  test('the module list does not shift the page while it loads on a slow phone', async ({ page }) => {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
    await page.addInitScript(() => {
      const shifts = { total: 0 };
      (window as unknown as { studyShifts: typeof shifts }).studyShifts = shifts;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as Array<PerformanceEntry & { value: number; hadRecentInput: boolean }>) {
          if (!entry.hadRecentInput) shifts.total += entry.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto(pageObjects, { waitUntil: 'load' });
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const total = await page.evaluate(() => (window as unknown as { studyShifts: { total: number } }).studyShifts.total);
    // 0.1 is the "good" limit for cumulative layout shift in Core Web Vitals.
    expect(total, 'cumulative layout shift').toBeLessThan(0.1);
  });
});

test.describe('at 320px', () => {
  test.use({ viewport: { width: 320, height: 760 } });

  test('the landing and the open module list fit without sideways scroll', async ({ page }) => {
    await page.goto('study/');
    await expect(page.locator('[data-study-module]')).toHaveCount(modules.length);
    await expect(interviewLink(page)).toHaveCount(interviewPages.length ? 1 : 0);
    for (const link of await interviewLink(page).all()) {
      expect((await link.boundingBox())!.height, 'the link to stage E is a 44px tall target').toBeGreaterThanOrEqual(44);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth), 'the landing').toBe(320);
    await page.goto(pageObjects);
    await page.locator('details[data-study-nav] > summary').click();
    await openStages(page);
    const items = page.locator('.study-nav-links > li');
    await expect(items).toHaveCount(modules.length);
    await expect(items.last()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), 'the open module list').toBe(320);
  });

  test('a lone Next on a module\'s first lesson takes the whole pager row', async ({ page }) => {
    await page.goto(reading[0].path);
    const pager = pagerOf(page);
    await expect(pager.locator('a[rel="prev"]')).toHaveCount(0);
    const row = (await pager.boundingBox())!;
    const lone = (await pager.locator('.next').boundingBox())!;
    expect(Math.round(lone.width), `Next on /${reading[0].path}`).toBe(Math.round(row.width));
  });
});
