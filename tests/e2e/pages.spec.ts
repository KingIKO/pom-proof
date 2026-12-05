import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Frame, type Page, type Request, type Response } from '@playwright/test';
import { discoverProblems, root } from '../support/problems';
import { discoverQuestions } from '../support/questions';
import { eachStep, type Step } from '../support/steps';
import { discoverStudyPages, studyModulePaths } from '../support/study';
import { showStudyInNav } from '../../src/lib/site-nav';

// Every page of the site loads only from below the Pages base, without a failed request or a page error, and
// has the title band, the main navigation and hydrated islands. A page is a step of a test: a test per page
// spent most of its time getting and throwing away a browser page (measured 2026-11-30).

const prefix = '/pom-proof/';
const editorials = readdirSync(join(root, 'content', 'editorials')).filter((file) => file.endsWith('.md')).map((file) => file.slice(0, -3));
const tracks = readdirSync(join(root, 'content', 'tracks')).filter((file) => /\.ya?ml$/.test(file)).map((file) => file.replace(/\.ya?ml$/, ''));
const studyPages = discoverStudyPages();
// /study/habits/ is not here: it is the common traps page's old address, a static page without the site's layout
// that sends a reader on, so links.spec.ts and study-habits.spec.ts check it.
const pages = [
  '', 'study/', 'study/common-traps/', 'questions/', 'tracks/', 'progress/',
  ...discoverProblems().map(({ path }) => path),
  ...editorials.map((id) => `editorials/${id}/`),
  ...discoverQuestions().map(({ path }) => path),
  ...tracks.map((role) => `tracks/${role}/`),
  ...studyModulePaths(studyPages),
  ...studyPages.map(({ path }) => path),
];

const softly = expect.configure({ soft: true });

/**
 * Records every request, failure and page error of one page load, from before it starts. The page before it
 * keeps running until this one has committed, and the browser then drops what it was still loading and
 * reports that here, so nothing counts before the commit but the request of the page itself.
 */
function watchLoad(page: Page) {
  const started = new Set<Request>();
  const running = new Set<Request>();
  const requests: string[] = [];
  const failures: string[] = [];
  const errors: string[] = [];
  let committed = false;
  const arrived = (frame: Frame) => { if (frame === page.mainFrame()) committed = true; };
  const ours = (made: Request) => committed || (made.isNavigationRequest() && made.frame() === page.mainFrame());
  const request = (made: Request) => {
    if (!ours(made)) return;
    started.add(made);
    running.add(made);
    requests.push(made.url());
  };
  const finished = (made: Request) => { running.delete(made); };
  const failed = (made: Request) => {
    running.delete(made);
    if (started.has(made)) failures.push(`${made.url()} ${made.failure()?.errorText}`);
  };
  const answered = (response: Response) => {
    if (started.has(response.request()) && !response.ok() && response.status() !== 304) failures.push(`${response.status()} ${response.url()}`);
  };
  const failedScript = (error: Error) => { if (committed) errors.push(error.message); };
  page.on('framenavigated', arrived);
  page.on('request', request);
  page.on('requestfinished', finished);
  page.on('requestfailed', failed);
  page.on('response', answered);
  page.on('pageerror', failedScript);
  return {
    /** Waits for the page's fonts and everything it still asks for, so leaving it cuts off nothing. */
    async settle(label: string) {
      await page.evaluate(() => document.fonts.ready);
      await softly.poll(() => [...running].map((made) => made.url()), `${label}: requests still running`).toEqual([]);
    },
    /** Stops recording, so the next page of the test does not add to this one. */
    stop() {
      page.off('framenavigated', arrived);
      page.off('request', request);
      page.off('requestfinished', finished);
      page.off('requestfailed', failed);
      page.off('response', answered);
      page.off('pageerror', failedScript);
    },
    check(label: string) {
      softly(requests.length, `${label}: no requests were recorded`).toBeGreaterThan(0);
      softly(requests.filter((url) => {
        const { protocol, origin, pathname } = new URL(url);
        if (protocol === 'blob:' || protocol === 'data:') return false;
        return origin !== new URL(page.url()).origin || !pathname.startsWith(prefix);
      }), `${label}: requests outside the Pages base`).toEqual([]);
      softly(failures, `${label}: failed requests`).toEqual([]);
      softly(errors, `${label}: page errors`).toEqual([]);
    },
  };
}

/** The page's only h1 sits in the title band at the top of main, under a breadcrumb whose last entry is marked current. */
async function expectTitleBand(page: Page, label: string) {
  await softly(page.locator('h1'), `${label}: one h1`).toHaveCount(1);
  const band = page.locator('main > .title-band');
  await softly(band, `${label}: a title band at the top of main`).toHaveCount(1);
  softly(await band.evaluateAll((bands) => bands.length === 1 && bands[0] === bands[0].parentElement!.firstElementChild), `${label}: the title band comes first in main`).toBe(true);
  await softly(band.locator('h1'), `${label}: the h1 in the title band`).toBeVisible();
  const crumbs = band.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('listitem');
  await softly(crumbs.first(), `${label}: a breadcrumb`).toBeVisible();
  softly(await crumbs.count(), `${label}: breadcrumb entries`).toBeGreaterThanOrEqual(2);
  await softly(crumbs.last().locator('[aria-current="page"]'), `${label}: the last breadcrumb entry is current`).toHaveCount(1);
}

const size = 10;
for (let first = 0; first < pages.length; first += size) {
  const batch = pages.slice(first, first + size);
  test(`pages ${first + 1} to ${first + batch.length} of ${pages.length} load only from below the Pages base without errors`, async ({ page }) => {
    // Every page starts as a reader's first one, without what the page before it stored.
    await page.addInitScript(() => {
      if (window !== window.top) return;
      localStorage.clear();
      sessionStorage.clear();
    });
    await eachStep(page, batch.map((url): Step => [`/${url}`, async (label) => {
      const network = watchLoad(page);
      const response = await page.goto(url);
      const loaded = response?.status();
      softly(loaded, `${label}: status`).toBe(200);
      if (loaded === 200) {
        await softly(page.getByRole('heading', { level: 1 }), `${label}: the h1`).toBeVisible();
        await expectTitleBand(page, label);
        await softly(page.getByRole('navigation', { name: 'Main' }).getByRole('link'), `${label}: the main navigation`).toHaveCount(showStudyInNav ? 5 : 4);
        await softly(page.locator('astro-island[ssr]'), `${label}: hydrated islands`).toHaveCount(0);
      }
      await network.settle(label);
      network.check(label);
      network.stop();
    }]));
  });
}
