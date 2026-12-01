import { expect, type Page } from '@playwright/test';

/** Shows every stage of the Study module list at once, for a check of what it holds. A check of opening them uses `openStages`. */
export async function showStages(page: Page) {
  await page.evaluate(() => {
    for (const box of document.querySelectorAll<HTMLDetailsElement>('details.study-nav-group')) box.open = true;
  });
  await expect(page.locator('.study-nav-links > li').last()).toBeVisible();
}

/** Opens every stage of the Study module list, which must itself be open. */
export async function openStages(page: Page) {
  for (const stage of await page.locator('details.study-nav-group').all()) {
    if (await stage.getAttribute('open') === null) await stage.locator(':scope > summary').click();
  }
}
