import type { Page } from '@playwright/test';

/** Opens every stage of the Study module list, which must itself be open. */
export async function openStages(page: Page) {
  for (const stage of await page.locator('details.study-nav-group').all()) {
    if (await stage.getAttribute('open') === null) await stage.locator(':scope > summary').click();
  }
}
