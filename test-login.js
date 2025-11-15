import puppeteer from 'puppeteer';

async function testLogin() {
  console.log('Testing browser launch...');

  try {
    const browser = await puppeteer.launch({
      headless: false,
      executablePath: '/Users/ad/.cache/puppeteer/chrome/mac_arm-121.0.6167.85/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--window-size=1200,800'
      ]
    });

    console.log('Browser opened successfully!');

    const page = await browser.newPage();
    await page.goto('https://www.instagram.com/');

    console.log('Navigate to Instagram - please login manually');
    console.log('Press Ctrl+C when done to close the browser');

    // Keep browser open
    await new Promise(() => {});

  } catch (error) {
    console.error('Error:', error.message);
  }
}

testLogin();