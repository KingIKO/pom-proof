import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

/**
 * An axe scan of a page. To join the results of a page's frames, axe opens a second browser page for every
 * scan, which takes more than half of the scan's time (measured 2026-11-30). A page without frames has nothing
 * to join, so its scan stays inside the page. A page with frames keeps axe's own way: the other one, axe's
 * legacy mode, leaves out frames of another origin.
 */
export function axe(page: Page) {
  return new AxeBuilder({ page }).setLegacyMode(page.frames().length === 1);
}
