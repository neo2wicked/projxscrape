import { lookupAccount } from './src/scraper.js';
import puppeteer from 'puppeteer';

async function testLookup() {
  console.log('Testing account lookup without login...');

  const browser = await puppeteer.launch({
    headless: true
  });

  const page = await browser.newPage();

  try {
    const stats = await lookupAccount(page, 'instagram');
    console.log('Successfully looked up @instagram:');
    console.log(`- Posts: ${stats.posts.toLocaleString()}`);
    console.log(`- Followers: ${stats.followers.toLocaleString()}`);
    console.log(`- Following: ${stats.following.toLocaleString()}`);
  } catch (error) {
    console.log('Error:', error.message);
  } finally {
    await browser.close();
  }
}

testLookup();