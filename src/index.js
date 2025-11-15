import inquirer from 'inquirer';
import ora from 'ora';
import { loginWithBrowser } from './auth.js';
import { lookupAccount, getFollowers, getFollowing } from './scraper.js';
import { exportToJSON, exportToCSV } from './exporter.js';

async function main() {
  console.log('🔍 Instagram Scraper\n');

  let browser, page;

  try {
    const session = await loginWithBrowser();
    browser = session.browser;
    page = session.page;

    while (true) {
      const { action } = await inquirer.prompt([
        {
          type: 'list',
          name: 'action',
          message: 'What would you like to do?',
          choices: [
            { name: 'Lookup account', value: 'lookup' },
            { name: 'Export followers', value: 'followers' },
            { name: 'Export following', value: 'following' },
            { name: 'Exit', value: 'exit' }
          ]
        }
      ]);

      if (action === 'exit') {
        break;
      }

      const { targetUsername } = await inquirer.prompt([
        {
          type: 'input',
          name: 'targetUsername',
          message: 'Enter Instagram username to scrape:'
        }
      ]);

      if (action === 'lookup') {
        const lookupSpinner = ora(`Looking up @${targetUsername}...`).start();
        try {
          const stats = await lookupAccount(page, targetUsername);
          lookupSpinner.succeed('Account found!');
          console.log('\nAccount Stats:');
          console.log(`Username: @${stats.username}`);
          console.log(`Posts: ${stats.posts.toLocaleString()}`);
          console.log(`Followers: ${stats.followers.toLocaleString()}`);
          console.log(`Following: ${stats.following.toLocaleString()}\n`);
        } catch (error) {
          lookupSpinner.fail(error.message);
        }
      } else {
        const { limit, format } = await inquirer.prompt([
          {
            type: 'number',
            name: 'limit',
            message: 'How many users to export? (max 1000):',
            default: 100,
            validate: (value) => value > 0 && value <= 1000
          },
          {
            type: 'list',
            name: 'format',
            message: 'Export format:',
            choices: ['JSON', 'CSV']
          }
        ]);

        const scrapeSpinner = ora(`Fetching ${action}...`).start();

        try {
          let data;
          if (action === 'followers') {
            data = await getFollowers(page, targetUsername, limit);
          } else {
            data = await getFollowing(page, targetUsername, limit);
          }

          scrapeSpinner.text = 'Exporting data...';

          let filepath;
          if (format === 'JSON') {
            filepath = await exportToJSON(data, targetUsername, action);
          } else {
            filepath = await exportToCSV(data, targetUsername, action);
          }

          scrapeSpinner.succeed(`Exported ${data.length} users to ${filepath}`);
        } catch (error) {
          scrapeSpinner.fail(`Error: ${error.message}`);
        }
      }
    }

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

main().catch(console.error);