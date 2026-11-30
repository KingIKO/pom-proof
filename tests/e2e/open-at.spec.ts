import { expect, test } from '@playwright/test';
import { openAt, withScrollbars, type FitState } from '../support/diagrams';
import { discoverStudyPages } from '../support/study';

// openAt reports a page that loaded without one of its files, so a layout check never measures one.

test.use(withScrollbars);

const { path } = discoverStudyPages()[0];
const state: FitState = { width: 768, text: 100 };

for (const [kind, files] of [['stylesheet', '**/*.css'], ['script', '**/*.js'], ['font', '**/*.woff2']]) {
  test(`a page that loads without a ${kind} is reported with the file and the reason, and the next load is clean`, async ({ page }) => {
    await page.route(files, (route) => route.abort('connectionrefused'));
    await expect(openAt(page, path, state)).rejects.toThrow(/files the page loaded without[\s\S]*net::ERR_CONNECTION_REFUSED/);
    await page.unroute(files);
    await openAt(page, path, state);
  });
}

test('a stylesheet that answers with an error is reported with its status', async ({ page }) => {
  await page.route('**/*.css', (route) => route.fulfill({ status: 404, body: '' }));
  await expect(openAt(page, path, state)).rejects.toThrow(/\.css 404/);
});

test('a load that the next one cuts off is not reported', async ({ page }) => {
  // Held back, so it is still loading when the next page opens, which drops it.
  let cutOff = '';
  page.on('requestfailed', (request) => { cutOff = request.failure()?.errorText ?? ''; });
  await page.route('**/cut-off.css', () => {});
  await openAt(page, path, state);
  const asked = page.waitForRequest('**/cut-off.css');
  await page.evaluate(() => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'cut-off.css';
    document.head.append(link);
  });
  await asked;
  await openAt(page, path, state);
  expect(cutOff).toBe('net::ERR_ABORTED');
});
