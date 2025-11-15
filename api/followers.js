import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { username, limit = 20 } = req.body;

  if (!username) {
    return res.status(400).json({ error: 'Username is required' });
  }

  // Limit to prevent timeout in serverless environment
  const maxLimit = Math.min(parseInt(limit), 50);

  let browser = null;

  try {
    // Check if running on Vercel
    const isVercel = process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME;

    let executablePath;
    let launchArgs;

    if (isVercel) {
      executablePath = await chromium.executablePath();
      launchArgs = [
        ...chromium.args,
        '--disable-gpu',
        '--disable-dev-shm-usage',
        '--disable-setuid-sandbox',
        '--no-first-run',
        '--no-sandbox',
        '--no-zygote',
        '--single-process',
        '--disable-extensions',
        '--disable-background-timer-throttling',
        '--disable-backgrounding-occluded-windows',
        '--disable-renderer-backgrounding',
        '--disable-features=TranslateUI,VizDisplayCompositor',
        '--disable-ipc-flooding-protection',
        '--run-all-compositor-stages-before-draw',
        '--disable-features=VizDisplayCompositor',
      ];
    } else {
      // Local development fallback
      executablePath = undefined;
      launchArgs = ['--no-sandbox'];
    }

    browser = await puppeteer.launch({
      args: launchArgs,
      defaultViewport: isVercel ? chromium.defaultViewport : null,
      executablePath,
      headless: isVercel ? chromium.headless : true,
      ignoreHTTPSErrors: true,
    });

    const page = await browser.newPage();

    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

    // Go to Instagram profile page
    await page.goto(`https://www.instagram.com/${username}/`, {
      waitUntil: 'networkidle2',
      timeout: 30000
    });

    // Check if profile exists and is public
    const profileInfo = await page.evaluate(() => {
      const header = document.querySelector('header section');
      if (!header) return { exists: false };

      // Check if account is private
      const isPrivate = document.querySelector('[data-testid="private-account-icon"]') ||
                       document.querySelector('svg[aria-label="Private account"]') ||
                       document.textContent.includes('This account is private');

      return {
        exists: true,
        isPrivate: !!isPrivate
      };
    });

    if (!profileInfo.exists) {
      throw new Error(`Account @${username} not found`);
    }

    if (profileInfo.isPrivate) {
      throw new Error(`Account @${username} is private. Can only scrape public accounts.`);
    }

    // Try to click followers link
    try {
      await page.waitForSelector('a[href*="/followers/"]', { timeout: 10000 });
      await page.click('a[href*="/followers/"]');
      await page.waitForSelector('[role="dialog"]', { timeout: 15000 });
    } catch (error) {
      throw new Error(`Could not access followers list. Account may be private or protected.`);
    }

    // Collect followers with limited scrolling for serverless
    const followers = await page.evaluate((maxLimit) => {
      return new Promise((resolve) => {
        const users = new Map();
        let attempts = 0;
        const maxAttempts = 5; // Limited for serverless

        function collectUsers() {
          const links = document.querySelectorAll('[role="dialog"] a[href^="/"]');

          for (const link of links) {
            if (link.href.match(/^https:\/\/www\.instagram\.com\/[^/]+\/$/)) {
              const username = link.href.split('/').filter(Boolean).pop();
              if (username && !users.has(username)) {
                const nameElement = link.querySelector('span') ||
                                  link.parentElement?.querySelector('span');
                users.set(username, {
                  username,
                  name: nameElement?.innerText || nameElement?.textContent || ''
                });
              }
            }

            if (users.size >= maxLimit) break;
          }
        }

        function scroll() {
          collectUsers();

          if (users.size >= maxLimit || attempts >= maxAttempts) {
            resolve(Array.from(users.values()).slice(0, maxLimit));
            return;
          }

          attempts++;

          // Scroll the dialog
          const dialog = document.querySelector('[role="dialog"] div[style*="overflow"]');
          if (dialog) {
            dialog.scrollTop = dialog.scrollHeight;
          }

          setTimeout(scroll, 2000); // Wait 2 seconds between scrolls
        }

        collectUsers(); // Initial collection
        scroll();
      });
    }, maxLimit);

    await browser.close();

    res.json({
      username,
      followers,
      count: followers.length,
      maxReached: followers.length >= maxLimit,
      success: true,
      note: 'Serverless version limited to 50 users max for performance'
    });

  } catch (error) {
    if (browser) {
      await browser.close().catch(() => {});
    }

    console.error('Error:', error.message);
    res.status(500).json({
      error: error.message,
      success: false
    });
  }
}