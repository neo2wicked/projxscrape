import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { username } = req.body;

  if (!username) {
    return res.status(400).json({ error: 'Username is required' });
  }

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

    // Check if we need to handle "not logged in" redirect
    const currentUrl = page.url();
    if (currentUrl.includes('/accounts/login')) {
      // Try to access public data without logging in
      await page.goto(`https://www.instagram.com/${username}/`, {
        waitUntil: 'networkidle0',
        timeout: 30000
      });
    }

    // Wait a bit for content to load
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Check if profile exists - look for various indicators
    const profileExists = await page.evaluate(() => {
      // Check for "Sorry, this page isn't available" message
      if (document.body.innerText.includes("Sorry, this page isn't available") ||
          document.body.innerText.includes("The link you followed may be broken")) {
        return false;
      }

      // Look for profile header elements
      return !!(
        document.querySelector('header') ||
        document.querySelector('[data-testid="user-avatar"]') ||
        document.querySelector('img[alt*="profile picture"]') ||
        document.body.innerText.includes('posts') ||
        document.body.innerText.includes('followers')
      );
    });

    if (!profileExists) {
      throw new Error(`Account @${username} not found or may be private`);
    }

    // Extract profile stats
    const stats = await page.evaluate(() => {
      const extractNumber = (text) => {
        if (!text) return 0;
        const cleanText = text.toLowerCase().replace(/,/g, '').replace(/\./g, '');

        if (cleanText.includes('k')) {
          return Math.floor(parseFloat(cleanText) * 1000);
        }
        if (cleanText.includes('m')) {
          return Math.floor(parseFloat(cleanText) * 1000000);
        }
        if (cleanText.includes('b')) {
          return Math.floor(parseFloat(cleanText) * 1000000000);
        }

        return parseInt(cleanText.replace(/[^0-9]/g, '')) || 0;
      };

      let posts = 0, followers = 0, following = 0;

      // First try JSON-LD structured data (most reliable for public profiles)
      try {
        const scripts = document.querySelectorAll('script[type="application/ld+json"]');
        for (const script of scripts) {
          const data = JSON.parse(script.textContent);
          if (data['@type'] === 'Person' || data.mainEntity) {
            const person = data.mainEntity || data;
            if (person.interactionStatistic) {
              for (const stat of person.interactionStatistic) {
                if (stat.interactionType === 'http://schema.org/FollowAction') {
                  followers = stat.userInteractionCount;
                }
              }
            }
          }
        }
      } catch (e) {}

      // Try meta tags
      if (followers === 0) {
        const metaDesc = document.querySelector('meta[name="description"]');
        if (metaDesc) {
          const desc = metaDesc.content;
          const followersMatch = desc.match(/(\d+(?:,\d+)*(?:\.\d+)?[kmb]?)\s*followers/i);
          if (followersMatch) {
            followers = extractNumber(followersMatch[1]);
          }
          const followingMatch = desc.match(/(\d+(?:,\d+)*(?:\.\d+)?[kmb]?)\s*following/i);
          if (followingMatch) {
            following = extractNumber(followingMatch[1]);
          }
          const postsMatch = desc.match(/(\d+(?:,\d+)*(?:\.\d+)?[kmb]?)\s*posts/i);
          if (postsMatch) {
            posts = extractNumber(postsMatch[1]);
          }
        }
      }

      // Try to find stats with title attributes
      if (followers === 0 || following === 0 || posts === 0) {
        const titleElements = document.querySelectorAll('[title]');
        for (const el of titleElements) {
          const title = el.getAttribute('title').toLowerCase();

          if (title.includes('follower') && followers === 0) {
            followers = extractNumber(title);
          } else if (title.includes('following') && following === 0) {
            following = extractNumber(title);
          } else if (title.includes('post') && posts === 0) {
            posts = extractNumber(title);
          }
        }
      }

      // Fallback: parse visible text for public profiles
      if (followers === 0 || following === 0 || posts === 0) {
        const bodyText = document.body.innerText;

        // Look for patterns like "1.2M followers"
        const followersMatch = bodyText.match(/(\d+(?:,\d+)*(?:\.\d+)?[kmb]?)\s*followers/i);
        if (followersMatch && followers === 0) {
          followers = extractNumber(followersMatch[1]);
        }

        const followingMatch = bodyText.match(/(\d+(?:,\d+)*(?:\.\d+)?[kmb]?)\s*following/i);
        if (followingMatch && following === 0) {
          following = extractNumber(followingMatch[1]);
        }

        const postsMatch = bodyText.match(/(\d+(?:,\d+)*(?:\.\d+)?[kmb]?)\s*posts/i);
        if (postsMatch && posts === 0) {
          posts = extractNumber(postsMatch[1]);
        }
      }

      return { posts, followers, following };
    });

    await browser.close();

    res.json({
      username,
      ...stats,
      success: true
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