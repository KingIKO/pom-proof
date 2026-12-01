import type { Page, Route } from '@playwright/test';

/** Keeps every script file, or those `which` picks, from loading until `release`, so a page shows before they run. */
export async function holdScripts(page: Page, which: string | ((url: URL) => boolean) = '**/*.js') {
  let release = () => {};
  const held = new Promise<void>((resolve) => { release = resolve; });
  // A request the page gave up by leaving can no longer go on, which is expected here.
  const hold = (route: Route) => held.then(() => route.continue()).catch(() => {});
  await page.route(which, hold);
  return { release: () => { release(); } };
}
