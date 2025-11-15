export async function lookupAccount(page, username) {
  await page.goto(`https://www.instagram.com/${username}/`, {
    waitUntil: 'networkidle2'
  });

  const exists = await page.$('header section').catch(() => null);

  if (!exists) {
    throw new Error(`Account @${username} not found`);
  }

  const stats = await page.evaluate(() => {
    const extractNumber = (text) => {
      if (!text) return 0;
      const cleanText = text.toLowerCase().replace(/,/g, '');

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

    // Method 1: Look for the standard header structure with links and spans
    const headerSection = document.querySelector('header section');
    if (headerSection) {
      // Look for the specific pattern: posts, followers, following links
      const links = headerSection.querySelectorAll('a');

      for (const link of links) {
        const href = link.getAttribute('href') || '';
        const text = link.innerText || link.textContent || '';

        if (href.includes('/followers/')) {
          // Extract number before "followers" text
          const match = text.match(/(\d+(?:,\d+)*(?:\.\d+)?[kmb]?)\s*followers?/i);
          if (match) {
            followers = extractNumber(match[1]);
          }
        } else if (href.includes('/following/')) {
          // Extract number before "following" text
          const match = text.match(/(\d+(?:,\d+)*(?:\.\d+)?[kmb]?)\s*following/i);
          if (match) {
            following = extractNumber(match[1]);
          }
        }
      }

      // Look for posts count (usually doesn't have a link)
      const spans = headerSection.querySelectorAll('span');
      for (const span of spans) {
        const text = span.innerText || span.textContent || '';
        const postMatch = text.match(/(\d+(?:,\d+)*(?:\.\d+)?[kmb]?)\s*posts?/i);
        if (postMatch) {
          posts = extractNumber(postMatch[1]);
        }
      }
    }

    // Method 2: Try title attributes (backup method)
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

    // Method 3: Parse header text structure (fallback)
    if (followers === 0 || following === 0 || posts === 0) {
      const headerText = document.querySelector('header')?.innerText || '';
      const lines = headerText.split(/\n/).map(line => line.trim()).filter(line => line);

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const lowerLine = line.toLowerCase();

        // Look for patterns like "1,197 followers"
        if (lowerLine.includes('followers') && followers === 0) {
          const match = line.match(/(\d+(?:,\d+)*(?:\.\d+)?[kmb]?)/i);
          if (match) followers = extractNumber(match[1]);
        } else if (lowerLine.includes('following') && following === 0) {
          const match = line.match(/(\d+(?:,\d+)*(?:\.\d+)?[kmb]?)/i);
          if (match) following = extractNumber(match[1]);
        } else if (lowerLine.includes('posts') && posts === 0) {
          const match = line.match(/(\d+(?:,\d+)*(?:\.\d+)?[kmb]?)/i);
          if (match) posts = extractNumber(match[1]);
        }
      }
    }

    return { posts, followers, following };
  });

  return { username, ...stats };
}

export async function getFollowers(page, username, limit = 100) {
  await page.goto(`https://www.instagram.com/${username}/`, {
    waitUntil: 'networkidle2'
  });

  // Wait for page to load and try multiple selectors for followers link
  const followersSelectors = [
    'a[href*="/followers/"]',
    'a[href$="/followers/"]',
    '[href*="followers"]'
  ];

  let followersLink = null;
  for (const selector of followersSelectors) {
    followersLink = await page.$(selector);
    if (followersLink) break;
    await page.waitForTimeout(1000);
  }

  if (!followersLink) {
    throw new Error('Could not find followers link - account may be private');
  }

  await followersLink.click();

  // Wait for dialog with multiple possible selectors
  const dialogSelectors = [
    'div[role="dialog"]',
    '[role="dialog"]',
    'div[aria-labelledby]'
  ];

  let dialogFound = false;
  for (const selector of dialogSelectors) {
    try {
      await page.waitForSelector(selector, { timeout: 5000 });
      dialogFound = true;
      break;
    } catch (error) {
      continue;
    }
  }

  if (!dialogFound) {
    throw new Error('Followers dialog did not open - account may be private');
  }

  await page.waitForTimeout(2000); // Wait for content to load

  const followers = await scrollAndCollect(page, limit);

  // Close dialog
  try {
    await page.keyboard.press('Escape');
  } catch (error) {
    // Fallback: try clicking close button
    const closeButton = await page.$('button[aria-label="Close"]');
    if (closeButton) await closeButton.click();
  }

  return followers;
}

