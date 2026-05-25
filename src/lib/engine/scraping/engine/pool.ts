import { createPool, Factory, Pool } from 'generic-pool';
import { chromium } from 'playwright-extra';
import stealthPlugin from 'puppeteer-extra-plugin-stealth';
import type { BrowserContext, Page } from 'playwright';

// Apply stealth plugin globally
chromium.use(stealthPlugin());

export interface PlaywrightResource {
  context: BrowserContext;
  page: Page;
}

const factory: Factory<PlaywrightResource> = {
  create: async function (): Promise<PlaywrightResource> {
    const browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
    
    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      // To add proxy support later, inject it here
    });
    const page = await context.newPage();

    return { context, page };
  },
  destroy: async function (resource: PlaywrightResource): Promise<void> {
    await resource.page.close();
    await resource.context.browser()?.close();
  },
};

export const playwrightPool: Pool<PlaywrightResource> = createPool(factory, {
  max: 5, // max concurrent browser sessions
  min: 1, // keep 1 browser warm
  idleTimeoutMillis: 30000,
});
