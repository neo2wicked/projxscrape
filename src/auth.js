import puppeteer from 'puppeteer';

export async function loginWithBrowser() {
  console.log('\nOpening Instagram in browser...');
  console.log('Please login manually in the browser window.');

  let browser;
  let page;

  try {
    browser = await puppeteer.launch({
      headless: false,
      defaultViewport: null,
      executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      args: [
        '--window-size=1200,800',
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-blink-features=AutomationControlled'
      ],
      ignoreDefaultArgs: ['--enable-automation']
    });

    page = await browser.newPage();

    // Set user agent to avoid detection
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

    // Remove webdriver property
    await page.evaluateOnNewDocument(() => {
      Object.defineProperty(navigator, 'webdriver', {
        get: () => undefined
      });
    });

    await page.goto('https://www.instagram.com/', {
      waitUntil: 'networkidle2',
      timeout: 60000
    });

    // Wait for login - check every 2 seconds if we're logged in
    let isLoggedIn = false;
    let attempts = 0;
    const maxAttempts = 150; // 5 minutes max

    while (!isLoggedIn && attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 2000));

      const currentUrl = page.url();

      // Check if we're logged in by looking for elements that only appear when logged in
      isLoggedIn = await page.evaluate(() => {
        // Check for various logged-in indicators
        return !!(
          document.querySelector('svg[aria-label="Home"]') ||
          document.querySelector('a[href="/direct/inbox/"]') ||
          document.querySelector('span[aria-label="Profile"]') ||
          (document.querySelector('nav') && !window.location.href.includes('/accounts/login'))
        );
      }).catch(() => false);

      if (isLoggedIn) {
        console.log('Login successful!');
        break;
      }

      attempts++;
    }

    if (!isLoggedIn) {
      throw new Error('Login timeout - please try again');
    }

    return { browser, page };

  } catch (error) {
    console.error('Error during login:', error.message);
    if (browser) {
      await browser.close().catch(() => {});
    }
    throw error;
  }
}