export async function getFollowing(page, username, limit = 100) {
  await page.goto(`https://www.instagram.com/${username}/`, {
    waitUntil: 'networkidle2'
  });

  // Wait for page to load and try multiple selectors for following link
  const followingSelectors = [
    'a[href*="/following/"]',
    'a[href$="/following/"]',
    '[href*="following"]'
  ];

  let followingLink = null;
  for (const selector of followingSelectors) {
    followingLink = await page.$(selector);
    if (followingLink) break;
    await page.waitForTimeout(1000);
  }

  if (!followingLink) {
    throw new Error('Could not find following link - account may be private');
  }

  await followingLink.click();

  // Wait for dialog with multiple possible selectors
  const dialogSelectors = [
    'div[role="dialog"]',
    '[role="dialog"]',
    'div[aria-labelledby]'
  ];

  let dialogFound = false;
  for (const selector of dialogSelectors) {
    try {
      await page.waitForSelector(selector, { timeout: 5000 });
      dialogFound = true;
      break;
    } catch (error) {
      continue;
    }
  }

  if (!dialogFound) {
    throw new Error('Following dialog did not open - account may be private');
  }

  await page.waitForTimeout(2000); // Wait for content to load

  const following = await scrollAndCollect(page, limit);

  // Close dialog
  try {
    await page.keyboard.press('Escape');
  } catch (error) {
    // Fallback: try clicking close button
    const closeButton = await page.$('button[aria-label="Close"]');
    if (closeButton) await closeButton.click();
  }

  return following;
}

async function scrollAndCollect(page, limit) {
  const users = new Map(); // Use Map to avoid duplicates by username
  let previousHeight = 0;
  let noNewUsersCount = 0;

  // Try multiple selectors for the scroll container
  const scrollContainerSelectors = [
    'div[role="dialog"] div[style*="overflow"]',
    'div[role="dialog"] div[style*="scroll"]',
    'div[role="dialog"] > div > div',
    'div[role="dialog"] div:nth-child(2)',
    '[role="dialog"] [style*="height"]'
  ];

  let scrollContainer = null;
  for (const selector of scrollContainerSelectors) {
    scrollContainer = await page.$(selector);
    if (scrollContainer) break;
  }

  // If still no container found, use the dialog itself
  if (!scrollContainer) {
    scrollContainer = await page.$('div[role="dialog"]');
  }

  if (!scrollContainer) {
    throw new Error('Could not find scrollable container in followers/following dialog');
  }

  while (users.size < limit && noNewUsersCount < 5) {
    const previousSize = users.size;

    const newUsers = await page.evaluate(() => {
      const links = document.querySelectorAll('div[role="dialog"] a[href^="/"]');
      return Array.from(links)
        .filter(link => link.href.match(/^https:\/\/www\.instagram\.com\/[^/]+\/$/))
        .map(link => {
          const username = link.href.split('/').filter(Boolean).pop();
          // Try different selectors for name
          const nameElement = link.querySelector('span') ||
                              link.parentElement?.querySelector('span') ||
                              link.parentElement?.parentElement?.querySelector('span');
          return {
            username,
            name: nameElement?.innerText || nameElement?.textContent || ''
          };
        })
        .filter(user => user.username && user.username !== ''); // Remove empty usernames
    });

    // Add users to Map (automatically handles duplicates)
    newUsers.forEach(user => {
      if (!users.has(user.username)) {
        users.set(user.username, user);
      }
    });

    // Try different scroll methods
    try {
      await page.evaluate((el) => {
        if (el && el.scrollTop !== undefined) {
          el.scrollTop = el.scrollHeight;
        } else {
          // Fallback: scroll the window
          window.scrollTo(0, document.body.scrollHeight);
        }
      }, scrollContainer);
    } catch (error) {
      // If scrolling fails, try keyboard scrolling
      await page.keyboard.press('PageDown');
    }

    await page.waitForTimeout(2000); // Increased wait time

    // Check if we got new users
    if (users.size === previousSize) {
      noNewUsersCount++;
    } else {
      noNewUsersCount = 0;
    }

    try {
      const currentHeight = await page.evaluate(el => {
        return el ? el.scrollHeight : document.body.scrollHeight;
      }, scrollContainer);

      if (currentHeight === previousHeight && noNewUsersCount > 2) {
        break;
      }

      previousHeight = currentHeight;
    } catch (error) {
      // If height check fails, just continue based on user count
      if (noNewUsersCount > 3) break;
    }
  }

  // Convert Map to Array and limit results
  return Array.from(users.values()).slice(0, limit);
}