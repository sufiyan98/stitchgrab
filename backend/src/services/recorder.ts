import fs from 'fs';
import path from 'path';
import os from 'os';
import { browserManager } from './browser.js';
import { config } from '../config.js';
import { logger } from '../utils/logger.js';

export interface RecordOptions {
  duration: number;
  frameRate: number;
  onProgress?: (percent: number, stage: string) => void;
}

export interface RecordResult {
  videoPath: string;
  duration: number;
  width: number;
  height: number;
}

export class RecorderService {
  async record(url: string, options: RecordOptions): Promise<RecordResult> {
    const { duration = config.RECORD_DURATION_SECONDS, onProgress } = options;

    const videoDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'stitchgrab-video-'));
    logger.info(`[RECORDER] Video directory: ${videoDir}`);
    logger.info(`[RECORDER] Duration: ${duration}s, Viewport: ${config.VIEWPORT_WIDTH}x${config.VIEWPORT_HEIGHT}`);

    let { context, page } = await browserManager.openPrototype(url, { dir: videoDir });

    onProgress?.(10, 'Opening prototype');
    logger.info(`[RECORDER] Page opened, URL: ${page.url()}`);

    // Wait for page to stabilize
    await page.waitForTimeout(3000);

    onProgress?.(20, 'Prototype loaded');

    // Debug: Check what's on the page
    const pageTitle = await page.title();
    const pageUrl = page.url();
    const htmlLength = await page.evaluate(() => document.documentElement.innerHTML.length);
    const bodyHeight = await page.evaluate(() => document.body.scrollHeight);
    const hasCanvas = await page.evaluate(() => !!document.querySelector('canvas'));
    const hasSVG = await page.evaluate(() => !!document.querySelector('svg'));
    const hasInteractive = await page.evaluate(() => {
      const selectors = 'button, a[href], [role="button"], [onclick], [tabindex="0"]';
      return document.querySelectorAll(selectors).length;
    });

    logger.info(`[RECORDER] Title: ${pageTitle}`);
    logger.info(`[RECORDER] HTML length: ${htmlLength}, Body height: ${bodyHeight}px`);
    logger.info(`[RECORDER] Has Canvas: ${hasCanvas}, Has SVG: ${hasSVG}, Interactive elements: ${hasInteractive}`);

    onProgress?.(25, 'Analyzing prototype');

    const startTime = Date.now();
    let lastScrollY = 0;
    let scrollDirection = 'down';
    const scrollAmount = 300;
    let actionCount = 0;

    // Interaction loop
    const interactionInterval = setInterval(async () => {
      const elapsed = Date.now() - startTime;
      if (elapsed >= duration * 1000) {
        clearInterval(interactionInterval);
        logger.info(`[RECORDER] Recording complete, elapsed: ${elapsed}ms`);
        return;
      }

      const currentSecond = Math.floor(elapsed / 1000) + 1;
      const progressPercent = 25 + (elapsed / (duration * 1000)) * 55;
      onProgress?.(progressPercent, `Recording... ${currentSecond}s / ${duration}s`);

      // Perform action every 2 seconds
      if (elapsed % 2000 < 500 && elapsed > 1000) {
        actionCount++;
        logger.info(`[RECORDER] Action #${actionCount} at ${currentSecond}s`);

        if (actionCount % 2 === 1) {
          // SCROLL
          logger.info(`[RECORDER] Performing SCROLL`);
          if (scrollDirection === 'down') {
            lastScrollY += scrollAmount;
            await page.evaluate((y) => window.scrollTo(0, y), lastScrollY);
            logger.info(`[RECORDER] Scrolled down to ${lastScrollY}px`);
            
            const maxScroll = await page.evaluate(() => 
              Math.max(document.body.scrollHeight, document.documentElement.scrollHeight) - window.innerHeight
            );
            logger.info(`[RECORDER] Max scroll: ${maxScroll}px`);
            
            if (lastScrollY >= maxScroll - 50) {
              scrollDirection = 'up';
              logger.info(`[RECORDER] Reached bottom, switching to scroll up`);
            }
          } else {
            lastScrollY = Math.max(0, lastScrollY - scrollAmount);
            await page.evaluate((y) => window.scrollTo(0, y), lastScrollY);
            logger.info(`[RECORDER] Scrolled up to ${lastScrollY}px`);
            
            if (lastScrollY <= 0) {
              scrollDirection = 'down';
              logger.info(`[RECORDER] Reached top, switching to scroll down`);
            }
          }
          await page.waitForTimeout(500);
        } else {
          // TAP/CLICK
          logger.info(`[RECORDER] Performing TAP/CLICK`);
          
          // Find clickable elements
          const clickables = await this.findClickables(page);
          logger.info(`[RECORDER] Found ${clickables.length} clickable elements`);

          if (clickables.length > 0) {
            const index = Math.floor((actionCount / 2 - 1) % clickables.length);
            const clickable = clickables[index];
            logger.info(`[RECORDER] Tapping element ${index + 1}/${clickables.length}: ${clickable.tag} at (${clickable.x}, ${clickable.y})`);
            
            try {
              // Use mouse click with press/down/up for better capture
              await page.mouse.move(clickable.x, clickable.y);
              await page.mouse.down();
              await page.waitForTimeout(100);
              await page.mouse.up();
              logger.info(`[RECORDER] Click SUCCESS on ${clickable.tag}`);
            } catch (clickErr) {
              logger.warn(`[RECORDER] Click failed: ${clickErr instanceof Error ? clickErr.message : 'Unknown'}`);
            }
          } else {
            // Fallback: click center
            const centerX = config.VIEWPORT_WIDTH / 2;
            const centerY = config.VIEWPORT_HEIGHT / 2;
            logger.info(`[RECORDER] No clickables found, clicking center (${centerX}, ${centerY})`);
            try {
              await page.mouse.move(centerX, centerY);
              await page.mouse.down();
              await page.waitForTimeout(100);
              await page.mouse.up();
              logger.info(`[RECORDER] Center click SUCCESS`);
            } catch {
              logger.warn(`[RECORDER] Center click failed`);
            }
          }
          
          await page.waitForTimeout(800);
        }

        // Log current scroll position
        const currentScroll = await page.evaluate(() => window.scrollY);
        logger.info(`[RECORDER] Current scroll position: ${currentScroll}px`);
      }
    }, 500);

    // Wait for recording duration
    await new Promise(resolve => setTimeout(resolve, duration * 1000));

    clearInterval(interactionInterval);

    onProgress?.(80, 'Recording complete');
    logger.info(`[RECORDER] Stopping recording, total actions: ${actionCount}`);

    // Wait for video to finalize
    await page.waitForTimeout(1000);

    // Get video info before closing
    logger.info(`[RECORDER] Closing page and finalizing video...`);

    await page.close();
    logger.info(`[RECORDER] Page closed`);

    // Find the video file
    const files = await fs.promises.readdir(videoDir);
    logger.info(`[RECORDER] Video directory contents: ${files.join(', ')}`);
    
    const videoFile = files.find(f => f.endsWith('.webm'));

    if (!videoFile) {
      logger.error('[RECORDER] No webm file found!');
      throw new Error('No video file was recorded');
    }

    const recordedVideoPath = path.join(videoDir, videoFile);
    const stats = await fs.promises.stat(recordedVideoPath);
    logger.info(`[RECORDER] Video saved: ${recordedVideoPath} (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);

    await browserManager.cleanup(context);
    logger.info(`[RECORDER] Context cleaned up`);

    return {
      videoPath: recordedVideoPath,
      duration,
      width: config.VIEWPORT_WIDTH,
      height: config.VIEWPORT_HEIGHT,
    };
  }

  private async findClickables(page: any) {
    const clickables: Array<{ x: number; y: number; tag: string; text: string }> = [];

    const selectors = [
      'button',
      'a[href]',
      '[role="button"]',
      '[onclick]',
      '[tabindex="0"]',
      'input[type="button"]',
      'input[type="submit"]',
      '[class*="btn"]',
      '[class*="button"]',
      '[class*="nav"]',
      '[role="link"]',
    ];

    for (const selector of selectors) {
      try {
        const elements = await page.$$(selector);
        for (const el of elements) {
          try {
            const box = await el.boundingBox();
            if (!box || box.width === 0 || box.height === 0) continue;
            if (box.y > config.VIEWPORT_HEIGHT + 100) continue; // Skip far below viewport

            const centerX = box.x + box.width / 2;
            const centerY = box.y + box.height / 2;
            const tag = await el.evaluate((e: Element) => e.tagName.toLowerCase());
            const text = await el.evaluate((e: Element) => 
              (e as HTMLElement).innerText?.trim().substring(0, 20) || 
              e.getAttribute('aria-label')?.substring(0, 20) || 
              ''
            ) || '';

            clickables.push({ x: centerX, y: centerY, tag, text });
          } catch {
            continue;
          }
        }
      } catch {
        continue;
      }
    }

    return clickables;
  }
}

export const recorderService = new RecorderService();
