import { chromium, Browser, BrowserContext, Page } from 'playwright';
import { config } from '../config.js';
import { logger } from '../utils/logger.js';

const MOBILE_USER_AGENT =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0.6099.119 Mobile/15E148 Safari/604.1';

export class BrowserManager {
  private browser: Browser | null = null;

  async initialize(): Promise<void> {
    if (this.browser) return;

    this.browser = await chromium.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
      ],
    });

    logger.info('Browser initialized');
  }

  async createContext(recordVideo?: { dir: string }): Promise<BrowserContext> {
    await this.initialize();

    const context = await this.browser!.newContext({
      viewport: {
        width: config.VIEWPORT_WIDTH,
        height: config.VIEWPORT_HEIGHT,
      },
      userAgent: MOBILE_USER_AGENT,
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
      colorScheme: 'light',
      recordVideo: recordVideo ? {
        dir: recordVideo.dir,
        size: {
          width: config.VIEWPORT_WIDTH,
          height: config.VIEWPORT_HEIGHT,
        },
      } : undefined,
    });

    return context;
  }

  async openPrototype(
    url: string,
    recordVideo?: { dir: string }
  ): Promise<{ context: BrowserContext; page: Page }> {
    const context = await this.createContext(recordVideo);
    const page = await context.newPage();

    try {
      await page.goto(url, {
        waitUntil: 'networkidle',
        timeout: 30000,
      });

      // Wait for page to fully render
      await page.waitForTimeout(3000);

      // Hide scrollbars for cleaner video
      await page.addStyleTag({
        content: `::-webkit-scrollbar { display: none } * { scrollbar-width: none }`,
      });

      logger.info(`Opened prototype: ${url}`);
      return { context, page };
    } catch (err) {
      await context.close();
      if (err instanceof Error) {
        if (err.message.includes('Timeout')) {
          throw new Error('Prototype took too long to load');
        }
        throw new Error('Browser rendering failed');
      }
      throw err;
    }
  }

  async cleanup(context: BrowserContext): Promise<void> {
    await context.close();
  }

  async shutdown(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      logger.info('Browser shut down');
    }
  }
}

export const browserManager = new BrowserManager();
